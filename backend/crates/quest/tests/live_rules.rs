//! Which rules are live is cached per process, and the process that sees a
//! rule fire forgets only its own copy. Deployed apart (`tokuly api` and
//! `tokuly worker`), the API learns of a newly live rule up to a minute late.
//! A test binary of its own: its database holds no other test's activity, so
//! nothing but what this test does is live.
#[path = "quest/common.rs"]
mod common;

use common::*;
use serde_json::json;
use tokuly_core::prelude::*;
use tokuly_quest::{Quest, QuestConfig};

#[tokio::test]
async fn a_reroll_reads_again_the_rules_the_worker_found_live_before_saying_nothing_suits() {
    let ctx = start().await;
    let alice = ctx.app.user("alice").await;
    // The API reads (and caches) the live rules: nothing on this server is live yet, so the day
    // holds only what always moves, XP.
    let board = ctx.missions(&alice).await;
    let first = board.daily.first().expect("a mission");
    assert_eq!(first.key, "xp_50");

    // The worker, a process of its own, sees somebody post a note: that rule is live now.
    let worker = Quest::new(ctx.app.core.clone(), ctx.app.identity.clone(), QuestConfig::default()).expect("quest");
    let bob = ctx.app.user("bob").await;
    worker
        .handle_event(event(
            "notes.note.created",
            Some(bob.id),
            json!({ "note_id": Uuid::now_v7(), "author_id": bob.id, "visibility": 1, "reply_to_id": null, "quote_of_id": null }),
        ))
        .await
        .expect("event handled");

    // The API's copy does not know yet; the reroll asks again rather than refusing.
    let rerolled = ctx.reroll(&alice, &first.id).await.expect("another mission suits");
    assert_eq!(rerolled.mission.as_option().expect("the new mission").key, "note_1");
}
