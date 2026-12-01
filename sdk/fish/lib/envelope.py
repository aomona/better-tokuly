#!/usr/bin/env python3
"""Connect envelope framing helpers (stdlib only).

Connect streaming over JSON (content-type application/connect+json) frames
each message as:

    flags(1 byte) + length(4 bytes big-endian) + payload(length bytes)

flags 0x00 = data frame (payload is one protoJSON message),
flags 0x02 = end frame (payload is {"metadata": {...}} or {"error": {...}}).

Used by the fish client to decode server-streaming responses and by the
local contract mock server to encode them.
"""
import json
import struct
import sys


def encode_frame(payload: bytes, flags: int) -> bytes:
    return struct.pack(">BI", flags, len(payload)) + payload


def encode_message(obj) -> bytes:
    return encode_frame(json.dumps(obj, ensure_ascii=False).encode("utf-8"), 0x00)


def encode_end(obj=None) -> bytes:
    return encode_frame(json.dumps(obj or {}, ensure_ascii=False).encode("utf-8"), 0x02)


def decode_frames(data: bytes):
    """Return (messages, end, error). end is the end-frame object or None."""
    messages = []
    end = None
    error = None
    pos = 0
    while pos + 5 <= len(data):
        flags, length = struct.unpack(">BI", data[pos : pos + 5])
        pos += 5
        payload = data[pos : pos + length]
        pos += length
        try:
            obj = json.loads(payload.decode("utf-8")) if payload else {}
        except ValueError:
            obj = {"_raw": payload.decode("utf-8", "replace")}
        if flags & 0x02:
            end = obj
            if isinstance(obj, dict) and isinstance(obj.get("error"), dict):
                error = obj["error"]
        else:
            messages.append(obj)
    return messages, end, error


def main(argv) -> int:
    if "--decode-messages" in argv:
        path = argv[argv.index("--decode-messages") + 1]
        error_file = None
        if "--error-file" in argv:
            error_file = argv[argv.index("--error-file") + 1]
        with open(path, "rb") as fh:
            data = fh.read()
        messages, end, error = decode_frames(data)
        for message in messages:
            print(json.dumps(message, ensure_ascii=False))
        if error:
            sys.stderr.write(
                "TOKULY_ERROR status=200 code={} message={}\n".format(
                    error.get("code", "unknown"), error.get("message", "")
                )
            )
            if error_file:
                with open(error_file, "w", encoding="utf-8") as fh:
                    fh.write("{}\n{}\n".format(error.get("code", ""), error.get("message", "")))
            return 1
        return 0
    sys.stderr.write("usage: envelope.py --decode-messages FILE [--error-file FILE]\n")
    return 2


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
