# secrets

Encrypted off-machine copies of release secrets ([sops](https://github.com/getsops/sops)). The owner's GPG key
or the owner's SSH key on GitHub decrypts them (`.sops.yaml`).

- `android-release.p12.sops.json`: the Android release keystore:
  `sops decrypt --output-type binary secrets/android-release.p12.sops.json > android-release.p12`.
- `android-release.env.sops`: its alias and passwords: `sops decrypt secrets/android-release.env.sops`.

Why the key must never be lost, where a build machine keeps it and how the release uses it:
[`docs/agents/release.md`](../docs/agents/release.md#the-android-release-key). Re-encrypt after rotating:
`sops encrypt … > secrets/<file>`.
