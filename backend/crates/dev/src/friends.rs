//! Who is whose friend, for the friends a person hands to a mini app.
//!
//! Friendships belong to the social domain, which this crate does not
//! depend on; the server bridges this trait to `tokuly_social::graph`
//! (`crates/server/src/bridges.rs`).
use std::collections::HashSet;

use async_trait::async_trait;
use tokuly_core::prelude::*;

#[async_trait]
pub trait Friendships: Send + Sync + 'static {
    /// The members of `candidates` who are friends of `user_id`.
    async fn friends_among(&self, user_id: Uuid, candidates: &[Uuid]) -> AppResult<HashSet<Uuid>>;
}
