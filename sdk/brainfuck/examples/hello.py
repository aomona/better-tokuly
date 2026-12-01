#!/usr/bin/env python3
"""Minimal example: a Brainfuck program builds the request, Python sends it.

Runs the Brainfuck envelope program (examples/hello.b), parses its stdout as
``"<service>/<method>\\n<json body>"`` and issues the unary Connect call.
Point ``TOKULY_BASE_URL`` at a real endpoint (with ``TOKULY_ACCESS_TOKEN``)
or leave it unset to exercise the bundled contract mock.
"""

import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from host.bridge import execute_file, parse_envelope  # noqa: E402
from host.client import TokulyClient  # noqa: E402


def main() -> int:
    base_url = os.environ.get("TOKULY_BASE_URL")
    token = os.environ.get("TOKULY_ACCESS_TOKEN")
    cleanup = None
    if not base_url:
        from tests.mock_server import MockServer

        cleanup = MockServer().start()
        base_url = cleanup.url
        token = "contract-token"
        print(f"(no TOKULY_BASE_URL; using local contract mock at {base_url})")

    stdout = execute_file(os.path.join(ROOT, "examples", "hello.b"))
    service, method, body = parse_envelope(stdout)
    print(f"brainfuck envelope -> {service}/{method} body={body!r}")

    client = TokulyClient(base_url, access_token=token)
    response = client.call(service, method, body)
    print(f"response -> {response!r}")

    if cleanup is not None:
        cleanup.stop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
