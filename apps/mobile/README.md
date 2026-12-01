# Tokuly Mobile (`@tokuly/mobile` · Exact Rewrite)

Exact (`https://github.com/expo/exact`) で完全に書き直された、Tokuly のマルチプラットフォームクライアント（iOS / iPadOS / macOS / Android / Web PWA）です。

- **UI**: Contract (`.contract`) + Forma (`.forma`) による宣言的ネイティブレイアウト（6 タブ・全 32 エリア）
- **Data / RPC**: Connect-RPC (`application/proto`, `@bufbuild/protobuf`) を直接利用する純粋 TypeScript データ層（Node / DOM 非依存のポータブルコード）
- **Native Modules**: Web ABI v1 (`modules/web/index.js`)・Apple Swift (`modules/apple/TokulyModule.swift`, iOS & macOS)・Android Kotlin (`modules/android/{Module,Modules}.kt`)
- **Pinned Exact Runtime**: [`EXACT_REF`](EXACT_REF)（`scripts` / `host` / `packages` は `.exact/checkout` へリンク、`.exact/checkout` と `gen` は `.gitignore` 管理）

## Quick Start

ルートおよび `apps/mobile` ディレクトリで以下を実行します。

```sh
pnpm install
pnpm --filter @tokuly/api run generate      # packages/api/src/gen を生成
cd apps/mobile
bun exact.mjs web                           # モックサーバー + Exact Web UI をローカル起動
```

### 主なコマンド (`apps/mobile`)

| コマンド | 内容 |
| --- | --- |
| `bun exact.mjs contract build app.contract --json --errors-only` | 全 `.contract` UI 宣言のコンパイル・型チェック |
| `bun exact.mjs forma check .` | `app.forma` カラートークン・ライト/ダークコントラスト検査 |
| `pnpm exec tsc --noEmit` | TypeScript データ層の厳格型検査 |
| `bun test src/` | 全 35 テストファイル（セッション・Vault・全 32 機能・ネイティブモジュール）の実行 |
| `bun exact.mjs test web` | モックサーバー付きのヘッドレス Chromium 統合テスト (`app.test.contract`) |
| `bun exact.mjs verify web` | 390x844 / 1280x900・ライト/ダーク・AX・53px 最大テキストサイズ検証 + 再起動復元確認 |
| `bun exact.mjs web-build --out dist` | 本番用 Web バンドル出力 |
| `bun exact.mjs ios` / `mac` / `android` | 各ネイティブプラットフォーム向けビルド・起動 |
| `bun scripts/sync-strings.mjs` | `@tokuly/i18n` から `strings/{ja,en}.json` を同期 |
| `bun scripts/licenses.mjs` | OSS ライセンス一覧 (`src/data/generated/licenses.json`) を生成 |

## Architecture

```text
apps/mobile/
├── app.json                 Exact マニフェスト（アプリID、文字列設定、ネイティブモジュール宣言）
├── app.forma                ライト/ダーク両対応・WCAG 検証済みデザイントークン
├── app.contract             ルート定義 (6タブ / 全ルート)、セッションゲート、各画面ルーティング
├── app.test.contract        統合 E2E テストスイート（複数アカウント・年齢ゲート・画面遷移）
├── app.ts                   Exact データホストエントリ（ソース解答・ライフサイクル・リアルタイム購読）
├── EXACT_REF                ピン留めされた Exact コミット SHA
├── assets/                  アプリアイコン・スプラッシュアセット
├── modules/
│   ├── apple/TokulyModule.swift       Swift ExactModule（iOS/macOS MapKit・AVFoundation・WebKit・Call deadline）
│   ├── android/Module.kt & Modules.kt Kotlin ExactModule & NativeModules（MediaMuxer・WebView・Canvas）
│   └── web/index.js                   Web Native Module ABI v1（tokuly-map / tokuly-rtc-view / later API）
├── scripts/
│   ├── sync-strings.mjs     @tokuly/i18n -> strings/{ja,en}.json 同期
│   └── licenses.mjs         ワークスペース依存 OSS ライセンス抽出
├── strings/                 ja.json / en.json ローカライズバンドル
├── tests/mock-server.ts     オフライン/CI 検証用 Tokuly Connect-RPC + WebSocket モックサーバー
└── src/
    ├── ui/                  共通 Contract コンポーネント + features/<area>.contract (32 エリア)
    └── data/                コアデータ層 (vault, rpc, realtime, session, native, config, errors, lifecycle, upload)
                             + features/<area>.ts & __tests__/<area>.test.ts (32 エリア)
```

## Implemented Feature Areas (32 / 32)

- **タブ**: `map`, `feed`, `chat`, `friends`, `notifications`, `me`（セッション・マルチアカウント・OSS ライセンス・設定・全ハブ）
- **地図・行動・予定**: `map`, `places`, `footprints`, `history`, `plans`, `quest`, `school`, `stamps`
- **フィード・動画・交流**: `notes`, `stories`, `shorts`, `video`, `live`, `engagement`, `news`, `moments`, `ask`
- **コミュニティ・ソーシャル**: `profile`, `community`, `federation`, `emoji`, `search`, `spaces`
- **基盤・安全・ユーティリティ**: `session`, `settings`, `wallet`, `miniapps`, `media`, `web`

## Custom Native Modules (`tokuly-*`)

1. **`tokuly-map`** (`app.json` `"modules"` 登録 / `map.contract`, `footprints.contract`): MapKit (Apple)・Native Canvas (Android)・レスポンシブ Shadow DOM (Web)。
2. **`tokuly-rtc-view`** (`app.json` `"modules"` 登録 / `chat.contract`, `live.contract`, `spaces.contract`): 音声・ビデオ通話・配信・音声スペースステージビュー。
3. **`tokuly-trim`** (`src/data/native.ts` / `media.ts`): `AVAssetExportSession` (Apple)・`MediaExtractor`/`MediaMuxer` (Android)・範囲仕様バリデーション (Web)。
4. **`tokuly-call-deadline`** (`src/data/native.ts` / `chat.ts`): 呼び出しタイムアウトのシステムスケジューリング（`context.after` / topic 通知）。
5. **`tokuly-web-data`** (`src/data/native.ts` / `web.ts`): WebView キャッシュ・Cookie・Origin Cache Storage 消去（アカウント保管庫 `tokuly_vault` は保護）。

## Security & Portability Invariants

- **マルチアカウント隔離**: Vault (`vault.ts`) はサーバーオリジン単位でセッションを分離し、世代番号 `authGen` (`rpc.ts`) でアカウント切替・サインアウト後の遅延応答を破棄します。
- **未成年保護 (`<13` / `<18`)**: 13 歳未満のサインイン・登録ブロック (`TooYoungGate`)、生年月日未設定ゲート (`BirthdateGate`)、公開範囲クランプ、未成年による課金・払い出し・外部連合操作のブロック。
- **Web Handoff 検証**: [`verifyHandoffTargetUrl`](src/data/native.ts) および [`web.ts`](src/data/features/web.ts) でクロスオリジン・`//`・`\`・危険スキームを厳格に拒否。
- **Exact ポータビリティ**: `src/data/**`（テスト除く）では `Date.now`・`setInterval`・`window`・`document`・`node:*` を使用せず、プラットフォーム独立を維持しています。
