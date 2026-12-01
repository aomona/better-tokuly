# Tokuly SDK intermediate representation

`sdk/ir` は protobuf compiler が出力した `FileDescriptorSet` から生成する言語非依存 IR です。言語別 SDK は `.proto` テキストを直接 parse せず、この IR または generated protobuf type を使います。

## files

- `descriptors.bin` — `buf build --as-file-descriptor-set` の出力
- `api.json` — message / enum / service / RPC / field metadata
- `generate.py` — descriptor と IR の再生成 script
- `ir.test.mjs` — IR の整合性 test

## regenerate

```bash
python3 sdk/ir/generate.py
```

`api.json` には descriptor の SHA-256、全 message、全 enum、全 service、全 RPC が入ります。RPC entry は input/output type、streaming kind、Connect path、lowerCamelCase名を持ちます。

## English

`sdk/ir` is the language-neutral intermediate representation generated from the protobuf compiler's `FileDescriptorSet`. Language SDKs must consume this IR or generated protobuf types; they must not parse `.proto` source text directly.

- `descriptors.bin` is the binary `FileDescriptorSet` emitted by buf.
- `api.json` contains message, enum, service, RPC, field, streaming, and protoJSON naming metadata.
- `generate.py` regenerates both artifacts using only buf and the Python standard library.
- `ir.test.mjs` compares the IR with descriptor counts instead of hard-coding the current API size.

Regenerate with:

```bash
python3 sdk/ir/generate.py
```

CI runs the same regeneration and fails if `sdk/ir` or `sdk/catalog` drifts from the proto definitions.
