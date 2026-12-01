--- Tokuly Lua SDK: Connect-JSON client for the whole Tokuly API surface.
--
-- Tier 2 generated dynamic SDK: every service/method comes from the
-- generated catalog (sdk/ir + sdk/catalog derived, counts match
-- sdk/catalog/rpcs.json) - no hand-written method names. Request shapes are validated
-- against the generated descriptor schema (protojson); responses are
-- protoJSON tables.
--
-- Transport is synchronous/blocking (idiomatic Lua; LuaSocket or any
-- injected perform function). Server-streaming RPCs return a Lua iterator
-- that decodes Connect envelopes incrementally:
--
--   local client = tokuly.Client.new({ base_url = "https://api.tokuly.example" })
--   local auth = client:service("tokuly.identity.v1.AuthService")
--   local caps = auth:getAuthCapabilities({})
--   for msg in client:service("tokuly.geo.v1.LocationService")
--       :watchFriendLocations({}) do
--     print(msg.location.userId)
--   end
local tokuly = {}

tokuly._VERSION = "0.1.0"
tokuly.PROTOCOL_VERSION = "1"

local errors = require("tokuly.errors")
local json = require("tokuly.json")
local base64 = require("tokuly.base64")
local envelope = require("tokuly.envelope")
local protojson = require("tokuly.protojson")
local catalog = require("tokuly.catalog")

tokuly.errors = errors
tokuly.catalog = catalog

-- Method lookup tables built once from the generated catalog.
local services_by_name = {}
local methods_by_service = {}
for _, service in ipairs(catalog.services) do
  services_by_name[service.name] = service
  local by_name = {}
  for _, method in ipairs(service.methods) do
    by_name[method.name] = method
    by_name[method.camel_name] = method
  end
  methods_by_service[service.name] = by_name
end

