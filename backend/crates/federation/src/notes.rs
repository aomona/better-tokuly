//! What this domain needs from the notes domain, which it does not depend
//! on: the notes everyone may see. The server bridges it to
//! `tokuly_notes::listed` (`crates/server/src/bridges.rs`); whatever the
//! notes domain would not show someone who is not signed in, this domain
//! never learns of.
use async_trait::async_trait;
use tokuly_core::prelude::*;

/// A note everyone may see.
#[derive(Debug, Clone, PartialEq)]
pub struct PublicNote {
    pub id: Uuid,
    pub author_id: Uuid,
    pub text: String,
    /// The content warning's line, when the note is folded behind one.
    pub content_warning: Option<String>,
    /// `ja`, `en`, or empty.
    pub language: String,
    /// The note it answers, when everyone may see that one too.
    pub reply_to_id: Option<Uuid>,
    pub created_at: Time,
    pub edited_at: Option<Time>,
}

#[async_trait]
pub trait PublicNotes: Send + Sync + 'static {
    /// The note, if everyone may see it now.
    async fn note(&self, note_id: Uuid) -> AppResult<Option<PublicNote>>;
    /// The author's notes everyone may see, newest first, older than `before`.
    async fn notes_by(&self, author_id: Uuid, before: Option<Uuid>, limit: i64) -> AppResult<Vec<PublicNote>>;
    /// How many there are.
    async fn count_by(&self, author_id: Uuid) -> AppResult<i64>;
}

/// Until the server connects the notes domain: no notes at all.
pub(crate) struct NoNotes;

#[async_trait]
impl PublicNotes for NoNotes {
    async fn note(&self, _: Uuid) -> AppResult<Option<PublicNote>> {
        Ok(None)
    }

    async fn notes_by(&self, _: Uuid, _: Option<Uuid>, _: i64) -> AppResult<Vec<PublicNote>> {
        Ok(Vec::new())
    }

    async fn count_by(&self, _: Uuid) -> AppResult<i64> {
        Ok(0)
    }
}
