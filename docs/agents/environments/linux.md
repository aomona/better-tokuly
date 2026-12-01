# Linux: the development box

The lead and its delegates work in a Linux container with `/dev/kvm` and an NVIDIA GPU passed in and no Docker
daemon; it is sized like the reference server ([`docs/operate/hardware.md`](../../operate/hardware.md)). State
outside the repository lives under `$TOKULY_DEV_HOME` (default `~/tokuly-dev`) on a persistent volume; anything
installed with `apt` is lost when the container is recreated. The scripts are in `tools/agent/machine/`, each
with its usage in its header.

## Its lane

Everything CI can check, design, auth, money, location and reviews; backend, web, Android and Docker run here.
iOS and images belong to the Mac ([`mac.md`](mac.md)); Linux lanes wire finished assets in, they do not draw them.

## Models and agents at once

- Nothing costlier than Opus 5.5 at effort medium, for the lead, delegates and reviews alike: no effort high,
  no Fable, no Mythos. Sonnet 5.5 may be used freely.
- 3 to 5 agents at once, reviewers included: more fight over memory, disk and the emulator. Within that, at most
  3 build the Rust backend and 1 builds Android with Gradle; the rest do light work (web, docs, reviews).
- While memguard has killed builds in the last hour, start no new heavy agent. Lower the count by not handing
  out the next item, never by cancelling work in flight.

## Every agent on this box

Copy this section into each delegate's brief.

- A worktree and a build directory of your own, `CARGO_TARGET_DIR=$TOKULY_DEV_HOME/target/<name>`, with
  `CARGO_INCREMENTAL=0`; delete `debug/incremental` and the directory when done; never `cargo clean` anything
  else. A big compilation waits for memory in `rustc-gate` by itself (`rustc-gate: … waits for memory`): no wait
  loops of your own.
- Stop only your own processes, by the PID you started or your own port, never `pkill -f` by pattern: other
  agents run the same servers and builds.
- The emulator is shared: every APK install and Maestro run goes through `tools/agent/android.sh use <command…>`;
  never change the system locale.
- Browser tests from a worktree run against its production build, as CI's do:
  `dev.sh web-build-here <name> <port> [<api port>]` (stop: `dev.sh web-here-stop <name>`). The development
  server (`dev.sh web-here`) is for looking at changes; its first page load is often slower than tests wait.

## After the container is recreated

```sh
tools/agent/machine/provision.sh               # system packages and the pinned Rust
TOKULY_DEV_MEDIAMTX=1 tools/dev/infra.sh up    # native services
nohup tools/agent/machine/memguard.sh  > $TOKULY_DEV_HOME/logs/memguard.log  2>&1 &
nohup tools/agent/machine/diskguard.sh > $TOKULY_DEV_HOME/logs/diskguard.log 2>&1 &
tools/agent/machine/dev.sh api && tools/agent/machine/dev.sh web   # shared dev API :58081, web :53000
tools/agent/machine/env-check.sh               # every line must be ok
```

On a new machine, first `setup-build.sh`, `setup-android.sh` and `vm/create-vm.sh`. A machine-wide setting
lives in machine configuration and in `env-check.sh`, which the hourly `tools/agent/watchdog.sh` also runs.
`dev.sh api fresh` recreates the dev database (after a migration that already ran was edited);
`dev-api-from-ci.sh` runs CI's build of the API instead of compiling it here.

## What keeps parallel agents from breaking the machine

| Limit | Guard |
|---|---|
| Memory: big compilations (the generated API crate, test binaries, binaries) | `rustc-gate`, installed as cargo's `rustc-wrapper`, makes them wait until there is memory for them and caps compilations machine-wide; `memguard.sh` kills the largest compiler when memory runs low anyway |
| The same crates rebuilt per agent | sccache behind the gate, shared across worktrees (needs `CARGO_INCREMENTAL=0`) |
| Disk: build directories grow fast | one `CARGO_TARGET_DIR` per agent, deleted when its PR merges; `diskguard.sh` removes stale outputs; the watchdog names oversized directories |
| One Android emulator for everyone | `machine/emulator-lock` wraps adb and maestro: installs and Maestro runs wait for the lock |
| Gradle builds | `one-android-build.gradle` (in `~/.gradle/init.d`) runs one at a time |
| Test leftovers (NATS streams, databases) | testkit removes them at exit and sweeps older runs |

When the watchdog reports builds killed by memguard, agents looping for free memory, or two agents on one
emulator or port, decide who builds and who waits or moves the job to CI, and fix the cause in the tools
instead of letting each agent retry.

## Emulator, VM, GPU

- **Android** (needs `/dev/kvm`): `setup-android.sh` installs the JDK, SDK, CI's system image, the AVDs and
  Maestro under `$TOKULY_DEV_HOME`. `tools/agent/android.sh start`, then `android.sh use <command…>`; `small` and
  `fold` run a command on a small phone or a foldable instead; `status` names who holds the lock. Nothing
  carries over between two `use`s. The device is en-US by default, as in CI; switch with
  `android.sh locale ja-JP` only after signing in, since ja-JP's keyboard turns typed text into kana. Against the
  local stack, build with `EXPO_PUBLIC_TOKULY_URL=http://localhost:<web port>` and `adb reverse` that port plus
  the realtime, media and LiveKit ports the API hands out.
- **Docker**: a Debian VM with Docker Engine: `vm/create-vm.sh` once, then `$TOKULY_DEV_HOME/vm/start-vm.sh` and
  `ssh-vm.sh '<command>'`.
- **GPU**: ML runs keep their environment, datasets, caches and checkpoints under `$TOKULY_DEV_HOME/ml/`, never
  in the repository, and use only public data or `tokuly news-training-export` output of the dev database.
- **The Android release key** ([`release.md`](../release.md#the-android-release-key)): `android-release.p12`
  (PKCS12) and `android-release.env` in `$TOKULY_DEV_HOME/secrets/`, mode 600.
