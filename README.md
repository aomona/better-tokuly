<img src="assets/icon.svg" width="64" height="64" alt="">

# Tokuly

[![CI](https://github.com/fa0311/better-tokuly/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/fa0311/better-tokuly/actions/workflows/ci.yml)
[![Stack](https://github.com/fa0311/better-tokuly/actions/workflows/stack.yml/badge.svg?branch=main)](https://github.com/fa0311/better-tokuly/actions/workflows/stack.yml)
[![End to end](https://github.com/fa0311/better-tokuly/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/fa0311/better-tokuly/actions/workflows/e2e.yml)

友達と位置情報共有を楽しもう! — 位置情報共有・チャット・ノート・動画・ライブ・ショートがひとつになったスーパーアプリ。
Bump（旧 Zenly）のような友達の地図を中心に、初代 Tokuly の機能をすべて引き継いで作り直しています。
バックエンドは Rust、アプリは Web・iOS / Android・配信スタジオ（デスクトップ）。`docker compose up -d` ひとつでセルフホストできます。

> **開発中（アルファ版）です。** 毎日大きく変わります。リリースは [Releases](https://github.com/fa0311/better-tokuly/releases) にあります。

動くもの: 地図とフレンド（ゴーストモード・足あと・よく行く場所）、チャット・通話、ノート・ストーリー、モーメント、
ショート、動画、ライブ配信、たまり場、コミュニティ、あそぶ予定、学校、質問箱、ミッション、スタンプ・絵文字、コイン、
検索・ニュース・通知、ミニアプリ。連合（ActivityPub）は設定でオンにします。使い方は下の English の「Run it」と
[`docs/operate/`](docs/operate/)、参加のしかたは [`CONTRIBUTING.md`](CONTRIBUTING.md)。

## What it is

A super app built around a live map of your friends (in the spirit of Bump / Zenly): location sharing, chat and
calls, notes, video, live streaming and shorts in one place. A ground-up rebuild of the original Tokuly that keeps
every one of its features. Alpha: it changes daily. Who it is for and the rules every feature follows:
[`docs/product.md`](docs/product.md).

## What runs

| Part | Where | What it is |
|---|---|---|
| Backend | `backend/` | Rust workspace, one crate per domain, one binary (`api`, `realtime`, `worker`, `migrate`) |
| API contract | `proto/` | Protobuf, served as Connect RPC / gRPC; the source of truth for every client |
| Web app | `apps/web` | TanStack Start PWA: every feature, the deck, admin and developer pages |
| Mobile / Desktop app | `apps/mobile` | Exact (`iOS` / `Android` / `macOS` / `Web`): contract UI and native Web / Apple / Android modules |
| Studio | `apps/studio` | Tauri desktop app for streamers: stream, chat moderation, overlays, polls, raids |
| Shared code | `packages/` | API client, platform-neutral logic, strings, realtime and WebRTC clients |
| Self-hosting | `compose.yaml`, `infra/` | Docker Compose stack; optional profiles `demo`, `monitoring`, `observability` |

Features: friends' map, accounts and profiles, chat and calls, notes and stories, moments, shorts, video, live,
spaces (voice rooms), communities, plans, school, ask and polls, quests and badges, stamps and emoji, coins,
search, news and notifications, mini apps, the Tokuly Bot (an AI account in chats, with an AI provider set up),
federation (ActivityPub with Misskey and Mastodon; off until the operator turns it on). Per-domain behaviour:
[`docs/domains/`](docs/domains/).

## Run it

Self-host with Docker Compose:

```sh
tools/init-env.sh        # writes .env with fresh secrets (--force starts over)
docker compose up -d     # http://localhost
```

Images come from the GitHub Container Registry: `edge` is the newest `main` build that passed the Stack workflow, or
set `TOKULY_VERSION` to a release. `docker compose up -d --build` builds from the checkout. Run `tools/init-env.sh`
again after an update that needs a new secret. Settings, memory sizing, backup, monitoring and the demo:
[`docs/operate/`](docs/operate/).

Develop (infrastructure natively or in Docker, server and web on the host):

```sh
tools/dev/infra.sh install && tools/dev/infra.sh up    # or: docker compose -f compose.dev.yaml up -d --wait
eval "$(tools/dev/infra.sh env)"
(cd backend && cargo run -p tokuly-server -- all)      # api + realtime + worker
pnpm install && pnpm proto:gen && pnpm dev:web         # http://localhost:3000
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `buf lint`, and `cargo test -p <crate>` from `backend/`;
what runs where and when: [`docs/develop/testing.md`](docs/develop/testing.md).

## Docs by audience

- Running a server: [`docs/operate/`](docs/operate/) (`configuration`, `hardware`, `backup`, `monitoring`, `demo`, `third-party`).
- Contributing: [`CONTRIBUTING.md`](CONTRIBUTING.md), then the rules of the area you touch: [`backend/README.md`](backend/README.md),
  [`apps/web/README.md`](apps/web/README.md), [`apps/mobile/README.md`](apps/mobile/README.md),
  [`apps/studio/README.md`](apps/studio/README.md), [`packages/README.md`](packages/README.md).
- Product and domains: [`docs/product.md`](docs/product.md), [`docs/domains/`](docs/domains/).
- Writing docs: [`docs/develop/writing-docs.md`](docs/develop/writing-docs.md). Agents: [`AGENTS.md`](AGENTS.md).

## Licence

[MIT](LICENSE). Sources of the bundled place and boundary data:
[`backend/crates/geo/data/README.md`](backend/crates/geo/data/README.md). The published `backend` image carries a
GPL-3.0-or-later FFmpeg as a separate program ([`docs/operate/third-party.md`](docs/operate/third-party.md)).
