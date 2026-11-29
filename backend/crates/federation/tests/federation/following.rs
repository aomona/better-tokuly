//! Following accounts on other servers: lookup, Follow and its answers,
//! their posts in the following timeline, blocks both ways, limits.
use serde_json::json;

use tokuly_federation::FederationConfig;

use crate::common::*;

#[tokio::test]
async fn an_account_is_found_by_address_followed_and_accepted() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;

    let found = ctx
        .rpc("LookUpRemoteAccount", Some(&yui), json!({ "address": format!("@bob@{}", remote.host()) }))
        .await
        .unwrap();
    let account = &found["account"];
    assert_eq!(account["actorUrl"], remote.actor("bob"));
    assert_eq!(account["address"], format!("@bob@{}", remote.host()));
    assert_eq!(account["displayName"], "bob (remote)");
    // The profile text is plain: the script is gone, the link's words stay.
    assert_eq!(account["summary"], "Hello from elsewhere");
    assert!(account["followState"].is_null());
    // Without the first `@`, and by actor URL, too.
    let bare = ctx
        .rpc("LookUpRemoteAccount", Some(&yui), json!({ "address": format!("bob@{}", remote.host()) }))
        .await
        .unwrap();
    assert_eq!(bare["account"]["actorUrl"], remote.actor("bob"));
    let by_url = ctx.rpc("LookUpRemoteAccount", Some(&yui), json!({ "address": remote.actor("bob") })).await.unwrap();
    assert_eq!(by_url["account"]["address"], account["address"]);
    for (address, reason) in [
        (format!("@nobody@{}", remote.host()), "REMOTE_ACCOUNT_NOT_FOUND"),
        ("@bob".to_owned(), "INVALID_ADDRESS"),
        ("@b ob@x.example".to_owned(), "INVALID_ADDRESS"),
        ("@yui@localhost:8080".to_owned(), "INVALID_ADDRESS"),
    ] {
        assert_eq!(
            ctx.rpc("LookUpRemoteAccount", Some(&yui), json!({ "address": address })).await.unwrap_err(),
            reason,
            "{address}"
        );
    }

    let followed =
        ctx.rpc("FollowRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("bob") })).await.unwrap();
    assert_eq!(followed["account"]["followState"], "REMOTE_FOLLOW_STATE_PENDING");
    // Following again changes nothing.
    ctx.rpc("FollowRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("bob") })).await.unwrap();
    assert_eq!(ctx.deliver_all(&yui).await, ["follow"]);
    let received = remote.received();
    assert_eq!(received.len(), 1);
    assert_eq!(received[0].path, "/users/bob/inbox");
    let follow = received[0].activity();
    assert_eq!(follow["type"], "Follow");
    assert_eq!(follow["object"], remote.actor("bob"));
    assert_eq!(follow["actor"], ctx.actor_url(&yui).await);
    // Signed with yui's key, and nothing in it names yui's account ID.
    let pem = ctx.get(&ctx.actor_path(&yui).await).await.body["publicKey"]["publicKeyPem"].as_str().unwrap().to_owned();
    assert!(received[0].signed_by(&pem));
    assert!(!String::from_utf8_lossy(&received[0].body).contains(&yui.id.to_string()));

    // An Accept by someone else, or of another follow, changes nothing.
    let forged = remote.accept("carol", &follow);
    ctx.send(remote.signed("carol", "/ap/inbox", &forged)).await;
    let other = remote.accept("bob", &json!({ "id": "https://elsewhere.example/follows/1" }));
    ctx.send(remote.signed("bob", "/ap/inbox", &other)).await;
    let listed = ctx.rpc("ListRemoteFollowing", Some(&yui), json!({})).await.unwrap();
    assert_eq!(listed["accounts"][0]["followState"], "REMOTE_FOLLOW_STATE_PENDING");

    assert_eq!(ctx.send(remote.signed("bob", "/ap/inbox", &remote.accept("bob", &follow))).await.status, 202);
    let listed = ctx.rpc("ListRemoteFollowing", Some(&yui), json!({})).await.unwrap();
    assert_eq!(listed["accounts"].as_array().unwrap().len(), 1);
    assert_eq!(listed["accounts"][0]["followState"], "REMOTE_FOLLOW_STATE_FOLLOWING");
    let settings = ctx.rpc("GetFederationSettings", Some(&yui), json!({})).await.unwrap();
    assert_eq!(settings["settings"]["remoteFollowingCount"], 1);
    assert_eq!(ctx.get(&format!("{}/following", ctx.actor_path(&yui).await)).await.body["totalItems"], 1);

    // Unfollowing tells bob's server.
    ctx.rpc("UnfollowRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("bob") })).await.unwrap();
    assert_eq!(ctx.deliver_all(&yui).await, ["undo_follow"]);
    let undo = remote.last_of("Undo");
    assert_eq!(undo["object"]["id"], follow["id"]);
    assert!(ctx.rpc("ListRemoteFollowing", Some(&yui), json!({})).await.unwrap()["accounts"].is_null());
}

#[tokio::test]
async fn only_accounts_that_federate_follow_out() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let address = json!({ "address": format!("@bob@{}", remote.host()) });
    let actor = json!({ "actorUrl": remote.actor("bob") });

    let plain = ctx.member("plain").await;
    assert_eq!(ctx.rpc("LookUpRemoteAccount", Some(&plain), address.clone()).await.unwrap_err(), "FEDERATION_OFF");
    assert_eq!(ctx.rpc("FollowRemoteAccount", Some(&plain), actor.clone()).await.unwrap_err(), "FEDERATION_OFF");
    assert_eq!(ctx.rpc("LookUpRemoteAccount", None, address.clone()).await.unwrap_err(), "SIGN_IN_REQUIRED");

    // A minor cannot turn federation on, so cannot follow out; one who turned 17 by an admin's fix stops.
    let teen = ctx.federating("teen").await;
    sqlx::query("UPDATE users SET birthdate = $2 WHERE id = $1")
        .bind(teen.id)
        .bind(chrono::Utc::now().date_naive() - chrono::Duration::days(17 * 365))
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    assert_eq!(ctx.rpc("LookUpRemoteAccount", Some(&teen), address.clone()).await.unwrap_err(), "FEDERATION_OFF");
    assert_eq!(ctx.rpc("FollowRemoteAccount", Some(&teen), actor.clone()).await.unwrap_err(), "FEDERATION_OFF");

    // Nobody hears of a follow by a suspended account that was queued before.
    let sus = ctx.federating("sus").await;
    ctx.rpc("FollowRemoteAccount", Some(&sus), actor.clone()).await.unwrap();
    sqlx::query("UPDATE users SET banned_at = now() WHERE id = $1")
        .bind(sus.id)
        .execute(&ctx.app.core.db)
        .await
        .unwrap();
    ctx.deliver_all(&sus).await;
    assert!(remote.received().is_empty());
}

#[tokio::test]
async fn posts_of_followed_accounts_reach_the_home_timeline_sanitised() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let other = ctx.federating("other").await;
    ctx.follow_accepted(&yui, &remote, "bob").await;

    let html = r#"<p>こんにちは<br>2行目 <a href="https://example.org/x" onclick="steal()">リンク</a> <a href="javascript:alert(1)">罠</a></p><script>alert(1)</script><style>p{}</style><p onmouseover="x()">二段落目<img src=x onerror=alert(2)></p>"#;
    let note = remote.note("bob", html);
    let create = remote.activity("bob", "Create", &note);
    assert_eq!(ctx.send(remote.signed("bob", "/ap/inbox", &create)).await.status, 202);
    // Again (delivered to two inboxes): still one post.
    let again = remote.activity("bob", "Create", &note);
    ctx.send(remote.signed("bob", &format!("{}/inbox", ctx.actor_path(&yui).await), &again)).await;

    let home = ctx.timeline(&yui).await;
    assert_eq!(home.len(), 1);
    let post = &home[0];
    assert_eq!(post["remote"]["address"], format!("@bob@{}", remote.host()));
    assert_eq!(post["remote"]["actorUrl"], remote.actor("bob"));
    assert_eq!(post["remote"]["url"], note["url"]);
    assert_eq!(post["author"]["handle"], format!("bob@{}", remote.host()));
    assert!(post["author"]["id"].is_null());
    assert_eq!(post["text"], "こんにちは\n2行目 リンク (example.org) 罠\n\n二段落目");
    let body = post["body"].to_string();
    assert!(body.contains("https://example.org/x"), "{body}");
    for gone in ["javascript", "script", "steal", "onerror", "onmouseover", "alert", "style"] {
        assert!(!body.contains(gone), "{gone} in {body}");
    }
    assert_eq!(post["createdAt"], "2026-11-28T10:00:00Z");
    // Only who follows bob sees it, and not among friends' notes.
    assert!(ctx.timeline(&other).await.is_empty());
    let home = ctx.notes("GetHomeTimeline", &yui, json!({})).await;
    assert!(home["entries"].is_null(), "{home}");

    // Edited.
    let edited = serde_json::json!({ "content": "<p>直した</p>", "updated": "2026-11-28T11:00:00Z" });
    let mut changed = note.clone();
    changed.as_object_mut().unwrap().extend(edited.as_object().unwrap().clone());
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Update", &changed))).await;
    let home = ctx.timeline(&yui).await;
    assert_eq!(home[0]["text"], "直した");
    assert!(home[0]["editedAt"].is_string());

    // Deleted (a Tombstone): gone.
    let tombstone = json!({ "id": note["id"], "type": "Tombstone" });
    assert_eq!(
        ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Delete", &tombstone))).await.status,
        202
    );
    assert!(ctx.timeline(&yui).await.is_empty());
    // A Delete of bob's post by someone else is not bob's to make.
    let kept = remote.note("bob", "<p>残る</p>");
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Create", &kept))).await;
    ctx.send(remote.signed("carol", "/ap/inbox", &remote.activity("carol", "Delete", &kept["id"]))).await;
    assert_eq!(ctx.timeline(&yui).await.len(), 1);
}

