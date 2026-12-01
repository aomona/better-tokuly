#!/usr/bin/env python3
"""Tokuly sh SDK — Connect envelope decoder for server-streaming RPCs.

Reads a Connect streaming response body (application/connect+json) from
stdin and emits each data frame as one compact JSON line on stdout,
flushing after every frame so callers observe messages incrementally
instead of waiting for the stream to complete.

Envelope framing (same as @connectrpc/connect-*):
    flags (1 byte) | length (uint32 big-endian) | payload (length bytes)
    flags & 0x01 -> compressed (unsupported here)
    flags & 0x02 -> end-stream frame; payload is JSON:
        {} on success, or {"metadata": {...}, "error": {"code","message","details"}}

Usage:
    curl ... | python3 decode_stream.py HDR_FILE

HDR_FILE is the curl -D header dump, used only to fill httpStatus /
reason (x-tokuly-error) / headers in error envelopes.

Exit codes:
    0  clean end of stream
    1  Connect end-stream error (envelope JSON on stderr)
    2  transport / framing error (envelope JSON on stderr)

Error envelopes share the unary shape:
    {"httpStatus":N,"code":..,"message":..,"details":..,
     "reason":..,"headers":{..},"rawBody":..}
"""

import json
import struct
import sys


def read_headers(path):
    status = 0
    headers = {}
    try:
        with open(path, "rb") as f:
            text = f.read().decode("latin-1")
    except OSError:
        return status, headers
    for line in text.split("\n"):
        line = line.rstrip("\r")
        if line.upper().startswith("HTTP/"):
            parts = line.split()
            try:
                status = int(parts[1])
            except (IndexError, ValueError):
                status = 0
        elif ":" in line and line.strip() != "":
            name, _, value = line.partition(":")
            name = name.strip().lower()
            value = value.strip()
            if name:
                headers[name] = value if name not in headers else headers[name] + ", " + value
    return status, headers


def emit_error(status, headers, code, message, details, raw):
    if isinstance(raw, bytes):
        try:
            raw = raw.decode("utf-8")
        except UnicodeDecodeError:
            raw = raw.decode("utf-8", "replace")
    if len(raw) > 4096:
        raw = raw[-2048:]
    envelope = {
        "httpStatus": status,
        "code": code,
        "message": message,
        "details": details if isinstance(details, list) else [],
        "reason": headers.get("x-tokuly-error") or None,
        "headers": headers,
        "rawBody": raw,
    }
    sys.stderr.write(json.dumps(envelope, separators=(",", ":"), ensure_ascii=False) + "\n")
    sys.stderr.flush()


def main():
    hdr_path = sys.argv[1] if len(sys.argv) > 1 else ""
    status, headers = read_headers(hdr_path) if hdr_path else (0, {})

    inp = sys.stdin.buffer
    buf = bytearray()
    out = sys.stdout

    def fill(min_bytes):
        # NOTE: read1 (not read) is essential here. BufferedReader.read(n)
        # on a pipe keeps waiting for n bytes / EOF, which would defeat
        # incremental decoding; read1 returns whatever is available.
        while len(buf) < min_bytes:
            chunk = inp.read1(65536)
            if not chunk:
                return False
            buf.extend(chunk)
        return True

    def take(n):
        del buf[:n]

    # Incremental frame loop: each data frame is written to stdout and
    # flushed as soon as its bytes have arrived — never after full buffering.
    while True:
        if not fill(5):
            break
        flags = buf[0]
        (length,) = struct.unpack(">I", bytes(buf[1:5]))
        if flags & 0x01:
            emit_error(status, headers, None,
                       "stream transport error: compressed envelopes are not supported",
                       [], bytes(buf))
            return 2
        if flags not in (0, 2):
            emit_error(status, headers, None,
                       "stream transport error: invalid Connect envelope flags", [],
                       bytes(buf))
            return 2
        if not fill(5 + length):
            emit_error(status, headers, None,
                       "stream transport error: truncated Connect envelope", [],
                       bytes(buf))
            return 2
        payload = bytes(buf[5:5 + length])
        take(5 + length)
        if flags & 0x02:
            try:
                end = json.loads(payload.decode("utf-8")) if payload else {}
            except (ValueError, UnicodeDecodeError):
                end = {}
            err = end.get("error") if isinstance(end, dict) else None
            if err:
                emit_error(status, headers, err.get("code"), err.get("message"),
                           err.get("details", []), payload)
                return 1
            rest = inp.read()
            if rest:
                emit_error(status, headers, None,
                           "stream transport error: bytes after end-stream frame", [],
                           payload + rest)
                return 2
            return 0
        try:
            msg = json.loads(payload.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            emit_error(status, headers, None,
                       "stream transport error: non-JSON data frame", [], payload)
            return 2
        out.write(json.dumps(msg, separators=(",", ":"), ensure_ascii=False) + "\n")
        out.flush()

    # EOF without an end frame. Distinguish an HTTP-level Connect error
    # (bare JSON object, e.g. an auth failure answered 401) from garbage.
    raw = bytes(buf)
    if raw:
        try:
            obj = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            obj = None
        if isinstance(obj, dict) and "code" in obj:
            emit_error(status, headers, obj.get("code"), obj.get("message"),
                       obj.get("details", []), raw)
            return 1
        emit_error(status, headers, None,
                   "stream transport error: missing end-stream frame", [], raw)
        return 2
    emit_error(status, headers, None,
               "stream transport error: empty response body", [], "")
    return 2


if __name__ == "__main__":
    sys.exit(main())
