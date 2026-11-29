//! Accounts under 18: the defaults they start with, the limits while they are
//! minors, and accounts that give their birthdate after sign-up.
use chrono::{Months, NaiveDate, Utc};
use tokuly_identity::{
    age::{date_in, start_of_day},
    maintenance::BirthdateGiven,
};
use tokuly_proto::{common::Visibility, identity::*};
use tokuly_testkit::{RpcError, TestApp, TestUser};

const MIGRATIONS: &[&str] = &["0001", "0100", "0400"];

async fn app() -> TestApp {
    TestApp::start(MIGRATIONS, |_core, identity, router| identity.register(router)).await
}

fn unique(prefix: &str) -> String {
    format!("{prefix}{}", tokuly_core::ids::random_base62(8).to_ascii_lowercase())
}

/// The birthdate of someone who turns `years` today.
fn born(years: u32) -> NaiveDate {
    Utc::now().date_naive().checked_sub_months(Months::new(12 * years)).unwrap()
}

async fn sign_up(app: &TestApp, birthdate: NaiveDate) -> TestUser {
    let tag = unique("age");
    let request = SignUpRequest {
        email: format!("{tag}@example.com"),
        password: "correct horse battery".into(),
        handle: tag,
        display_name: "テスト".into(),
        birthdate: birthdate.to_string(),
        accept_terms: true,
        ..Default::default()
    };
    let auth: AuthResponse = app.call("tokuly.identity.v1.AuthService/SignUp", None, &request).await.unwrap();
    let id = auth.me.as_option().unwrap().user.as_option().unwrap().id.parse().unwrap();
    app.sign_in(id).await
}

/// A user made before sign-up asked for a birthdate.
async fn without_birthdate(app: &TestApp) -> TestUser {
    let user = app.user("old").await;
    sqlx::query("UPDATE users SET birthdate = NULL WHERE id = $1").bind(user.id).execute(&app.core.db).await.unwrap();
    user
}

async fn privacy(app: &TestApp, user: &TestUser) -> PrivacySettings {
    let response: GetSettingsResponse = app
        .call("tokuly.identity.v1.AccountService/GetSettings", Some(user), &GetSettingsRequest::default())
        .await
        .unwrap();
    response.settings.into_option().unwrap().privacy.into_option().unwrap()
}

async fn me(app: &TestApp, user: &TestUser) -> Me {
    let response: GetMeResponse =
        app.call("tokuly.identity.v1.AccountService/GetMe", Some(user), &GetMeRequest::default()).await.unwrap();
    response.me.into_option().unwrap()
}

async fn update_privacy(app: &TestApp, user: &TestUser, privacy: PrivacySettings) -> Result<PrivacySettings, RpcError> {
    let request = UpdateSettingsRequest { privacy: privacy.into(), ..Default::default() };
    let response: UpdateSettingsResponse =
        app.call("tokuly.identity.v1.AccountService/UpdateSettings", Some(user), &request).await?;
    Ok(response.settings.into_option().unwrap().privacy.into_option().unwrap())
}

async fn set_birthdate(app: &TestApp, user: &TestUser, birthdate: &str) -> Result<SetBirthdateResponse, RpcError> {
    let request = SetBirthdateRequest { birthdate: birthdate.into(), ..Default::default() };
    app.call("tokuly.identity.v1.AccountService/SetBirthdate", Some(user), &request).await
}

const FOF: Audience = Audience::AUDIENCE_FRIENDS_OF_FRIENDS;

#[tokio::test]
async fn an_account_signed_up_under_18_starts_with_the_defaults_for_minors() {
    let app = app().await;
    for years in [13, 15, 17] {
        let teen = sign_up(&app, born(years)).await;
        let p = privacy(&app, &teen).await;
        assert_eq!(p.discoverable_to, FOF, "{years}: found by friends of friends only, no address books");
        assert_eq!(p.friend_requests_from, FOF, "{years}");
        assert_eq!(p.default_note_visibility, Visibility::VISIBILITY_FOLLOWERS, "{years}");
        assert!(!p.nearby_discoverable, "{years}: off until they turn it on");
        assert!(p.share_battery && p.record_history, "{years}: the other defaults stay");
        assert!(me(&app, &teen).await.minor);
        let created = app.events_by("identity.user.created", teen.id).await;
        assert_eq!(created[0].data["minor"], true);
    }
    for years in [18, 30] {
        let adult = sign_up(&app, born(years)).await;
        let p = privacy(&app, &adult).await;
        assert_eq!(p.discoverable_to, Audience::AUDIENCE_EVERYONE, "{years}");
        assert_eq!(p.friend_requests_from, Audience::AUDIENCE_EVERYONE, "{years}");
        assert_eq!(p.default_note_visibility, Visibility::VISIBILITY_PUBLIC, "{years}");
        assert!(p.nearby_discoverable, "{years}");
        assert!(!me(&app, &adult).await.minor);
        assert_eq!(app.events_by("identity.user.created", adult.id).await[0].data["minor"], false);
    }
}

