# What every delegated agent is told

Put this, the issue and the decisions already made in the brief, and keep the brief short. Copy the first rule
into the brief word for word: a link is not enough, agents forget it.

- **Foreground only, never end your turn before the report**: never `run_in_background`; nothing wakes you
  after your turn ends. Split anything longer than ten minutes into calls of at most 600000 ms; to wait for
  something already running, loop in the foreground (`timeout 590 sh -c 'while kill -0 $PID; do sleep 15;
  done'`, repeated).

- **Read first**: [`AGENTS.md`](../../AGENTS.md), the README of the area, [`collaboration.md`](collaboration.md),
  the domain's `docs/domains/<domain>.md`, and for backend work
  [`docs/develop/backend/checklist.md`](../develop/backend/checklist.md) (binding).
- **Style**: [`docs/develop/writing-docs.md`](../develop/writing-docs.md) for docs; match the surrounding code.
- **Never end your turn with only a plan**: when told what to do next, start it in the same turn and keep going
  item after item; a reply that only says what you will do leaves you idle until someone notices.
- **Never end your turn while waiting**: a build, test or CI run wakes nobody when it finishes. Wait inside a
  command, or report what is left with the run id.
- **Stop only your own processes**: kill by the PID you started or your own port, never `pkill -f` by pattern:
  other agents run the same servers and builds from their worktrees.
- **Your own checkout**: a worktree and a build directory `$TOKULY_DEV_HOME/target/<name>`;
  `CARGO_INCREMENTAL=0`; build and test only the crates you touch, the crates implementing a proto service you
  changed, and `tokuly-server`; delete `debug/incremental` and the directory when done. Never `cargo clean`
  anything else. A big compilation waits for memory in the gate by itself (`rustc-gate: … waits for memory`):
  no wait loops of your own.
- **Keep the existing rules** of the area you extend: audiences and blocks both ways, withdrawal events, rate
  limits, the egress guard, session revocation, account safety on mobile
  ([`docs/develop/mobile.md`](../develop/mobile.md)). Classify every new RPC in
  `backend/crates/core/src/api_access.rs` and the dev scope catalogue.
- **Migrations**: never edit a migration that is on `main`: every database has applied it and sqlx refuses a
  changed checksum. Add a new file in the domain's band
  ([`database.md`](../develop/backend/database.md#after-a-release)).
- **Web and mobile in the same pull request** as the backend change they need.
- **Libraries first**, however thin the feature
  ([`docs/develop/backend/domain.md`](../develop/backend/domain.md)): name the search and the reason in the
  pull request when you write it yourself.
- **Fixing a bug**: look for the same pattern elsewhere and fix it there too, or list where. Client state built
  from a snapshot plus realtime pushes follows
  [`docs/domains/realtime.md`](../domains/realtime.md#client-contract); extend the contract rather than patching
  one race. A flaky test is first suspected to be an app bug.
- **Checks**: no warnings, the touched crates' tests, `buf lint`, web and mobile lint, typecheck and tests, the
  browser or Maestro tests of the flows you changed, against a production build as CI runs them
  ([`machine.md`](machine.md)). The emulator is shared: every APK install and Maestro run goes through
  `tools/agent/android.sh use <command…>`; never change the system locale. Do not wait for GitHub Actions.
- **Pull request**: Draft with `agent:*` and area labels, as [`CONTRIBUTING.md`](../../CONTRIBUTING.md#pull-requests)
  says; when local checks pass, `gh pr ready` and `needs-review`.
- **Report** (your last message; the lead reads only this): what changed, what you checked, what is not done
  and why; last line `PR <url>, head <sha>, checks and reviews <state>`.