#[tokio::test]
async fn only_public_posts_of_followed_accounts_by_their_author_are_taken() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    ctx.follow_accepted(&yui, &remote, "bob").await;
    let ctx = &ctx;
    let send = |name: &'static str, activity: serde_json::Value| {
        let request = remote.signed(name, "/ap/inbox", &activity);
        async move { ctx.send(request).await.status }
    };

    // Not followed by anyone here.
    assert_eq!(send("carol", remote.activity("carol", "Create", &remote.note("carol", "<p>誰?</p>"))).await, 202);
    // Signed by bob, written by carol.
    let mut forged = remote.note("carol", "<p>なりすまし</p>");
    forged["id"] = json!(format!("{}/statuses/forged", remote.actor("bob")));
    assert_eq!(send("bob", remote.activity("bob", "Create", &forged)).await, 400);
    // Followers only, direct.
    let mut private = remote.note("bob", "<p>フォロワーだけ</p>");
    private["to"] = json!([format!("{}/followers", remote.actor("bob"))]);
    private["cc"] = json!([]);
    send("bob", remote.activity("bob", "Create", &private)).await;
    // A reply (a later step).
    let mut reply = remote.note("bob", "<p>返信</p>");
    reply["inReplyTo"] = json!("https://elsewhere.example/notes/1");
    send("bob", remote.activity("bob", "Create", &reply)).await;
    // An object on another host.
    let mut elsewhere = remote.note("bob", "<p>よそ</p>");
    elsewhere["id"] = json!("https://elsewhere.example/notes/2");
    assert_eq!(send("bob", remote.activity("bob", "Create", &elsewhere)).await, 400);
    // An Update of a post never taken.
    send("bob", remote.activity("bob", "Update", &remote.note("bob", "<p>知らない</p>"))).await;
    assert!(ctx.timeline(&yui).await.is_empty());

    // Unlisted (cc public) is public; a content warning comes along, a picture is shown.
    let mut unlisted = remote.note("bob", "<p>見てね</p>");
    unlisted["to"] = json!([format!("{}/followers", remote.actor("bob"))]);
    unlisted["cc"] = json!(["https://www.w3.org/ns/activitystreams#Public"]);
    unlisted["summary"] = json!("ネタバレ");
    unlisted["attachment"] =
        json!([{ "type": "Document", "mediaType": "image/png", "url": "https://elsewhere.example/a.png" }]);
    send("bob", remote.activity("bob", "Create", &unlisted)).await;
    let home = ctx.timeline(&yui).await;
    assert_eq!(home.len(), 1);
    assert_eq!(home[0]["contentWarning"], true);
    assert_eq!(home[0]["contentWarningText"], "ネタバレ");
    assert_eq!(home[0]["remote"]["images"].as_array().unwrap().len(), 1);
    assert!(home[0]["remote"]["hasMedia"].is_null(), "nothing left only its server shows");
    assert!(home[0]["attachments"].is_null());

    // Unfollowed: its posts leave the timeline and new ones are not taken.
    ctx.rpc("UnfollowRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("bob") })).await.unwrap();
    assert!(ctx.timeline(&yui).await.is_empty());
    send("bob", remote.activity("bob", "Create", &remote.note("bob", "<p>後で</p>"))).await;
    ctx.follow_accepted(&yui, &remote, "bob").await;
    assert!(ctx.timeline(&yui).await.is_empty());
}

