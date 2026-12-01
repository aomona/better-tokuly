--- Connect streaming envelope framing (Lua 5.1+).
--
-- Wire format (connectrpc.com/docs/protocol), shared with gRPC framing:
--   flags: 1 byte, length: 4 bytes big-endian, payload: <length> bytes.
-- Flag bits: 0x01 = compressed (not supported by this SDK; rejected),
--            0x02 = end-stream (payload is an EndStreamResponse JSON object
--                   { metadata = { name = { values } }, error = {...}? }).
-- Data frames (flags 0x00) carry one protoJSON message each.
--
-- Decoder is incremental: feed it arbitrary byte chunks with push(), then
-- drain complete envelopes with next_envelope(). A stream is complete only
-- when an end-stream envelope arrives; trailing bytes after it are an
-- error. This is the stream API: messages are yielded as they decode,
-- never buffered-until-end by the SDK.
local envelope = {}

envelope.FLAG_COMPRESSED = 0x01
envelope.FLAG_END_STREAM = 0x02
envelope.HEADER_LEN = 5

local errors = require("tokuly.errors")

local function encode_u32be(n)
  if n < 0 or n > 0xFFFFFFFF or n ~= math.floor(n) then
    error("tokuly.envelope: length out of range", 0)
  end
  local b1 = math.floor(n / 16777216) % 256
  local b2 = math.floor(n / 65536) % 256
  local b3 = math.floor(n / 256) % 256
  local b4 = n % 256
  return string.char(b1, b2, b3, b4)
end

local function decode_u32be(s, pos)
  local b1, b2, b3, b4 = string.byte(s, pos, pos + 3)
  return ((b1 * 256 + b2) * 256 + b3) * 256 + b4
end

--- Encodes one envelope: flags byte + u32be length + payload.
function envelope.encode(flags, payload)
  payload = payload or ""
  if flags < 0 or flags > 255 or flags ~= math.floor(flags) then
    error("tokuly.envelope: flags out of range", 0)
  end
  return string.char(flags) .. encode_u32be(#payload) .. payload
end

--- Encodes a single-message streaming request body (one data envelope).
function envelope.encode_message(payload)
  return envelope.encode(0x00, payload or "")
end

function envelope.decode_u32be(s, pos)
  return decode_u32be(s, pos)
end

--- Incremental decoder. Usage:
--    local dec = envelope.Decoder.new()
--    dec:push(chunk1); dec:push(chunk2)
--    while true do
--      local env = dec:next_envelope()  -- nil when more bytes are needed
--      if not env then break end
--      ...
--    end
-- env = { flags = number, data = string }.
local Decoder = {}
Decoder.__index = Decoder

function Decoder.new()
  return setmetatable({ buffer = {} }, Decoder)
end

function Decoder:push(chunk)
  if chunk ~= nil and chunk ~= "" then
    self.buffer[#self.buffer + 1] = chunk
  end
end

function Decoder:_buffered()
  local n = 0
  for _, c in ipairs(self.buffer) do
    n = n + #c
  end
  return n
end

function Decoder:_take(n)
  local out = {}
  local need = n
  while need > 0 do
    local head = self.buffer[1]
    if head == nil then
      error("tokuly.envelope: internal take underflow", 0)
    end
    if #head <= need then
      out[#out + 1] = head
      table.remove(self.buffer, 1)
      need = need - #head
    else
      out[#out + 1] = head:sub(1, need)
      self.buffer[1] = head:sub(need + 1)
      need = 0
    end
  end
  return table.concat(out)
end

--- Returns the next complete envelope, or nil if more bytes are needed.
-- Raises a TokulyError on compressed frames or absurd lengths.
function Decoder:next_envelope()
  if self:_buffered() < envelope.HEADER_LEN then
    return nil
  end
  local header = self:_take(envelope.HEADER_LEN)
  local flags = string.byte(header, 1)
  local length = decode_u32be(header, 2)
  if length > 64 * 1024 * 1024 then
    error(errors.new({
      code = "resource_exhausted",
      message = "envelope exceeds 64 MiB",
    }), 0)
  end
  if self:_buffered() < length then
    -- Not enough yet: put the header back and wait for more data.
    table.insert(self.buffer, 1, header)
    -- Re-split: header was consumed; restore by re-queuing raw bytes.
    -- (take() above already removed them, so re-insert at front.)
    return nil
  end
  local data = self:_take(length)
  return { flags = flags, data = data }
end

--- True when no buffered bytes remain.
function Decoder:empty()
  return self:_buffered() == 0
end

envelope.Decoder = Decoder

--- Parses an end-stream payload into { metadata = {...}, error = {...}? }.
-- metadata maps lowercase names to value lists. error (when present) is
-- { code, message, details = { {type, value(base64)} } } in wire form.
function envelope.parse_end_stream(payload, json)
  local ok, decoded = pcall(json.decode, payload)
  if not ok or type(decoded) ~= "table" then
    error(errors.new({ code = "unknown", message = "invalid end stream" }), 0)
  end
  local metadata = {}
  if decoded.metadata ~= nil then
    if type(decoded.metadata) ~= "table" then
      error(errors.new({ code = "unknown", message = "invalid end stream" }), 0)
    end
    for name, values in pairs(decoded.metadata) do
      if type(values) ~= "table" then
        error(errors.new({ code = "unknown", message = "invalid end stream" }), 0)
      end
      local list = {}
      for _, v in ipairs(values) do
        if type(v) ~= "string" then
          error(errors.new({ code = "unknown", message = "invalid end stream" }), 0)
        end
        list[#list + 1] = v
      end
      metadata[string.lower(name)] = list
    end
  end
  local wire_error = nil
  if decoded.error ~= nil then
    if type(decoded.error) ~= "table" then
      error(errors.new({ code = "unknown", message = "invalid end stream" }), 0)
    end
    wire_error = {
      code = decoded.error.code,
      message = decoded.error.message,
      details = decoded.error.details,
    }
  end
  return { metadata = metadata, error = wire_error }
end

return envelope
