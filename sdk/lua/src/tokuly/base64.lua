--- Pure-Lua base64 (RFC 4648, no dependencies, Lua 5.1+).
local base64 = {}

local alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local decode_map = {}
for i = 1, #alphabet do
  decode_map[alphabet:sub(i, i)] = i - 1
end

function base64.encode(data)
  if type(data) ~= "string" then
    error("tokuly.base64: encode expects a string", 0)
  end
  local out = {}
  local n = #data
  local i = 1
  while i <= n do
    local a = string.byte(data, i) or 0
    local b = string.byte(data, i + 1) or 0
    local c = string.byte(data, i + 2) or 0
    local remaining = n - i + 1
    local triple = a * 65536 + b * 256 + c
    out[#out + 1] = alphabet:sub(math.floor(triple / 262144) + 1, math.floor(triple / 262144) + 1)
    out[#out + 1] = alphabet:sub(math.floor(triple / 4096) % 64 + 1, math.floor(triple / 4096) % 64 + 1)
    if remaining > 1 then
      out[#out + 1] = alphabet:sub(math.floor(triple / 64) % 64 + 1, math.floor(triple / 64) % 64 + 1)
    else
      out[#out + 1] = "="
    end
    if remaining > 2 then
      out[#out + 1] = alphabet:sub(triple % 64 + 1, triple % 64 + 1)
    else
      out[#out + 1] = "="
    end
    i = i + 3
  end
  return table.concat(out)
end

function base64.decode(s)
  if type(s) ~= "string" then
    error("tokuly.base64: decode expects a string", 0)
  end
  if #s % 4 ~= 0 then
    error("tokuly.base64: invalid length", 0)
  end
  local out = {}
  local i = 1
  while i <= #s do
    local chars = { s:sub(i, i), s:sub(i + 1, i + 1), s:sub(i + 2, i + 2), s:sub(i + 3, i + 3) }
    local vals = {}
    local pad = 0
    for k = 1, 4 do
      local ch = chars[k]
      if ch == "=" then
        if k < 3 then
          error("tokuly.base64: unexpected padding", 0)
        end
        vals[k] = 0
        pad = pad + 1
      else
        local v = decode_map[ch]
        if v == nil then
          error("tokuly.base64: invalid character", 0)
        end
        if pad > 0 then
          error("tokuly.base64: data after padding", 0)
        end
        vals[k] = v
      end
    end
    local triple = vals[1] * 262144 + vals[2] * 4096 + vals[3] * 64 + vals[4]
    out[#out + 1] = string.char(math.floor(triple / 65536) % 256)
    if pad < 2 then
      out[#out + 1] = string.char(math.floor(triple / 256) % 256)
    end
    if pad < 1 then
      out[#out + 1] = string.char(triple % 256)
    end
    i = i + 4
  end
  return table.concat(out)
end

return base64
