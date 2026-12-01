--- Descriptor-driven protoJSON mapping (Lua 5.1+).
--
-- Source of truth: sdk/ir/api.json via generated schema.lua (compiler
-- validated descriptors - never .proto text or hand-written types).
--
-- Conventions for Lua values:
--   bool     boolean
--   string   Lua string (UTF-8)
--   bytes    Lua string of RAW bytes on encode (base64-encoded on the wire);
--            decoded responses return raw byte strings. Contract vectors and
--            other pre-encoded JSON pass through decode() untouched.
--   int32/uint32/double Lua number
--   int64/uint64        protoJSON string on the wire. Accepts a Lua string
--            (exact, recommended past 2^53) or a number (emitted as string).
--   enum     name string ("PLATFORM_ANDROID") or the numeric value.
--            Unknown names/numbers are rejected on encode.
--   message  nested table; google.protobuf.Timestamp accepts an RFC 3339
--            string (passed through) or an os.time() number (formatted UTC).
--            google.protobuf.Struct/Value/Any pass through as plain tables.
--   repeated Lua 1-based array table; maps (mapEntry) Lua keyed tables.
--   oneof    real oneofs (non-underscore names in schema oneofs) accept at
--            most one member; synthetic proto3-optional wrappers accept any.
--
-- encode(type_name, value) validates strictly and returns a normalized
-- protoJSON table (wire field names = lowerCamelCase jsonName). Unknown
-- fields, wrong shapes, and unknown enum names raise a TokulyError with
-- code "invalid_argument".
-- decode(payload) parses a JSON string into a plain Lua table (lenient:
-- unknown fields are kept, no schema needed for forward compatibility).
local protojson = {}

local errors = require("tokuly.errors")
local json = require("tokuly.json")
local base64 = require("tokuly.base64")
local schema = require("tokuly.schema")

local K = schema.kinds

local function fail(msg)
  error(errors.new({ code = "invalid_argument", message = msg }), 0)
end

local well_known_passthrough = {
  ["google.protobuf.Struct"] = true,
  ["google.protobuf.Value"] = true,
  ["google.protobuf.ListValue"] = true,
  ["google.protobuf.Any"] = true,
}

local function is_integer_number(v)
  return type(v) == "number" and v == math.floor(v)
end

local function format_timestamp(value)
  if type(value) == "string" then
    return value
  end
  if type(value) == "number" then
    -- os.time() seconds -> RFC 3339 UTC. Fractional part for sub-second.
    local secs = math.floor(value)
    local frac = value - secs
    local base = os.date("!%Y-%m-%dT%H:%M:%S", secs)
    if frac > 0 then
      local nanos = math.floor(frac * 1e9 + 0.5)
      base = base .. string.format(".%09d", nanos):gsub("0+$", "")
    end
    return base .. "Z"
  end
  fail("Timestamp must be an RFC 3339 string or os.time() number")
end

local function is_array_table(t)
  if type(t) ~= "table" then
    return false
  end
  local mt = getmetatable(t)
  if mt ~= nil and mt.__tokuly_array then
    return true
  end
  local n = #t
  if n == 0 then
    return false
  end
  for i = 1, n do
    if t[i] == nil then
      return false
    end
  end
  for k in pairs(t) do
    if type(k) ~= "number" or k < 1 or k > n or k ~= math.floor(k) then
      return false
    end
  end
  return true
end

local function encode_scalar(kind, type_name, value, where)
  if kind == K.bool then
    if type(value) ~= "boolean" then
      fail(where .. ": bool needs a boolean")
    end
    return value
  elseif kind == K.string then
    if type(value) ~= "string" then
      fail(where .. ": string needs a string")
    end
    return value
  elseif kind == K.bytes then
    if type(value) ~= "string" then
      fail(where .. ": bytes needs a raw byte string")
    end
    local ok, encoded = pcall(base64.encode, value)
    if not ok then
      fail(where .. ": bytes encode failed")
    end
    return encoded
  elseif kind == K.int32 or kind == K.uint32 or kind == K.double then
    if type(value) ~= "number" then
      fail(where .. ": number needs a Lua number")
    end
    return value
  elseif kind == K.int64 or kind == K.uint64 then
    if type(value) == "string" then
      if not value:match("^%-?%d+$") then
        fail(where .. ": int64 needs a decimal string")
      end
      return value
    elseif is_integer_number(value) then
      return string.format("%.0f", value)
    end
    fail(where .. ": int64/uint64 needs a decimal string or integer")
  elseif kind == K.enum then
    local enum_def = schema.enums[type_name]
    if type(value) == "string" then
      if enum_def and enum_def[value] == nil then
        fail(where .. ": unknown enum value " .. value .. " for " .. type_name)
      end
      return value
    elseif is_integer_number(value) then
      if enum_def then
        for name, number in pairs(enum_def) do
          if number == value then
            return name
          end
        end
        fail(where .. ": unknown enum number " .. tostring(value) .. " for " .. type_name)
      end
      return value
    end
    fail(where .. ": enum needs a name string or number")
  end
  fail(where .. ": unsupported kind")