#[tokio::test]
async fn the_defaults_stay_when_a_minor_comes_of_age() {
    let app = app().await;
    let teen = sign_up(&app, born(17)).await;
    sqlx::query("UPDATE users SET birthdate = $2 WHERE id = $1")
        .bind(teen.id)
        .bind(born(19))
        .execute(&app.core.db)
        .await
        .unwrap();
    let p = privacy(&app, &teen).await;
    assert!(!me(&app, &teen).await.minor);
    assert_eq!((p.discoverable_to, p.default_note_visibility), (FOF.into(), Visibility::VISIBILITY_FOLLOWERS.into()));
    // ...and now they may open them up.
    let opened =
        update_privacy(&app, &teen, PrivacySettings { discoverable_to: Audience::AUDIENCE_EVERYONE.into(), ..p })
            .await
            .unwrap();
    assert_eq!(opened.discoverable_to, Audience::AUDIENCE_EVERYONE);
}

#[tokio::test]
async fn a_minor_changes_the_defaults_but_reaches_friends_of_friends_at_most() {
    let app = app().await;
    let teen = sign_up(&app, born(15)).await;
    let p = privacy(&app, &teen).await;

    let narrower = PrivacySettings {
        discoverable_to: Audience::AUDIENCE_NOBODY.into(),
        friend_requests_from: Audience::AUDIENCE_FRIENDS.into(),
        default_note_visibility: Visibility::VISIBILITY_PUBLIC.into(),
        nearby_discoverable: true,
        ..p.clone()
    };
    let saved = update_privacy(&app, &teen, narrower).await.unwrap();
    assert_eq!(saved.discoverable_to, Audience::AUDIENCE_NOBODY);
    assert_eq!(saved.default_note_visibility, Visibility::VISIBILITY_PUBLIC, "the note default is theirs to change");
    assert!(saved.nearby_discoverable);

    for wider in [
        PrivacySettings { discoverable_to: Audience::AUDIENCE_EVERYONE.into(), ..p.clone() },
        PrivacySettings { friend_requests_from: Audience::AUDIENCE_EVERYONE.into(), ..p.clone() },
    ] {
        let err = update_privacy(&app, &teen, wider).await.unwrap_err();
        assert_eq!((err.code.as_str(), err.reason.as_str()), ("invalid_argument", "SETTING_RESTRICTED"));
    }
    assert_eq!(privacy(&app, &teen).await.discoverable_to, Audience::AUDIENCE_NOBODY, "nothing changed");
}

#[tokio::test]
async fn what_a_minor_stored_before_the_limits_reads_within_them() {
    let app = app().await;
    let teen = app.user("teen").await;
    // Signed up before the defaults for minors: the defaults for everyone.
    store_privacy_from_before(&app, &teen, |_| {}).await;
    sqlx::query("UPDATE users SET birthdate = $2 WHERE id = $1")
        .bind(teen.id)
        .bind(born(16))
        .execute(&app.core.db)
        .await
        .unwrap();
    let p = privacy(&app, &teen).await;
    assert_eq!((p.discoverable_to, p.friend_requests_from), (FOF.into(), FOF.into()));
    let read = tokuly_identity::settings::privacy_of(&app.core, teen.id).await.unwrap();
    assert_eq!((read.discoverable_to, read.friend_requests_from), (FOF.into(), FOF.into()), "for every domain");
    assert!(!tokuly_identity::settings::findable_by_anyone(&read));
    // The screen sends back what it was shown; that is within the limits.
    assert!(update_privacy(&app, &teen, p).await.is_ok());
}

