# Tokuly SDK 共通設計

このディレクトリには、Tokuly API を外部アプリケーションから使うための言語別 SDK を置きます。SDK はアプリ本体 (`apps/*`) には依存せず、`proto/tokuly` の公開 API に対するクライアントとして実装します。

## 基本方針

**言語をまたいだ実装コードは共通化せず、proto 由来の中間表現・生成ルール・contract test・エラー/認証/ストリーム仕様を共通化します。**

```text
proto/tokuly
  └─ buf / protoc
      ├─ sdk/ir/descriptors.bin   # FileDescriptorSet
      ├─ sdk/ir/api.json          # 言語非依存IR
      ├─ sdk/catalog/rpcs.json    # service/RPC索引
      └─ sdk/contract/cases.json  # 共通テストベクター
```

`.proto` を regex や独自 parser で読んではいけません。必ず compiler-validated な `FileDescriptorSet` から生成します。

## API coverage

SDK は一部の代表的な RPC だけでなく、`proto/tokuly` に定義された API surface 全体を対象にします。

- すべての unary RPC を、低レベル API の escape hatch だけでなく、言語らしい service/method API から呼べるようにします。
- server streaming RPC も抜け漏れなく管理し、言語の stream API で表現します。
- 現状の non-unary RPC は 4件で、すべて server streaming です。将来 client/bidi streaming が増えても IR の `kind` で拡張します。
- method wrapper や service descriptor は生成します。1150件以上ある RPC を手書きで拾いません。

## 型の方針

SDK は proto 定義を一次情報源にした generated protobuf type を使います。`any` / `map` / untyped object の wrapper だけで全RPCを呼べる状態は wire coverage の下書きとしては使えますが、公開 SDK の完成形ではありません。

- 言語の標準的な protobuf generator（または maintained wrapper）を使い、request/response message を型付きで公開します。
- service 単位の client API は generated service descriptor/type から作り、service 名・method 名の手書き文字列をユーザーに求めません。
- protobuf generator が事実上存在しない言語だけ、例外として protoJSON object API を許可します。その場合も README に「型付きではない例外」と明記します。
- message の validation/default/oneof/field名変換は generated protobuf schema の情報に従います。

## 言語 tier

「全言語対応」は「全言語に同じ機能を無理に入れる」ことではありません。protobuf runtime の成熟度に合わせて tier を分けます。

| tier | 対象 | 品質 |
| --- | --- | --- |
| Tier 1: typed protobuf SDK | TypeScript, Go, Rust, Python, Java, Kotlin, C#/.NET, C/C++, Swift, Dart, Ruby, PHP など | generated protobuf type、typed service client、unary + streaming、Connect binary/json |
| Tier 2: generated dynamic SDK | PowerShell, Perl, Lua, Julia, Nim, Erlang, Elixir, OCaml, Pascal, R など | protobuf runtime の有無に応じた dynamic message。全RPC wrapper、descriptorベース validation、streaming対応 |
| Tier 3: transport/bindings | shell系, Vim script, GAS, VBA, COBOL, Brainfuck, Scratch, なでしこ, Nix など | 「型付きSDK」と呼ばず、request builder / CLI / protoJSON client。対応範囲を README に明示 |

## transport / runtime の共通仕様

- リクエストは Connect RPC の `POST {baseUrl}/{fully.qualified.Service}/{Method}` です。
- Connect binary を優先し、Connect JSON は fallback または小規模 runtime 向けに使います。
- Connect JSON のフィールド名は protobuf の snake_case ではなく protoJSON の lowerCamelCase です。
- access token が設定されているときは `Authorization: Bearer <token>` を送ります。
- token は固定文字列または token provider で渡せるようにします。初版では SDK 自身の refresh token rotation は必須にしません。
- base URL、timeout/cancellation、client/platform 名を設定できるようにします。
- server streaming は Connect frame を incremental に decode します。完了まで全件 buffer する実装は stream API と呼びません。

