# Tokuly Nix SDK — protoJSON value helpers (pure).
#
# Connect JSON uses protoJSON field names (lowerCamelCase) and protoJSON
# scalar encodings. Nix has no protobuf runtime, so message *schemas* cannot
# be enforced at eval time; instead these helpers construct correctly-shaped
# protoJSON *values* and document the encoding contract next to each one.
# The authoritative schema remains the generated protobuf types (see the
# Tier 1 TypeScript SDK) and sdk/ir/api.json; the shell transport passes
# request bodies through byte-for-byte and never re-encodes them.
{ }:
let
  # int64/uint64 MUST be encoded as JSON strings (protoJSON); a Nix int
  # silently loses precision in some servers. Always wrap: int64 3600.
  int64 = n:
    assert builtins.isInt n;
    builtins.toString n;

  # bytes MUST be base64-encoded strings. Takes the base64 text (Nix cannot
  # base64-encode at eval time without nixpkgs lib; callers prepare it with
  # `base64 -w0 file`, see examples/). Fails fast on obvious non-base64.
  bytes = s:
    assert builtins.isString s;
    assert builtins.match "[A-Za-z0-9+/]*={0,2}" s != null;
    s;

  # google.protobuf.Timestamp MUST be RFC 3339 UTC ("2026-12-01T10:00:00Z").
  timestamp = s:
    assert builtins.isString s;
    assert builtins.match "[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\\.[0-9]+)?Z" s != null;
    s;

  # google.protobuf.Duration MUST be "3.2s" style.
  duration = s:
    assert builtins.isString s;
    assert builtins.match "-?[0-9]+(\\.[0-9]+)?s" s != null;
    s;

  # enum values are transmitted as their UPPER_SNAKE names (protoJSON).
  enum = name:
    assert builtins.isString name;
    name;

  # oneof: exactly one member present. oneof "questionId" "question-1"
  # builds { questionId = "question-1"; } and documents the constraint.
  oneof = fieldName: value: { ${fieldName} = value; };

  # Merge oneof-safe fragments: later fragments win; use for optional groups.
  merge = fragments: builtins.foldl' (a: b: a // b) { } fragments;
in { inherit int64 bytes timestamp duration enum oneof merge; }