/// Stores settings as they were saved before `discoverable_to` (with the
/// switch `discoverable` on), changed by `edit`.
async fn store_privacy_from_before(app: &TestApp, user: &TestUser, edit: impl FnOnce(&mut PrivacySettings)) {
    let mut p = tokuly_identity::settings::default_privacy();
    edit(&mut p);
    let mut json = serde_json::to_value(&p).unwrap();
    let fields = json.as_object_mut().unwrap();
    fields.remove("discoverableTo");
    fields.insert("discoverable".into(), true.into());
    sqlx::query("UPDATE users SET privacy = $2 WHERE id = $1")
        .bind(user.id)
        .bind(json)
        .execute(&app.core.db)
        .await
        .unwrap();
}

#[tokio::test]
async fn the_note_default_takes_followers() {
    let app = app().await;
    let adult = app.user("adult").await;
    let p = privacy(&app, &adult).await;
    let saved = update_privacy(
        &app,
        &adult,
        PrivacySettings { default_note_visibility: Visibility::VISIBILITY_FOLLOWERS.into(), ..p },
    )
    .await
    .unwrap();
    assert_eq!(saved.default_note_visibility, Visibility::VISIBILITY_FOLLOWERS);
}

#[tokio::test]
async fn a_client_that_does_not_know_discoverable_to_keeps_it() {
    let app = app().await;
    let user = app.user("old_client").await;
    let p = privacy(&app, &user).await;
    update_privacy(&app, &user, PrivacySettings { discoverable_to: Audience::AUDIENCE_NOBODY.into(), ..p.clone() })
        .await
        .unwrap();
    let saved = update_privacy(
        &app,
        &user,
        PrivacySettings { discoverable_to: Audience::AUDIENCE_UNSPECIFIED.into(), share_battery: false, ..p },
    )
    .await
    .unwrap();
    assert_eq!(saved.discoverable_to, Audience::AUDIENCE_NOBODY);
    assert!(!saved.share_battery);
}

#[tokio::test]
async fn an_account_without_a_birthdate_counts_as_a_minor_until_it_gives_one() {
    let app = app().await;
    let old = without_birthdate(&app).await;
    let before = me(&app, &old).await;
    assert!(before.birthdate.is_empty() && before.minor, "the client asks, and the limits apply meanwhile");
    let p = privacy(&app, &old).await;
    assert_eq!((p.discoverable_to, p.friend_requests_from), (FOF.into(), FOF.into()));
    assert_eq!(
        p.default_note_visibility,
        Visibility::VISIBILITY_PUBLIC,
        "defaults are decided when the birthdate is given"
    );
    assert!(tokuly_identity::age::is_minor(&app.core, old.id).await.unwrap());
}

#[tokio::test]
async fn a_minor_giving_the_birthdate_gets_the_defaults_for_minors_then() {
    let app = app().await;
    let old = without_birthdate(&app).await;
    // Settings chosen while the account had the defaults for adults.
    let mut chosen = privacy(&app, &old).await;
    chosen.share_battery = false;
    chosen.discoverable_to = FOF.into();
    chosen.birthday_visible_to = Audience::AUDIENCE_EVERYONE.into();
    chosen.birthday_show_year = true;
    update_privacy(&app, &old, chosen).await.unwrap();

    let birthdate = born(14);
    let response = set_birthdate(&app, &old, &birthdate.to_string()).await.unwrap();
    let me = response.me.as_option().unwrap();
    assert_eq!(me.birthdate, birthdate.to_string());
    assert!(me.minor);
    let p = response.settings.as_option().unwrap().privacy.as_option().unwrap().clone();
    assert_eq!((p.discoverable_to, p.friend_requests_from), (FOF.into(), FOF.into()));
    assert_eq!(p.default_note_visibility, Visibility::VISIBILITY_FOLLOWERS);
    assert!(!p.nearby_discoverable);
    assert!(!p.birthday_show_year, "the year of a minor is not shown to everyone");
    assert!(!p.share_battery, "their own choices stay");
    assert_eq!(privacy(&app, &old).await, p, "stored");

    let given = app.events_by("identity.user.birthdate_given", old.id).await;
    assert_eq!(given.len(), 1);
    let given: BirthdateGiven = given[0].data().unwrap();
    assert!(given.minor && given.user_id == old.id);
    assert_eq!(
        app.events_by("identity.user.privacy_changed", old.id).await.len(),
        2,
        "the change above, then the defaults"
    );

    let again = set_birthdate(&app, &old, "2000-01-01").await.unwrap_err();
    assert_eq!((again.code.as_str(), again.reason.as_str()), ("failed_precondition", "BIRTHDATE_ALREADY_SET"));
    assert_eq!(me_birthdate(&app, &old).await, birthdate.to_string(), "it cannot be changed");
}

