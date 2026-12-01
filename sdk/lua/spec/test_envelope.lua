--- Unit tests for Connect envelope framing.
local envelope = require("tokuly.envelope")
local json = require("tokuly.json")

-- Single data envelope: flags + u32be length + payload.
local frame = envelope.encode(0x00, '{"a":1}')
check_equal(#frame, 5 + 7, "frame length")
check_equal(string.byte(frame, 1), 0, "flags byte")
check_equal(envelope.decode_u32be(frame, 2), 7, "length prefix")
check_equal(frame:sub(6), '{"a":1}', "payload intact")

check_equal(
  envelope.encode_message(""),
  string.char(0, 0, 0, 0, 0),
  "empty message frame"
)

-- Incremental decoder fed in odd splits, including mid-header.
local dec = envelope.Decoder.new()
local payload = string.rep("x", 100)
local wire = envelope.encode(0x00, payload) .. envelope.encode(0x02, '{"metadata":{}}')
check(dec:next_envelope() == nil, "empty decoder yields nothing")
dec:push(wire:sub(1, 3)) -- partial header
check(dec:next_envelope() == nil, "partial header waits")
dec:push(wire:sub(4, 60)) -- rest of header + partial payload
check(dec:next_envelope() == nil, "partial payload waits")
dec:push(wire:sub(61))
local first = dec:next_envelope()
check(first ~= nil and first.flags == 0x00, "first envelope decoded")
check_equal(first.data, payload, "first payload intact")
local second = dec:next_envelope()
check(second ~= nil and second.flags == 0x02, "end-stream decoded")
check_equal(second.data, '{"metadata":{}}', "end payload intact")
check(dec:next_envelope() == nil, "decoder drained")
check(dec:empty(), "decoder empty")

-- End-stream parsing.
local parsed = envelope.parse_end_stream(
  '{"metadata":{"x-tokuly-error":["RATE_LIMITED"]},"error":{"code":"resource_exhausted","message":"m"}}',
  json
)
check_equal(parsed.metadata["x-tokuly-error"], { "RATE_LIMITED" }, "end metadata")
check_equal(parsed.error.code, "resource_exhausted", "end error code")

local ok = pcall(envelope.parse_end_stream, "not json", json)
check(not ok, "bad end-stream rejected")

-- Absurd length guard.
local bad = envelope.Decoder.new()
bad:push(string.char(0, 0xFF, 0xFF, 0xFF, 0xFF))
ok = pcall(function()
  return bad:next_envelope()
end)
check(not ok, "huge envelope rejected")