--- Lists all fully-qualified service names (count matches the generated catalog).
function tokuly.services()
  local names = {}
  for _, service in ipairs(catalog.services) do
    names[#names + 1] = service.name
  end
  return names
end

local function trim_trailing_slash(url)
  return (url:gsub("/+$", ""))
end

local function resolve_token(token)
  if type(token) == "function" then
    return token()
  end
  return token
end

local function decode_details(details)
  local out = {}
  if type(details) ~= "table" then
    return out
  end
  for _, detail in ipairs(details) do
    if type(detail) == "table" and type(detail.type) == "string" then
      local value = detail.value
      if type(value) == "string" then
        local ok, raw = pcall(base64.decode, value)
        if ok then
          value = raw
        end
      end
      out[#out + 1] = { type = detail.type, value = value }
    end
  end
  return out
end

local function reason_from(headers)
  if not headers then
    return nil
  end
  for name, value in pairs(headers) do
    if string.lower(name) == "x-tokuly-error" then
      if type(value) == "table" then
        return value[1]
      end
      return value
    end
  end
  return nil
end

--- Parses a non-2xx response into a TokulyError.
-- wire_error is the optional parsed end-stream error for streams.
local function as_error(status, headers, body, wire_error)
  headers = headers or {}
  local reason = reason_from(headers)
  if wire_error ~= nil then
    local code = wire_error.code or errors.http_to_code[status] or "unknown"
    return errors.new({
      code = code,
      message = (wire_error.message ~= nil) and tostring(wire_error.message) or "",
      http_status = status,
      details = decode_details(wire_error.details),
      reason = reason,
      headers = headers,
    })
  end
  if type(body) == "string" and body:match("^%s*{") then
    local ok, parsed = pcall(json.decode, body)
    if ok and type(parsed) == "table" and type(parsed.code) == "string" then
      return errors.new({
        code = parsed.code,
        message = (parsed.message ~= nil) and tostring(parsed.message) or "",
        http_status = status,
        details = decode_details(parsed.details),
        reason = reason,
        headers = headers,
      })
    end
  end
  -- Non-JSON body (e.g. a gateway returning "bad gateway" as text/plain):
  -- keep the HTTP status and the raw text, like every other Tokuly SDK.
  return errors.new({
    code = errors.http_to_code[status] or "unknown",
    message = (type(body) == "string" and body ~= "") and body or ("HTTP " .. tostring(status)),
    http_status = status,
    reason = reason,
    headers = headers,
    raw_body = body,
  })
end

local function check_content_type(headers, expected_prefix, status, body)
  local content_type = nil
  for name, value in pairs(headers or {}) do
    if string.lower(name) == "content-type" then
      content_type = tostring(value):lower()
      break
    end
  end
  if content_type ~= nil and not content_type:find(expected_prefix, 1, true) then
    error(as_error(status, headers, body), 0)
  end
end

local Client = {}
Client.__index = Client

--- Creates a client. Options:
--   base_url (required)  e.g. "https://api.tokuly.example"
--   access_token         bearer string, or function() -> string|nil
--   client_platform      sent as x-tokuly-client (e.g. "lua/0.1.0")
--   timeout_ms           sent as Connect-Timeout-Ms and to the transport
--   headers              extra request headers table
--   perform              function(request) -> { status, headers, body }.
--                        Defaults to LuaSocket; inject a stub in tests.
function tokuly.Client_new(options)
  options = options or {}
  if not options.base_url or options.base_url == "" then
    error(errors.new({ code = "invalid_argument", message = "base_url is required" }), 0)
  end
  local perform = options.perform
  if perform == nil then
    local transport = require("tokuly.transport")
    perform = transport.luasocket_adapter()
  end
  local self = setmetatable({
    base_url = trim_trailing_slash(options.base_url),
    access_token = options.access_token,
    client_platform = options.client_platform,
    timeout_ms = options.timeout_ms,
    extra_headers = options.headers or {},
    perform = perform,
  }, Client)
  return self
end

tokuly.Client = { new = tokuly.Client_new }

function Client:_headers(content_type)
  local headers = {
    ["content-type"] = content_type,
    ["connect-protocol-version"] = tokuly.PROTOCOL_VERSION,
    ["user-agent"] = errors.USER_AGENT,
  }
  local token = resolve_token(self.access_token)
  if token and token ~= "" then
    headers["authorization"] = "Bearer " .. token
  end
  if self.client_platform then
    headers["x-tokuly-client"] = self.client_platform
  end
  if self.timeout_ms then
    headers["connect-timeout-ms"] = tostring(self.timeout_ms)
  end
  for name, value in pairs(self.extra_headers) do
    headers[string.lower(name)] = value
  end
  return headers
end

function Client:_find_method(service_name, method_name)
  local service = services_by_name[service_name]
  if not service then
    error(errors.new({
      code = "unimplemented",
      message = "unknown service " .. tostring(service_name),
    }), 0)
  end
  local method = type(method_name) == "string"
    and methods_by_service[service_name][method_name]
    or nil
  if not method then
    error(errors.new({
      code = "unimplemented",
      message = "unknown method " .. tostring(method_name)
        .. " for service " .. service_name,
    }), 0)
  end
  return method
end

local function build_unary_body(method, body)
  local normalized = protojson.encode(method.request_type, body or {})
  return json.encode(normalized)
end

--- Calls a unary RPC. Returns the decoded protoJSON response table.
-- Raises TokulyError on Connect errors, gateway errors, and transport
-- failures. method_name accepts "GetAuthCapabilities" or
-- "getAuthCapabilities".
function Client:call(service_name, method_name, body, options)
  local method = self:_find_method(service_name, method_name)
  if method.kind ~= "unary" then
    error(errors.new({
      code = "unimplemented",
      message = method.name .. " is server-streaming: use call_stream",
    }), 0)
  end
  options = options or {}
  local request = {
    url = self.base_url .. method.path,
    method = "POST",
    headers = self:_headers("application/json"),
    body = build_unary_body(method, body),
    timeout_ms = options.timeout_ms or self.timeout_ms,
  }
  for name, value in pairs(options.headers or {}) do
    request.headers[string.lower(name)] = value
  end
  local response = self.perform(request)
  local status = response.status or 0
  local resp_headers = response.headers or {}
  local resp_body = response.body or ""
  if status < 200 or status >= 300 then
    error(as_error(status, resp_headers, resp_body), 0)
  end
  check_content_type(resp_headers, "application/json", status, resp_body)
  if resp_body:match("^%s*$") then
    return {}
  end
  return protojson.decode(resp_body)
end

--- Calls a server-streaming RPC. Returns a message iterator:
--   for message in client:call_stream(svc, method, body) do ... end
-- Messages are decoded incrementally as envelopes arrive: the iterator
-- pulls frames from the envelope decoder one at a time, so a chunked
-- transport yields messages before the stream ends. A stream-level error
-- raises TokulyError from the iterator; normal end returns nil.
-- Transports may return the body as response.body (string) or as
-- response.body_chunks (list of strings fed progressively).
function Client:call_stream(service_name, method_name, body, options)
  local method = self:_find_method(service_name, method_name)
  if method.kind == "unary" then
    error(errors.new({
      code = "invalid_argument",
      message = method.name .. " is unary: use call",
    }), 0)
  end
  options = options or {}
  local normalized = protojson.encode(method.request_type, body or {})
  local request = {
    url = self.base_url .. method.path,
    method = "POST",
    headers = self:_headers("application/connect+json"),
    body = envelope.encode_message(json.encode(normalized)),
    timeout_ms = options.timeout_ms or self.timeout_ms,
  }
  for name, value in pairs(options.headers or {}) do
    request.headers[string.lower(name)] = value
  end
  local response = self.perform(request)
  local status = response.status or 0
  local resp_headers = response.headers or {}
  local resp_body = response.body or ""
  if status < 200 or status >= 300 then
    error(as_error(status, resp_headers, resp_body), 0)
  end
  if options.on_headers then
    options.on_headers(resp_headers)
  end
  -- Incremental decode: chunks are fed to the envelope decoder one at a
  -- time and envelopes are pulled only as far as needed for the next
  -- message, exactly like reading a live socket.
  local chunks
  if response.body_chunks ~= nil then
    chunks = response.body_chunks
  else
    chunks = {}
    local pos = 1
    while pos <= #resp_body do
      chunks[#chunks + 1] = resp_body:sub(pos, pos + 4095)
      pos = pos + 4096
    end
  end
  local decoder = envelope.Decoder.new()
  local chunk_index = 0
  local pending = {}
  local finished = false

  local function protocol_error(message)
    error(errors.new({
      code = "unknown",
      message = "protocol error: " .. message,
      http_status = status,
      headers = resp_headers,
    }), 0)
  end

  local function handle_envelope(env)
    local flags = env.flags
    local is_end = (flags % 4) >= 2
    local is_compressed = (flags % 2) == 1
    if is_end then
      if is_compressed then
        error(errors.new({
          code = "unimplemented",
          message = "compressed end-stream is not supported",
          http_status = status,
          headers = resp_headers,
        }), 0)
      end
      local parsed = envelope.parse_end_stream(env.data, json)
      local merged = {}
      for name, value in pairs(resp_headers) do
        merged[name] = value
      end
      for name, values in pairs(parsed.metadata) do
        merged[name] = table.concat(values, ",")
      end
      if parsed.error ~= nil then
        error(as_error(status, merged, nil, parsed.error), 0)
      end
      finished = true
      if not decoder:empty() then
        protocol_error("bytes after end-stream")
      end
      return true -- stream complete
    elseif flags == 0x00 then
      pending[#pending + 1] = protojson.decode(env.data)
      return false
    else
      error(errors.new({
        code = "unimplemented",
        message = "unsupported envelope flags " .. tostring(flags),
        http_status = status,
        headers = resp_headers,
      }), 0)
    end
  end

  -- Pulls envelopes until one message is ready or the stream completes.
  local function pump()
    while not finished and #pending == 0 do
      local env = decoder:next_envelope()
      if env ~= nil then
        if handle_envelope(env) then
          return
        end
      else
        chunk_index = chunk_index + 1
        local chunk = chunks[chunk_index]
        if chunk == nil then
          protocol_error("stream ended without end-stream")
        end
        decoder:push(chunk)
      end
    end
  end

  return function()
    if finished then
      return nil
    end
    pump()
    if #pending == 0 then
      return nil
    end
    local message = pending[1]
    table.remove(pending, 1)
    return message
  end
end

--- Returns a service proxy: proxy:getAuthCapabilities(body[, opts]) for
-- unary RPCs and for message in proxy:watchFriendLocations(body[, opts])
-- for server-streaming RPCs. Both Original and lowerCamelCase spellings
-- work. Unknown methods raise a TokulyError listing nothing silently:
-- the proxy only exposes generated catalog entries.
function Client:service(service_name)
  if not services_by_name[service_name] then
    error(errors.new({
      code = "unimplemented",
      message = "unknown service " .. tostring(service_name),
    }), 0)
  end
  local client = self
  local proxy = { _service_name = service_name, _client = client }
  setmetatable(proxy, {
    __index = function(_, key)
      local by_name = methods_by_service[service_name]
      local method = by_name[key]
      if method == nil and type(key) == "string" then
        -- Tolerate "Service/Method" and "Service.Method" spellings.
        local short = key:match("^" .. service_name:gsub("%p", "%%%1") .. "[/.](.+)$")
        if short then
          method = by_name[short]
        end
      end
      if method == nil then
        error(errors.new({
          code = "unimplemented",
          message = "unknown method " .. tostring(key)
            .. " for service " .. service_name,
        }), 0)
      end
      if method.kind == "unary" then
        return function(_, body, opts)
          return client:call(service_name, method.name, body, opts)
        end
      end
      return function(_, body, opts)
        return client:call_stream(service_name, method.name, body, opts)
      end
    end,
  })
  return proxy
end

return tokuly
