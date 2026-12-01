--- TokulyError: Connect error representation (Lua 5.1+).
--
-- A Connect error carries more than a message. This table preserves every
-- machine-readable field so callers can branch on it:
--   * code       Connect code string, e.g. "resource_exhausted"
--                (see error_code_to_http below for the full set)
--   * message    human-readable message from the server
--   * http_status HTTP status of the response
--   * details    list of { type = "...", value = "<raw bytes string>" }.
--                detail values arrive as base64 in Connect JSON and are
--                decoded here, matching Connect's `details` bytes.
--   * reason     machine-readable reason from the `x-tokuly-error` header
--   * headers    lowercased response headers (table)
--   * raw_body   set when the error body was not Connect JSON (e.g. a
--                non-compliant gateway returning "bad gateway")
--
-- SDK calls raise this table with Lua's error(). Catch it with pcall/xpcall
-- and test it with errors.is_tokuly_error(). tostring(err) renders a short
-- "tokuly: code=... http=... reason=... message=..." line.
local errors = {}

errors.PROTOCOL_VERSION = "1"
errors.USER_AGENT = "tokuly-lua/0.1.0"

--- Connect code <-> HTTP status mapping (connectrpc.com/docs/protocol).
local code_to_http = {
  canceled = 499,
  unknown = 500,
  invalid_argument = 400,
  deadline_exceeded = 504,
  not_found = 404,
  already_exists = 409,
  permission_denied = 403,
  resource_exhausted = 429,
  failed_precondition = 400,
  aborted = 409,
  out_of_range = 400,
  unimplemented = 501,
  internal = 500,
  unavailable = 503,
  data_loss = 500,
  unauthenticated = 401,
}

local http_to_code = {}
for code, status in pairs(code_to_http) do
  if http_to_code[status] == nil then
    http_to_code[status] = code
  end
end
-- Disambiguate shared statuses the way connect-es does.
http_to_code[400] = "invalid_argument"
http_to_code[409] = "already_exists"
http_to_code[500] = "internal"

errors.code_to_http = code_to_http
errors.http_to_code = http_to_code

local error_mt = {}
error_mt.__tostring = function(self)
  local parts = { "tokuly: code=" .. tostring(self.code) }
  if self.http_status then
    parts[#parts + 1] = "http=" .. tostring(self.http_status)
  end
  if self.reason then
    parts[#parts + 1] = "reason=" .. tostring(self.reason)
  end
  if self.message and self.message ~= "" then
    parts[#parts + 1] = "message=" .. tostring(self.message)
  end
  return table.concat(parts, " ")
end
error_mt.__index = error_mt

--- Creates a TokulyError table. Fields: code, message, http_status,
-- details (list), reason, headers (lowercased), raw_body.
function errors.new(opts)
  opts = opts or {}
  local self = {
    is_tokuly_error = true,
    code = opts.code or "unknown",
    message = opts.message or "",
    http_status = opts.http_status,
    details = opts.details or {},
    reason = opts.reason,
    headers = opts.headers or {},
    raw_body = opts.raw_body,
  }
  return setmetatable(self, error_mt)
end

function errors.is_tokuly_error(value)
  return type(value) == "table" and value.is_tokuly_error == true
end

--- Finds the first detail with the given protobuf type name.
-- Returns the raw bytes string value, or nil.
function errors.find_detail(err, type_name)
  if not errors.is_tokuly_error(err) then
    return nil
  end
  for _, detail in ipairs(err.details or {}) do
    if detail.type == type_name then
      return detail.value
    end
  end
  return nil
end

return errors