/// The defaults for minors only narrow: what the account already keeps
/// tighter than them stays.
#[tokio::test]
async fn a_minor_giving_the_birthdate_keeps_what_was_narrower_than_the_defaults() {
    let app = app().await;
    let old = without_birthdate(&app).await;
    let mut chosen = privacy(&app, &old).await;
    chosen.discoverable_to = Audience::AUDIENCE_NOBODY.into();
    chosen.friend_requests_from = Audience::AUDIENCE_NOBODY.into();
    chosen.default_note_visibility = Visibility::VISIBILITY_FRIENDS.into();
    update_privacy(&app, &old, chosen).await.unwrap();

    let response = set_birthdate(&app, &old, &born(14).to_string()).await.unwrap();
    let p = response.settings.as_option().unwrap().privacy.as_option().unwrap().clone();
    assert_eq!(p.discoverable_to, Audience::AUDIENCE_NOBODY, "found by nobody stays");
    assert_eq!(p.friend_requests_from, Audience::AUDIENCE_NOBODY, "requests from nobody stay");
    assert_eq!(p.default_note_visibility, Visibility::VISIBILITY_FRIENDS, "notes for friends stay");
    assert!(!p.nearby_discoverable);
}

async fn me_birthdate(app: &TestApp, user: &TestUser) -> String {
    me(app, user).await.birthdate
}

#[tokio::test]
async fn an_adult_giving_the_birthdate_keeps_the_settings() {
    let app = app().await;
    let old = without_birthdate(&app).await;
    store_privacy_from_before(&app, &old, |p| p.share_battery = false).await;

    let response = set_birthdate(&app, &old, &born(25).to_string()).await.unwrap();
    assert!(!response.me.as_option().unwrap().minor);
    let p = response.settings.as_option().unwrap().privacy.as_option().unwrap().clone();
    assert_eq!(
        (p.discoverable_to, p.friend_requests_from),
        (Audience::AUDIENCE_EVERYONE.into(), Audience::AUDIENCE_EVERYONE.into()),
        "the limits are lifted"
    );
    assert!(!p.share_battery);
    let given: BirthdateGiven = app.events_by("identity.user.birthdate_given", old.id).await[0].data().unwrap();
    assert!(!given.minor);
    assert_eq!(
        app.events_by("identity.user.privacy_changed", old.id).await.len(),
        1,
        "what applies changed (the limits are lifted): search and the others read the settings again"
    );
}

#[tokio::test]
async fn set_birthdate_validates_the_answer() {
    let app = app().await;
    let old = without_birthdate(&app).await;
    for (birthdate, reason) in [("soon", "BIRTHDATE_INVALID"), ("2999-01-01", "BIRTHDATE_INVALID")] {
        assert_eq!(set_birthdate(&app, &old, birthdate).await.unwrap_err().reason, reason, "{birthdate}");
    }
    assert!(me_birthdate(&app, &old).await.is_empty());
    assert!(app.events_by("identity.user.birthdate_given", old.id).await.is_empty());
    // A signed-up account has one already.
    let adult = app.user("adult").await;
    assert_eq!(set_birthdate(&app, &adult, "2001-01-01").await.unwrap_err().reason, "BIRTHDATE_ALREADY_SET");
    let anonymous = app
        .call::<_, SetBirthdateResponse>(
            "tokuly.identity.v1.AccountService/SetBirthdate",
            None,
            &SetBirthdateRequest::default(),
        )
        .await
        .unwrap_err();
    assert_eq!(anonymous.code, "unauthenticated");
}

