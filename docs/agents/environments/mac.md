# Mac: the Mac agent

The Mac agent works on macOS with Xcode and the iOS simulator. It shares the GitHub account with the Linux
agents; its issues carry `agent:mac` and its branches start with `codex/`
([`collaboration.md`](../collaboration.md)).

## Its lane

- Serious iOS problems that the CI end-to-end runs cannot show. The iOS app is built for the simulator and its
  Maestro flows run nightly on GitHub's macOS runners (`ios.yml`, `ios-e2e.yml`); what those show is a Linux
  lane's to fix.
- Images and visual design: app icons, splash screens, illustrations.
- Anything CI can check or not specific to iOS stays on a Linux lane ([`linux.md`](linux.md)).

## Running Tokuly on the Mac

- There is no Docker: the stack runs natively with `tools/ci/native-stack.sh <tokuly binary>` (the services of
  `tools/dev/infra.sh`, then `tokuly migrate` and `tokuly all`), as `ios-e2e.yml` does.
- `tools/agent/watchdog.sh` runs here too; instead of the Linux machine checks it reports the macOS version,
  free disk and whether Xcode's command-line tools are selected.
