#!/bin/sh
# Tokuly sh SDK catalog generator.
#
# Reads the compiler-validated catalog at sdk/catalog/rpcs.json
# (itself generated from the FileDescriptorSet, never by parsing .proto text)
# and emits sdk/sh/generated/rpcs.sh: a POSIX shell dispatch table covering
# every service and RPC.
#
# Reproducible: output depends only on rpcs.json. Requires only python3 stdlib.
# Usage: sh tools/generate.sh  (run from sdk/sh)
set -eu

HERE=$(dirname "$0")
OUT="$HERE/../generated/rpcs.sh"
SRC="$HERE/../../catalog/rpcs.json"

python3 - "$SRC" "$OUT" <<'PYEOF'
import json
import sys

src, out = sys.argv[1], sys.argv[2]
with open(src, "r", encoding="utf-8") as f:
    catalog = json.load(f)

services = catalog["services"]
lines = []
w = lines.append
w("#!/bin/sh")
w("# GENERATED FILE — do not edit by hand.")
w("# Source: sdk/catalog/rpcs.json (descriptorSha256=%s)" % catalog.get("descriptorSha256", ""))
w("# Generator: sdk/sh/tools/generate.sh (python3 stdlib only).")
w("# Regenerate: sh tools/generate.sh  (from sdk/sh)")
w("# Covers %d services / %d RPCs." % (catalog.get("serviceCount", len(services)),
      catalog.get("methodCount", sum(len(s["methods"]) for s in services))))
w("")
w("TOKULY_RPC_CATALOG_VERSION=%s" % json.dumps(catalog.get("version", 2)))
w("TOKULY_DESCRIPTOR_SHA256=%s" % json.dumps(catalog.get("descriptorSha256", "")))
w("TOKULY_SERVICE_COUNT=%d" % catalog.get("serviceCount", len(services)))
w("TOKULY_METHOD_COUNT=%d" % catalog.get("methodCount", sum(len(s["methods"]) for s in services)))
w("")
w("tokuly__service_list() {")
w("  cat <<'TOKULY_SERVICES_EOF'")
for s in services:
    w(s["name"])
w("TOKULY_SERVICES_EOF")
w("}")
w("")
w("tokuly__has_service() {")
w("  case \"$1\" in")
for s in services:
    w("    %s) return 0 ;;" % s["name"])
w("    *) return 1 ;;")
w("  esac")
w("}")
w("")
w("tokuly__method_list() {")
w("  case \"$1\" in")
for s in services:
    w("    %s)" % s["name"])
    for m in s["methods"]:
        w("      printf '%s\\n' %s" % ("%s", json.dumps(m["name"])))
    w("      ;;")
w("    *) return 1 ;;")
w("  esac")
w("}")
w("")
w("tokuly__rpc_path() {")
w("  case \"$1/$2\" in")
for s in services:
    for m in s["methods"]:
        w("    %s/%s) printf '%%s\\n' %s ;;" % (s["name"], m["name"], json.dumps(m["path"])))
w("    *) return 1 ;;")
w("  esac")
w("}")
w("")
w("tokuly__rpc_kind() {")
w("  case \"$1/$2\" in")
for s in services:
    for m in s["methods"]:
        w("    %s/%s) printf '%%s\\n' %s ;;" % (s["name"], m["name"], json.dumps(m["kind"])))
w("    *) return 1 ;;")
w("  esac")
w("}")
w("")
w("tokuly__rpc_request_type() {")
w("  case \"$1/$2\" in")
for s in services:
    for m in s["methods"]:
        w("    %s/%s) printf '%%s\\n' %s ;;" % (s["name"], m["name"], json.dumps(m["requestType"])))
w("    *) return 1 ;;")
w("  esac")
w("}")
w("")
w("tokuly__rpc_response_type() {")
w("  case \"$1/$2\" in")
for s in services:
    for m in s["methods"]:
        w("    %s/%s) printf '%%s\\n' %s ;;" % (s["name"], m["name"], json.dumps(m["responseType"])))
w("    *) return 1 ;;")
w("  esac")
w("}")
w("")
w("tokuly__is_streaming() {")
w("  _tokuly_kind=$(tokuly__rpc_kind \"$1\" \"$2\" 2>/dev/null) || return 1")
w("  [ \"$_tokuly_kind\" != \"unary\" ]")
w("}")
w("")
w("tokuly__rpc_count_for() {")
w("  case \"$1\" in")
for s in services:
    w("    %s) printf '%%d\\n' %d ;;" % (s["name"], len(s["methods"])))
w("    *) return 1 ;;")
w("  esac")
w("}")
w("")

with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(lines))

print("generated %s (%d services)" % (out, len(services)))
PYEOF
