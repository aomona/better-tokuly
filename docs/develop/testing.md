# Testing

What is tested at which level, how to run it, and which CI workflow runs it when.

| Level | Tool | Where | Runs |
|---|---|---|---|
| Backend unit and integration | `cargo test` with the testkit | `backend/crates/<domain>/tests`, next to the code | locally, CI on every pull request for the crates it touches |
| Shared logic | Vitest | `packages/*`, `apps/web/src` | locally, CI |
| Web components and logic | Vitest | `apps/web/src/**/*.test.ts(x)` | locally, CI |
| Phone components | jest-expo, React Native Testing Library | `apps/mobile/src/**/__tests__` | locally, CI |
| Web end to end | Playwright | `apps/web/e2e`, `apps/studio/e2e` | locally against a stack, nightly |
| Phone end to end | Maestro | `apps/mobile/maestro` | locally on an emulator, nightly on Android and iOS |
| The deployed stack | `tools/ci/smoke.sh` and friends | Compose stack from the built images | on `main` changes, nightly, in a release |

Logic is tested where it lives: pure logic in `packages/` (so web and mobile share
the tests), screens in the app that owns them. A test that needs the network,
a device module or the clock mocks exactly that edge and nothing else.

## Backend

```sh
tools/dev/infra.sh up && eval "$(tools/dev/infra.sh env)"   # the native services and their TOKULY_* variables
cd backend && cargo test -p tokuly-<domain>
```

Integration tests need the infrastructure. They use `tokuly_testkit` (`crates/testkit`):
`TestApp::start` takes exactly the migrations the test needs (the domain's own and the ones it
depends on) and a closure that builds the domain and registers it on the router; an
RPC is called in-process through the real authentication middleware.

- `app.user(name)` creates a signed-in user; `app.call` and `app.stream` call unary and
  server-streaming RPCs; the error carries the `reason` to assert.
- `app.events(prefix)` and `app.events_by(prefix, actor)` read the events emitted on the
  bus. No relay runs in tests, so an event consumer is tested by calling its handler with a
  constructed `Event`.
- `app.listen_user(id)` and `app.listen_topic(topic)` capture what the realtime gateway
  would push; listen before the action, then read as the domain's event type
  (`next_event`, `events`) or as raw frames (`next`, `drain`).
- `app.flush_analytics()` makes tracked analytics events queryable.
- All tests of one binary share a database: create fresh users per test.
- Cover every RPC: the happy path, authorization (someone else's data, anonymous) and each
  validation error with its reason. Pure logic gets unit tests beside it.

Everything a test binary creates on the shared infrastructure (a PostgreSQL and a ClickHouse
database, NATS subjects and streams, buckets, search indexes, the Valkey database) is named
after the run, `<started unix time>_<random id>`, and removed when the binary exits, passed or
panicked. Leftovers of killed runs are swept at the next start once they are six hours old;
only names of that shape are ever touched, never a dev API's. Use the run's buckets through
`app.core.storage` and give `search_index_prefix()` to the search config so the indexes are
cleaned up with the rest.
The pre-PR self-check for a backend change is [`backend/checklist.md`](backend/checklist.md).

## Web

```sh
pnpm --filter @tokuly/web test        # Vitest
pnpm --filter "./packages/*" run --if-present test
pnpm --filter @tokuly/web e2e         # Playwright against a running stack
pnpm --filter @tokuly/web e2e stamps --project=phone
```

Playwright runs against the web app at `TOKULY_WEB_URL` (default `http://localhost:3000`) with
the API behind `/api`, once on a phone viewport and once on a desktop one, in the time
zone `Asia/Tokyo` (`TOKULY_E2E_TIMEZONE` moves the device to another day than the account's: nothing
may depend on it). Tests make their own accounts and never rely on existing data, so any
stack with open sign-up works. Without CI, each run writes into its own `test-results/run-…`
directory, so runs side by side do not erase each other's traces.

The Studio's front end has the same setup (`pnpm --filter @tokuly/studio e2e`, against
`VITE_TOKULY_URL`; see [`apps/studio/README.md`](../../apps/studio/README.md)); its Tauri shell
has Rust unit tests (`cargo test` in `apps/studio/src-tauri`).

## Mobile

```sh
pnpm --filter @tokuly/mobile typecheck
pnpm --filter @tokuly/mobile lint
pnpm --filter @tokuly/mobile test      # jest-expo + React Native Testing Library
pnpm --filter @tokuly/mobile export    # the JS bundles of both platforms
```

