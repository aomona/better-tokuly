# geo — location, ghost mode, footprints

Crate `tokuly-geo`, migration `0300_geo.sql`, ClickHouse table `backend/clickhouse/0300_geo.sql` (`geo_points`),
API `tokuly.geo.v1` (`LocationService`, `PlaceService`, `HistoryService`, `FootprintService`, `TripService`,
`SafetyService`, `ImportService`; realtime `GeoEvent`). Depends on `identity`, `social` and `media`.

Where friends are: live pins with ghost mode, places and visits, gatherings, footprints, trips, place alerts, SOS.

## Behaviour

How a sample travels: device (through the realtime gateway's `LOCATIONS` stream or `LocationService.ReportLocations`)
or simulator (`Geo::ingest`) → a pipeline that runs per user, in order, under a Valkey lock → live state (Valkey and
the core geoindex), stays → visits, places, nights and distance, footprints (PostGIS cells and regions), raw history
(ClickHouse) and, for live samples only, place alerts, trip ETA, gatherings and the pin sent to each friend through
their ghost rule.

- Skipped: unusable samples (no or impossible coordinates, accuracy negative or worse than 10 km, from the future or
  older than the backlog limit), duplicates, samples older than the newest one processed, and samples at or before the
  latest `StopSharing` of that device (its own clock and running sequence, so an upload still on its way does not turn
  sharing back on; the first fix after the stop resumes it). A stop pauses nothing when the newest fix came from
  another device of the account after it.
- Fixes worse than 100 m move the pin only when no good fix arrived recently and never feed stays, distance or
  footprints. Mock locations move the pin but leave no footprints.
- A user who switched off `record_history` still shares live (pin, time on the spot, place badge) but gets no visits,
  nights, distance, footprints or raw points. Raw points older than `location_history_days` are deleted daily.
- Stays become visits matched to places (home, work and school are detected and shown as a badge to friends, never as
  a name). Footprints are H3 cells (resolution 9 is the truth, parents at 7 and 5) with percent explored per country
  and prefecture.
- Gatherings: friends within a short distance for a short time ("N人が集合中!"). Trips: a destination, ETA and
  optional arrival notice, shared with chosen friends or all friends. Place alerts: a one-time or recurring alert
  about a friend arriving at or leaving a place, needing the subject's approval when recurring. SOS: the people
  alerted get the precise live pin whatever the rules say, until it is resolved or times out.
- Without ClickHouse everything but raw history works: `GetDay` returns the day without its path, `GetRoute` and
  `DeleteHistory` fail with `HISTORY_UNAVAILABLE` and points wait in a buffer. Without region seed data footprints
  still count cells, with no regions or percentages.
- Imported history (`ImportService`: Google Takeout, a Google Maps Timeline export, GPX; parsers in
  `tokuly_geo::import`): the upload (`ASSET_PURPOSE_LOCATION_IMPORT`) is held while the `geo.import` job reads it and
  deleted afterwards. Track points go through the live footprint rule; cells go to `geo_import_cells`, with
  `first_at` the export's time. The owner's `GetCells` and `GetStats` include unshared imports; everyone else reads
  `geo_cells`, where only a shared import's cells are copied (tagged with `import_id`), so a frozen viewer never gets
  them. A cell reached live loses its `import_id`. Nothing is announced (no activity entry, no region notification,
  no realtime progress); only the owner gets `geo.import_completed`. Visits and waypoints become place suggestions
  (`ListPlaceSuggestions`; `CreatePlace` or `DismissPlaceSuggestion` retire one; someone else's is
  `SUGGESTION_NOT_FOUND`). One import queued or reading per account; limits on points, cells, visits and suggestions
  fail with `IMPORT_TOO_LARGE`. `DeleteHistory` with footprints also deletes imported cells first reached in range.

### Ghost mode: what a viewer may learn

The rule: anything derived from a person's true position (the pin, who is near them, gatherings and trips they are
part of, the places they visit and how often, the cells they uncover, map stories, notifications, activity entries)
reaches a viewer only if that viewer is a friend who sees that person's precise, live position at that moment. It
lives in one place, `tokuly_geo::visibility` (`Audience`, `sees_precisely`, `friend_view`, `seen_pin`), and every
path that tells someone about someone else goes through it. `tests/ghost_property.rs` checks it as a property: with
Aoi frozen for Ren, everything Ren can observe is the same whether Aoi stays put or goes anywhere.

