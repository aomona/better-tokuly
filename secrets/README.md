# secrets

Encrypted off-machine copies of release secrets ([sops](https://github.com/getsops/sops)). The owner's GPG key
or the owner's SSH key on GitHub decrypts them (`.sops.yaml`).

- `android-release.p12.sops.json`: the Android release keystore. Every update of the app must be signed with
  it, so it must never be lost: `sops decrypt --output-type binary secrets/android-release.p12.sops.json > android-release.p12`.
- `android-release.env.sops`: its alias and passwords: `sops decrypt secrets/android-release.env.sops`.

On a build machine, put them in `$TOKULY_DEV_HOME/secrets/` (mode 600); how the release uses them:
[`docs/agents/machine.md`](../docs/agents/machine.md#the-android-release-key). Re-encrypt after rotating:
`sops encrypt … > secrets/<file>`.