/// An answer under the minimum age is kept: the account is too young. It
/// signs in to read why and to delete itself, and does nothing else until
/// that birthday.
#[tokio::test]
async fn an_answer_under_the_minimum_age_makes_the_account_too_young() {
    let app = app().await;
    let child = without_birthdate(&app).await;
    let (elsewhere, bystander) = (app.sign_in(child.id).await, sign_up(&app, born(30)).await);
    let response = set_birthdate(&app, &child, &born(12).to_string()).await.unwrap();
    let answered = response.me.as_option().unwrap();
    assert!(answered.too_young && answered.minor);
    assert_eq!(answered.birthdate, born(12).to_string());
    let given: BirthdateGiven = app.events_by("identity.user.birthdate_given", child.id).await[0].data().unwrap();
    assert!(given.minor, "the defaults for minors, as for any minor");

    // The token the answer was given with is no way around it, nor is
    // another device's: they reach what a too-young account may, at once.
    for held in [&child, &elsewhere] {
        assert!(me(&app, held).await.too_young);
        let refused = app
            .call::<_, GetSettingsResponse>(
                "tokuly.identity.v1.AccountService/GetSettings",
                Some(held),
                &GetSettingsRequest::default(),
            )
            .await
            .unwrap_err();
        assert_eq!(refused.reason, "ACCOUNT_TOO_YOUNG");
    }
    assert!(privacy(&app, &bystander).await.nearby_discoverable, "nobody else is held");

    // The next token (a refresh, or signing in again) is a too-young one.
    let child = app.sign_in(child.id).await;
    assert!(me(&app, &child).await.too_young);
    let refused = app
        .call::<_, GetSettingsResponse>(
            "tokuly.identity.v1.AccountService/GetSettings",
            Some(&child),
            &GetSettingsRequest::default(),
        )
        .await
        .unwrap_err();
    assert_eq!((refused.code.as_str(), refused.reason.as_str()), ("permission_denied", "ACCOUNT_TOO_YOUNG"));
    let again = set_birthdate(&app, &child, "2000-01-01").await.unwrap_err();
    assert_eq!(again.reason, "ACCOUNT_TOO_YOUNG", "no second answer");
    let deletion: RequestAccountDeletionResponse = app
        .call(
            "tokuly.identity.v1.AccountService/RequestAccountDeletion",
            Some(&child),
            &RequestAccountDeletionRequest { current_password: "correct horse battery".into(), ..Default::default() },
        )
        .await
        .unwrap();
    assert!(deletion.deletion_scheduled_at.as_option().is_some());
}

/// On the 13th birthday the account is let in: the next token is a normal one.
#[tokio::test]
async fn a_too_young_account_is_let_in_on_its_birthday() {
    let app = app().await;
    let child = sign_up(&app, born(15)).await;
    let set_born = |years: u32| {
        sqlx::query("UPDATE users SET birthdate = $2 WHERE id = $1")
            .bind(child.id)
            .bind(born(years))
            .execute(&app.core.db)
    };
    set_born(12).await.unwrap();
    let young = app.sign_in(child.id).await;
    let held = me(&app, &young).await;
    assert!(held.too_young);
    let until = held.too_young_until.as_option().expect("the client is told when to look again");
    let birthday = born(12).checked_add_months(Months::new(12 * 13)).unwrap();
    let tokyo_midnight = birthday.and_hms_opt(0, 0, 0).unwrap().and_utc() - chrono::Duration::hours(9);
    assert_eq!(until.seconds, tokyo_midnight.timestamp(), "the 13th birthday, where the account is");

    set_born(13).await.unwrap();
    assert!(!me(&app, &young).await.too_young, "by the date, whatever the token");
    let teen = app.sign_in(child.id).await;
    let let_in = me(&app, &teen).await;
    assert!(!let_in.too_young && let_in.too_young_until.as_option().is_none());
    assert_eq!(privacy(&app, &teen).await.discoverable_to, FOF);
}

