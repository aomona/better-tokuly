# admin — 管理・モデレーション

Crate `tokuly-admin`, migration `1600_admin.sql`, API `tokuly.admin.v1` (`ModerationService`, `UserAdminService`,
`FeatureFlagService`, `AnnouncementService`, `SystemService`, `ServerSettingsService`). No realtime events.
Depends on `identity` only; everything else is bridged in by the server (see [For other domains](#for-other-domains)).

Moderation (the report queue from engagement, case resolution, takedowns, a moderation log), user administration
(search, suspend, ban, roles, verified badge), feature flags, announcements, server statistics, the audit log and the
console for server settings. Every RPC needs the `moderator` or `admin` role (admins hold every role) except
`AnnouncementService.ListAnnouncements` / `GetAnnouncement`, which are public. Each RPC's proto comment names its
role.

## Behaviour

**A report becomes an action.** `engagement.report.created` files into the subject's open case (one open case per
subject, one row per report, idempotent on `report_id`). A moderator resolves it with `ResolveCase`: DISMISS,
REMOVE_CONTENT (emits `admin.content.removed`, notifies the owner), WARN, SUSPEND or BAN (locks the account, signs
it out, mails the owner). WARN, SUSPEND and BAN can take the content down in the same resolution.
`TakedownContent` removes content by reference without a report and resolves an open case through the same path.
Every reporter is told the outcome. Everything a resolution does commits in one transaction; the sign-out follows
(identity's consumer of `identity.user.banned` does it too, should that fail). Suspended accounts cannot read
notifications, so suspension and lift go by mail (best effort, after commit, in the account's locale).

**Content without an owner.** A post in an anonymous community channel resolves with nobody as its owner. The case
asks the owner from the bridged `HiddenOwners` lookup and marks it (`moderation_cases.owner_hidden`); without a
lookup such cases stay ownerless and cannot sanction anyone. A hidden owner is handled as the community does
(see [community](community.md)):

- Lists and the answers to changes never name a hidden owner (`owner_withheld`, `target_withheld`);
  `ListCases` by `owner_id` leaves such cases out.
- `GetCase` by a moderator who is **not involved** names the owner and their moderation record and writes
  `case.author_revealed` to the audit log every time. Involved means: reported the subject to site moderation, or
  `HiddenOwners::is_party` says so (in the community: wrote in the thread, is mentioned or answered there, reported
  it to the community's staff, or wrote the post). An involved moderator gets `owner_withheld` and
  `conflict_of_interest`; `ResolveCase` and `TakedownContent` answer `CONFLICT_OF_INTEREST` whatever the action.
- Everywhere else an entry about such a post carries no account and nothing matchable against the account's own
  record: the moderation log, audit log and resolved cases cut times to the day and withhold reason, note and
  expiry; the account's own history leaves them out; a suspension for such a post has no `case_id`. What stays
  visible is that an account is suspended and since when.
- Unmasking is rate limited per staff member and hour (admins included, a reopened case counts once);
  past it `GetCase` answers `RATE_LIMITED`.

**Cases about staff.** A case about a moderator's content or account is not theirs: `GetCase` returns it with
`conflict_of_interest` and the actions taken but no reports, notes or owner record, and the case RPCs that act on it
answer `CONFLICT_OF_INTEREST`. Moderators cannot sanction staff or change a staff account's verified badge (their
own included): admins do (`TARGET_IS_STAFF`).

**Evidence.** An unsend, edit or deletion by the owner does not take the evidence with it: a case holds its
subject's uploads under the media holder `admin:case:<case id>` from the first report until the evidence retention
has passed after resolution (a reopened case keeps them). The bridged `ReportEvidence` lookup supplies the uploads
(chat messages, whose sender can take uploads back); what was unsent before the report cannot be held. A takedown
still deletes the uploads. `ReportCreated.reported_content` keeps every version of content edited or withdrawn
since, from the latest report that carried it, shown like the reports (in `GetCase` only, not in a case about the
caller).

**Reported content its owner hid** (a video made private, a comment hidden after the report) appears in `GetCase` as
`ModerationCase.current_subject` (title and path, never an owner), resolved the way its reporters still see it. Not
shown in a case about the caller, to a moderator involved in a hidden author's post, or to the subject's owner or
reporters.

**Takedown by short ID** works for subject types whose domain registered a `SubjectResolver`, asked with the moderator
as viewer; otherwise (or for content the moderator cannot see) the UUID is required. `SUBJECT_TYPE_USER` is never
removed: accounts are suspended.

**Admin bootstrap.** The account whose verified address is `TOKULY_ADMIN_USER` gets `admin` once per deployment and
address (at startup or the moment the address is verified); a later holder of the address or a demoted bootstrap
admin is not promoted, and a handle promotes nobody. The `admin.bootstrapped` audit row marks it done. To make an
account admin later: `docker compose exec api tokuly promote-admin <email or handle>` (audit entry without actor; fails
when there is no such account or it already is an admin). To let the address bootstrap again, delete that audit row.

**Audit log.** Every state change through this API writes one `admin_audit_log` row in the same transaction (identity
changes right after identity committed). Nothing in the API edits or deletes a row; erasing an account nulls only its
references as the affected account, never as the actor. `SystemService.ListAuditLog` filters by an exact action or a
prefix ending in a dot (`user.`). Role changes need the caller to still be an admin at that moment, so two admins
demoting each other leave one of them. Redriving dead letters is recorded too (`dead_letters.redriven`; see
[dead letters](../develop/backend/cross-domain.md#dead-letters)).

**Server settings (「サーバー設定」).** `ServerSettingsService` is the console layer of the settings system
([settings](../develop/backend/settings.md)): every setting with value, default and source. Precedence: environment,
`tokuly.toml`, console, default. Secrets are stored sealed and shown as `••••` plus the last four characters. Each
change (record, audit entry and event) commits in one transaction; live settings apply in every process at once, the
rest show `restart_pending`. Refusals: `SETTING_FILE_ONLY` (the domain does not let the console change it),
`SETTING_LOCKED` (environment or file sets it), `SETTING_MANAGED_ELSEWHERE` (own screen, e.g. the chat AI providers),
`SETTING_INVALID` (wrong type, or the section's checks fail with all its console values together). Reset is always
allowed. Console values a section does not pass its checks with are set aside, the whole section together, at
start-up and on every reload (`console_rejected`); the server then starts without them.

**Server stats** count rows of the tables listed in `stats.rs` `CONTENT_TABLES` (tables that do not exist are
skipped); a domain with a new main table adds a line there. Stamp pack and payout review are RPCs of stamp and wallet
(admin may depend on identity only), gated by `ctx.require_role`.

## For other domains

```rust
let admin = Admin::new(core.clone(), identity.clone(), cfg.admin)?;   // also registers the "moderation" data exporter
let router = admin.register(router);
admin.spawn_workers();                                                 // worker processes
admin.grant_bootstrap_admin().await?;                                  // at startup; Ok(true) when it granted
admin.set_hidden_owners(Arc<dyn HiddenOwners>);                        // owners of content reported without one, and who is involved
admin.set_report_evidence(Arc<dyn ReportEvidence>);                    // hold / release uploads of reported content
admin.set_reported_subjects(Arc<dyn ReportedSubjects>);                // reported content its owner hid, as reporters see it
admin.ensure_admin(handle_or_email).await?;                            // unconditional promotion, for tools and tests
```

The server wires the three lookups in `backend/crates/server/src/bridges.rs` (community, chat evidence, engagement).

What an owning domain does with `admin.content.removed`: delete or hide the subject and whatever hangs off it,
unindex it, treat an unknown or already removed `subject_id` as done (the event can arrive twice, and a direct
takedown is not verified when the moderator cannot see the content), and do not notify the owner again.

## Events

Payload structs are in `tokuly_admin::events`.

Emitted:

- `admin.content.removed` — a moderator took content down (case resolution or direct takedown); actor: the
  moderator. Carries `subject_type` as `tokuly.common.v1.SubjectType`.
- `admin.report.resolved` — a case was resolved; carries the `report_id` of every report filed into it and whether
  an action was taken (false for a dismissal). Engagement uses it to show reporters the outcome.
- `admin.server_setting.changed` — an admin saved or removed a server setting; never carries the value. Processes
  reload settings from the `sys.settings.changed` broadcast instead.

Account locks are announced by identity: `identity.user.banned` / `identity.user.unbanned` follow every suspension,
ban, lift and expiry (see [identity](identity.md#events)).

Consumed (durable consumer `admin`, `Admin::handle_event`):

- `engagement.report.created` — files the report into the open case, opening one if needed; idempotent on
  `report_id`. An unknown `category` is stored as `OTHER`; reporter or owner IDs matching no live account are stored
  as unknown. `reported_content` is kept up to 4000 characters and cleared with the title when the owner's account
  is erased.
- `identity.user.created`, `identity.user.email_verified` — runs the admin bootstrap.
- `identity.user.deleted` — reports they filed lose reporter and text; cases about them lose owner, title and path
  and open ones close ("account deleted"); the moderation log keeps its rows with the user reference nulled; the
  audit log nulls them as the affected account but keeps them as the actor; their suspension rows and feature-flag
  allow-list entries are deleted.

## Notifications

Through `outbound::notify`, no actor, Japanese and English.

| Kind | To | Channels | When |
|---|---|---|---|
| `system.warning` | the warned account | inbox + push | WARN resolution, `UserAdminService.WarnUser` |
| `system.content_removed` | the content owner | inbox + push | content taken down; path `/notifications` (the content is gone) |
| `system.report_resolved` | each distinct reporter | inbox only | a case was resolved; collapse `report-resolved:<case>` |
| `announcement.published` | every active account | inbox + push | an announcement published with `notify_users`; path `/news/<id>`; notify's user-switchable `feed` category |

"Active" for a broadcast: not deleted, not suspended, with a session that is neither revoked nor expired and was
active within `TOKULY_ANNOUNCEMENT_NOTIFY_ACTIVE_DAYS`.

## Background work

`Admin::spawn_workers` (worker processes):

- Event consumer `admin`.
- Announcement broadcast, job `admin.announcement.broadcast`: notifies active users in chunks of one transaction
  each; the cursor is stored on the announcement in that transaction, so retries and duplicate jobs resume instead of
  repeating. A broadcast unfinished an hour after queueing is queued again. `PublishAnnouncement` also queues it
  directly when the announcement is visible at once, so API-only processes need no timer.
- Maintenance timer (every 60 s, first pass at start): lifts suspensions past `expires_at`
  (`expire_due_suspensions`), releases the evidence of cases resolved longer ago than the retention
  (`release_due_evidence`), queues broadcasts of announcements that became visible (`queue_due_broadcasts`; this
  fires scheduled announcements). Safe with several workers.

## Registrations

Data exporter `moderation`; role gates `moderator` / `admin`.

## Settings

`TOKULY_ADMIN_USER` (bootstrap address), `TOKULY_ADMIN_STATS_TIME_ZONE` (what "today" means in statistics),
`TOKULY_ANNOUNCEMENT_NOTIFY_*` (broadcast audience and chunk size), `TOKULY_MODERATOR_SANCTIONS_PER_HOUR`,
`TOKULY_MODERATOR_REVEALS_PER_HOUR`, `TOKULY_MODERATION_EVIDENCE_DAYS`. Keys, defaults and which are
console-editable are in `tokuly.example.toml`.
