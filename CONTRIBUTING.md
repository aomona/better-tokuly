# Contributing

Welcome. [`README.md`](README.md) shows how to run Tokuly; each area's README holds its rules:
[`backend/`](backend/README.md), [`apps/web/`](apps/web/README.md), [`apps/mobile/`](apps/mobile/README.md),
[`apps/studio/`](apps/studio/README.md), [`packages/`](packages/README.md). What the product is and the rules every
feature follows: [`docs/product.md`](docs/product.md). The repository is public and the project alpha: breaking
changes are fine, so restructure for readability rather than minimise a diff.

## Choosing an issue

- Start with [`good first issue`](https://github.com/fa0311/better-tokuly/labels/good%20first%20issue); work that
  needs hands is [`help wanted`](https://github.com/fa0311/better-tokuly/labels/help%20wanted).
- Issues stay unassigned until someone takes one: comment that you are doing it and you are assigned. Issues
  labelled `agent:linux` or `agent:mac` belong to the development agents ([`docs/agents/collaboration.md`](docs/agents/collaboration.md)).
- One issue is one outcome. If yours grows, discuss the split on the issue first.

## Pull requests

- Open it against `main`, one concern per PR. The description says `Fixes #n` (or `Part of #n`) and what you checked.
- Review fixes go on the same PR as further commits.
- Run what your change touches before pushing:
  - `pnpm lint`, `pnpm typecheck`, `pnpm test` for web, mobile and shared packages;
  - `buf lint` when `proto/` changed;
  - `cargo test -p <crate>` from `backend/` for each crate you changed, and the crates that implement a changed
    proto service ([`backend/README.md`](backend/README.md)).
- Pull requests run only the light checks. The heavy end-to-end tests run nightly on `main` and on the commit a release
  is cut from; [`docs/develop/testing.md`](docs/develop/testing.md#ci) says what runs where.
- Screenshots are optional and generally not needed. If you add one, show test data only.
- Never put secrets, personal data or local paths in a commit, issue or PR.

## Conventions

- UI copy is Japanese first, English second, in a casual, friendly voice (「友達と位置情報共有を楽しもう!」).
- Docs follow [`docs/develop/writing-docs.md`](docs/develop/writing-docs.md): English, present state, each fact once.
- Use a maintained library rather than hand-writing what it does ([`docs/develop/backend/domain.md`](docs/develop/backend/domain.md)).