/// The birthday begins at midnight where the account is, not in UTC.
#[tokio::test]
async fn the_birthday_is_the_one_in_the_account_s_time_zone() {
    let app = app().await;
    let child = sign_up(&app, born(15)).await;
    let now = Utc::now();
    let utc_today = now.date_naive();
    // Somewhere it is already tomorrow or still yesterday, whatever the hour.
    let (zone, there) = ["Pacific/Kiritimati", "Pacific/Pago_Pago"]
        .into_iter()
        .map(|zone| (zone, date_in(zone, now)))
        .find(|&(zone, there)| there != utc_today && date_in(zone, now + chrono::Duration::minutes(10)) == there)
        .unwrap();
    // The 13th birthday is today in the later of the two: there it has begun,
    // in the other it has not.
    let birthday = there.max(utc_today);
    let birthdate = birthday.checked_sub_months(Months::new(12 * 13)).unwrap();
    let place = |time_zone: &'static str| {
        sqlx::query("UPDATE users SET birthdate = $2, time_zone = $3 WHERE id = $1")
            .bind(child.id)
            .bind(birthdate)
            .bind(time_zone)
            .execute(&app.core.db)
    };
    for time_zone in [zone, "UTC"] {
        place(time_zone).await.unwrap();
        let today = date_in(time_zone, now);
        let held = me(&app, &child).await;
        assert_eq!(held.too_young, today < birthday, "{time_zone}");
        if held.too_young {
            let until = held.too_young_until.as_option().unwrap();
            assert_eq!(until.seconds, start_of_day(birthday, time_zone).timestamp(), "{time_zone}");
        }
    }
}

/// The answer is the same at sign-up: there is no account yet to keep.
#[tokio::test]
async fn sign_up_under_the_minimum_age_stores_nothing() {
    let app = app().await;
    let tag = unique("child");
    let request = SignUpRequest {
        email: format!("{tag}@example.com"),
        password: "correct horse battery".into(),
        handle: tag,
        display_name: "テスト".into(),
        birthdate: born(12).to_string(),
        accept_terms: true,
        ..Default::default()
    };
    let err = app.call::<_, AuthResponse>("tokuly.identity.v1.AuthService/SignUp", None, &request).await.unwrap_err();
    assert_eq!((err.code.as_str(), err.reason.as_str()), ("permission_denied", "AGE_RESTRICTED"));
}

/// Strangers meet within their age group; an account without a birthdate is
/// in neither.
#[tokio::test]
async fn an_account_without_a_birthdate_is_in_no_age_group() {
    use tokuly_identity::age::{AgeGroup, age_groups_among};
    let app = app().await;
    let teen = sign_up(&app, born(15)).await;
    let adult = sign_up(&app, born(30)).await;
    let old = without_birthdate(&app).await;
    let mut tx = app.core.db.begin().await.unwrap();
    let bot = tokuly_identity::bots::create_bot_account(&mut tx, teen.id, &unique("bot"), "ボット", "").await.unwrap();
    tx.commit().await.unwrap();
    let groups = age_groups_among(&app.core, &[teen.id, adult.id, old.id, bot]).await.unwrap();
    assert_eq!(
        groups,
        [(teen.id, AgeGroup::Minors), (adult.id, AgeGroup::Adults), (bot, AgeGroup::Minors)].into_iter().collect()
    );
    assert!(tokuly_identity::age::is_minor(&app.core, old.id).await.unwrap(), "while the limits still apply");
}

#[tokio::test]
async fn two_answers_at_once_store_one_birthdate() {
    let app = app().await;
    let old = without_birthdate(&app).await;
    let (minor, adult) = (born(15).to_string(), born(30).to_string());
    let (a, b) = tokio::join!(set_birthdate(&app, &old, &minor), set_birthdate(&app, &old, &adult));
    assert_eq!([a.is_ok(), b.is_ok()].iter().filter(|ok| **ok).count(), 1, "{:?} {:?}", a.err(), b.err());
    assert_eq!(app.events_by("identity.user.birthdate_given", old.id).await.len(), 1);
    let stored = me_birthdate(&app, &old).await;
    assert!(stored == minor || stored == adult);
}

#[tokio::test]
async fn a_bot_goes_by_its_owner() {
    let app = app().await;
    let (teen, adult) = (app.user("teen").await, app.user("adult").await);
    sqlx::query("UPDATE users SET birthdate = $2 WHERE id = $1")
        .bind(teen.id)
        .bind(born(15))
        .execute(&app.core.db)
        .await
        .unwrap();
    let mut bots = Vec::new();
    for owner in [&teen, &adult] {
        let mut tx = app.core.db.begin().await.unwrap();
        let bot =
            tokuly_identity::bots::create_bot_account(&mut tx, owner.id, &unique("bot"), "ボット", "").await.unwrap();
        tx.commit().await.unwrap();
        bots.push(bot);
    }
    let minors = tokuly_identity::age::minors_among(&app.core, &[bots[0], bots[1], teen.id, adult.id]).await.unwrap();
    assert_eq!(minors, [bots[0], teen.id].into_iter().collect());
}
