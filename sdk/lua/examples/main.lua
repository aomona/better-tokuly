--- Minimal Tokuly Lua SDK example (runs offline, no credentials).
-- Usage: cd sdk/lua && texlua examples/main.lua   (any Lua 5.1+)
--
-- Against the real API, replace the mock perform() with the default
-- LuaSocket transport and set TOKULY_BASE_URL / TOKULY_TOKEN:
--
--   local client = tokuly.Client.new({
--     base_url = os.getenv("TOKULY_BASE_URL"),   -- e.g. "https://api.tokuly.example"
--     access_token = os.getenv("TOKULY_TOKEN"),  -- or function() return ... end
--     client_platform = "my-app/1.0",
--     timeout_ms = 10000,
--   })
package.path = "src/?.lua;src/?/init.lua;" .. package.path

local tokuly = require("tokuly")
local json = require("tokuly.json")
local envelope = require("tokuly.envelope")

-- Offline stub transport: echoes scripted replies without any network.
local client = tokuly.Client.new({
  base_url = "https://api.tokuly.example",
  access_token = "example-token",
  client_platform = "lua-example/0.1.0",
  perform = function(request)
    print("POST " .. request.url)
    if request.url:find("WatchFriendLocations", 1, true) then
      local wire = envelope.encode(0x00, json.encode({ location = { userId = "user-1" } }))
        .. envelope.encode(0x00, json.encode({ location = { userId = "user-2" } }))
        .. envelope.encode(0x02, json.encode({ metadata = {} }))
      return {
        status = 200,
        headers = { ["content-type"] = "application/connect+json" },
        body = wire,
      }
    end
    return {
      status = 200,
      headers = { ["content-type"] = "application/json" },
      body = json.encode({ capabilities = { passkeysAvailable = true } }),
    }
  end,
})

-- Unary call: service proxy, either spelling works.
local auth = client:service("tokuly.identity.v1.AuthService")
local caps = auth:getAuthCapabilities({})
print("passkeys available: " .. tostring(caps.capabilities.passkeysAvailable))

-- Server streaming: incremental iterator (nothing is buffered up front).
local geo = client:service("tokuly.geo.v1.LocationService")
for message in geo:watchFriendLocations({}) do
  print("friend location: " .. tostring(message.location.userId))
end

-- Errors are TokulyError tables: code/message/details/reason preserved.
local ok, err = pcall(function()
  return client:call("tokuly.identity.v1.AuthService", "CheckHandle", {})
end)
if not ok and tokuly.errors.is_tokuly_error(err) then
  print("caught TokulyError: " .. tostring(err))
end

-- Introspection: the whole generated API surface is inspectable.
local totals = require("tokuly.services").totals()
print(string.format("%d services, %d RPCs (%d unary, %d server-streaming)",
  totals.services, totals.methods, totals.unary, totals.server_streaming))
print("first service: " .. tokuly.catalog.services[1].name)
print("done")