| Mode | The viewer gets |
|---|---|
| PRECISE | the true pin, minus what `share_battery`, `share_activity`, `share_online_status`, `share_place_labels` withhold |
| BLURRED | a stand-in point for the ~5 km² H3 cell (resolution 7) the person is in. It depends only on (owner, viewer, cell): stable inside the cell, different per viewer, not reversible. Coarse accuracy; no speed, heading, activity, sleep, time on the spot, place, trip or weather |
| FROZEN | the pin as it was when freezing began, with its original `recorded_at` and battery, the same message a phone that stopped reporting would produce; nothing is pushed. What is computed for the viewer afterwards (distance, directions, a trip towards the person) is answered from that copy |
| SOS active | the people alerted get the precise live pin with nothing withheld |

Rules are a default for everyone plus per-friend overrides, optionally timed. An override saying PRECISE is kept as an
exception while the default is not PRECISE. What follows, path by path:

- Proximity, companions, gatherings: two friends are near each other only while each sees the other precisely. Visit
  companions, time together reported to social, and gatherings are built from that alone. A gathering is shown per
  viewer: the members they see precisely (and themselves), their middle, a place name only if it follows from those
  members; fewer than two visible members is no gathering for that viewer, and the visible members must hold
  together by themselves. `gathering_updated` is pushed only when a viewer's own view changed.
- Trips are shown to the friends they are shared with who see the traveller precisely. A trip towards a friend also
  says where that friend is, so only viewers who see both precisely get it.
- Footprints of someone else follow their `footprints_visible_to` setting. A viewer under a non-precise rule (strangers
  are under the default rule) gets them as of the moment that rule chain began (`geo_ghost_rules.hidden_since` and
  the totals kept in `footprint`); with `EVERYONE`, a friend cannot get around a ghost rule by signing out. While the
  owner's default rule is not PRECISE they are out of the global ranking.
- Places: every visit records who saw the visitor precisely when it began (`geo_visits.audience`). A place card shows
  the caller's own visits and friends' visits they were in the audience of; the owner of a place learns nothing about
  visitors they do not see. No number anyone can see moves when someone visits (a place's search score is 0).
- Activity entries can only go to all friends or none, so they go to friends only while every friend sees the person
  precisely; otherwise they are private. Check-in notifications go to the friends who see the pin.
- Tags in a check-in say where the tagged friend is. The tagger and the tagged friend always see the tag; a check-in
  story names a tagged friend only if every other friend of the tagger is also their friend and sees them precisely,
  and notifications to the tagger's friends name no one.
- Place alerts fire only while the owner sees the subject precisely; alerts on home, work or school only while the
  subject shares place labels.
- Pushes: a blurred viewer is sent the stand-in only when what they see changes (another cell, the battery, the paused
  flag, a ten-minute step of a rounded `recorded_at`); a frozen viewer is sent nothing. Pins are pushed only to
  friends who are watching (app in the foreground, a `WatchFriendLocations` stream, or a recent
  `ListFriendLocations`); what a blurred viewer was last shown is kept up to date while they are away.
- Rule changes: a timed override that ends while the default hides the owner keeps its own copy of the pin and
  watermark; when an SOS ends, those alerted go back under their rule from what they last saw. When who sees whom
  changes, links that are not allowed any more end at once without looking at anyone's position (proximity trackers and gathering
  views are recomputed).
- Known limits: freezing mid-trip or mid-gathering is detectable (the person leaves that gathering or trip view at
  that instant), which tells the viewer that something was switched off, not where the person is; a buzz towards a
  frozen friend answers `NOT_NEARBY` immediately.

Claimed positions (`tokuly_geo::claims`): social matches nearby discovery and bumps on a position the client sends and
asks this domain first (`tokuly_social::claims::PositionCheck`, plugged in by `Geo::new`). The answer is a verdict on
the caller's own claim (plausible, not verified, too coarse), never a position or distance; ghost rules play no part.
The real fix is the newest accurate, unmocked sample that follows from the last one at a plausible speed; a jump
becomes real only after consecutive consistent fixes over a couple of minutes, and a mock sample drops it. The limit:
samples are the device's word, so a device that fakes a believable track moves its real fix there.

## For other domains

