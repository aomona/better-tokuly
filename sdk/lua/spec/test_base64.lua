--- Unit tests for the vendored pure-Lua base64 module.
local base64 = require("tokuly.base64")

check_equal(base64.encode(""), "", "empty encodes empty")
check_equal(base64.encode("\1\2\3"), "AQID", "contract bytes vector")
check_equal(base64.encode("RATE_LIMITED"), "UkFURV9MSU1JVEVE", "ascii encodes")
check_equal(base64.decode("AQID"), "\1\2\3", "contract bytes decode")
check_equal(base64.decode("UkFURV9MSU1JVEVE"), "RATE_LIMITED", "ascii decodes")
check_equal(base64.decode(base64.encode("hello, \xE4\xB8\x96\xE7\x95\x8C")), "hello, \xE4\xB8\x96\xE7\x95\x8C", "round trip")

local ok = pcall(base64.decode, "ABC")
check(not ok, "decode rejects bad length")
ok = pcall(base64.decode, "A_B=")
check(not ok, "decode rejects bad alphabet")
ok = pcall(base64.encode, 42)
check(not ok, "encode rejects non-string")
