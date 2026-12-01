#!/usr/bin/env python3
"""Lightweight static checks for the Nix sources.

`nix` is not guaranteed to be installed where this runs, so this script
verifies what can be verified without the evaluator:
  - balanced (), [], {} outside strings/comments in every .nix file
  - files end with a newline, contain no tabs, no CR
  - lib/ stays pure: no network/eval-impure builtins (fetchurl, fetchTarball,
    fetchGit, import <...>, derivation, exec, trace is allowed)
  - generated files carry the DO-NOT-EDIT header
  - flake.nix exposes packages/apps/checks/lib/devShells
"""

import re
import sys
from pathlib import Path

NIX_DIR = Path(__file__).resolve().parent.parent

failures = []


def check(condition, message):
    print(("PASS " if condition else "FAIL ") + message)
    if not condition:
        failures.append(message)


def strip_nix(source):
    """Remove double-quoted strings, indented strings, line comments."""
    out = []
    i, n = 0, len(source)
    while i < n:
        if source.startswith("''", i):
            end = source.find("''", i + 2)
            # ''$ interpolation escape: ''${ stays literal; handle minimally
            # by treating the whole block as string content.
            if end == -1:
                out.append("''")
                break
            # skip ${...} inside? content is opaque for delimiter balance
            out.append("''")
            i = end + 2
        elif source[i] == '"':
            out.append('""')
            i += 1
            while i < n:
                if source[i] == "\\":
                    i += 2
                elif source[i] == '"':
                    i += 1
                    break
                else:
                    i += 1
        elif source[i] == "#":
            while i < n and source[i] != "\n":
                i += 1
        elif source.startswith("/*", i):
            end = source.find("*/", i + 2)
            i = n if end == -1 else end + 2
        else:
            out.append(source[i])
            i += 1
    return "".join(out)


def balanced(stripped):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for char in stripped:
        if char in "([{":
            stack.append(char)
        elif char in ")]}":
            if not stack or stack.pop() != pairs[char]:
                return False
    return not stack


def main():
    nix_files = sorted(NIX_DIR.rglob("*.nix"))
    check(bool(nix_files), f"found {len(nix_files)} .nix files")
    for path in nix_files:
        rel = path.relative_to(NIX_DIR)
        text = path.read_text(encoding="utf-8")
        ok = balanced(strip_nix(text))
        check(ok, f"balanced delimiters: {rel}")
        check(text.endswith("\n"), f"trailing newline: {rel}")
        check("\t" not in text, f"no tabs: {rel}")
        check("\r" not in text, f"no CR: {rel}")

    lib_files = sorted((NIX_DIR / "lib").rglob("*.nix"))
    check(bool(lib_files), "lib/ is present")
    impure = re.compile(
        r"builtins\s*\.\s*(fetchurl|fetchTarball|fetchGit|fetchClosure|exec|derivation|"
        r"readFile|readDir|path|filterSource|storePath)|"
        r"import\s+<|derivation\s|fetchTarball|fetchurl"
    )
    for path in lib_files:
        text = strip_nix(path.read_text(encoding="utf-8"))
        check(not impure.search(text),
              f"lib stays pure (no network/store builtins): {path.relative_to(NIX_DIR)}")

    for name in ("generated/rpcs.nix", "generated/descriptor-sha.nix"):
        text = (NIX_DIR / name).read_text(encoding="utf-8")
        check("DO NOT EDIT" in text.splitlines()[0], f"generated header: {name}")

    flake = (NIX_DIR / "flake.nix").read_text(encoding="utf-8")
    for token in ("tokuly-call", "tokuly-stream", "apps", "checks", "devShells", "lib"):
        check(token in flake, f"flake.nix exposes {token}")

    req = (NIX_DIR / "examples" / "get-auth-capabilities.nix").read_text(encoding="utf-8")
    check("mkClient" in req and "callSpec" in req, "nix example uses mkClient/callSpec")

    if failures:
        print(f"\n{len(failures)} check(s) FAILED")
        return 1
    print("\nall nix static checks passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
