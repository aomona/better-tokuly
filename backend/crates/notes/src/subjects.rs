//! What the notes domain plugs into the rest of the backend: subject
//! resolvers (so notes and stories can be reported, bookmarked, shared and
//! reacted to through the generic domains), the personal data export, and
//! the note count on profiles.
use std::sync::Arc;

use async_trait::async_trait;
use tokuly_core::{
    export::DataExporter,
    prelude::*,
    subject::{SubjectInfo, SubjectResolver},
};
use tokuly_identity::ProfileExtension;
use tokuly_proto::{common::SubjectType, identity::Profile};

use crate::{
    Notes,
    model::{NOTE_COLUMNS, NoteRow, STORY_COLUMNS, StoryRow, note_path, story_path},
    remote::RemoteRow,
    visibility::{Viewer, sees_note},
};

/// Registers the resolvers, the exporter and the profile extension. Called
/// once from `Notes::new`.
pub(crate) fn register(notes: &Notes) {
    let core = &notes.core;
    core.subjects.register(SubjectType::SUBJECT_TYPE_NOTE, Arc::new(NoteSubjects(notes.clone())));
    core.subjects.register(SubjectType::SUBJECT_TYPE_STORY, Arc::new(StorySubjects(notes.clone())));
    core.exporters.register(Arc::new(NotesExporter { core: core.clone() }));
    notes.identity.add_profile_extension(Arc::new(NoteCount(notes.clone())));
}

/// Notes as subjects. Visibility is the same as everywhere else: a note
/// the viewer may not see does not resolve.
struct NoteSubjects(Notes);

#[async_trait]
impl SubjectResolver for NoteSubjects {
    async fn resolve(&self, id: &str, viewer: Option<Uuid>) -> AppResult<Option<SubjectInfo>> {
        // A malformed ID names no note; that is "not found", not a client error.
        let Ok(note_id) = Uuid::parse_str(id) else { return Ok(None) };
        let loaded = Viewer::load(&self.0.core, viewer).await?;
        match self.0.find_note(&loaded, note_id).await? {
            Some(note) => Ok(Some(note_info(&note))),
            None => Ok(self.0.find_remote(viewer, note_id, false).await?.as_ref().map(remote_info)),
        }
    }

    /// A note stays reportable by someone it reached after it was hidden
    /// from them — made private, or behind a block — so withdrawing what
    /// was already delivered does not take away the report. It reached
    /// them when everyone may see it and its author's account is in good
    /// standing (anyone can read it signed out), when they
    /// were told about it (a reply, quote or mention notification), or when
    /// they liked or renoted it.
    async fn resolve_for_report(&self, id: &str, viewer: Option<Uuid>) -> AppResult<Option<SubjectInfo>> {
        if let Some(info) = self.resolve(id, viewer).await? {
            return Ok(Some(info));
        }
        let (Ok(note_id), Some(viewer)) = (Uuid::parse_str(id), viewer) else { return Ok(None) };
        // A post from another server is public there: anyone signed in may report it.
        if let Some(post) = self.0.find_remote(Some(viewer), note_id, true).await? {
            return Ok(Some(remote_info(&post)));
        }
        let sql = format!(
            "SELECT {NOTE_COLUMNS} FROM notes n WHERE n.id = $1 AND n.author_id <> $2 AND (
                 (n.listed
                  AND EXISTS (SELECT 1 FROM users u WHERE u.id = n.author_id AND u.banned_at IS NULL AND u.deleted_at IS NULL))
                 OR EXISTS (SELECT 1 FROM note_recipients r WHERE r.note_id = n.id AND r.user_id = $2)
                 OR EXISTS (SELECT 1 FROM note_likes l WHERE l.note_id = n.id AND l.user_id = $2)
                 OR EXISTS (SELECT 1 FROM note_renotes r WHERE r.note_id = n.id AND r.user_id = $2))"
        );
        let note: Option<NoteRow> =
            sqlx::query_as(sqlx::AssertSqlSafe(sql)).bind(note_id).bind(viewer).fetch_optional(&self.0.core.db).await?;
        Ok(note.as_ref().map(note_info))
    }
    // No `counter_changed`: a note's own counters (replies, likes, renotes,
    // quotes, views) are all kept by this domain.
}

/// A post from another server has no owner here, and takes no comments or reactions.
fn remote_info(post: &RemoteRow) -> SubjectInfo {
    SubjectInfo {
        id: post.id,
        owner_id: Uuid::nil(),
        title: post.title(),
        path: post.url.clone(),
        image_url: None,
        interactions_enabled: false,
    }
}

fn note_info(note: &NoteRow) -> SubjectInfo {
    SubjectInfo {
        id: note.id,
        owner_id: note.author_id,
        title: note.title(),
        path: note_path(note.id),
        image_url: note.image_url().filter(|_| !note.content_warning),
        // Likes and replies are the notes domain's own; what the generic
        // domains add on top (emoji reactions, bookmarks, shares) is welcome.
        interactions_enabled: true,
    }
}

