# Proto

`proto/` is the API contract: Protobuf over Connect RPC, the source of every client and the backend.
`buf lint` and `buf build` (repo root) stay clean, because every Rust build depends on them.

## Conventions

- `proto3`, package `tokuly.<domain>.v1`, file `proto/tokuly/<domain>/v1/<domain>.proto`.
- IDs are strings holding UUIDs. Shareable content also has an 11-character `short_id`; RPCs accept either
  (`tokuly_core::ids::Ref`).
- Times are `google.protobuf.Timestamp`; durations are `*_seconds` / `*_ms` integers.
- Lists take `tokuly.common.v1.PageRequest page` and return `PageInfo page`.
- Reuse the shared types of `tokuly/common/v1/common.proto` (`UserSummary`, `ChannelSummary`, `Author`,
  `Image`, `Visibility`, `SubjectRef`, `StampRef`, `LatLng`) and `tokuly.media.v1.Attachment` /
  `LinkPreview` for media.
- Enum values are `TYPE_NAME_VALUE`, with `TYPE_NAME_UNSPECIFIED = 0`.
- Errors are a Connect code plus a SCREAMING_SNAKE reason in the `x-tokuly-error` header; clients localize
  by the reason.
- Rules about one request field (lengths, ranges, formats, list sizes, IDs) are `buf.validate` annotations
  with a `(tokuly.common.v1.reason)`, not handler code ([validation](validation.md)).
- A domain's realtime pushes are a `oneof` inside its `<Domain>Event` message. The gateway carries it by its
  full name (`tokuly.realtime.v1.Event { type, payload }`): keep the name. A first event message is
  registered in three places ([realtime pushes](backend/cross-domain.md#realtime-pushes)).
- `buf breaking --against '.git#branch=main'` checks wire and JSON compatibility (`WIRE_JSON`). A tightened `buf.validate` rule passes it
  but rejects what older clients send: say so in the pull request.

## Comments

The comments are the API reference: the generated reference and the TypeScript types carry them.

- **Package header** (file top, before `package`): purpose in one sentence; conventions of the package (who
  may call, time zone/date formats, pagination, ordering) as bullets; reasons every RPC may return besides
  its own. Model: `school.proto`.
- **Service**: one sentence. **RPC**: what it does and who may call it when not "any signed-in user";
  `Errors: REASON, REASON.` listing every reason the handler can return that is **not** already carried by
  a `buf.validate` rule's reason (rules show in the reference). Same format in all packages. Verify reasons
  against `backend/crates/<d>/src` (`bail!`/`ensure!`/`AppError::…`), not by guessing.
- **Message**: one sentence when its purpose is not its name; requests/responses of simple RPCs need none.
- **Field**: only what the name does not say: unit, default semantics, who sees it, lifetime, nullability,
  relation to another field. Do **not** restate length/range/format rules a `buf.validate` annotation
  carries.
- **Enum**: one sentence on the enum; values only when not obvious; `_UNSPECIFIED = 0` stays uncommented.
- **Realtime events** (`oneof` in `<Domain>Event`): when it is sent and to whom.
- No history, dates, issue numbers, UI wording or implementation tours; English; Japanese only as product
  names. Links to docs use repo paths (`docs/domains/<d>.md`, `docs/develop/validation.md`).
- A comment-only change leaves the descriptors identical apart from source info: `buf breaking
  --against '.git#branch=main'` stays clean and the generated API changes only in its comments.
