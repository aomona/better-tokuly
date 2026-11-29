//! From the notes domain's events to deliveries for the followers.
//!
//! A note is published (`Create`) when it is posted by an account that
//! federates and everyone may see it; edited publications are sent again
//! (`Update`); one that is deleted, or that nobody outside its audience may
//! see any more (narrowed, the account locked), is withdrawn (`Delete`),
//! and published again if it becomes everyone's once more. Notes older than
//! the opt-in are never sent, only listed in the outbox.
//!
//! Every handler reads the note as it is now through [`crate::PublicNotes`]
//! and moves `federation_notes` with one conditional statement, so an event
//! that comes twice, late, or after the note is gone changes nothing.
use serde::Deserialize;
use tokuly_core::{events::Event, prelude::*};

use crate::{
    Federation,
    delivery::{self, Outgoing},
    documents,
};

/// The notes events this domain follows.
pub(crate) const NOTE_TOPICS: &[&str] =
    &["notes.note.created", "notes.note.visibility_changed", "notes.note.edited", "notes.note.deleted"];

#[derive(Debug, Deserialize)]
struct NoteEvent {
    note_id: Uuid,
    author_id: Uuid,
    #[serde(default)]
    version: Option<i32>,
}

impl Federation {
    pub async fn on_note_event(&self, event: &Event) -> AppResult<()> {
        // Withdrawals are handled even once the server stopped federating.
        let publishes = matches!(event.topic.as_str(), "notes.note.created" | "notes.note.edited");
        if publishes && !self.cfg.enabled {
            return Ok(());
        }
        let Ok(payload) = event.data::<NoteEvent>() else {
            tracing::warn!(topic = %event.topic, "federation: unreadable notes event ignored");
            return Ok(());
        };
        match event.topic.as_str() {
            "notes.note.created" => self.note_posted(payload.note_id, payload.author_id).await,
            "notes.note.visibility_changed" => self.note_reach_changed(payload.note_id, payload.author_id).await,
            "notes.note.edited" => self.note_edited(payload.note_id, payload.author_id, payload.version).await,
            "notes.note.deleted" => self.note_deleted(payload.note_id, payload.author_id).await,
            _ => Ok(()),
        }
    }

    /// A new note: published if the author federates and everyone may see it.
    pub async fn note_posted(&self, note_id: Uuid, author_id: Uuid) -> AppResult<()> {
        let Some(actor) = self.federating(author_id).await? else { return Ok(()) };
        let Some(note) = self.notes().note(note_id).await?.filter(|note| note.author_id == author_id) else {
            return Ok(());
        };
        let mut tx = self.core.db.begin().await?;
        let published: Option<i32> = sqlx::query_scalar(
            "INSERT INTO federation_notes (note_id, author_id, state) VALUES ($1, $2, 'published')
             ON CONFLICT (note_id) DO NOTHING RETURNING generation",
        )
        .bind(note_id)
        .bind(author_id)
        .fetch_optional(&mut *tx)
        .await?;
        let Some(generation) = published else { return Ok(()) };
        let create = documents::create(&self.urls, actor.actor_id, &note, generation);
        let queued =
            self.queue_for_followers(&mut tx, author_id, "create", &create, Some((note_id, generation))).await?;
        tx.commit().await?;
        self.dispatch(&queued).await;
        Ok(())
    }

    /// Who may see the note changed: withdrawn if it was published and is
    /// no longer everyone's, published again if it was withdrawn and is.
    pub async fn note_reach_changed(&self, note_id: Uuid, author_id: Uuid) -> AppResult<()> {
        let note = self.notes().note(note_id).await?.filter(|note| note.author_id == author_id);
        match note {
            None => self.withdraw_note(note_id, author_id, false).await,
            Some(note) => {
                let Some(actor) = self.federating(author_id).await? else { return Ok(()) };
                let mut tx = self.core.db.begin().await?;
                let republished: Option<i32> = sqlx::query_scalar(
                    "UPDATE federation_notes SET state = 'published', generation = generation + 1
                     WHERE note_id = $1 AND author_id = $2 AND state = 'withdrawn' AND NOT deleted
                       AND EXISTS (SELECT 1 FROM federation_accounts WHERE user_id = $2 AND enabled)
                     RETURNING generation",
                )
                .bind(note_id)
                .bind(author_id)
                .fetch_optional(&mut *tx)
                .await?;
                let Some(generation) = republished else { return Ok(()) };
                let create = documents::create(&self.urls, actor.actor_id, &note, generation);
                let queued = self
                    .queue_for_followers(&mut tx, author_id, "create", &create, Some((note_id, generation)))
                    .await?;
                tx.commit().await?;
                self.dispatch(&queued).await;
                Ok(())
            }
        }
    }

