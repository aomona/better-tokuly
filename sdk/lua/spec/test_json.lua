--- Unit tests for the vendored pure-Lua JSON module.
local json = require("tokuly.json")

check_equal(json.encode({}), "{}", "empty table encodes as object")
check_equal(json.encode({ b = 2, a = 1 }), '{"a":1,"b":2}', "object keys sorted")
check_equal(json.encode({ 1, 2, 3 }), "[1,2,3]", "array encodes")
check_equal(json.encode("hi"), '"hi"', "string encodes")
check_equal(json.encode("a\nb\t\"q\"\\"), '"a\\nb\\t\\"q\\"\\\\"', "escapes")
check_equal(json.encode("caf\xC3\xA9"), '"caf\xC3\xA9"', "utf-8 passes through")
check_equal(json.encode(3600), "3600", "integer number")
check_equal(json.encode(true), "true", "bool")
check_equal(
  json.encode({ capabilities = { passkeysAvailable = true } }),
  '{"capabilities":{"passkeysAvailable":true}}',
  "nested protoJSON"
)
check_equal(json.encode({ tags = {} }), '{"tags":{}}', "nested empty table is object")

check_equal(json.decode("{}"), {}, "decode empty object")
check_equal(json.decode('{"a":1,"b":[true,null,"x"]}').b[1], true, "decode nested")
check_equal(json.decode('"\\u00e9"'), "\xC3\xA9", "decode \\u escape to utf-8")
check_equal(json.decode('"A"'), "A", "decode string")
check_equal(json.decode('3600'), 3600, "decode integer")
check_equal(json.decode('-12.5e2'), -1250, "decode exponent")

local ok = pcall(json.decode, "{bad}")
check(not ok, "decode rejects invalid JSON")
ok = pcall(json.decode, '{"a":1} trailing')
check(not ok, "decode rejects trailing data")
ok = pcall(json.encode, { [1] = "a", b = "c" })
check(not ok, "encode rejects mixed keys")

-- Round trip through protoJSON-shaped data.
local wire = '{"spaceId":"space-1","tags":["study","friends"],"setTags":true,'
  .. '"audience":"SPACE_AUDIENCE_FRIENDS","scheduledAt":"2026-12-01T10:00:00Z"}'
local decoded = json.decode(wire)
check_equal(decoded.spaceId, "space-1", "round trip field")
check_equal(#decoded.tags, 2, "round trip repeated")
check_equal(json.decode(json.encode(decoded)), decoded, "encode/decode round trip")