Positions are read through `tokuly_core::geoindex` (true latest positions, written on every accepted sample, removed on
stop, ban and deletion), never through this crate and never to show a location to a user: only this domain applies
ghost mode.

- `geoindex::Sight` records who sees whom precisely, written with every position and on every rule change.
  `distance_between` (which social's Buzz asks) answers only if each sees the other precisely. `geoindex::nearby`
  returns true positions: its callers must check `geoindex::mutually_precise` before telling one user anything about
  another.
- `Geo::ingest(report: LocationReport<LocationSample>)` processes one report as the stream consumer would (simulators,
  tools); a process that does not run workers calls `Geo::flush_history` when done. `Geo::seed_regions` loads the
  bundled boundaries (idempotent; after migrations); `tokuly_geo::CLICKHOUSE_SCHEMA` is applied by the server's setup.
- `Geo::new` registers the profile extension, the place subject resolver and the exporter (below) and plugs the
  position check into social.

## Events

Emitted: none of its own; what other domains need is live (`geoindex`) or goes through the generic topics
([`docs/develop/backend/cross-domain.md`](../develop/backend/cross-domain.md)): `notify.requested`, `activity.recorded`,
`search.changed` (kind `place`: public, changed while public, stopped being public, deleted) and `subject.deleted`
(`SUBJECT_TYPE_PLACE`, a place removed for good by its owner, a moderator or account deletion).

Consumed by durable consumer `geo` (`Geo::handle_event`), every handler idempotent:

- `identity.user.deleted` — every row about the user goes (places with their photos and search documents, visits,
  nights, cells, trips, alerts, SOS, shares, ghost rules, bumps), their raw points in ClickHouse, live state and
  geoindex entry; live shares end; they leave other people's active SOS.
- `identity.user.privacy_changed` — rebuilds the cached context, mirrors `footprints_visible_to`, closes the open visit
  and drops pending distance when `record_history` was switched off, and re-pushes the pin to friends.
- `identity.user.status_changed`, `identity.user.updated` — rebuilds the cached context and re-pushes the pin.
- `identity.user.banned` / `identity.user.unbanned` — banned: removal pushed to friends, off the geoindex, out of
  gatherings, samples ignored; unbanned: the pin is pushed again.
- `social.friend.accepted` — each gets the other's pin at once.
- `social.friend.removed` — removal pushed to both; ghost overrides, place alerts and trips between them dropped; each
  leaves the other's trip share lists and active SOS; non-public places saved from each other are un-saved.
- `social.user.blocked` — drops the same but pushes nothing, because a block between friends also ends the friendship
  and a second removal would reveal that it was a block.
- `social.bump.created` — records the bump (for `GetStats.bump_count`) and sets the bump's place through
  `tokuly_social::bumps::set_bump_place`: a place both may know, else the area name.
- `admin.content.removed` — `SUBJECT_TYPE_PLACE`: deletes the place (visits keep its name).
- `media.asset.deleted` — removes the reference from the place photo or day memo that used it.
- `search.reindex.requested` — `kind = "place"`: republishes every public place's search document.

Samples arrive on `loc.sample.<user>` (JetStream `LOCATIONS`, durable consumer `geo-pipeline`, shared by worker
processes, spread over lanes by user so one user's samples stay in order). Two samples of one user can reach different
processes and finish in the other order; state only moves forward, so the older one is dropped (missing from raw
history, nothing else). A deployment that wants none of it runs the pipeline in one worker process.

## Realtime

`GeoEvent`, user-scoped unless noted. Contract: [`realtime.md#client-contract`](realtime.md#client-contract).

- `location` — each friend, in their own view (FROZEN viewers skipped): when an accepted sample changed the pin, on a
  heartbeat, and at once after a change to ghost rules, privacy, status, a trip, an SOS or a new friendship. On topic
  `share:<token>`: the sharer's pin in its public view (position and movement only).
- `location_removed_user_id` — unfriended, blocked, banned (also when an account is deleted); on `share:<token>` the
  share ended.
- `visit` — to friends who see the precise pin: arrival or departure at a place they may know about, and check-ins.
- `gathering_updated` / `gathering_ended_id` — members and their friends, each viewer's own view.
- `trip_updated`, `place_alert_updated`, `place_alert_fired`, `sos_updated` — to the people involved;
  `footprint_progress` — to the user themselves (new cells, one extra event per region entered first).

A removal and the `location` of someone who just became visible change who is on the recipient's map. Each is numbered
per recipient (`removal_sequence`) when their app watches, and a snapshot carries the count it was read at, so a
snapshot that answers after such a push neither brings back the removed user nor drops the new one.

Topic `share:<token>` is deliberately unguarded: the 32-character token is the capability. When a share ends
(revoked, expired, account deleted) its topic is closed after `location_removed_user_id`.

## Notifications

Through `tokuly_core::outbound::notify`; the actor is the other person.

| Kind | Recipient | Notes |
|---|---|---|
| `geo.gathering` | friends of at least two members who see both precisely | When a gathering forms, not at a member's home/work/school, throttled per pair. |
| `geo.checkin_tagged` | tagged friends who see the precise pin | |
| `geo.checkin` | other friends who see the precise pin | Collapsed per user; not under ghost mode. |
| `geo.new_region` | the user (no actor) | First time in a country or first-level subdivision, except where the account starts. |
| `geo.import_completed` | the user (no actor) | What an import added. |
| `geo.trip_started` | friends a trip was explicitly shared with, as far as they may see it | Not for trips shared with all friends. |
| `geo.trip_arrived` | friends who may see the trip | Only with `notify_on_arrival`; written in the transaction that ends the trip, exactly once. |
| `geo.place_alert_set` / `geo.place_alert_request` | the subject | A one-time alert is active / a recurring one awaits approval. |
| `geo.place_alert_response` | the owner | Approved or declined. |
| `geo.place_alert` | the owner | The alert fired. Collapsed per alert. |
| `geo.sos` | the people alerted | Urgent; collapsed per SOS. |
| `geo.sos_resolved` | the people alerted | Resolved by the sender or by timeout. |

Activity entries: `geo.visit` (a check-in only, never visits found by stay detection; friends with location, private
and without location unless every friend sees the precise pin) and `geo.new_region` (friends, private for a user
whose footprints are visible to nobody and unless every friend sees the precise pin). `place_name`, `region_code` and
`region_name` are the fields the feed domain's recaps read ([feed.md](feed.md)).

Search documents: kind `place` for public places.

## Background work

- Location pipeline — on every `loc.sample.*` message (see Events), retried with backoff.
- Job `geo.import` (`Geo::run_import`) — reads an import; concurrency per worker process is a setting; an import
  takes up to a few hundred MB of memory.
- History flusher — writes buffered raw points to ClickHouse every couple of seconds and at shutdown;
  `ReportLocations` also flushes before returning; a ClickHouse outage buffers rows and never fails location sharing.
- Sweeper (`Geo::sweep`) — ends timed ghost rules (viewers get the live pin), expired live shares, place alerts that
  waited too long, SOS past its maximum, abandoned or overlong trips, and gathering members silent too long.
- Stuck-import sweep — fails imports queued or reading for hours (their job was dead-lettered) and deletes their
  uploads.
- Daily pass (`enforce_retention`, `prune`) — deletes raw points older than each user's `location_history_days`
  (0 = keep), ended alerts, shares, gatherings, SOS and trips after their retention.

## Registrations

- Profile extension: `Profile.distance_meters` for friends (true distance when the viewer sees the precise pin,
  distance to the blurred point when blurred, unset when frozen, paused or unknown), plus `stats.explored_percent` of
  the home country and `stats.visited_country_count`.
- Subject `SUBJECT_TYPE_PLACE` (path `/places/<id>`); exporter `geo`.
- The pipeline's writes are idempotent (a batch can be processed twice): visits are keyed by `(user_id, arrived_at)`,
  hourly totals skip what they contain, cells and nights are upserts, alerts fire only on a change of side, a trip's
  arrival is announced in the transaction that ends it.

## Settings

Groups: geocoder, routing and weather endpoints (`TOKULY_GEOCODER_URL`, `TOKULY_ROUTING_URL`, `TOKULY_WEATHER_URL`;
empty falls back to the bundled gazetteer, a great-circle estimate and no weather), stay and gathering thresholds,
upload cadence, backlog age, alert and SOS lifetimes, pipeline lanes, import concurrency. Keys and defaults are in
`tokuly.example.toml`. Data sources and attribution of the bundled boundaries and gazetteer:
`backend/crates/geo/data/README.md`.
