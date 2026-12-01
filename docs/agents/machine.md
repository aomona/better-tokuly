# The development machine

The lead works in a Linux container with `/dev/kvm` and an NVIDIA GPU passed in and no Docker daemon; it is
sized like the reference server ([`docs/operate/hardware.md`](../operate/hardware.md)). State outside the
repository lives under `$TOKULY_DEV_HOME` (default `~/tokuly-dev`) on a persistent volume; anything installed
with `apt` is lost when the container is recreated. The scripts are in `tools/agent/machine/`, each with its
usage in its header.

## After the container is recreated

```sh
tools/agent/machine/provision.sh               # system packages and the pinned Rust
TOKULY_DEV_MEDIAMTX=1 tools/dev/infra.sh up    # native services
nohup tools/agent/machine/memguard.sh  > $TOKULY_DEV_HOME/logs/memguard.log  2>&1 &
nohup tools/agent/machine/diskguard.sh > $TOKULY_DEV_HOME/logs/diskguard.log 2>&1 &
tools/agent/machine/dev.sh api && tools/agent/machine/dev.sh web   # shared dev API :58081, web :53000
tools/agent/machine/env-check.sh               # every line must be ok
```

On a new machine, first `setup-build.sh`, `setup-android.sh` and `vm/create-vm.sh`. `env-check.sh` also runs
in the hourly watchdog: a machine-wide setting belongs in machine configuration and in this check.

- `dev.sh api fresh` recreates the dev database (after a migration that already ran was edited);
  `dev-api-from-ci.sh` runs CI's build of the API instead of compiling it here.
- Browser tests from a worktree run against its production build, as CI's do:
  `dev.sh web-build-here <name> <port> [<api port>]` (stop: `dev.sh web-here-stop <name>`). The development
  server (`dev.sh web-here`) is for looking at changes; its first page load is often slower than tests wait.

## What keeps parallel agents from breaking the machine

| Limit | Guard |
|---|---|
| Memory: big compilations (the generated API crate, test binaries, binaries) | `rustc-gate`, installed as cargo's `rustc-wrapper`, makes them wait until there is memory for them and caps compilations machine-wide; `memguard.sh` kills the largest compiler when memory runs low anyway |
| The same crates rebuilt per agent | sccache behind the gate, shared across worktrees (needs `CARGO_INCREMENTAL=0`) |
| Disk: build directories grow fast | one `CARGO_TARGET_DIR` per agent under `$TOKULY_DEV_HOME/target/`, deleted when its PR merges; `diskguard.sh` removes stale outputs; the watchdog names oversized directories |
| One Android emulator for everyone | `machine/emulator-lock` wraps adb and maestro: installs and Maestro runs wait for the lock |
| Gradle builds | `one-android-build.gradle` (in `~/.gradle/init.d`) runs one at a time |
| Test leftovers (NATS streams, databases) | testkit removes them at exit and sweeps older runs |

## Emulator, VM, GPU

- **Android** (needs `/dev/kvm`): `setup-android.sh` installs the JDK, SDK, CI's system image, the AVDs and
  Maestro under `$TOKULY_DEV_HOME`. `tools/agent/android.sh start`, then every install and Maestro run inside
  `android.sh use <command…>`; `small` and `fold` run a command on a small phone or a foldable instead;
  `status` names who holds the lock. Nothing carries over between two `use`s. The device is en-US by default,
  as in CI; switch with `android.sh locale ja-JP` only after signing in, since ja-JP's keyboard turns typed
  text into kana. Against the local stack, build with `EXPO_PUBLIC_TOKULY_URL=http://localhost:<web port>` and
  `adb reverse` that port plus the realtime, media and LiveKit ports the API hands out.
- **Docker**: a Debian VM with Docker Engine: `vm/create-vm.sh` once, then `$TOKULY_DEV_HOME/vm/start-vm.sh` and
  `ssh-vm.sh '<command>'`.
- **iOS** needs macOS: the Mac agent's side ([`collaboration.md`](collaboration.md)).
- **GPU**: ML runs keep their environment, datasets, caches and checkpoints under `$TOKULY_DEV_HOME/ml/`,
  never in the repository, and use only public data or `tokuly news-training-export` output of the dev
  database.

## The Android release key

Every released APK is signed with one key, and must stay so: a phone installs an update only over the same
key, and a lost key means every user reinstalls.

- On the machine: `$TOKULY_DEV_HOME/secrets/android-release.p12` (PKCS12) and `android-release.env`, mode 600.
  Off the machine: encrypted in [`secrets/`](../../secrets/README.md).
- On GitHub: the secrets `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` of the environment `release`.
  `release.yml` pins the key's certificate (`RELEASE_CERT_SHA256`) and fails a release APK signed otherwise;
  dry runs sign with a throw-away key.
