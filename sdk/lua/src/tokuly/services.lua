--- Service catalog helpers (Lua 5.1+).
--
-- Thin convenience layer over the generated catalog: list services,
-- describe one service, and count RPCs by kind. The client itself
-- (init.lua) builds method dispatch from the same generated tables.
local catalog = require("tokuly.catalog")

local services = {}

--- Returns the generated service entry for a fully-qualified name, or nil.
function services.describe(service_name)
  for _, service in ipairs(catalog.services) do
    if service.name == service_name then
      return service
    end
  end
  return nil
end

--- Returns all fully-qualified service names.
function services.list()
  local names = {}
  for _, entry in ipairs(catalog.services) do
    names[#names + 1] = entry.name
  end
  return names
end

--- Returns { unary = n, server_streaming = n } for one service.
function services.kinds(service_name)
  local entry = services.describe(service_name)
  if not entry then
    return nil
  end
  local counts = { unary = 0, server_streaming = 0 }
  for _, method in ipairs(entry.methods) do
    if method.kind == "unary" then
      counts.unary = counts.unary + 1
    else
      counts.server_streaming = counts.server_streaming + 1
    end
  end
  return counts
end

--- Returns total { services, methods, unary, server_streaming }.
function services.totals()
  local totals = { services = 0, methods = 0, unary = 0, server_streaming = 0 }
  for _, entry in ipairs(catalog.services) do
    totals.services = totals.services + 1
    for _, method in ipairs(entry.methods) do
      totals.methods = totals.methods + 1
      if method.kind == "unary" then
        totals.unary = totals.unary + 1
      else
        totals.server_streaming = totals.server_streaming + 1
      end
    end
  end
  return totals
end

return services