#[tokio::test]
async fn a_rejected_follow_ends() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    ctx.follow_accepted(&yui, &remote, "bob").await;
    let follow = remote.last_of("Follow");
    let reject = json!({ "id": format!("{}/rejects/1", remote.actor("bob")), "type": "Reject", "actor": remote.actor("bob"), "object": follow });
    assert_eq!(ctx.send(remote.signed("bob", "/ap/inbox", &reject)).await.status, 202);
    assert!(ctx.rpc("ListRemoteFollowing", Some(&yui), json!({})).await.unwrap()["accounts"].is_null());
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Create", &remote.note("bob", "<p>x</p>"))))
        .await;
    assert!(ctx.timeline(&yui).await.is_empty());
}

#[tokio::test]
async fn blocks_hold_both_ways() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let actor_url = ctx.actor_url(&yui).await;

    // yui blocks bob, who follows yui and whom yui follows: both follows end, bob's server is told.
    ctx.follow_accepted(&yui, &remote, "bob").await;
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.follow("bob", &actor_url))).await;
    assert_eq!(ctx.follower_count(&yui).await, 1);
    ctx.deliver_all(&yui).await;
    ctx.rpc("BlockRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("bob") })).await.unwrap();
    let mut kinds = ctx.deliver_all(&yui).await;
    kinds.sort();
    assert_eq!(kinds, ["reject", "undo_follow"]);
    assert_eq!(ctx.follower_count(&yui).await, 0);
    let found = ctx.rpc("LookUpRemoteAccount", Some(&yui), json!({ "address": remote.actor("bob") })).await.unwrap();
    assert_eq!(found["account"]["blocked"], true);
    // From then on: no follow either way, no posts.
    assert_eq!(
        ctx.rpc("FollowRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("bob") })).await.unwrap_err(),
        "REMOTE_ACCOUNT_BLOCKED"
    );
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.follow("bob", &actor_url))).await;
    assert_eq!(ctx.follower_count(&yui).await, 0);
    assert_eq!(ctx.deliver_all(&yui).await, ["reject"]);
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Create", &remote.note("bob", "<p>x</p>"))))
        .await;
    assert!(ctx.timeline(&yui).await.is_empty());
    // Lifted.
    ctx.rpc("UnblockRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("bob") })).await.unwrap();
    ctx.follow_accepted(&yui, &remote, "bob").await;

    // carol blocks yui: yui's follow of carol and carol's of yui end, and yui cannot follow again.
    ctx.follow_accepted(&yui, &remote, "carol").await;
    ctx.send(remote.signed("carol", "/ap/inbox", &remote.follow("carol", &actor_url))).await;
    ctx.deliver_all(&yui).await;
    let block = remote.activity("carol", "Block", &json!(actor_url));
    assert_eq!(ctx.send(remote.signed("carol", "/ap/inbox", &block)).await.status, 202);
    let following = ctx.rpc("ListRemoteFollowing", Some(&yui), json!({})).await.unwrap();
    assert_eq!(following["accounts"].as_array().unwrap().len(), 1, "only bob");
    assert_eq!(ctx.follower_count(&yui).await, 0);
    assert_eq!(
        ctx.rpc("FollowRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("carol") })).await.unwrap_err(),
        "REMOTE_ACCOUNT_BLOCKED"
    );
    ctx.send(remote.signed("carol", "/ap/inbox", &remote.follow("carol", &actor_url))).await;
    assert_eq!(ctx.follower_count(&yui).await, 0);
    // carol lifts it.
    let undo = remote.activity("carol", "Undo", &block);
    ctx.send(remote.signed("carol", "/ap/inbox", &undo)).await;
    ctx.rpc("FollowRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor("carol") })).await.unwrap();
}

#[tokio::test]
async fn follows_are_limited_per_account_even_at_once() {
    let ctx = start_with(FederationConfig { max_following: 3, ..config() }).await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let names: Vec<String> = (0..8).map(|i| format!("p{i}")).collect();
    // Known first, so the follows race on the limit alone.
    for name in &names {
        ctx.rpc("LookUpRemoteAccount", Some(&yui), json!({ "address": remote.actor(name) })).await.unwrap();
    }
    let results = futures::future::join_all(
        names.iter().map(|name| ctx.rpc("FollowRemoteAccount", Some(&yui), json!({ "actorUrl": remote.actor(name) }))),
    )
    .await;
    assert_eq!(results.iter().filter(|result| result.is_ok()).count(), 3);
    assert!(
        results.iter().filter_map(|result| result.as_ref().err()).all(|reason| reason == "FOLLOWING_LIMIT_REACHED"),
        "{results:?}"
    );
    let settings = ctx.rpc("GetFederationSettings", Some(&yui), json!({})).await.unwrap();
    assert_eq!(settings["settings"]["remoteFollowingCount"], 3);
}

#[tokio::test]
async fn leaving_or_losing_the_account_ends_the_follows() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    ctx.follow_accepted(&yui, &remote, "bob").await;
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Create", &remote.note("bob", "<p>x</p>"))))
        .await;
    assert_eq!(ctx.timeline(&yui).await.len(), 1);

    // bob's account is deleted on its server: its posts go.
    let gone = remote.activity("bob", "Delete", &json!(remote.actor("bob")));
    assert_eq!(ctx.send(remote.signed("bob", "/ap/inbox", &gone)).await.status, 202);
    assert!(ctx.timeline(&yui).await.is_empty());
    assert!(ctx.rpc("ListRemoteFollowing", Some(&yui), json!({})).await.unwrap()["accounts"].is_null());

    // yui turns federation off: every follow is undone.
    ctx.follow_accepted(&yui, &remote, "carol").await;
    ctx.rpc("UpdateFederationSettings", Some(&yui), json!({ "enabled": false })).await.unwrap();
    let mut kinds = ctx.deliver_all(&yui).await;
    kinds.sort();
    assert_eq!(kinds, ["undo_follow"], "carol is told; nobody followed yui");
    assert!(ctx.timeline(&yui).await.is_empty());
}

/// Sends `count` posts of `name` to the shared inbox; how many the reader's timeline then holds.
async fn flood(ctx: &Ctx, remote: &Remote, name: &str, count: usize) -> usize {
    for i in 0..count {
        let post = remote.activity(name, "Create", &remote.note(name, &format!("<p>{i}</p>")));
        let answer = ctx.send(remote.signed(name, "/ap/inbox", &post)).await;
        // Dropped posts are acknowledged too, so their server does not send them again.
        assert_eq!(answer.status, 202);
    }
    ctx.timeline_len().await
}

#[tokio::test]
async fn one_account_elsewhere_cannot_flood_the_timeline() {
    // Per minute.
    let ctx = start_with(FederationConfig { posts_per_actor_per_minute: 3, ..config() }).await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    // Names of this run only: the counts live in the shared cache for a day.
    let loud = format!("loud{}", uuid::Uuid::now_v7().simple());
    let quiet = format!("quiet{}", uuid::Uuid::now_v7().simple());
    ctx.follow_accepted(&yui, &remote, &loud).await;
    ctx.follow_accepted(&yui, &remote, &quiet).await;
    ctx.set_reader(&yui);
    let first = remote.note(&loud, "<p>first</p>");
    ctx.send(remote.signed(&loud, "/ap/inbox", &remote.activity(&loud, "Create", &first))).await;
    assert_eq!(flood(&ctx, &remote, &loud, 4).await, 3);
    // An edit counts too.
    let mut edited = first.clone();
    edited["content"] = json!("<p>edited</p>");
    ctx.send(remote.signed(&loud, "/ap/inbox", &remote.activity(&loud, "Update", &edited))).await;
    assert!(!ctx.timeline(&yui).await.iter().any(|note| note["text"] == "edited"));
    // Another account of the same server still gets through.
    assert_eq!(flood(&ctx, &remote, &quiet, 1).await, 4);
    // A deletion is never capped.
    let tombstone = json!({ "id": first["id"], "type": "Tombstone" });
    ctx.send(remote.signed(&loud, "/ap/inbox", &remote.activity(&loud, "Delete", &tombstone))).await;
    assert_eq!(ctx.timeline_len().await, 3);

    // Per day.
    let ctx = start_with(FederationConfig { posts_per_actor_per_day: 2, ..config() }).await;
    let yui = ctx.federating("yui").await;
    let daily = format!("daily{}", uuid::Uuid::now_v7().simple());
    ctx.follow_accepted(&yui, &remote, &daily).await;
    ctx.set_reader(&yui);
    assert_eq!(flood(&ctx, &remote, &daily, 4).await, 2);
}

#[tokio::test]
async fn only_stored_posts_count_towards_the_cap() {
    let ctx = start_with(FederationConfig { posts_per_actor_per_minute: 3, ..config() }).await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    let name = format!("busy{}", uuid::Uuid::now_v7().simple());
    ctx.follow_accepted(&yui, &remote, &name).await;
    ctx.set_reader(&yui);
    let personal = format!("{}/inbox", ctx.actor_path(&yui).await);
    // One post delivered four times (to the shared and the personal inbox), and edits of posts never taken.
    let once = remote.note(&name, "<p>once</p>");
    for inbox in ["/ap/inbox", personal.as_str(), personal.as_str(), "/ap/inbox"] {
        ctx.send(remote.signed(&name, inbox, &remote.activity(&name, "Create", &once))).await;
    }
    for _ in 0..4 {
        let unknown = remote.note(&name, "<p>never taken</p>");
        ctx.send(remote.signed(&name, "/ap/inbox", &remote.activity(&name, "Update", &unknown))).await;
    }
    // Two more posts still fit; the fourth does not.
    assert_eq!(flood(&ctx, &remote, &name, 3).await, 3);
}

#[tokio::test]
async fn another_account_cannot_take_a_post_id_first() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    ctx.follow_accepted(&yui, &remote, "bob").await;
    ctx.follow_accepted(&yui, &remote, "carol").await;
    // carol posts first, under the ID bob's next post will have (same server).
    let real = remote.note("bob", "<p>本物</p>");
    let mut squat = remote.note("carol", "<p>先取り</p>");
    squat["id"] = real["id"].clone();
    ctx.send(remote.signed("carol", "/ap/inbox", &remote.activity("carol", "Create", &squat))).await;
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Create", &real))).await;
    let texts = |notes: Vec<serde_json::Value>| {
        notes
            .iter()
            .map(|note| {
                (note["remote"]["actorUrl"].as_str().unwrap().to_owned(), note["text"].as_str().unwrap().to_owned())
            })
            .collect::<Vec<_>>()
    };
    let shown = texts(ctx.timeline(&yui).await);
    assert!(shown.contains(&(remote.actor("bob"), "本物".to_owned())), "{shown:?}");
    assert!(shown.contains(&(remote.actor("carol"), "先取り".to_owned())), "{shown:?}");
    // bob's Delete takes bob's post, not carol's.
    let tombstone = json!({ "id": real["id"], "type": "Tombstone" });
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Delete", &tombstone))).await;
    assert_eq!(texts(ctx.timeline(&yui).await), [(remote.actor("carol"), "先取り".to_owned())]);
}

#[tokio::test]
async fn links_lead_where_they_say() {
    let ctx = start().await;
    let remote = Remote::start().await;
    let yui = ctx.federating("yui").await;
    ctx.follow_accepted(&yui, &remote, "bob").await;
    // The original "elsewhere" is not believed: its own ID is the original.
    let mut note = remote.note("bob", r#"<p><a href="https://evil.example/login">ここ</a></p>"#);
    note["url"] = json!("https://evil.example/fake-original");
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Create", &note))).await;
    let post = &ctx.timeline(&yui).await[0];
    assert_eq!(post["remote"]["url"], note["id"]);
    assert_eq!(post["text"], "ここ (evil.example)");
    // An original on the author's server is kept.
    let mut fine = remote.note("bob", "<p>ok</p>");
    let original = format!("http://{}/@bob/2", remote.host());
    fine["url"] = json!(original);
    ctx.send(remote.signed("bob", "/ap/inbox", &remote.activity("bob", "Create", &fine))).await;
    assert_eq!(ctx.timeline(&yui).await[0]["remote"]["url"], original);
}