end

local encode_message -- forward

local function empty_array()
  return setmetatable({}, { __tokuly_array = true })
end

local function encode_field(field, value, where)
  local serving, json_name, kind, repeated, type_name = field[1], field[2], field[3], field[4], field[5]
  local label = where .. "." .. serving
  if repeated then
    if field.map then
      if type(value) ~= "table" or is_array_table(value) then
        fail(label .. ": map needs a keyed table")
      end
      local entry = schema.messages[type_name]
      local out = {}
      if entry then
        local key_field, value_field
        for _, f in ipairs(entry.fields) do
          if f[1] == "key" then
            key_field = f
          elseif f[1] == "value" then
            value_field = f
          end
        end
        for k, v in pairs(value) do
          local ek = encode_scalar(key_field[3], key_field[5], k, label .. "[key]")
          local ev
          if value_field[3] == K.message then
            ev = encode_message(value_field[5], v, label)
          else
            ev = encode_scalar(value_field[3], value_field[5], v, label)
          end
          out[tostring(ek)] = ev
        end
      else
        for k, v in pairs(value) do
          out[tostring(k)] = v
        end
      end
      return out
    end
    if type(value) ~= "table" then
      fail(label .. ": repeated field needs an array table")
    end
    if next(value) == nil then
      return empty_array()
    end
    if not is_array_table(value) then
      fail(label .. ": repeated field needs an array table")
    end
    local out = {}
    for i = 1, #value do
      if kind == K.message then
        out[i] = encode_message(type_name, value[i], label .. "[" .. i .. "]")
      else
        out[i] = encode_scalar(kind, type_name, value[i], label .. "[" .. i .. "]")
      end
    end
    return out
  end
  if kind == K.message then
    return encode_message(type_name, value, label)
  end
  return encode_scalar(kind, type_name, value, label)
end

encode_message = function(type_name, value, where)
  where = where or type_name
  if well_known_passthrough[type_name] then
    return value
  end
  if type_name == "google.protobuf.Timestamp" then
    return format_timestamp(value)
  end
  if type_name == "google.protobuf.Duration" then
    if type(value) ~= "string" then
      fail(where .. ": Duration needs a string like \"3.2s\"")
    end
    return value
  end
  local def = schema.messages[type_name]
  if not def then
    fail("unknown message type " .. tostring(type_name))
  end
  if type(value) ~= "table" then
    fail(where .. ": message needs a table")
  end
  local by_serving = {}
  local by_json = {}
  for _, field in ipairs(def.fields) do
    by_serving[field[1]] = field
    by_json[field[2]] = field
  end
  local out = {}
  local oneof_seen = {}
  for key, item in pairs(value) do
    if type(key) ~= "string" then
      fail(where .. ": field keys must be strings")
    end
    local field = by_serving[key] or by_json[key]
    if not field then
      fail(where .. ": unknown field " .. key .. " for " .. type_name)
    end
    local oneof_index = field[6]
    if oneof_index and oneof_index >= 0 and def.oneofs then
      local oneof_name = def.oneofs[oneof_index + 1]
      if oneof_name and oneof_name:sub(1, 1) ~= "_" then
        if oneof_seen[oneof_name] then
          fail(where .. ": oneof " .. oneof_name .. " sets both "
            .. oneof_seen[oneof_name] .. " and " .. key)
        end
        oneof_seen[oneof_name] = key
      end
    end
    -- Explicit nil members carry no value in protoJSON: skip them so
    -- callers can build tables with conditional fields freely.
    if item ~= nil then
      out[field[2]] = encode_field(field, item, where)
    end
  end
  return out
end

--- Validates value against type_name and returns the normalized protoJSON
-- table (lowerCamelCase keys). Raises TokulyError (invalid_argument).
function protojson.encode(type_name, value)
  return encode_message(type_name, value or {}, type_name)
end

--- Parses a JSON string into a plain Lua table (lenient, schema-free).
function protojson.decode(payload)
  if type(payload) ~= "string" then
    fail("decode expects a JSON string")
  end
  local ok, decoded = pcall(json.decode, payload)
  if not ok then
    fail("invalid JSON response body")
  end
  if type(decoded) ~= "table" then
    fail("JSON response body must be an object")
  end
  return decoded
end

--- Validates value against type_name. Returns true, or false + message.
function protojson.validate(type_name, value)
  local ok, err = pcall(encode_message, type_name, value or {}, type_name)
  if ok then
    return true
  end
  if errors.is_tokuly_error(err) then
    return false, err.message
  end
  return false, tostring(err)
end

protojson.kind_codes = K

return protojson
