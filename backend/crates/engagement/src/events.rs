//! Event topics and payloads of the engagement domain (see
//! `docs/domains/engagement.md`).
//!
//! Everything emitted here is written in the transaction of the change it
//! describes. `subject_type` is always `tokuly.common.v1.SubjectType` as its
//! number and `subject_id` the subject's UUID.
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use tokuly_core::outbound::Localized;
use uuid::Uuid;

// ── emitted ──

/// A user reported a subject. Payload: [`ReportCreated`]. Consumed by the
/// admin domain; the shape is a contract with it.
pub const REPORT_CREATED: &str = "engagement.report.created";
/// A comment entered public view: written, or approved. Payload: [`CommentEvent`].
pub const COMMENT_PUBLISHED: &str = "engagement.comment.published";
/// A comment was deleted (by its author, the subject owner or moderation).
/// Payload: [`CommentEvent`]. Not emitted for the replies deleted with it,
/// nor for comments purged with their subject or their author's account.
pub const COMMENT_DELETED: &str = "engagement.comment.deleted";
/// The author changed the text of a comment, whatever its status. Payload:
/// [`CommentEdited`]. Lets copies of the old text (inbox entries, pushes
/// still queued) be updated, or withdrawn where the new text no longer
/// mentions their recipient.
pub const COMMENT_EDITED: &str = "engagement.comment.edited";
/// A comment left public view without being deleted: hidden by the subject
/// owner, hidden because of a block, or held for review again by an edit.
/// Payload: [`CommentHidden`]. Lets copies of it (inbox entries) be
/// withdrawn from those who can no longer see it.
pub const COMMENT_HIDDEN: &str = "engagement.comment.hidden";
/// A user added, replaced or took back a reaction. Payload:
/// [`ReactionChanged`]. One event per reaction that came or went: on a
/// subject that takes several emoji per person, adding one says nothing
/// about the others (`previous_kind` 0).
pub const REACTION_CHANGED: &str = "engagement.reaction.changed";
/// A user saved a subject or removed it from everything they saved.
/// Payload: [`BookmarkChanged`].
pub const BOOKMARK_CHANGED: &str = "engagement.bookmark.changed";
/// A subject was shared. Payload: [`ShareRecorded`].
pub const SHARE_RECORDED: &str = "engagement.share.recorded";

/// The report categories as they travel in [`ReportCreated::category`].
pub const REPORT_CATEGORIES: [&str; 10] =
    ["SPAM", "HARASSMENT", "HATE", "SEXUAL", "VIOLENCE", "SELF_HARM", "ILLEGAL", "IMPERSONATION", "COPYRIGHT", "OTHER"];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReportCreated {
    pub report_id: Uuid,
    pub reporter_id: Uuid,
    pub subject_type: i32,
    pub subject_id: Uuid,
    /// `null` for content that belongs to nobody (official content, places).
    pub subject_owner_id: Option<Uuid>,
    /// One of [`REPORT_CATEGORIES`].
    pub category: String,
    pub text: String,
    /// What the reporter may see of the subject now — the same title their
    /// own copy of the report shows: what anyone sees of it, or a generic
    /// label (「コメント」, 「メッセージ」, …) when it was withdrawn or is
    /// hidden from them.
    pub subject_title: String,
    pub subject_path: String,
    /// What the reporter received, as the owning domain kept it for
    /// moderation: for content edited or withdrawn since, every version
    /// (`[2版] before → after`). For the moderation team only; it is never
    /// shown to the reporter, and how long it is kept is the admin
    /// domain's decision.
    pub reported_content: String,
    /// The reporter asked for an account or a post on another server to be
    /// reported to that server too (the federation domain sends it).
    #[serde(default)]
    pub forward_to_remote: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommentEvent {
    pub comment_id: Uuid,
    pub subject_type: i32,
    pub subject_id: Uuid,
    pub subject_owner_id: Uuid,
    /// The account that wrote it, also for comments written as a channel.
    pub author_id: Uuid,
    pub channel_id: Option<Uuid>,
    /// The top-level comment, for replies.
    pub parent_id: Option<Uuid>,
}

/// `engagement.comment.edited`: the comment's fields, and what
/// notifications about it show from now on.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommentEdited {
    #[serde(flatten)]
    pub comment: CommentEvent,
    /// The body notifications about the comment carry, as engagement writes
    /// it for the new text (an excerpt, or a description of a stamp or image).
    pub body: Localized,
    /// The users the new text mentions.
    pub mentioned: Vec<Uuid>,
    /// For a top-level comment: what the subject owner's notification about
    /// it becomes when the new text no longer mentions them. Engagement
    /// tells each person once, with the first reason that applies, so an
    /// owner who was mentioned got the mention instead of the ordinary "new
    /// comment" notification; that one must not go with the mention.
    #[serde(default)]
    pub owner_notice: Option<OwnerNotice>,
    /// The version this edit made: the comment's new `edited_at`, taken
    /// while the comment was locked, so two edits are ordered by it. Every
    /// notification about the comment names the version it quotes
    /// (`data.edited_at`, `null` before the first edit).
    pub edited_at: DateTime<Utc>,
}

