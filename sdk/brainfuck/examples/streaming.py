#!/usr/bin/env python3
"""Streaming example: watch friend locations with incremental decoding.

Uses the generated service client for
``tokuly.geo.v1.LocationService/WatchFriendLocations`` and prints each
message as its envelope frame arrives (no full buffering). Falls back to the
local contract mock when ``TOKULY_BASE_URL`` is unset.
"""

import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from generated import clients as gen  # noqa: E402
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

    locations = gen.SERVICES["tokuly.geo.v1.LocationService"](
        TokulyClient(base_url, access_token=token)
    )
    count = 0
    for message in locations.watch_friend_locations({}):
        print(f"frame -> {message!r}")
        count += 1
    print(f"stream end: {count} message(s)")

    if cleanup is not None:
        cleanup.stop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
