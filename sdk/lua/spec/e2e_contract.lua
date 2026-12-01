--- Live end-to-end check against the reference contract mock server.
-- Not part of spec/run.lua (needs node + curl + a running mock server).
-- Usage: TOKULY_E2E_URL=http://127.0.0.1:8080 texlua spec/e2e_contract.lua
-- Or: sh tools/e2e.sh   (starts/stops the mock server automatically)
package.path = "src/?.lua;src/?/init.lua;" .. package.path

local tokuly = require("tokuly")
local errors = require("tokuly.errors")
local json = require("tokuly.json")
local transport = require("tokuly.transport")

local base_url = os.getenv("TOKULY_E2E_URL")
assert(base_url and base_url ~= "", "TOKULY_E2E_URL is required")

local total = 0
local failed = 0
local function check(cond, message)
  total = total + 1
  if not cond then
    failed = failed + 1
    io.stderr:write("E2E FAIL: " .. message .. "\n")
  else
    print("E2E ok: " .. message)
  end
end

local client = tokuly.Client.new({
  base_url = base_url,
  access_token = "contract-token",
  perform = transport.curl_adapter(),
})

-- 1. Empty unary + bearer + protoJSON response.
local caps = client:call("tokuly.identity.v1.AuthService",
  "GetAuthCapabilities", {})
check(caps.capabilities.passkeysAvailable == true, "auth capabilities body")

-- 2. Nested message, enum, booleans.
local session = client:call("tokuly.identity.v1.AuthService", "SignIn", {
  identifier = "alice",
  password = "secret",
  client = {
    platform = "PLATFORM_ANDROID",
    deviceName = "Pixel 10",
    appVersion = "1.0.0",
    deviceId = "device-1",
    locale = "ja-JP",
    timeZone = "Asia/Tokyo",
  },
  addAccount = false,
})
check(session.accessToken == "access-token", "sign-in tokens")

-- 3. int64 as string round-trips through the real server schema.
client:call("tokuly.social.v1.FollowService", "UpdateFollowPrefs", {
  userId = "user-1",
  muted = true,
  muteSeconds = "3600",
  notifyLevel = "FOLLOW_NOTIFY_LEVEL_ALL",
})
check(true, "int64 enum update accepted")

-- 4. bytes: raw bytes in, base64 on the wire, accepted by the server.
client:call("tokuly.stamp.v1.StampLibraryService", "CutOutSubject", {
  image = "\1\2\3",
})
check(true, "bytes update accepted")

-- 5. Timestamp + repeated + enum.
do
  local ok, err = pcall(function()
    return client:call("tokuly.spaces.v1.SpaceService", "UpdateSpace", {
      spaceId = "space-1",
      title = "勉強会",
      tags = { "study", "friends" },
      setTags = true,
      audience = "SPACE_AUDIENCE_FRIENDS",
      scheduledAt = "2026-12-01T10:00:00Z",
    })
  end)
  check(ok, "timestamp update accepted: " .. tostring(not ok and err or ""))
end

-- 6. Oneof member serializes as exactly one protoJSON member.
client:call("tokuly.ask.v1.QuestionBoxService", "BlockSender", {
  questionId = "question-1",
})
check(true, "oneof request accepted")

-- 7. Connect error keeps code/message/details/reason over real HTTP.
do
  local ok, err = pcall(function()
    return client:call("tokuly.identity.v1.AuthService", "CheckHandle", {
      handle = "rate-limited",
    })
  end)
  check(not ok and errors.is_tokuly_error(err), "connect error raises TokulyError")
  check(err.code == "resource_exhausted", "e2e error code, got " .. tostring(err.code))
  check(err.reason == "RATE_LIMITED", "e2e x-tokuly-error, got " .. tostring(err.reason))
  check(errors.find_detail(err, "google.protobuf.StringValue") ~= nil, "e2e detail kept")
end

-- 8. Non-JSON gateway error keeps status + raw body.
do
  local ok, err = pcall(function()
    return client:call("tokuly.identity.v1.AuthService", "VerifyEmail", {
      token = "gateway-error",
    })
  end)
  check(not ok and err.http_status == 502, "e2e gateway status")
  check(err.raw_body == "bad gateway", "e2e gateway raw body")
end

-- 9. Server streaming: two messages over real HTTP framing.
do
  local ids = {}
  local ok, err = pcall(function()
    for message in client:call_stream("tokuly.geo.v1.LocationService",
      "WatchFriendLocations", {}) do
      if message.location and message.location.userId then
        ids[#ids + 1] = message.location.userId
      end
    end
  end)
  check(ok, "e2e stream completes: " .. tostring(not ok and err or ""))
  check(#ids == 2, "e2e stream message count, got " .. #ids)
end

-- 10. Streaming end error surfaces as TokulyError.
do
  local ok, err = pcall(function()
    for _ in client:call_stream("tokuly.geo.v1.LocationService",
      "WatchLiveShare", { token = "expired-token" }) do
    end
  end)
  check(not ok and err.code == "permission_denied",
    "e2e stream error, got " .. tostring(ok and "no-error" or err.code))
end

-- 11. The mock server saw the right path/headers for the first call.
do
  local pipe = io.popen("curl -s " .. base_url .. "/__contract/requests")
  local recorded = json.decode(pipe:read("*a") or "{}")
  pipe:close()
  local first = recorded.requests and recorded.requests[1]
  check(first ~= nil, "server recorded requests")
  if first then
    check(first.path == "/tokuly.identity.v1.AuthService/GetAuthCapabilities",
      "e2e recorded path, got " .. tostring(first.path))
    check(first.headers.authorization == "Bearer contract-token",
      "e2e recorded bearer token")
  end
end

print(string.format("E2E: %d checks, %d failures", total, failed))
os.exit(failed > 0 and 1 or 0)
