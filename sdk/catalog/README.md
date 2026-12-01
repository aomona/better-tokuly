# Tokuly RPC catalog

`rpcs.json` は `sdk/ir/api.json` と同じ `FileDescriptorSet` から生成される、全 service / RPC の機械可読カタログです。言語別 SDK はこのカタログまたは IR から service 定数や method wrapper を生成し、一部の API だけを手書きで拾う形にしません。

## 再生成

```bash
python3 sdk/ir/generate.py
```

生成物には次が含まれます。

- fully-qualified service 名
- RPC 名と lowerCamelCase 名
- Connect path (`/fully.qualified.Service/Method`)
- unary / streaming の種別
- request / response message 名
- descriptor SHA-256

## SDK での使い方

SDK は少なくともすべての unary RPC を呼べるようにします。server streaming RPC は `kind` を見て言語ごとの stream API にmapします。unsupported error にする例外がある場合でも、metadata として全件をカタログに残し、API が抜け落ちないようにします。

## English

`rpcs.json` is the machine-readable catalog of every Tokuly service and RPC. It is generated from the same descriptor hash as `sdk/ir/api.json` and includes service names, method names, lowerCamelCase names, Connect paths, streaming kinds, and request/response types.

Regenerate it with:

```bash
python3 sdk/ir/generate.py
```

Language SDKs should generate service constants and method wrappers from this catalog or from the full IR. Streaming methods must be represented by the language's stream abstraction where possible; unsupported exceptions must remain visible in metadata rather than silently disappearing.