/// `engagement.comment.hidden`: the comment's fields, and who may still see it.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommentHidden {
    #[serde(flatten)]
    pub comment: CommentEvent,
    /// `tokuly.engagement.v1.CommentStatus` as its number (2 held, 3 hidden).
    pub status: i32,
    /// `tokuly.engagement.v1.HoldReason` as its number.
    pub hold_reason: i32,
    /// Who besides its author may still see the comment: the subject owner
    /// when the owner hid it or it waits for their review; nobody when a
    /// block hid it (the owner and the author are in a block, or the owner
    /// asked not to deal with the author). Everyone else lost it, and with
    /// it the replies below it.
    pub visible_to: Vec<Uuid>,
    /// When it was hidden, taken while the comment was locked: consumers
    /// order this against other changes of the comment by it.
    pub changed_at: DateTime<Utc>,
}

/// The notification a subject owner keeps about a comment that no longer
/// mentions them.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OwnerNotice {
    pub user_id: Uuid,
    /// `engagement.comment`.
    pub kind: String,
    pub title: Localized,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReactionChanged {
    pub user_id: Uuid,
    pub subject_type: i32,
    pub subject_id: Uuid,
    /// `None` when the subject could no longer be resolved (a removal by UUID).
    pub subject_owner_id: Option<Uuid>,
    /// `tokuly.engagement.v1.ReactionKind` as its number; 0 = no reaction.
    pub kind: i32,
    /// A Unicode emoji, or a custom emoji as `:name:`.
    pub emoji: String,
    /// The reaction this one replaced, or that was taken back; 0 = none.
    pub previous_kind: i32,
    pub previous_emoji: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookmarkChanged {
    pub user_id: Uuid,
    pub subject_type: i32,
    pub subject_id: Uuid,
    /// Whether the user has the subject saved now.
    pub saved: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ShareRecorded {
    /// `None` for guests.
    pub user_id: Option<Uuid>,
    pub subject_type: i32,
    pub subject_id: Uuid,
    pub subject_owner_id: Uuid,
    /// `tokuly.engagement.v1.ShareTarget` as its number.
    pub target: i32,
}

// ── consumed ──

pub const USER_DELETED: &str = "identity.user.deleted";
pub const USER_BLOCKED: &str = "social.user.blocked";
pub const FRIEND_REMOVED: &str = "social.friend.removed";
/// `user_id` muted or unmuted their friend `friend_id`.
pub const FRIEND_PREFS_CHANGED: &str = "social.friend.prefs_changed";
/// A mute made in the notification settings. Payload: [`MuteChanged`].
pub const MUTE_CHANGED: &str = "notify.mute.changed";
pub const ASSET_DELETED: &str = "media.asset.deleted";
pub const CONTENT_REMOVED: &str = "admin.content.removed";
/// The owning domain deleted a subject for good. Payload:
/// `tokuly_core::outbound::SubjectDeleted`.
pub const SUBJECT_DELETED: &str = tokuly_core::outbound::SUBJECT_DELETED_TOPIC;
/// A moderator resolved the case the reports were filed into. Payload:
/// [`ReportResolved`].
pub const REPORT_RESOLVED: &str = "admin.report.resolved";

/// `admin.content.removed`: a moderator took content down.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ContentRemoved {
    pub subject_type: i32,
    pub subject_id: Uuid,
    #[serde(default)]
    pub reason: String,
    #[serde(default)]
    pub moderator_id: Option<Uuid>,
}

/// `notify.mute.changed`: `user_id` muted or unmuted `muted_user_id`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MuteChanged {
    pub user_id: Uuid,
    pub muted_user_id: Uuid,
    pub muted: bool,
}

/// `media.asset.deleted`: an upload and its files are gone. Only the field
/// this domain needs.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssetDeleted {
    pub asset_id: Uuid,
}

/// `admin.report.resolved`: the moderation team decided about reports.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReportResolved {
    /// `engagement.report.created` report IDs covered by the decision.
    pub report_ids: Vec<Uuid>,
    /// Whether action was taken (content removed, account warned or locked).
    pub action_taken: bool,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn report_payload_has_the_shape_the_admin_domain_reads() {
        let (report, reporter, subject, owner) = (Uuid::now_v7(), Uuid::now_v7(), Uuid::now_v7(), Uuid::now_v7());
        let event = ReportCreated {
            report_id: report,
            reporter_id: reporter,
            subject_type: 3,
            subject_id: subject,
            subject_owner_id: Some(owner),
            category: "SPAM".into(),
            text: "宣伝です".into(),
            subject_title: "今日のランチ".into(),
            subject_path: "/notes/abc".into(),
            reported_content: "[2版] 今日のランチ → 昨日のランチ".into(),
            forward_to_remote: false,
        };
        assert_eq!(
            serde_json::to_value(&event).unwrap(),
            serde_json::json!({
                "report_id": report,
                "reporter_id": reporter,
                "subject_type": 3,
                "subject_id": subject,
                "subject_owner_id": owner,
                "category": "SPAM",
                "text": "宣伝です",
                "subject_title": "今日のランチ",
                "subject_path": "/notes/abc",
                "reported_content": "[2版] 今日のランチ → 昨日のランチ",
                "forward_to_remote": false,
            })
        );
        let ownerless = ReportCreated { subject_owner_id: None, ..event };
        assert!(serde_json::to_value(&ownerless).unwrap()["subject_owner_id"].is_null());
    }

    #[test]
    fn content_removed_reads_the_admin_payload() {
        let (subject, moderator) = (Uuid::now_v7(), Uuid::now_v7());
        let removed: ContentRemoved = serde_json::from_value(
            serde_json::json!({ "subject_type": 5, "subject_id": subject, "reason": "規約違反", "moderator_id": moderator }),
        )
        .unwrap();
        assert_eq!((removed.subject_type, removed.subject_id, removed.moderator_id), (5, subject, Some(moderator)));
    }
}
