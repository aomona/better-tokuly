#!/usr/bin/env python3
"""Minimal Tokuly Python SDK example.

Runs fully offline by default: it starts a tiny stub that answers one
unary RPC (``AuthService/GetAuthCapabilities``) and then calls it through
the typed SDK client.

    python3 examples/quickstart.py            # offline stub (default)
    python3 examples/quickstart.py --live     # real API (needs env below)

Live mode reads:
    TOKULY_BASE_URL    e.g. https://api.tokuly.example
    TOKULY_ACCESS_TOKEN
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from tokuly import TokulyClient  # noqa: E402
from tokuly.identity.v1 import identity_pb2  # noqa: E402


class _StubHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):  # keep the example output clean
        pass

    def do_POST(self) -> None:
        length = int(self.headers.get("Content-Length") or 0)
        if length:
            self.rfile.read(length)
        assert self.path == "/tokuly.identity.v1.AuthService/GetAuthCapabilities", self.path
        assert self.headers.get("Connect-Protocol-Version") == "1", dict(self.headers.items())
        body = json.dumps({"capabilities": {"passkeysAvailable": True}}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def run_offline() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 0), _StubHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    host, port = server.server_address
    try:
        client = TokulyClient(f"http://{host}:{port}", use_binary_format=False)
        response = client.auth.get_auth_capabilities(
            identity_pb2.GetAuthCapabilitiesRequest()
        )
        print(f"passkeys_available={response.capabilities.passkeys_available}")
    finally:
        server.shutdown()
        server.server_close()


def run_live() -> None:
    base_url = os.environ.get("TOKULY_BASE_URL")
    token = os.environ.get("TOKULY_ACCESS_TOKEN")
    if not base_url:
        raise SystemExit("set TOKULY_BASE_URL (and TOKULY_ACCESS_TOKEN) for --live mode")
    client = TokulyClient(base_url, access_token=token)
    response = client.auth.get_auth_capabilities(
        identity_pb2.GetAuthCapabilitiesRequest()
    )
    print(f"passkeys_available={response.capabilities.passkeys_available}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="call the real API via env vars")
    args = parser.parse_args()
    if args.live:
        run_live()
    else:
        run_offline()


if __name__ == "__main__":
    main()