/// Stories as subjects, for reports and for linking notifications. A story
/// has its own reactions, and replies to it are direct messages.
struct StorySubjects(Notes);

#[async_trait]
impl SubjectResolver for StorySubjects {
    async fn resolve(&self, id: &str, viewer: Option<Uuid>) -> AppResult<Option<SubjectInfo>> {
        let Ok(story_id) = Uuid::parse_str(id) else { return Ok(None) };
        let viewer = Viewer::load(&self.0.core, viewer).await?;
        let story = match self.0.require_story(&viewer, story_id).await {
            Ok(story) => story,
            Err(error) if error.is_not_found() => return Ok(None),
            Err(error) => return Err(error),
        };
        Ok(Some(story_info(&story)))
    }

    /// A story someone watched stays reportable by them after its day is
    /// over, after a block, or after they were taken off its audience.
    async fn resolve_for_report(&self, id: &str, viewer: Option<Uuid>) -> AppResult<Option<SubjectInfo>> {
        if let Some(info) = self.resolve(id, viewer).await? {
            return Ok(Some(info));
        }
        let (Ok(story_id), Some(viewer)) = (Uuid::parse_str(id), viewer) else { return Ok(None) };
        let sql = format!(
            "SELECT {STORY_COLUMNS} FROM stories s WHERE s.id = $1 AND s.owner_id <> $2
               AND EXISTS (SELECT 1 FROM story_views v WHERE v.story_id = s.id AND v.viewer_id = $2)"
        );
        let story: Option<StoryRow> = sqlx::query_as(sqlx::AssertSqlSafe(sql))
            .bind(story_id)
            .bind(viewer)
            .fetch_optional(&self.0.core.db)
            .await?;
        Ok(story.as_ref().map(story_info))
    }
}

fn story_info(story: &StoryRow) -> SubjectInfo {
    SubjectInfo {
        id: story.id,
        owner_id: story.owner_id,
        title: story.title_or_default(),
        path: story_path(story.id),
        image_url: story.cover().map(|cover| cover.url).filter(|url| !url.is_empty()),
        interactions_enabled: false,
    }
}

/// Fills in `ProfileStats.note_count`: the notes (replies aside) of the
/// profile's owner that the viewer may see.
struct NoteCount(Notes);

#[async_trait]
impl ProfileExtension for NoteCount {
    async fn enrich_profile(&self, viewer: Option<Uuid>, owner: Uuid, profile: &mut Profile) -> AppResult<()> {
        let viewer = Viewer::load(&self.0.core, viewer).await?;
        let sql = format!(
            "SELECT count(*) FROM notes n WHERE n.author_id = $7 AND n.reply_to_id IS NULL AND {}",
            sees_note("n")
        );
        let count: i64 = viewer.query_scalar(sql).bind(owner).fetch_one(&self.0.core.db).await?;
        profile.stats.get_or_insert_default().note_count = count.min(i64::from(i32::MAX)) as i32;
        Ok(())
    }
}

/// The `notes` section of a personal data export: everything the user
/// wrote, liked, renoted and posted as stories, and the lists and antennas they made.
struct NotesExporter {
    core: Core,
}

