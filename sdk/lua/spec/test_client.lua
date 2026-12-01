--- Client tests against an in-process mock transport (no network).
local tokuly = require("tokuly")
local errors = require("tokuly.errors")
local json = require("tokuly.json")
local envelope = require("tokuly.envelope")

local recorded = {}
local function mock_perform(stub)
  recorded = {}
  return function(request)
    recorded[#recorded + 1] = {
      url = request.url,
      method = request.method,
      headers = request.headers,
      body = request.body,
    }
    return stub(request)
  end
end

local function ok_response(body_table)
  return {
    status = 200,
    headers = { ["content-type"] = "application/json" },
    body = json.encode(body_table),
  }
end

-- Unary: path, headers, bearer token, lowerCamelCase, decode.
do
  local client = tokuly.Client.new({
    base_url = "https://api.tokuly.example/",
    access_token = "contract-token",
    client_platform = "lua-test",
    perform = mock_perform(function()
      return ok_response({ capabilities = { passkeysAvailable = true } })
    end),
  })
  local auth = client:service("tokuly.identity.v1.AuthService")
  local caps = auth:getAuthCapabilities({})
  check_equal(caps.capabilities.passkeysAvailable, true, "unary decode")
  check_equal(recorded[1].url,
    "https://api.tokuly.example/tokuly.identity.v1.AuthService/GetAuthCapabilities",
    "request path")
  check_equal(recorded[1].headers["content-type"], "application/json", "unary content-type")
  check_equal(recorded[1].headers["connect-protocol-version"], "1", "protocol version")
  check_equal(recorded[1].headers["authorization"], "Bearer contract-token", "bearer token")
  check_equal(recorded[1].headers["x-tokuly-client"], "lua-test", "client platform")
  check_equal(json.decode(recorded[1].body), {}, "empty body encodes {}")
end

-- lowerCamelCase method spelling + function token provider + timeout header.
do
  local client = tokuly.Client.new({
    base_url = "https://api.tokuly.example",
    access_token = function()
      return "dynamic-token"
    end,
    timeout_ms = 1500,
    perform = mock_perform(function()
      return ok_response({ accessToken = "a", refreshToken = "r" })
    end),
  })
  local auth = client:service("tokuly.identity.v1.AuthService")
  local res = auth:signIn({
    identifier = "alice",
    password = "secret",
    client = { platform = "PLATFORM_ANDROID", device_name = "Pixel" },
  })
  check_equal(res.accessToken, "a", "camel spelling works")
  local sent = json.decode(recorded[1].body)
  check_equal(sent.client.platform, "PLATFORM_ANDROID", "nested enum kept")
  check_equal(sent.client.deviceName, "Pixel", "snake normalized to camel")
  check_equal(recorded[1].headers["authorization"], "Bearer dynamic-token", "token provider")
  check_equal(recorded[1].headers["connect-timeout-ms"], "1500", "timeout header")
  -- Original spelling works too.
  local res2 = auth:SignIn({ identifier = "b" })
  check_equal(type(res2), "table", "Original spelling works")
end

-- Connect error preserves code/message/details/reason.
do
  local client = tokuly.Client.new({
    base_url = "https://x.example",
    perform = mock_perform(function()
      return {
        status = 429,
        headers = {
          ["content-type"] = "application/json",
          ["x-tokuly-error"] = "RATE_LIMITED",
        },
        body = json.encode({
          code = "resource_exhausted",
          message = "too many handle checks",
          details = { { type = "google.protobuf.StringValue", value = "RATE_LIMITED" } },
        }),
      }
    end),
  })
  local ok, err = pcall(function()
    return client:call("tokuly.identity.v1.AuthService", "CheckHandle", { handle = "x" })
  end)
  check(not ok, "error raises")
  check(errors.is_tokuly_error(err), "error is TokulyError")
  check_equal(err.code, "resource_exhausted", "error code")
  check_equal(err.message, "too many handle checks", "error message")
  check_equal(err.http_status, 429, "error http status")
  check_equal(err.reason, "RATE_LIMITED", "x-tokuly-error reason")
  check_equal(err.details[1].type, "google.protobuf.StringValue", "detail type")
  check_equal(err.details[1].value, "RATE_LIMITED", "detail value")
  check(tostring(err):find("resource_exhausted") ~= nil, "tostring renders code")
end

-- Non-JSON gateway error keeps status + raw body.
do
  local client = tokuly.Client.new({
    base_url = "https://x.example",
    perform = mock_perform(function()
      return {
        status = 502,
        headers = { ["content-type"] = "text/plain" },
        body = "bad gateway",
      }
    end),
  })
  local ok, err = pcall(function()
    return client:call("tokuly.identity.v1.AuthService", "VerifyEmail", { token = "t" })
  end)
  check(not ok, "gateway error raises")
  check_equal(err.http_status, 502, "gateway status")
  check_equal(err.raw_body, "bad gateway", "gateway raw body")
end

