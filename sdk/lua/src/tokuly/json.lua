--- Pure-Lua JSON encoder/decoder (no dependencies, Lua 5.1+).
--
-- This module exists so the SDK behaves identically on every Lua runtime
-- without depending on lua-cjson or dkjson. Encoding rules are chosen for
-- protoJSON (Connect JSON):
--   * empty tables encode as {} (protoJSON messages), never []
--   * tables with only 1..n integer keys encode as arrays, others as objects
--   * strings are UTF-8 bytes; control chars are \u-escaped
--   * numbers: integers as-is; non-integers via %.17g; NaN/Inf rejected
-- Decoding produces objects as string-keyed tables and arrays as 1-based
-- tables. Duplicate object keys: last value wins.
local json = {}

--- Sentinel for JSON null. Lua nil cannot represent null inside arrays
-- (arr[i] = nil neither stores nor extends), so decoding maps null to
-- json.null and encoding maps it back to null.
json.null = setmetatable({}, {
  __tostring = function()
    return "null"
  end,
})

local function is_array(t)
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

local escape_map = {
  ['"'] = '\\"',
  ["\\"] = "\\\\",
  ["\b"] = "\\b",
  ["\f"] = "\\f",
  ["\n"] = "\\n",
  ["\r"] = "\\r",
  ["\t"] = "\\t",
}

local function encode_string(s)
  return '"'
    .. s:gsub('[%z\1-\31\\"]', function(c)
      return escape_map[c] or string.format("\\u%04x", string.byte(c))
    end)
    .. '"'
end

