--- Unit tests for descriptor-driven protoJSON validation/normalization.
local protojson = require("tokuly.protojson")
local json = require("tokuly.json")

-- snake_case and lowerCamelCase both accepted; wire uses lowerCamelCase.
local out = protojson.encode("tokuly.spaces.v1.UpdateSpaceRequest", {
  space_id = "space-1",
  title = "x",
  tags = { "study", "friends" },
  set_tags = true,
  audience = "SPACE_AUDIENCE_FRIENDS",
  scheduledAt = "2026-12-01T10:00:00Z",
})
check_equal(out.spaceId, "space-1", "snake key normalized")
check_equal(out.scheduledAt, "2026-12-01T10:00:00Z", "timestamp passes through")
check_equal(out.tags, { "study", "friends" }, "repeated kept")

-- int64: string preserved exactly; numbers stringified.
local follow = protojson.encode("tokuly.social.v1.UpdateFollowPrefsRequest", {
  user_id = "user-1",
  muted = true,
  mute_seconds = "3600",
  notify_level = "FOLLOW_NOTIFY_LEVEL_ALL",
})
check_equal(follow.muteSeconds, "3600", "int64 string preserved")
local follow2 = protojson.encode("tokuly.social.v1.UpdateFollowPrefsRequest", {
  mute_seconds = 3600,
})
check_equal(follow2.muteSeconds, "3600", "int64 number stringified")
local ok = pcall(protojson.encode, "tokuly.social.v1.UpdateFollowPrefsRequest", {
  mute_seconds = "3.5",
})
check(not ok, "int64 rejects decimals")

-- bytes: raw byte strings become base64 on the wire.
local cut = protojson.encode("tokuly.stamp.v1.CutOutSubjectRequest", {
  image = "\1\2\3",
})
check_equal(cut.image, "AQID", "bytes base64-encoded")

-- Nested message + enum name.
local signin = protojson.encode("tokuly.identity.v1.SignInRequest", {
  identifier = "alice",
  client = { platform = "PLATFORM_ANDROID", device_name = "Pixel" },
})
check_equal(signin.client.platform, "PLATFORM_ANDROID", "nested enum")
check_equal(signin.client.deviceName, "Pixel", "nested camel")

-- Enum by number resolves to name; unknown names rejected.
local by_number = protojson.encode("tokuly.identity.v1.SignInRequest", {
  client = { platform = 2 },
})
check(type(by_number.client.platform) == "string", "enum number resolves to name")
ok = pcall(protojson.encode, "tokuly.identity.v1.SignInRequest", {
  client = { platform = "PLATFORM_NOPE" },
})
check(not ok, "unknown enum name rejected")

-- Unknown fields rejected (descriptor-driven, not silent).
ok = pcall(protojson.encode, "tokuly.identity.v1.SignInRequest", {
  no_such_field = 1,
})
check(not ok, "unknown field rejected")
local good, message = protojson.validate("tokuly.identity.v1.SignInRequest", {
  no_such_field = 1,
})
check(good == false and type(message) == "string", "validate returns false+message")

-- Real oneof: at most one member (GetProfileRequest.by).
local one = protojson.encode("tokuly.identity.v1.GetProfileRequest", { user_id = "u-1" })
check_equal(one.userId, "u-1", "oneof single member ok")
ok = pcall(protojson.encode, "tokuly.identity.v1.GetProfileRequest", {
  user_id = "u-1",
  handle = "alice",
})
check(not ok, "oneof double-set rejected")

-- Empty table encodes as {} (protoJSON message), empty repeated as [].
check_equal(json.encode(protojson.encode("tokuly.identity.v1.SignInRequest", {})),
  "{}", "empty request is {}")
local with_empty = protojson.encode("tokuly.spaces.v1.UpdateSpaceRequest", { tags = {} })
check_equal(json.encode(with_empty), '{"tags":[]}', "empty repeated is []")

-- Timestamp accepts os.time() numbers.
local stamped = protojson.encode("tokuly.spaces.v1.UpdateSpaceRequest", {
  scheduled_at = 1796100000,
})
check(type(stamped.scheduledAt) == "string"
  and stamped.scheduledAt:match("^%d%d%d%d%-%d%d%-%d%dT") ~= nil,
  "timestamp number formatted, got " .. tostring(stamped.scheduledAt))

-- bool needs a boolean.
ok = pcall(protojson.encode, "tokuly.social.v1.UpdateFollowPrefsRequest", {
  muted = "yes",
})
check(not ok, "bool rejects string")

-- decode is lenient and schema-free.
local decoded = protojson.decode('{"capabilities":{"passkeysAvailable":true}}')
check_equal(decoded.capabilities.passkeysAvailable, true, "decode lenient")

-- Unknown message type rejected.
ok = pcall(protojson.encode, "tokuly.nope.v1.Nope", {})
check(not ok, "unknown message rejected")
