#!/usr/bin/env python3
"""Decode a Connect JSON streaming response (application/connect+json).

Reads Connect length-prefix envelopes from stdin and writes each data
message as one compact JSON object per line on stdout, incrementally
(one line is flushed as soon as its frame is complete).

Envelope format (Connect protocol, streaming):
    1 byte  flags  (0x00 = data message, 0x02 = end-stream frame)
    4 bytes big-endian payload length
    N bytes payload (protoJSON for application/connect+json)

The end-stream payload is EndStreamResponse JSON:
    {"metadata": {...}}                       clean end
    {"metadata": {...}, "error": {...}}        trailer error
    {"error": {"code": ..., "message": ...}}   (accepted too)

Exit status:
    0  clean end of stream
    30 end-stream frame carried a Connect error (error JSON on stderr)
    10 transport/read failure or malformed framing

Only the Python standard library is used.
"""
import json
import os
import struct
import sys

FLAG_DATA = 0x00
FLAG_END = 0x02

CHUNK = 65536


def read_exact(stream, count):
    """Read exactly count bytes (blocking), b'' on EOF."""
    buf = bytearray()
    while len(buf) < count:
        chunk = stream.read(count - len(buf))
        if not chunk:
            break
        buf += chunk
    return bytes(buf)


def main():
    stdin = sys.stdin.buffer
    stdout = sys.stdout
    first = stdin.peek(1) if hasattr(stdin, "peek") else b""
    out = stdout

    while True:
        header = read_exact(stdin, 5)
        if len(header) == 0:
            # Clean EOF with no end frame: some proxies strip trailers.
            return 0
        if len(header) < 5:
            print("tokuly-stream-decode: truncated envelope header", file=sys.stderr)
            return 10
        # Fallback: a plain JSON body (no Connect framing), e.g. a unary
        # payload passed through this decoder. A frame header starting with
        # '{' cannot be a valid envelope (flags would be 0x7b).
        if header[0:1] == b"{":
            rest = stdin.read()
            text = (header + rest).decode("utf-8", errors="replace")
            for line in text.splitlines():
                if line.strip():
                    out.write(line.strip() + "\n")
            out.flush()
            return 0
        flags = header[0]
        (length,) = struct.unpack(">I", header[1:5])
        if length > 64 * 1024 * 1024:
            print(
                "tokuly-stream-decode: frame too large (%d bytes)" % length,
                file=sys.stderr,
            )
            return 10
        payload = read_exact(stdin, length)
        if len(payload) < length:
            print("tokuly-stream-decode: truncated frame payload", file=sys.stderr)
            return 10
        text = payload.decode("utf-8", errors="replace")
        if flags & FLAG_END:
            try:
                end = json.loads(text) if text.strip() else {}
            except json.JSONDecodeError as exc:
                print(
                    "tokuly-stream-decode: invalid end-stream JSON: %s" % exc,
                    file=sys.stderr,
                )
                return 10
            error = end.get("error") if isinstance(end, dict) else None
            if error:
                sys.stderr.write(json.dumps(error, ensure_ascii=False) + "\n")
                sys.stderr.flush()
                return 30
            return 0
        if flags != FLAG_DATA:
            print(
                "tokuly-stream-decode: unknown envelope flags 0x%02x" % flags,
                file=sys.stderr,
            )
            return 10
        # Canonical compact form, one message per line, flushed immediately
        # so callers can process the stream incrementally.
        try:
            out.write(json.dumps(json.loads(text), ensure_ascii=False) + "\n")
        except json.JSONDecodeError:
            out.write(text.strip() + "\n")
        out.flush()


if __name__ == "__main__":
    sys.exit(main())