Component tests cover the screens that matter and mock only the edges: the network
(`expo/fetch`), device modules and the clock. A test's query cache comes from
`testQueryClient` (`src/testing/query.ts`), which never starts a garbage-collection timer, so jest
exits when the tests are done. Anything that touches an account follows the rules in
[`mobile.md`](mobile.md#accounts) and includes a test that switches accounts mid-request.

Maestro flows (`apps/mobile/maestro/flows`, one file per area) drive the real app against a
real stack. With an emulator and the Compose stack:

```sh
EXPO_PUBLIC_TOKULY_URL=http://10.0.2.2 pnpm --filter @tokuly/mobile android --variant release
pnpm --filter @tokuly/mobile e2e --env SERVER=http://localhost    # the scripts run on the host
```

- Every flow makes its own accounts and data through the API (`maestro/scripts`) and waits
  for the server's state, not for time.
- A flow starts the app afresh through `subflows/launch.yaml`, and taps through
  `subflows/tap-in-view.yaml`: screens grow, and a tap does not scroll.
- The CI build logs every tap the app takes (`EXPO_PUBLIC_TOUCH_LOG=1`, `src/lib/touch-log.ts`)
  and keeps the device's logcat, so a tap that seems lost shows how far it got.
- A layout change also runs its flows on the smallest phone the app is laid out for,
  320x640 (`tools/agent/android.sh small <command…>`).
- Flows screenshot each main screen into the run's `--test-output-dir`
  (`apps/mobile/maestro/screenshots` with `pnpm e2e`, the `mobile-screenshots` artifact in CI).
- What a flow cannot do is covered by component tests: the emulator has no camera (pictures are
  put in its library; the camera screen has a component test), and a flow's script cannot upload
  a video (playback is a component test of the watch screen).

## CI

All workflows run on GitHub-hosted runners (`ubuntu-latest`, `macos-26` for iOS) from the public
repository; jobs stay isolated per runner.

| Workflow | Triggers | Checks |
|---|---|---|
| `ci.yml` | every pull request, push to `main` | per area and only when its files changed: `buf lint`/`build`, `cargo fmt`/`clippy`/`check`, backend tests (binaries built once, split across runners, the crates the change touches), `tools/ci/domain-boundaries.py`, `tools/ci/doc-links.py` (every change), the migration upgrade check, web, packages, mobile and Studio lint, typecheck, tests and build, workflow lint (zizmor), image build |
| `audit.yml` | weekly, and pull requests that change its inputs | `cargo-deny`, third-party notices, `pnpm audit` |
| `stack.yml` | push to `main` touching the stack, nightly | calls `images.yml` to publish the `edge` images |
| `images.yml` | reusable: called by `stack.yml` and `release.yml` | builds the images for amd64 and arm64, brings the Compose stack up as a self-hoster would, `tools/ci/smoke.sh` and the backup round trip; for a release also the previous-release and demo-data checks; publishes under the caller's tags |
| `e2e.yml` | nightly, manual | Playwright shards and Maestro shards on Android emulators, each against its own Compose stack from images built once per commit |
| `ios-e2e.yml` | nightly, manual | the same Maestro flows on an iPhone simulator against a native stack (`tools/ci/native-stack.sh`) |
| `ios.yml` | push to `main` touching the app, manual | builds the app for the iOS simulator: Xcode project, config plugins, pods and Swift modules; no flows |
| `release.yml` | version tags, manual dry run, pull requests that change it | images, previous-release and upgrade checks, the Android APK and Studio bundles, the GitHub Release |
| `backend-image.yml` | push to `main` touching the backend image, manual | publishes the backend image the end to end runs and the shared dev API reuse |
| `ci-cleanup.yml` | nightly, when a pull request closes, manual | removes old CI images and the Actions caches of closed pull requests |

- Pull requests run only the light checks (`ci.yml`). The heavy end to end runs are nightly on `main`
  and by hand on the commit a release is cut from or on a branch that needs them
  (`gh workflow run e2e.yml --ref <branch>`), never on every merge.
- Merging does not wait for CI: a pull request merges after review and the local checks for its
  area, and a CI failure is fixed afterwards. `main` is green when `ci.yml`, `stack.yml` and
  `e2e.yml` pass on the same commit; a release needs that
  ([`agents/release.md`](../agents/release.md)).
- `tools/ci/` holds what the workflows run, each documented in its header: `smoke.sh`,
  `stack-up.sh`, `backup-roundtrip.sh`, `migrations-upgrade.sh`, `previous-release.sh`,
  `demo-data.sh`, `native-stack.sh`, `backend-packages.sh`, `test-archive.sh`,
  `registry-image.sh`, `use-images.sh`, `third-party-notices.sh`, `maestro-shards.py`, `domain-boundaries.py`, `doc-links.py`.
- Maestro shards are balanced by each flow's time on CI (`tools/ci/maestro-durations.txt`,
  refreshed with `tools/ci/maestro-shards.py durations <junit…>`).
- Backend CI uses `compose.dev.yaml` for its backing services.
