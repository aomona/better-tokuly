--- HTTP adapters (Lua 5.1+).
--
-- The SDK core (init.lua) only needs a `perform(request)` function:
--   request  = { url=, method=, headers={name=value,...}, body=string?,
--                timeout_ms=number? }
--   response = { status=number, headers={lowercased}, body=string }
-- This file provides two adapters plus header helpers. Tests inject their
-- own in-process perform() and never touch the network.
local transport = {}

local errors = require("tokuly.errors")

function transport.lower_headers(headers)
  local out = {}
  for name, value in pairs(headers or {}) do
    out[string.lower(name)] = value
  end
  return out
end

function transport.header_lookup(headers, name)
  if not headers then
    return nil
  end
  local want = string.lower(name)
  for key, value in pairs(headers) do
    if string.lower(key) == want then
      return value
    end
  end
  return nil
end

--- Adapter backed by LuaSocket (socket.http + ltn12 + ssl.https).
-- Requires: luasocket (and luasec for https). Raises a helpful error when
-- luasocket is missing so users can `luarocks install luasocket luasocket`
-- or inject their own perform() (e.g. from OpenResty ngx.socket).
function transport.luasocket_adapter()
  local ok_http, http = pcall(require, "socket.http")
  local ok_ltn12, ltn12 = pcall(require, "ltn12")
  if not (ok_http and ok_ltn12) then
    error(errors.new({
      code = "unimplemented",
      message = "luasocket not found: install it (luarocks install luasocket)"
        .. " or pass a custom http_request/perform function to Client.new",
    }), 0)
  end
  return function(request)
    local chunks = {}
    local sink = ltn12.sink.table(chunks)
    local body_source = nil
    if request.body ~= nil then
      body_source = ltn12.source.string(request.body)
    end
    http.TIMEOUT = request.timeout_ms and (request.timeout_ms / 1000) or 60
    local _, status, resp_headers = http.request({
      url = request.url,
      method = request.method or "POST",
      headers = request.headers,
      source = body_source,
      sink = sink,
    })
    if type(status) ~= "number" then
      error(errors.new({
        code = "unavailable",
        message = "HTTP request failed: " .. tostring(status),
      }), 0)
    end
    return {
      status = status,
      headers = transport.lower_headers(resp_headers or {}),
      body = table.concat(chunks),
    }
  end
end

--- Adapter that shells out to the curl CLI (no Lua HTTP library needed).
-- Used for end-to-end checks on minimal runtimes; not the default.
function transport.curl_adapter()
  return function(request)
    local tmp = os.getenv("TMPDIR") or "/tmp"
    local stamp = tostring(os.time()) .. tostring(math.random(1000000))
    local body_file = tmp .. "/tokuly-req-" .. stamp .. ".bin"
    local head_file = tmp .. "/tokuly-head-" .. stamp .. ".txt"
    local out_file = tmp .. "/tokuly-resp-" .. stamp .. ".bin"
    local fh = assert(io.open(body_file, "wb"))
    fh:write(request.body or "")
    fh:close()
    local function sh_quote(s)
      return "'" .. tostring(s):gsub("'", "'\\''") .. "'"
    end
    local header_args = {}
    for name, value in pairs(request.headers or {}) do
      header_args[#header_args + 1] = "-H " .. sh_quote(name .. ": " .. value)
    end
    local cmd = string.format(
      "curl -s -X %s --data-binary @%s -D %s -o %s --max-time %d %s %s -w '%%{http_code}'",
      request.method or "POST",
      sh_quote(body_file), sh_quote(head_file), sh_quote(out_file),
      math.max(1, math.ceil((request.timeout_ms or 60000) / 1000)),
      table.concat(header_args, " "),
      sh_quote(request.url)
    )
    local pipe = io.popen(cmd .. " 2>/dev/null")
    local status_text = pipe:read("*a") or ""
    pipe:close()
    local status = tonumber(status_text:match("%d+")) or 0
    local headers = {}
    local hf = io.open(head_file, "r")
    if hf then
      for line in hf:lines() do
        local name, value = line:match("^([^:]+):%s*(.-)%s*$")
        if name then
          headers[string.lower(name)] = value
        end
      end
      hf:close()
    end
    local body = ""
    local bf = io.open(out_file, "rb")
    if bf then
      body = bf:read("*a") or ""
      bf:close()
    end
    os.remove(body_file)
    os.remove(head_file)
    os.remove(out_file)
    if status == 0 then
      error(errors.new({ code = "unavailable", message = "curl HTTP request failed" }), 0)
    end
    return { status = status, headers = headers, body = body }
  end
end

return transport
