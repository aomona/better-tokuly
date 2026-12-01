# 参加する / Contributing

Tokuly に参加してくれてありがとう！ 動かし方は [README](README.md) の「動かす」、規約は各パッケージの README
（[`backend/`](backend/README.md)・[`apps/web/`](apps/web/README.md)・[`apps/mobile/`](apps/mobile/README.md)・[`packages/`](packages/README.md)）にあります。

## issue を選ぶ

- 最初は [`good first issue`](https://github.com/fa0311/better-tokuly/labels/good%20first%20issue)、手を借りたいものは [`help wanted`](https://github.com/fa0311/better-tokuly/labels/help%20wanted) が付いています。
- issue はふだん誰にも割り当てていません。取り組むときは issue に「やります」とコメントしてください。その人を担当に割り当てます。
- `agent:linux`・`agent:mac` の付いたものは開発エージェントの担当です（[`docs/collaboration.md`](docs/collaboration.md)）。
- 1 つの issue は 1 つの結果、1 つの PR は 1 つの関心ごとです。大きくなりそうなら先に issue で相談してください。

## PR

- `main` に向けて出し、本文に `Fixes #n`（または `Part of #n`）と確かめたことを書きます。
- 画面が変わるときは、スマホとデスクトップの日本語のスクリーンショットを付けます。写すのはテスト用のアカウントと作った内容だけにしてください。
- 出す前に手元で：
  - `pnpm lint`・`pnpm typecheck`・`pnpm test`（Web・モバイル・共有パッケージ）
  - `buf lint`（`proto/` を変えたとき）
  - `cargo test -p <触った crate>`（`backend/` を変えたとき。進め方は [`backend/README.md`](backend/README.md)）
- PR では軽いチェック（CI）だけが走ります。重い end-to-end テストは毎晩とリリース前に `main` で走ります。
- レビューで直すことは、同じ PR にコミットを足してください。
- 公開リポジトリです。秘密情報・個人情報・手元のパスは書かないでください。

UI の文言は日本語が先、英語が後です。気軽で明るい口調にしてください（「友達と位置情報共有を楽しもう!」）。

---

Thanks for joining! See the README for running it and each package's README for its rules. Pick an issue
labelled `good first issue` or `help wanted` and comment on it that you are taking it: issues stay
unassigned until then. One outcome per issue, one concern per PR against `main` with `Fixes #n`; UI changes
carry phone and desktop screenshots in Japanese with test data only. Run `pnpm lint`, `pnpm typecheck`,
`pnpm test`, `buf lint` and `cargo test -p <crate>` for what you touched. Pull requests run the light checks;
end-to-end tests run nightly and before releases. The repository is public: no secrets or personal data.