local function encode_value(v, out)
  if v == json.null then
    out[#out + 1] = "null"
    return
  end
  local t = type(v)
  if t == "nil" then
    out[#out + 1] = "null"
  elseif t == "boolean" then
    out[#out + 1] = v and "true" or "false"
  elseif t == "number" then
    if v ~= v or v == math.huge or v == -math.huge then
      error("tokuly.json: cannot encode NaN or Inf", 0)
    end
    if v == math.floor(v) and math.abs(v) < 2 ^ 53 then
      out[#out + 1] = string.format("%.0f", v)
    else
      out[#out + 1] = string.format("%.17g", v)
    end
  elseif t == "string" then
    out[#out + 1] = encode_string(v)
  elseif t == "table" then
    if is_array(v) then
      out[#out + 1] = "["
      for i = 1, #v do
        if i > 1 then
          out[#out + 1] = ","
        end
        encode_value(v[i], out)
      end
      out[#out + 1] = "]"
    else
      out[#out + 1] = "{"
      local first = true
      local keys = {}
      for k in pairs(v) do
        keys[#keys + 1] = k
      end
      table.sort(keys, function(a, b)
        return tostring(a) < tostring(b)
      end)
      for _, k in ipairs(keys) do
        if type(k) ~= "string" then
          error("tokuly.json: object keys must be strings", 0)
        end
        if not first then
          out[#out + 1] = ","
        end
        first = false
        out[#out + 1] = encode_string(k)
        out[#out + 1] = ":"
        encode_value(v[k], out)
      end
      out[#out + 1] = "}"
    end
  else
    error("tokuly.json: cannot encode " .. t, 0)
  end
end

function json.encode(value)
  local out = {}
  encode_value(value, out)
  return table.concat(out)
end

-- Decoder: recursive descent over the input string.
local function decode_error(s, pos, msg)
  error(string.format("tokuly.json: invalid JSON at byte %d: %s", pos, msg), 0)
end

local function skip_ws(s, pos)
  while pos <= #s do
    local c = s:sub(pos, pos)
    if c ~= " " and c ~= "\t" and c ~= "\n" and c ~= "\r" then
      break
    end
    pos = pos + 1
  end
  return pos
end

local function parse_literal(s, pos)
  if s:sub(pos, pos + 3) == "null" then
    return json.null, pos + 4
  elseif s:sub(pos, pos + 3) == "true" then
    return true, pos + 4
  elseif s:sub(pos, pos + 4) == "false" then
    return false, pos + 5
  end
  decode_error(s, pos, "bad literal")
end

local function parse_number(s, pos)
  local tail = s:sub(pos)
  local num = tail:match("^-?%d+%.?%d*[eE]?[+-]?%d*")
  if not num or num == "" or num == "-" then
    decode_error(s, pos, "bad number")
  end
  -- Reject partial matches like "12abc" or trailing garbage handled by caller.
  local value = tonumber(num)
  if value == nil then
    decode_error(s, pos, "bad number")
  end
  return value, pos + #num
end

local function parse_string(s, pos)
  -- s[pos] == '"'
  pos = pos + 1
  local out = {}
  while true do
    if pos > #s then
      decode_error(s, pos, "unterminated string")
    end
    local c = s:sub(pos, pos)
    if c == '"' then
      return table.concat(out), pos + 1
    elseif c == "\\" then
      local e = s:sub(pos + 1, pos + 1)
      if e == "u" then
        local hex = s:sub(pos + 2, pos + 5)
        local code = tonumber(hex, 16)
        if not code then
          decode_error(s, pos, "bad \\u escape")
        end
        if code < 0x80 then
          out[#out + 1] = string.char(code)
        elseif code < 0x800 then
          out[#out + 1] = string.char(
            0xC0 + math.floor(code / 0x40),
            0x80 + (code % 0x40)
          )
        else
          out[#out + 1] = string.char(
            0xE0 + math.floor(code / 0x1000),
            0x80 + (math.floor(code / 0x40) % 0x40),
            0x80 + (code % 0x40)
          )
        end
        pos = pos + 6
      else
        local map = {
          ['"'] = '"',
          ["\\"] = "\\",
          ["/"] = "/",
          b = "\b",
          f = "\f",
          n = "\n",
          r = "\r",
          t = "\t",
        }
        local rep = map[e]
        if rep == nil then
          decode_error(s, pos, "bad escape")
        end
        out[#out + 1] = rep
        pos = pos + 2
      end
    else
      out[#out + 1] = c
      pos = pos + 1
    end
  end
end

local parse_value -- forward

local function parse_array(s, pos)
  local arr = {}
  pos = skip_ws(s, pos + 1)
  if s:sub(pos, pos) == "]" then
    return arr, pos + 1
  end
  while true do
    local v
    v, pos = parse_value(s, pos)
    arr[#arr + 1] = v
    pos = skip_ws(s, pos)
    local c = s:sub(pos, pos)
    if c == "," then
      pos = skip_ws(s, pos + 1)
    elseif c == "]" then
      return arr, pos + 1
    else
      decode_error(s, pos, "expected ',' or ']'")
    end
  end
end

local function parse_object(s, pos)
  local obj = {}
  pos = skip_ws(s, pos + 1)
  if s:sub(pos, pos) == "}" then
    return obj, pos + 1
  end
  while true do
    pos = skip_ws(s, pos)
    if s:sub(pos, pos) ~= '"' then
      decode_error(s, pos, "expected string key")
    end
    local key
    key, pos = parse_string(s, pos)
    pos = skip_ws(s, pos)
    if s:sub(pos, pos) ~= ":" then
      decode_error(s, pos, "expected ':'")
    end
    local v
    v, pos = parse_value(s, skip_ws(s, pos + 1))
    obj[key] = v
    pos = skip_ws(s, pos)
    local c = s:sub(pos, pos)
    if c == "," then
      pos = pos + 1
    elseif c == "}" then
      return obj, pos + 1
    else
      decode_error(s, pos, "expected ',' or '}'")
    end
  end
end

parse_value = function(s, pos)
  pos = skip_ws(s, pos)
  if pos > #s then
    decode_error(s, pos, "unexpected end of input")
  end
  local c = s:sub(pos, pos)
  if c == "{" then
    return parse_object(s, pos)
  elseif c == "[" then
    return parse_array(s, pos)
  elseif c == '"' then
    return parse_string(s, pos)
  elseif c == "-" or c:match("%d") then
    return parse_number(s, pos)
  else
    return parse_literal(s, pos)
  end
end

function json.decode(s)
  if type(s) ~= "string" then
    error("tokuly.json: decode expects a string", 0)
  end
  local value, pos = parse_value(s, 1)
  pos = skip_ws(s, pos)
  if pos <= #s then
    decode_error(s, pos, "trailing data")
  end
  return value
end

return json
