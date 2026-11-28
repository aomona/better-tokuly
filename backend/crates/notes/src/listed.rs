//! Listed notes as plain data, for publishing outside the app (the
//! federation domain, through a bridge in the server).
//!
//! What comes out is exactly what someone who is not signed in may see:
//! the same [`sees_note`] condition for an anonymous [`Viewer`], so public
//! notes of authors who are not locked, suspended or deleted. Nothing here
//! decides visibility on its own.
use tokuly_core::prelude::*;

use crate::{
    Notes,
    model::{NOTE_COLUMNS, NoteRow},
    visibility::{Viewer, sees_note},
};

/// A note everyone may see, with what another server needs to show it.
#[derive(Debug, Clone, PartialEq)]
pub struct ListedNote {
    pub id: Uuid,
    pub author_id: Uuid,
    pub text: String,
    /// The content warning's line, when the note is folded behind one.
    pub content_warning: Option<String>,
    /// `ja`, `en`, or empty when it cannot be told.
    pub language: String,
    /// The note it answers, when that note is listed too.
    pub reply_to_id: Option<Uuid>,
    pub created_at: Time,
    pub edited_at: Option<Time>,
}

impl ListedNote {
    fn from_row(row: NoteRow, reply_listed: bool) -> Self {
        Self {
            id: row.id,
            author_id: row.author_id,
            content_warning: row.content_warning.then(|| row.content_warning_text.clone()),
            text: row.text,
            language: row.language,
            reply_to_id: row.reply_to_id.filter(|_| reply_listed),
            created_at: row.created_at,
            edited_at: row.edited_at,
        }
    }
}

impl Notes {
    /// The note, if everyone may see it now.
    pub async fn listed_note(&self, note_id: Uuid) -> AppResult<Option<ListedNote>> {
        let viewer = Viewer::anonymous();
        let Some(row) = self.find_note(&viewer, note_id).await? else { return Ok(None) };
        let reply_listed = match row.reply_to_id {
            Some(parent) => self.find_note(&viewer, parent).await?.is_some(),
            None => false,
        };
        Ok(Some(ListedNote::from_row(row, reply_listed)))
    }

    /// The author's notes everyone may see, newest first: up to `limit`
    /// older than the note `before` (from the newest when `None`).
    pub async fn listed_notes_by(
        &self,
        author_id: Uuid,
        before: Option<Uuid>,
        limit: i64,
    ) -> AppResult<Vec<ListedNote>> {
        let viewer = Viewer::anonymous();
        let sql = format!(
            "SELECT {NOTE_COLUMNS} FROM notes n
             WHERE n.author_id = $7 AND ($8::uuid IS NULL OR n.id < $8) AND {visible}
             ORDER BY n.id DESC LIMIT $9",
            visible = sees_note("n"),
        );
        let mut rows: Vec<NoteRow> = viewer
            .query_as(sql)
            .bind(author_id)
            .bind(before)
            .bind(limit.clamp(1, 100))
            .fetch_all(&self.core.db)
            .await?;
        viewer.drop_newly_locked(&self.core, &mut rows, |row| row).await?;
        let parents: Vec<Uuid> = rows.iter().filter_map(|row| row.reply_to_id).collect();
        let listed_parents = self.visible_notes(&viewer, &parents).await?;
        Ok(rows
            .into_iter()
            .map(|row| {
                let reply_listed = row.reply_to_id.is_some_and(|parent| listed_parents.contains_key(&parent));
                ListedNote::from_row(row, reply_listed)
            })
            .collect())
    }

    /// How many notes of the author everyone may see.
    pub async fn listed_note_count(&self, author_id: Uuid) -> AppResult<i64> {
        // A lock this domain's copy has not heard of yet applies at once (see `visibility`).
        if self.is_locked_now(author_id).await? {
            return Ok(0);
        }
        let viewer = Viewer::anonymous();
        let sql = format!("SELECT count(*) FROM notes n WHERE n.author_id = $7 AND {}", sees_note("n"));
        Ok(viewer.query_scalar(sql).bind(author_id).fetch_one(&self.core.db).await?)
    }
}
