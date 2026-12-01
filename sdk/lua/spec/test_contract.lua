--- Contract tests driven by sdk/contract/cases.json (no network).
-- Every language-neutral vector is replayed through the Lua client with an
-- in-process mock transport, asserting the same `expect` semantics the
-- reference mock server checks for other SDKs.
local tokuly = require("tokuly")
local errors = require("tokuly.errors")
local json = require("tokuly.json")
local envelope = require("tokuly.envelope")

local function open_cases()
  for _, path in ipairs({ "../contract/cases.json", "sdk/contract/cases.json" }) do
    local handle = io.open(path, "r")
    if handle then
      return handle
    end
  end
  error("cases.json not found (run from sdk/lua or the repo root)", 0)
end

local fh = open_cases()
local document = json.decode(fh:read("*a"))
fh:close()

-- Wire request bodies in cases.json are already protoJSON. Most map 1:1 to
-- SDK inputs, except bytes fields where the SDK takes raw byte strings.
local input_overrides = {
  ["cut-out-subject-bytes"] = { image = "\1\2\3" },
}

local recorded = {}
local by_path = {}
for _, case in ipairs(document.cases) do
  by_path[case.request.path] = case
end

local function mock_response(case)
  local response = case.response
  if response.bodyText ~= nil then
    return {
      status = response.status,
      headers = response.headers or {},
      body = response.bodyText,
    }
  end
  if response.stream ~= nil then
    local wire = {}
    for _, message in ipairs(response.stream.messages or {}) do
      wire[#wire + 1] = envelope.encode(0x00, json.encode(message))
    end
    local tail = response.stream["end"] or {}
    wire[#wire + 1] = envelope.encode(0x02, json.encode(tail))
    return {
      status = response.status,
      headers = response.headers or {},
      body = table.concat(wire),
    }
  end
  return {
    status = response.status,
    headers = response.headers or {},
    body = json.encode(response.body or {}),
  }
end

local function lower_headers(headers)
  local out = {}
  for name, value in pairs(headers or {}) do
    out[string.lower(name)] = value
  end
  return out
end

local function make_client(extra_headers)
  return tokuly.Client.new({
    base_url = "http://contract.invalid",
    access_token = "contract-token",
    perform = function(request)
      local body = request.body
      if request.headers["content-type"] == "application/connect+json" then
        -- Streaming request: unwrap the single data envelope.
        local dec = envelope.Decoder.new()
        dec:push(body)
        local env = dec:next_envelope()
        body = (env and env.flags == 0x00) and env.data or "{}"
      end
      recorded[#recorded + 1] = {
        method = request.method,
        path = request.url:match("^http://contract%.invalid(/.*)$"),
        headers = lower_headers(request.headers),
        body = json.decode(body),
      }
      local path = request.url:match("^http://contract%.invalid(/.*)$")
      local case = by_path[path]
      if not case then
        return {
          status = 404,
          headers = { ["content-type"] = "application/json" },
          body = json.encode({ code = "not_found", message = "no contract case" }),
        }
      end
      return mock_response(case)
    end,
    headers = extra_headers,
  })
end

for _, case in ipairs(document.cases) do
  local id = case.id
  recorded = {}
  local client = make_client()
  local req = case.request
  local input = input_overrides[id]
  if input == nil then
    -- Decode the wire body back to SDK input (bytes stay base64 here only
    -- when the SDK would emit them unchanged, e.g. no bytes fields).
    input = req.body or {}
  end

  if case.expect.kind == "success" then
    local result = client:call(req.service, req.method, input)
    check(type(result) == "table", id .. ": success returns table")
    check_equal(recorded[1].path, req.path, id .. ": request path")
    local want_headers = case.expect.requiredRequestHeaders
    if want_headers then
      for name, value in pairs(want_headers) do
        check_equal(recorded[1].headers[string.lower(name)], value,
          id .. ": header " .. name)
      end
    end
    if id == "auth-capabilities-success" then
      check_equal(result.capabilities.passkeysAvailable, true, id .. ": body")
    elseif id == "sign-in-nested-scalars" then
      check_equal(result.accessToken, "access-token", id .. ": token field")
      check_equal(recorded[1].body.client.platform, "PLATFORM_ANDROID", id .. ": enum")
      check_equal(recorded[1].body.addAccount, false, id .. ": false kept")
    elseif id == "follow-prefs-int64" then
      check_equal(recorded[1].body.muteSeconds, "3600", id .. ": int64 string")
    elseif id == "cut-out-subject-bytes" then
      check_equal(recorded[1].body.image, "AQID", id .. ": bytes base64")
    elseif id == "update-space-well-known-types" then
      check_equal(recorded[1].body.scheduledAt, "2026-12-01T10:00:00Z", id .. ": timestamp")
      check_equal(recorded[1].body.tags, { "study", "friends" }, id .. ": repeated")
    end
  elseif case.expect.kind == "error" then
    local ok, err = pcall(function()
      return client:call(req.service, req.method, input)
    end)
    check(not ok, id .. ": error raises")
    check(errors.is_tokuly_error(err), id .. ": TokulyError")
    check_equal(err.http_status, case.expect.status, id .. ": status")
    if case.expect.code then
      check_equal(err.code, case.expect.code, id .. ": code")
    end
    if case.expect.message then
      check_equal(err.message, case.expect.message, id .. ": message")
    end
    if case.expect.reason then
      check_equal(err.reason, case.expect.reason, id .. ": reason")
    end
    if case.expect.rawBody then
      check_equal(err.raw_body, case.expect.rawBody, id .. ": raw body")
    end
    if id == "connect-error" then
      check_equal(errors.find_detail(err, "google.protobuf.StringValue"),
        "RATE_LIMITED", id .. ": detail value")
    end
  elseif case.expect.kind == "stream" then
    local count = 0
    local first_user = nil
    for message in client:call_stream(req.service, req.method, input) do
      count = count + 1
      if message.location and message.location.userId and not first_user then
        first_user = message.location.userId
      end
    end
    check_equal(count, case.expect.messageCount, id .. ": message count")
    check_equal(recorded[1].path, req.path, id .. ": stream path")
    local want_headers = case.expect.requiredRequestHeaders
    if want_headers then
      for name, value in pairs(want_headers) do
        check_equal(recorded[1].headers[string.lower(name)], value,
          id .. ": header " .. name)
      end
    end
    if id == "watch-friend-locations-stream" then
      check_equal(first_user, "user-1", id .. ": first message")
    end
  elseif case.expect.kind == "streamError" then
    local ok, err = pcall(function()
      for _ in client:call_stream(req.service, req.method, input) do
      end
    end)
    check(not ok, id .. ": stream error raises")
    check(errors.is_tokuly_error(err), id .. ": TokulyError")
    check_equal(err.code, case.expect.code, id .. ": stream error code")
    check_equal(err.message, case.expect.message, id .. ": stream error message")
  else
    check(false, id .. ": unknown expect kind " .. tostring(case.expect.kind))
  end
end
