package = "tokuly"
version = "0.1.0-1"

source = {
  -- Released tarballs are cut from the Tokuly monorepo (sdk/lua/).
  -- `luarocks make` builds from the current directory without downloading.
  url = "https://github.com/tokuly/tokuly/archive/refs/tags/sdk-lua-v0.1.0.tar.gz",
}

description = {
  summary = "Tokuly API client for Lua (Connect JSON, generated coverage)",
  detailed = [[
    Idiomatic Lua client for the public Tokuly API. Covers all services and
    RPCs from the protobuf-derived catalog (123 services / 1156 RPCs),
    validates requests against the generated descriptor schema, speaks
    Connect JSON unary + server-streaming, and preserves Connect error
    code/message/details plus the x-tokuly-error reason.
  ]],
  homepage = "https://github.com/tokuly/tokuly/tree/main/sdk/lua",
  license = "MIT",
}

dependencies = {
  -- Pure Lua 5.1+: no mandatory runtime dependencies. Optional:
  --   luasocket  (default HTTP transport; otherwise inject perform())
  "lua >= 5.1",
}

build = {
  type = "builtin",
  modules = {
    ["tokuly"] = "src/tokuly/init.lua",
    ["tokuly.errors"] = "src/tokuly/errors.lua",
    ["tokuly.json"] = "src/tokuly/json.lua",
    ["tokuly.base64"] = "src/tokuly/base64.lua",
    ["tokuly.envelope"] = "src/tokuly/envelope.lua",
    ["tokuly.protojson"] = "src/tokuly/protojson.lua",
    ["tokuly.transport"] = "src/tokuly/transport.lua",
    ["tokuly.catalog"] = "src/tokuly/catalog.lua",
    ["tokuly.services"] = "src/tokuly/services.lua",
    ["tokuly.schema"] = "src/tokuly/schema.lua",
  },
}