-- Streaming success: two data frames + end frame, incremental chunks.
do
  local wire = envelope.encode(0x00, json.encode({ location = { userId = "user-1" } }))
    .. envelope.encode(0x00, json.encode({ location = { userId = "user-2" } }))
    .. envelope.encode(0x02, json.encode({ metadata = {} }))
  -- Split mid-envelope to prove incremental framing.
  local chunks = { wire:sub(1, 10), wire:sub(11, 40), wire:sub(41) }
  local client = tokuly.Client.new({
    base_url = "https://x.example",
    perform = mock_perform(function()
      return {
        status = 200,
        headers = { ["content-type"] = "application/connect+json" },
        body_chunks = chunks,
      }
    end),
  })
  local seen_headers = nil
  local ids = {}
  for message in client:call_stream("tokuly.geo.v1.LocationService",
    "WatchFriendLocations", {}, {
      on_headers = function(h)
        seen_headers = h
      end,
    }) do
    ids[#ids + 1] = message.location.userId
  end
  check_equal(ids, { "user-1", "user-2" }, "stream messages in order")
  check_equal(recorded[1].headers["content-type"], "application/connect+json", "stream content-type")
  check(seen_headers ~= nil, "on_headers called")
end

-- Streaming end error raises TokulyError with code/message.
do
  local wire = envelope.encode(0x02, json.encode({
    error = { code = "permission_denied", message = "location sharing is disabled" },
  }))
  local client = tokuly.Client.new({
    base_url = "https://x.example",
    perform = mock_perform(function()
      return {
        status = 200,
        headers = { ["content-type"] = "application/connect+json" },
        body = wire,
      }
    end),
  })
  local ok, err = pcall(function()
    for _ in client:call_stream("tokuly.geo.v1.LocationService",
      "WatchLiveShare", { token = "expired-token" }) do
    end
  end)
  check(not ok and errors.is_tokuly_error(err), "stream error raises TokulyError")
  check_equal(err.code, "permission_denied", "stream error code")
  check_equal(err.message, "location sharing is disabled", "stream error message")
end

-- Missing end-stream is a protocol error.
do
  local client = tokuly.Client.new({
    base_url = "https://x.example",
    perform = mock_perform(function()
      return {
        status = 200,
        headers = { ["content-type"] = "application/connect+json" },
        body = envelope.encode(0x00, json.encode({ a = 1 })),
      }
    end),
  })
  local ok, err = pcall(function()
    for _ in client:call_stream("tokuly.geo.v1.LocationService",
      "WatchFriendLocations", {}) do
    end
  end)
  check(not ok, "missing end-stream raises")
end

-- Compressed frames are rejected (no compression negotiated).
do
  local client = tokuly.Client.new({
    base_url = "https://x.example",
    perform = mock_perform(function()
      return {
        status = 200,
        headers = { ["content-type"] = "application/connect+json" },
        body = envelope.encode(0x01, "junk"),
      }
    end),
  })
  local ok, err = pcall(function()
    for _ in client:call_stream("tokuly.geo.v1.LocationService",
      "WatchFriendLocations", {}) do
    end
  end)
  check(not ok and err.code == "unimplemented", "compressed frame rejected")
end

-- Unknown service/method/kind-mismatch errors.
do
  local client = tokuly.Client.new({
    base_url = "https://x.example",
    perform = mock_perform(function()
      return ok_response({})
    end),
  })
  local ok = pcall(function()
    return client:call("tokuly.nope.v1.Nope", "Nope", {})
  end)
  check(not ok, "unknown service rejected")
  ok = pcall(function()
    return client:call("tokuly.identity.v1.AuthService", "Nope", {})
  end)
  check(not ok, "unknown method rejected")
  ok = pcall(function()
    return client:call("tokuly.geo.v1.LocationService", "WatchFriendLocations", {})
  end)
  check(not ok, "streaming via call rejected")
  ok = pcall(function()
    return client:call_stream("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {})
  end)
  check(not ok, "unary via call_stream rejected")
end

-- Client-side validation errors surface before any HTTP.
do
  local calls = 0
  local client = tokuly.Client.new({
    base_url = "https://x.example",
    perform = mock_perform(function()
      calls = calls + 1
      return ok_response({})
    end),
  })
  local ok, err = pcall(function()
    return client:call("tokuly.identity.v1.AuthService", "GetAuthCapabilities", {
      bogus = 1,
    })
  end)
  check(not ok and err.code == "invalid_argument", "validation error code")
  check_equal(calls, 0, "no HTTP on validation failure")
end

-- Service proxy exposes generated methods; services list matches sdk/catalog/rpcs.json.
do
  local function open_rpcs()
    for _, path in ipairs({ "../catalog/rpcs.json", "sdk/catalog/rpcs.json" }) do
      local handle = io.open(path, "r")
      if handle then
        return handle
      end
    end
    error("rpcs.json not found (run from sdk/lua or the repo root)", 0)
  end
  local fh = open_rpcs()
  local expected = json.decode(fh:read("*a"))
  fh:close()
  local want_services = expected.serviceCount
  local want_methods = expected.methodCount
  local want_streaming_services = 0
  local want_geo_streams = nil
  for _, service in ipairs(expected.services) do
    local streams = 0
    for _, method in ipairs(service.methods) do
      if method.kind ~= "unary" then
        streams = streams + 1
      end
    end
    if streams > 0 then
      want_streaming_services = want_streaming_services + 1
    end
    if service.name == "tokuly.geo.v1.LocationService" then
      want_geo_streams = streams
    end
  end
  local names = tokuly.services()
  check_equal(#names, want_services, "service count matches catalog")
  check_equal(tokuly.catalog.service_count, want_services, "catalog service_count matches rpcs.json")
  local total_methods = 0
  local got_streaming_services = 0
  for _, entry in ipairs(tokuly.catalog.services) do
    total_methods = total_methods + #entry.methods
    for _, method in ipairs(entry.methods) do
      if method.kind ~= "unary" then
        got_streaming_services = got_streaming_services + 1
        break
      end
    end
  end
  check_equal(total_methods, want_methods, "RPC count matches catalog")
  check_equal(tokuly.catalog.method_count, want_methods, "catalog method_count matches rpcs.json")
  check_equal(got_streaming_services, want_streaming_services, "streaming service count matches catalog")
  local kinds = require("tokuly.services").kinds("tokuly.geo.v1.LocationService")
  check_equal(kinds.server_streaming, want_geo_streams, "geo stream count matches catalog")
end