#[async_trait]
impl DataExporter for NotesExporter {
    fn name(&self) -> &'static str {
        "notes"
    }

    async fn export(&self, user_id: Uuid) -> AppResult<serde_json::Value> {
        let db = &self.core.db;
        let section = |sql: &'static str| async move {
            let rows: Vec<serde_json::Value> = sqlx::query_scalar(sql).bind(user_id).fetch_all(db).await?;
            AppResult::Ok(serde_json::Value::Array(rows))
        };
        let rules: Option<serde_json::Value> =
            sqlx::query_scalar("SELECT jsonb_build_object('version', version, 'agreed_at', agreed_at) FROM note_rule_agreements WHERE user_id = $1")
                .bind(user_id)
                .fetch_optional(db)
                .await?;
        let (channels, channel_follows) = crate::channels::export(db, user_id).await?;
        Ok(serde_json::json!({
            "channels": channels,
            "channel_follows": channel_follows,
            "clips": crate::clips::export(db, user_id).await?,
            "rules_agreement": rules,
            "notes": section(
                "SELECT jsonb_build_object('id', id, 'text', text, 'attachments', attachments, 'stamp_id', stamp_id,
                        'place', CASE WHEN place_name IS NULL THEN NULL
                                      ELSE jsonb_build_object('name', place_name, 'lat', place_lat, 'lng', place_lng, 'place_id', place_id) END,
                        'visibility', visibility, 'circle_id', circle_id, 'direct_user_ids', direct_user_ids,
                        'content_warning_text', content_warning_text, 'attachment_details', attachment_details,
                        'channel_id', channel_id, 'edited_at', edited_at,
                        'content_warning', content_warning, 'reply_to_id', reply_to_id,
                        'quote_of_id', quote_of_id, 'hashtags', hashtags, 'mentions', mentions, 'link_url', link_url,
                        'reply_count', reply_count, 'renote_count', renote_count, 'quote_count', quote_count,
                        'like_count', like_count, 'view_count', view_count, 'pinned', pinned_at IS NOT NULL, 'created_at', created_at)
                 FROM notes WHERE author_id = $1 ORDER BY id"
            ).await?,
            "drafts": section(
                "SELECT jsonb_build_object('id', id, 'content', content, 'scheduled_at', scheduled_at,
                        'failure_reason', failure_reason, 'created_at', created_at, 'updated_at', updated_at)
                 FROM note_drafts WHERE author_id = $1 ORDER BY id"
            ).await?,
            "note_edits": section(
                "SELECT jsonb_build_object('note_id', e.note_id, 'version', e.version, 'text', e.text,
                        'content_warning_text', e.content_warning_text, 'replaced_at', e.replaced_at)
                 FROM note_edits e JOIN notes n ON n.id = e.note_id WHERE n.author_id = $1 ORDER BY e.note_id, e.version"
            ).await?,
            "poll_votes": section(
                "SELECT jsonb_build_object('note_id', note_id, 'choices', choices, 'voted_at', voted_at)
                 FROM note_poll_votes WHERE user_id = $1 ORDER BY voted_at"
            ).await?,
            "muted_words": section("SELECT words FROM note_muted_words WHERE user_id = $1").await?,
            "muted_threads": section(
                "SELECT jsonb_build_object('root_note_id', root_note_id, 'muted_at', muted_at) FROM note_thread_mutes WHERE user_id = $1 ORDER BY muted_at"
            ).await?,
            "renotes_hidden_from": section(
                "SELECT jsonb_build_object('user_id', target_id, 'muted_at', muted_at) FROM note_renote_mutes WHERE user_id = $1 ORDER BY muted_at"
            ).await?,
            "likes": section("SELECT jsonb_build_object('note_id', note_id, 'liked_at', created_at) FROM note_likes WHERE user_id = $1 ORDER BY id").await?,
            "renotes": section("SELECT jsonb_build_object('note_id', note_id, 'renoted_at', created_at) FROM note_renotes WHERE user_id = $1 ORDER BY id").await?,
            // Notes of other people announced to the user (reply, quote, mention).
            "received_notes": section("SELECT jsonb_build_object('note_id', note_id) FROM note_recipients WHERE user_id = $1 ORDER BY note_id").await?,
            "stories": section(
                "SELECT jsonb_build_object('id', s.id, 'title', s.title, 'items', s.items, 'audience', s.audience,
                        'audience_user_ids', (SELECT COALESCE(jsonb_agg(a.user_id ORDER BY a.user_id), '[]') FROM story_audience a WHERE a.story_id = s.id),
                        'view_count', s.view_count, 'reaction_count', s.reaction_count,
                        'created_at', s.created_at, 'expires_at', s.expires_at)
                 FROM stories s WHERE s.owner_id = $1 ORDER BY s.id"
            ).await?,
            "story_views": section(
                "SELECT jsonb_build_object('story_id', story_id, 'viewed_at', viewed_at, 'reaction', reaction, 'reacted_at', reacted_at)
                 FROM story_views WHERE viewer_id = $1 ORDER BY viewed_at"
            ).await?,
            "highlights": section(
                "SELECT jsonb_build_object('id', h.id, 'title', h.title, 'created_at', h.created_at,
                        'story_ids', (SELECT COALESCE(jsonb_agg(i.story_id ORDER BY i.position), '[]') FROM story_highlight_items i WHERE i.highlight_id = h.id))
                 FROM story_highlights h WHERE h.owner_id = $1 ORDER BY h.position, h.id"
            ).await?,
            "lists": section(
                "SELECT jsonb_build_object('id', l.id, 'name', l.name, 'description', l.description, 'public', l.public,
                        'created_at', l.created_at,
                        'members', (SELECT COALESCE(jsonb_agg(jsonb_build_object('user_id', m.user_id, 'added_at', m.added_at) ORDER BY m.id), '[]')
                                    FROM note_list_members m WHERE m.list_id = l.id))
                 FROM note_lists l WHERE l.owner_id = $1 ORDER BY l.id"
            ).await?,
            "list_follows": section(
                "SELECT jsonb_build_object('list_id', list_id, 'followed_at', followed_at) FROM note_list_follows WHERE user_id = $1 ORDER BY id"
            ).await?,
            "antennas": section(
                "SELECT jsonb_build_object('id', id, 'name', name, 'keywords', keywords, 'exclude_words', exclude_words,
                        'source', source, 'list_id', list_id, 'user_ids', user_ids, 'with_replies', with_replies,
                        'media_only', media_only, 'notify', notify, 'created_at', created_at)
                 FROM antennas WHERE owner_id = $1 ORDER BY id"
            ).await?,
        }))
    }
}
