"""Brainfuck-in-the-loop bridge: run ``.b`` programs as request builders.

A Brainfuck program cannot open a socket, but it *can* author the exact bytes
that go on the wire. The convention of this SDK is:

1. A ``.b`` program's stdout is a UTF-8 JSON document (the protoJSON request
   body) or a two-line envelope ``"<service>/<method>\\n<json>"``.
2. :func:`build_body` executes the program with the bundled interpreter and
   parses stdout as JSON.
3. The host :class:`TokulyClient` sends the resulting document with the
   required Connect headers.

This keeps Brainfuck genuinely in the call path instead of decorative.
"""

from __future__ import annotations

import json
import os

try:  # used with sdk/brainfuck on sys.path
    from interpreter.bf import run as bf_run
except ImportError:  # imported as part of a larger package tree
    from ..interpreter.bf import run as bf_run  # type: ignore[no-redef]

_HERE = os.path.dirname(os.path.abspath(__file__))
_SDK_ROOT = os.path.dirname(_HERE)


def sdk_path(*parts: str) -> str:
    """Resolve a path inside the ``sdk/brainfuck`` tree."""
    return os.path.join(_SDK_ROOT, *parts)


def load_program(name: str) -> str:
    """Read a ``.b`` program from ``src/`` or ``examples/`` by file name."""
    for directory in ("src", "examples", "generated"):
        candidate = os.path.join(_SDK_ROOT, directory, name)
        if os.path.exists(candidate):
            with open(candidate, encoding="utf-8") as handle:
                return handle.read()
    raise FileNotFoundError(f"brainfuck program not found: {name}")


def execute(program: str, stdin: bytes = b"") -> bytes:
    """Run Brainfuck *source* and return its raw stdout bytes."""
    return bf_run(program, stdin)


def execute_file(path: str, stdin: bytes = b"") -> bytes:
    """Run the ``.b`` file at *path* and return its raw stdout bytes."""
    with open(path, encoding="utf-8") as handle:
        return bf_run(handle.read(), stdin)


def build_body(program: str, stdin: bytes = b"") -> dict:
    """Run Brainfuck *source*; parse its stdout as the JSON request body."""
    stdout = bf_run(program, stdin)
    try:
        parsed = json.loads(stdout.decode("utf-8")) if stdout.strip() else {}
    except ValueError as exc:
        raise ValueError(f"brainfuck program did not emit JSON: {stdout!r}") from exc
    if isinstance(parsed, dict):
        return parsed
    raise ValueError(f"brainfuck program must emit a JSON object, got: {stdout!r}")


def build_body_file(path: str, stdin: bytes = b"") -> dict:
    """Run the ``.b`` file at *path*; parse stdout as the JSON request body."""
    with open(path, encoding="utf-8") as handle:
        return build_body(handle.read(), stdin)


def parse_envelope(stdout: bytes) -> tuple[str, str, dict]:
    """Split a ``"<service>/<method>\\n<json>"`` envelope from a ``.b`` program."""
    text = stdout.decode("utf-8")
    first, _, rest = text.partition("\n")
    service, _, method = first.strip().partition("/")
    if not service or not method:
        raise ValueError(f"brainfuck envelope needs '<service>/<method>' first line: {text!r}")
    try:
        body = json.loads(rest) if rest.strip() else {}
    except ValueError as exc:
        raise ValueError(f"brainfuck envelope has no JSON second part: {text!r}") from exc
    if not isinstance(body, dict):
        raise ValueError(f"envelope body must be a JSON object: {rest!r}")
    return service, method, body
