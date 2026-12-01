#!/usr/bin/env python3
"""Offline envelope round-trip check used by test/smoke.fish (stdlib only)."""
import sys

sys.path.insert(0, sys.argv[1])
from envelope import decode_frames, encode_end, encode_message

data = (
    encode_message({"location": {"userId": "user-1"}})
    + encode_message({"location": {"userId": "user-2"}})
    + encode_end({})
)
messages, end, error = decode_frames(data)
assert len(messages) == 2, messages
assert messages[0]["location"]["userId"] == "user-1"
assert end == {} and error is None
_, _, e = decode_frames(encode_end({"error": {"code": "permission_denied", "message": "nope"}}))
assert e["code"] == "permission_denied", e
print("envelope round-trip ok")