    /// An edit of a published note goes out as an Update.
    pub async fn note_edited(&self, note_id: Uuid, author_id: Uuid, version: Option<i32>) -> AppResult<()> {
        let Some(actor) = self.federating(author_id).await? else { return Ok(()) };
        let Some(note) = self.notes().note(note_id).await?.filter(|note| note.author_id == author_id) else {
            return Ok(());
        };
        let mut tx = self.core.db.begin().await?;
        let generation: Option<i32> = sqlx::query_scalar(
            "SELECT generation FROM federation_notes WHERE note_id = $1 AND author_id = $2 AND state = 'published' FOR SHARE",
        )
        .bind(note_id)
        .bind(author_id)
        .fetch_optional(&mut *tx)
        .await?;
        let Some(generation) = generation else { return Ok(()) };
        // One Update per edit and publication, however often the event comes.
        let stamp = format!("{generation}.{}", version.unwrap_or_default());
        let update = documents::update(&self.urls, actor.actor_id, &note, stamp);
        let queued =
            self.queue_for_followers(&mut tx, author_id, "update", &update, Some((note_id, generation))).await?;
        tx.commit().await?;
        self.dispatch(&queued).await;
        Ok(())
    }

    /// The note is gone for good, and so is what other servers did to it.
    pub async fn note_deleted(&self, note_id: Uuid, author_id: Uuid) -> AppResult<()> {
        self.withdraw_note(note_id, author_id, true).await?;
        sqlx::query("DELETE FROM federation_interactions WHERE note_id = $1")
            .bind(note_id)
            .execute(&self.core.db)
            .await?;
        Ok(())
    }

    /// Sends a Delete for the note if it is published (`deleted`: it never
    /// comes back). Goes out whatever the account's standing, while it federates.
    async fn withdraw_note(&self, note_id: Uuid, author_id: Uuid, deleted: bool) -> AppResult<()> {
        let mut tx = self.core.db.begin().await?;
        let withdrawn: Option<(bool, i32)> = sqlx::query_as(
            "UPDATE federation_notes f SET state = 'withdrawn', deleted = f.deleted OR $3
             FROM (SELECT note_id, state FROM federation_notes WHERE note_id = $1 AND author_id = $2 FOR UPDATE) before
             WHERE f.note_id = before.note_id
             RETURNING before.state = 'published', f.generation",
        )
        .bind(note_id)
        .bind(author_id)
        .bind(deleted)
        .fetch_optional(&mut *tx)
        .await?;
        if withdrawn.is_some() {
            // What the note said leaves the delivery log at once.
            delivery::forget_notes(&mut tx, author_id, Some(note_id)).await?;
        }
        let Some((true, generation)) = withdrawn else {
            tx.commit().await?;
            return Ok(());
        };
        let account: Option<(bool, Uuid)> =
            sqlx::query_as("SELECT enabled, actor_id FROM federation_accounts WHERE user_id = $1")
                .bind(author_id)
                .fetch_optional(&mut *tx)
                .await?;
        let queued = if let Some((true, actor_id)) = account {
            let delete = documents::delete(&self.urls, actor_id, note_id, generation);
            self.queue_for_followers(&mut tx, author_id, "delete", &delete, None).await?
        } else {
            Vec::new()
        };
        tx.commit().await?;
        self.dispatch(&queued).await;
        Ok(())
    }

    async fn queue_for_followers(
        &self,
        tx: &mut sqlx::PgConnection,
        user_id: Uuid,
        kind: &'static str,
        activity: &serde_json::Value,
        note: Option<(Uuid, i32)>,
    ) -> AppResult<Vec<Uuid>> {
        let inboxes = delivery::follower_inboxes(tx, user_id).await?;
        delivery::queue(tx, &Outgoing { user_id, kind, activity, note }, &inboxes).await
    }
}
