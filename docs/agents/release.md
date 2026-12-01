# Releasing

The lead cuts a release whenever it can be released: `main` has changes users would notice since the last tag,
and CI, Stack and End to end are green on the commit. A release is a tag; `.github/workflows/release.yml` does
the rest.

## Before the tag

- Tag a commit of `main` only. The tag run gets the Android signing key (the environment `release` admits
  `v*` tags only), and `v*` tags cannot be moved or deleted.
- End to end runs nightly, not on every merge: run it on the candidate with a branch pinned to that commit,
  `gh workflow run e2e.yml --ref <branch>`.
- A dry run of the apps: `gh workflow run release.yml --ref <branch>` builds and signs the apps with a key made
  for the run and keeps them as workflow artifacts; no images, no tag, no Release.

## Freezing migrations

A stable tag (`vX.Y.Z`) freezes every migration it ships. Before tagging, from the repository root:

```sh
cd backend/migrations && sha384sum [0-9]*.sql > frozen.sha384
```

and commit. `release.yml` refuses a stable tag whose `frozen.sha384` does not list exactly its migrations, or
whose schema does not upgrade from the stable release before it. A pre-release (`vX.Y.Z-beta.1`) skips both.
After a stable release, schema changes follow
[`docs/develop/backend/database.md`](../develop/backend/database.md#after-a-release).

## The tag

```sh
git tag -a vX.Y.Z -m "<summary>" <commit> && git push origin vX.Y.Z
```

The tag is annotated, and its message is a short English summary of what changed for users: it opens the
release notes, above GitHub's generated list of changes. `release.yml` refuses a lightweight tag.

## What a release carries

The server images in the GitHub Container Registry, the self-host kit, and the apps people install: the
Android APK and Tokuly Studio for Linux, Windows and macOS. The repository variable `APP_SERVER_URL`, when
set, is the server the apps offer at first launch (https only). The APK is signed with the one release key
([`machine.md`](machine.md#the-android-release-key)).
