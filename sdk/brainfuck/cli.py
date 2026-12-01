#!/usr/bin/env python3
"""Shell binding for the Tokuly Brainfuck SDK.

Unary call::

    python3 cli.py --base-url http://localhost:8080 --token TOKEN \\
        call tokuly.identity.v1.AuthService GetAuthCapabilities '{}'

Request body from a Brainfuck program's stdout::

    python3 cli.py --base-url ... call --bf examples/hello.b

Server-streaming call (one protoJSON message per stdout line)::

    python3 cli.py --base-url ... stream \\
        tokuly.geo.v1.LocationService WatchFriendLocations '{}'

Environment fallbacks: ``TOKULY_BASE_URL``, ``TOKULY_ACCESS_TOKEN``.
Exit status is 0 on success, 1 on transport errors, 2 on Connect errors.
"""

import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)

from host.bridge import build_body_file  # noqa: E402
from host.client import TokulyClient  # noqa: E402
from host.errors import TokulyError  # noqa: E402


def build_client(args) -> TokulyClient:
    base_url = args.base_url or os.environ.get("TOKULY_BASE_URL")
    if not base_url:
        raise SystemExit("missing --base-url (or TOKULY_BASE_URL)")
    token = args.token or os.environ.get("TOKULY_ACCESS_TOKEN")
    return TokulyClient(base_url, access_token=token, timeout=args.timeout)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Tokuly Brainfuck SDK shell binding.")
    parser.add_argument("--base-url", default=None)
    parser.add_argument("--token", default=None)
    parser.add_argument("--timeout", type=float, default=30.0)
    sub = parser.add_subparsers(dest="command", required=True)

    call = sub.add_parser("call", help="unary RPC")
    call.add_argument("service")
    call.add_argument("method")
    call.add_argument("body", nargs="?", default="{}")
    call.add_argument("--bf", default=None, help=".b file whose stdout is the JSON body")

    stream = sub.add_parser("stream", help="server-streaming RPC")
    stream.add_argument("service")
    stream.add_argument("method")
    stream.add_argument("body", nargs="?", default="{}")

    args = parser.parse_args(argv)
    client = build_client(args)
    try:
        if args.command == "call":
            body = build_body_file(args.bf) if args.bf else json.loads(args.body)
            json.dump(client.call(args.service, args.method, body), sys.stdout, ensure_ascii=False)
            sys.stdout.write("\n")
        else:
            for message in client.stream(args.service, args.method, json.loads(args.body)):
                json.dump(message, sys.stdout, ensure_ascii=False)
                sys.stdout.write("\n")
    except TokulyError as error:
        detail = {
            "status": error.status,
            "code": error.code,
            "message": error.message,
            "reason": error.reason,
            "details": error.details,
            "raw": error.raw,
        }
        json.dump(detail, sys.stderr, ensure_ascii=False)
        sys.stderr.write("\n")
        return 2
    except (OSError, ValueError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
