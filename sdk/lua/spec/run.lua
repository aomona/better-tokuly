--- Minimal dependency-free test harness (Lua 5.1+).
-- Usage: cd sdk/lua && texlua spec/run.lua   (any Lua 5.1+ works)
-- Each spec/*.lua file uses the globals check/check_equal/check_error.
package.path = "src/?.lua;src/?/init.lua;" .. package.path

local suites = {
  "spec.test_json",
  "spec.test_base64",
  "spec.test_envelope",
  "spec.test_protojson",
  "spec.test_client",
  "spec.test_contract",
}

local total = 0
local failed = 0
local failures = {}

local function fmt(value, depth)
  depth = depth or 0
  if depth > 6 then
    return "..."
  end
  local t = type(value)
  if t == "string" then
    return string.format("%q", value)
  elseif t == "table" then
    local parts = {}
    local keys = {}
    for k in pairs(value) do
      keys[#keys + 1] = k
    end
    table.sort(keys, function(a, b)
      return tostring(a) < tostring(b)
    end)
    for _, k in ipairs(keys) do
      parts[#parts + 1] = tostring(k) .. "=" .. fmt(value[k], depth + 1)
    end
    return "{" .. table.concat(parts, ", ") .. "}"
  else
    return tostring(value)
  end
end

local function deep_equal(a, b)
  if type(a) ~= type(b) then
    return false
  end
  if type(a) ~= "table" then
    return a == b
  end
  for k, v in pairs(a) do
    if not deep_equal(v, b[k]) then
      return false
    end
  end
  for k, v in pairs(b) do
    if not deep_equal(v, a[k]) then
      return false
    end
  end
  return true
end

function _G.check(cond, message)
  total = total + 1
  if not cond then
    failed = failed + 1
    failures[#failures + 1] = (message or "check failed")
    io.stderr:write("  FAIL: " .. (message or "check failed") .. "\n")
  end
end

function _G.check_equal(actual, expected, message)
  total = total + 1
  if not deep_equal(actual, expected) then
    failed = failed + 1
    local detail = (message or "values differ")
      .. "\n    expected: " .. fmt(expected)
      .. "\n    actual:   " .. fmt(actual)
    failures[#failures + 1] = detail
    io.stderr:write("  FAIL: " .. detail .. "\n")
  end
end

for _, name in ipairs(suites) do
  print("== " .. name)
  local ok, err = pcall(require, name)
  if not ok then
    failed = failed + 1
    failures[#failures + 1] = name .. " crashed: " .. tostring(err)
    io.stderr:write("  CRASH: " .. tostring(err) .. "\n")
  end
end

print(string.format("--- %d checks, %d failures", total, failed))
if failed > 0 then
  print("failed suites/checks:")
  for _, f in ipairs(failures) do
    print(" - " .. tostring(f):gsub("\n", " | "))
  end
  os.exit(1)
end
print("OK")