## エラーの共通ルール

SDK はユーザーが機械的に分岐できるよう、次の情報を失わないでください。

- HTTP status
- Connect error の `code` / `message` / `details`
- response metadata / headers
- `x-tokuly-error` header の machine-readable reason
- JSON でない error body の raw text

Connect error response は通常のレスポンスとして返さず、その言語らしい例外/error として扱います。例外クラス名や error 表現は言語ごとの作法に合わせます。

## contract test

`sdk/contract/` に言語非依存の test vector と小さな mock server があります。SDK 実装は少なくとも次をテストしてください。

- request path が `{service}/{method}` になる
- Connect header と bearer token が送られる
- protoJSON lowerCamelCase を保持する
- nested message、enum、repeated、int64、bytes、Timestamp、oneof を schema に従って serialize できる
- success body を decode できる
- error の status/code/message/details/reason を保持する
- server streaming の data frame/end frame/error frameを処理できる

## 生成コードの管理

- generated code は commit します。
- 生成は reproducible にします。手書き修正を generated file に入れません。
- proto 更新時は `sdk/ir/generate.py` を実行し、descriptor hash と generated diff を確認します。
- root workspace や CI 設定への不要な統合は避け、各言語 SDK は独立 package にします。

## ディレクトリ構成

```text
sdk/
  ir/                  # descriptorと言語非依存IR
  catalog/             # 全service/RPC索引
  contract/            # 共通contract test
  <language>/
    README.md          # 日本語。install/build/test、例、support tier、制約
    examples/
    src/ or lib/
    generated/         # protobuf/IRから生成したコード
    test(s)/
```

## 参照実装

最初の参照実装は TypeScript SDK (`sdk/typescript`) とします。protobuf-es generated type、Connect typed client、contract test の3つがそろった形を Tier 1 の基準にします。

## バージョニング

各言語 SDK は `0.x` から始めます。`0.x` の間は言語ごとの API を必要に応じて変更してよいものの、wire protocol、全RPC coverage、エラー保持ルールはこの文書に合わせます。安定版にするときは公開 API・対応する Tokuly proto revision・minimum language runtime を README に明記します。

## English

This directory contains language-specific SDKs for the public Tokuly API. SDKs are clients of `proto/tokuly` and must not depend on the application implementations in `apps/*`.

The shared rule is: **share the protobuf-derived specification and verification, not implementation code across languages**. Buf/protoc produce the compiler-validated intermediate representation in `sdk/ir`, the RPC catalog in `sdk/catalog`, and language-neutral contract vectors in `sdk/contract`. Language SDKs must not parse `.proto` text with regular expressions or ad-hoc parsers.

SDKs must cover the whole API surface, not a small hand-picked subset. Unary RPCs should be exposed through idiomatic typed service clients; server-streaming RPCs should use the language's stream abstraction. Generated protobuf types are required where a maintained protobuf generator exists. Untyped object wrappers may be temporary wire-coverage drafts, but they are not the completed public SDK form.

Languages are grouped into tiers:

- **Tier 1, typed protobuf SDKs**: generated message types, typed service clients, unary and streaming support, Connect binary/JSON.
- **Tier 2, generated dynamic SDKs**: complete generated RPC coverage with descriptor-driven validation where a full static protobuf runtime is unavailable.
- **Tier 3, transport/bindings**: shell-like or constrained environments. These must not claim to be typed SDKs and must document their reduced contract.

Every SDK should preserve HTTP status, Connect code/message/details, response metadata, `x-tokuly-error`, and non-JSON error bodies. Base URL, bearer token or token provider, timeout/cancellation, and client platform metadata are configuration concerns shared across languages.

Generated code is committed and regenerated reproducibly. After proto changes, run `python3 sdk/ir/generate.py`; CI also regenerates the IR/catalog and fails on drift. The TypeScript SDK in `sdk/typescript` is the Tier 1 reference implementation.
