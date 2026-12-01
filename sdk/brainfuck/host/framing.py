"""Connect streaming envelope framing (``application/connect+json``).

A server-streaming response body is a sequence of envelopes::

    flags(1 byte) || length(4 bytes, big-endian) || payload(length bytes)

``flags == 0x00`` marks a data frame whose payload is one protoJSON message.
``flags == 0x02`` marks the end-stream frame whose payload is a JSON object:
``{}`` on success or ``{"error": {"code": ..., "message": ...}}`` when the
stream terminates with a Connect error. This module encodes test fixtures
and incrementally decodes live responses without buffering the whole stream.
"""

from __future__ import annotations

import json
from typing import Iterator

FLAG_DATA = 0x00
FLAG_END = 0x02


def encode_data(payload: dict) -> bytes:
    """Encode one data frame for ``payload`` (a protoJSON message dict)."""
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    return b"\x00" + len(body).to_bytes(4, "big") + body


def encode_end(error: dict | None = None) -> bytes:
    """Encode the end-stream frame, optionally carrying a Connect error."""
    body = json.dumps({"error": error} if error else {}, ensure_ascii=False).encode("utf-8")
    return b"\x02" + len(body).to_bytes(4, "big") + body


class EnvelopeDecoder:
    """Incremental envelope parser: feed bytes, pull out complete frames."""

    def __init__(self) -> None:
        self._buffer = bytearray()
        self._frames: list[tuple[int, bytes]] = []

    def feed(self, chunk: bytes) -> list[tuple[int, bytes]]:
        """Append *chunk*, return newly completed ``(flags, payload)`` frames."""
        self._buffer.extend(chunk)
        completed: list[tuple[int, bytes]] = []
        while len(self._buffer) >= 5:
            length = int.from_bytes(self._buffer[1:5], "big")
            if len(self._buffer) < 5 + length:
                break
            flags = self._buffer[0]
            payload = bytes(self._buffer[5 : 5 + length])
            del self._buffer[: 5 + length]
            completed.append((flags, payload))
        self._frames.extend(completed)
        return completed

    def pending_bytes(self) -> int:
        """Unparsed buffered bytes (non-zero at clean EOF means corruption)."""
        return len(self._buffer)


def decode_all(body: bytes) -> tuple[list[dict], dict | None]:
    """Decode a complete framed body; returns ``(messages, end_error)``.

    :raises ValueError: On truncated frames or non-JSON payloads.
    """
    decoder = EnvelopeDecoder()
    frames = decoder.feed(body)
    if decoder.pending_bytes():
        raise ValueError("truncated Connect envelope in stream body")
    messages: list[dict] = []
    end_error: dict | None = None
    for flags, payload in frames:
        parsed = json.loads(payload.decode("utf-8"))
        if flags == FLAG_DATA:
            messages.append(parsed)
        elif flags == FLAG_END:
            if isinstance(parsed, dict) and parsed.get("error"):
                end_error = parsed["error"]
        else:
            raise ValueError(f"unsupported Connect envelope flags: {flags:#04x}")
    return messages, end_error


def iter_messages(body: bytes) -> Iterator[dict]:
    """Yield data-frame messages, raising :class:`Exception` on end errors."""
    messages, end_error = decode_all(body)
    yield from messages
    if end_error:
        raise _EndError(end_error)


class _EndError(Exception):
    def __init__(self, error: dict) -> None:
        super().__init__(error.get("message", ""))
        self.error = error
