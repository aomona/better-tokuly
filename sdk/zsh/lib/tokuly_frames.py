#!/usr/bin/env python3
"""Connect envelope framing helpers for the Tokuly zsh SDK (stdlib only).

Connect streaming (``application/connect+json``) responses are a sequence of
enveloped frames. Each frame is::

    1 byte  flags   (0x00 = data message, 0x02 = end-of-stream frame)
    4 bytes big-endian unsigned payload length N
    N bytes payload (protoJSON bytes for data frames,
                     ``{"metadata": {...}}`` or ``{"error": {...}}`` for end frames)

Unary Connect JSON traffic is plain JSON and never enveloped.

Subcommands (all read/write bytes on stdin/stdout unless noted):

- ``decode [--error-out FILE]``: incrementally parse envelopes from stdin.
  Each data payload is printed as one compact JSON line on stdout, flushed
  immediately (incremental: messages are emitted before the end frame
  arrives). The end frame is consumed silently on success. If the end frame
  carries ``error``, the error object is written to ``--error-out`` (or
  stderr as ``TOKULY_STREAM_ERROR <json>`` when omitted) and the process
  exits with status 3.
- ``encode-stream --messages FILE --end FILE``: write envelopes to stdout
  (used by the local mock server and tests).
"""

import json
import struct
import sys

FLAG_DATA = 0x00
FLAG_END = 0x02
HEADER_LEN = 5


def read_exact(stream, n):
    buf = b""
    while len(buf) < n:
        chunk = stream.read(n - len(buf))
        if not chunk:
            break
        buf += chunk
    return buf


def decode_stream(inp, out, error_out):
    error = None
    while True:
        header = read_exact(inp, HEADER_LEN)
        if not header:
            break  # clean EOF (tolerated; well-formed streams send an end frame)
        if len(header) < HEADER_LEN:
            raise ValueError("truncated connect envelope header")
        flags, length = struct.unpack(">BI", header)
        payload = read_exact(inp, length)
        if len(payload) < length:
            raise ValueError("truncated connect envelope payload")
        if flags & FLAG_END:
            try:
                end = json.loads(payload.decode("utf-8")) if payload else {}
            except ValueError:
                end = {}
            error = end.get("error")
            break
        text = payload.decode("utf-8")
        # Validate that the payload is JSON, then re-emit compactly.
        out.write(json.dumps(json.loads(text), separators=(",", ":")) + "\n")
        out.flush()
    if error:
        blob = json.dumps(error, separators=(",", ":"))
        if error_out is not None:
            error_out.write(blob)
            error_out.flush()
        else:
            sys.stderr.write("TOKULY_STREAM_ERROR " + blob + "\n")
            sys.stderr.flush()
        return 3
    return 0


def encode_stream(messages, end, out):
    for message in messages:
        payload = json.dumps(message, separators=(",", ":")).encode("utf-8")
        out.write(struct.pack(">BI", FLAG_DATA, len(payload)))
        out.write(payload)
    payload = json.dumps(end if end is not None else {}, separators=(",", ":")).encode("utf-8")
    out.write(struct.pack(">BI", FLAG_END, len(payload)))
    out.write(payload)
    out.flush()


def main(argv):
    if len(argv) < 2:
        sys.stderr.write("usage: tokuly_frames.py (decode|encode-stream) ...\n")
        return 2
    command = argv[1]
    if command == "decode":
        error_path = None
        args = argv[2:]
        i = 0
        while i < len(args):
            if args[i] == "--error-out" and i + 1 < len(args):
                error_path = args[i + 1]
                i += 2
            else:
                sys.stderr.write("unknown decode option: %s\n" % args[i])
                return 2
        stdin = sys.stdin.buffer
        # Reopen stdin in binary unbuffered mode effect: read via os fd.
        error_fp = open(error_path, "w", encoding="utf-8") if error_path else None
        try:
            return decode_stream(stdin, sys.stdout, error_fp)
        except ValueError as exc:
            sys.stderr.write("tokuly: stream decode error: %s\n" % exc)
            return 3
        finally:
            if error_fp is not None:
                error_fp.close()
    if command == "encode-stream":
        messages_path = None
        end_path = None
        args = argv[2:]
        i = 0
        while i < len(args):
            if args[i] == "--messages" and i + 1 < len(args):
                messages_path = args[i + 1]
                i += 2
            elif args[i] == "--end" and i + 1 < len(args):
                end_path = args[i + 1]
                i += 2
            else:
                sys.stderr.write("unknown encode-stream option: %s\n" % args[i])
                return 2
        messages = json.load(open(messages_path, encoding="utf-8")) if messages_path else []
        end = json.load(open(end_path, encoding="utf-8")) if end_path else {}
        encode_stream(messages, end, sys.stdout.buffer)
        return 0
    sys.stderr.write("unknown command: %s\n" % command)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
