# Package

version       = "0.1.0"
author        = "Tokuly"
description   = "Tokuly API SDK for Nim — Tier 2 generated dynamic client (Connect JSON, unary + server streaming)"
license       = "MIT"
srcDir        = "src"

# Dependencies
requires "nim >= 2.0.0"

task test, "Run the offline contract/smoke test suite (no credentials needed)":
  exec "nim c --threads:on -r tests/test_contract.nim"

task generate, "Regenerate services.nim and schema_data.json from sdk/catalog + sdk/ir":
  exec "python3 tools/generate_services.py"

task example, "Build the minimal example":
  exec "nim c examples/basic.nim"
