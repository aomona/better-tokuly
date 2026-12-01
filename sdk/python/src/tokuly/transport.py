"""Connect-protocol transport for the Tokuly Python SDK.

Implements unary and server-streaming Connect RPCs over plain HTTPS using only
the standard library (``urllib``) plus the ``protobuf`` runtime:

- ``POST {baseUrl}/{service}/{Method}`` with ``Connect-Protocol-Version: 1``.
- Connect binary (``application/proto``, streaming ``application/connect+proto``)
  by default, Connect JSON (``application/json`` / ``application/connect+json``)
  when ``use_binary_format`` is ``False``.
- protoJSON field names are the protobuf ``json_name`` (lowerCamelCase);
  int64 values stay strings, bytes stay base64, ``Timestamp`` stays RFC 3339.
- Server-streaming responses are decoded incrementally frame by frame: each
  5-byte envelope (flags + big-endian length) is read from the socket as it
  arrives, so callers observe messages without waiting for the end frame.

This module is deliberately dependency-free so the SDK installs anywhere the
``protobuf`` runtime does.
"""

from __future__ import annotations

import json
import struct
import urllib.error
import urllib.request
from collections.abc import Iterator, Mapping
from dataclasses import dataclass, field
from typing import Any, Callable

from google.protobuf import json_format
from google.protobuf.any_pb2 import Any as AnyMessage
from google.protobuf.message import Message
from google.protobuf.struct_pb2 import Value as StructValue
from google.protobuf.wrappers_pb2 import (
    BoolValue,
    BytesValue,
    DoubleValue,
    FloatValue,
    Int32Value,
    Int64Value,
    StringValue,
    UInt32Value,
    UInt64Value,
)

from .errors import TokulyApiError

CONNECT_PROTOCOL_VERSION = "1"

_UNARY_BINARY = "application/proto"
_UNARY_JSON = "application/json"
_STREAM_BINARY = "application/connect+proto"
_STREAM_JSON = "application/connect+json"

_DATA_FLAG = 0x00
_END_FLAG = 0x02

_WELL_KNOWN_SCALARS = {
    "google.protobuf.StringValue": (StringValue, "value"),
    "google.protobuf.BytesValue": (BytesValue, "value"),
    "google.protobuf.BoolValue": (BoolValue, "value"),
    "google.protobuf.FloatValue": (FloatValue, "value"),
    "google.protobuf.DoubleValue": (DoubleValue, "value"),
    "google.protobuf.Int32Value": (Int32Value, "value"),
    "google.protobuf.Int64Value": (Int64Value, "value"),
    "google.protobuf.UInt32Value": (UInt32Value, "value"),
    "google.protobuf.UInt64Value": (UInt64Value, "value"),
}

TokenProvider = Callable[[], "str | None"]


def pack_detail(entry: Mapping[str, Any]) -> AnyMessage | None:
    """Pack one decoded Connect ``details`` JSON entry into an ``Any``.

    Returns ``None`` when the entry shape is not recognised; the raw dict is
    always preserved separately on :attr:`TokulyApiError.details_raw`.
    """
    if not isinstance(entry, Mapping):
        return None
    type_name = entry.get("type")
    if not isinstance(type_name, str) or not type_name:
        return None
    packed = AnyMessage()
    if type_name in _WELL_KNOWN_SCALARS and "value" in entry:
        cls, attr = _WELL_KNOWN_SCALARS[type_name]
        value = cls()
        raw = entry["value"]
        if attr == "value" and isinstance(value, BytesValue) and isinstance(raw, str):
            import base64

            value.value = base64.b64decode(raw)
        else:
            setattr(value, attr, raw)
        packed.Pack(value)
        return packed
    if "value" in entry and isinstance(entry["value"], dict):
        # google.protobuf.Struct-style payload: keep it verbatim inside Any.
        struct_value = StructValue()
        json_format.ParseDict(entry["value"], struct_value)
        packed.type_url = "type.googleapis.com/" + type_name
        packed.value = struct_value.SerializeToString()
        return packed
    packed.type_url = "type.googleapis.com/" + type_name
    debug = entry.get("debug")
    if isinstance(debug, dict):
        packed.value = json.dumps(debug).encode("utf-8")
    return packed


def parse_error(
    http_status: int,
    headers: Mapping[str, str],
    body: bytes,
    path: str | None = None,
) -> TokulyApiError:
    """Build a :class:`TokulyApiError` from a non-2xx Connect response."""
    lowered = {str(k).lower(): v for k, v in dict(headers).items()}
    reason = lowered.get("x-tokuly-error")
    content_type = lowered.get("content-type", "")
    text = body.decode("utf-8", errors="replace")
    if "json" not in content_type:
        return TokulyApiError(
            text or f"HTTP {http_status}",
            http_status=http_status,
            headers=lowered,
            reason=reason,
            raw_body=text,
            path=path,
        )
    try:
        payload = json.loads(text or "{}")
    except json.JSONDecodeError:
        return TokulyApiError(
            text,
            http_status=http_status,
            headers=lowered,
            reason=reason,
            raw_body=text,
            path=path,
        )
    if not isinstance(payload, dict):
        return TokulyApiError(
            text,
            http_status=http_status,
            headers=lowered,
            reason=reason,
            raw_body=text,
            path=path,
        )
    raw_details = payload.get("details") or []
    details: list[AnyMessage] = []
    for entry in raw_details if isinstance(raw_details, list) else []:
        packed = pack_detail(entry) if isinstance(entry, Mapping) else None
        if packed is not None:
            details.append(packed)
    return TokulyApiError(
        str(payload.get("message", "")),
        http_status=http_status,
        code=payload.get("code"),
        details=tuple(details),
        details_raw=tuple(e for e in raw_details if isinstance(e, dict)),
        headers=lowered,
        reason=reason,
        path=path,
    )


def parse_end_frame(payload: Mapping[str, Any]) -> TokulyApiError | None:
    """Translate a Connect end-stream frame payload into an error, if any."""
    error = payload.get("error") if isinstance(payload, Mapping) else None
    if not error:
        return None
    if not isinstance(error, Mapping):
        return TokulyApiError(str(error))
    raw_details = error.get("details") or []
    details: list[AnyMessage] = []
    for entry in raw_details if isinstance(raw_details, list) else []:
        packed = pack_detail(entry) if isinstance(entry, Mapping) else None
        if packed is not None:
            details.append(packed)
    metadata = payload.get("metadata")
    headers = dict(metadata) if isinstance(metadata, Mapping) else {}
    return TokulyApiError(
        str(error.get("message", "")),
        code=error.get("code"),
        details=tuple(details),
        details_raw=tuple(e for e in raw_details if isinstance(e, dict)),
        headers=headers,
    )


@dataclass
class TransportOptions:
    base_url: str
    access_token: str | TokenProvider | None = None
    timeout: float | None = None
    client_platform: str | None = None
    headers: Mapping[str, str] = field(default_factory=dict)
    use_binary_format: bool = True


def resolve_token_sync(token: str | TokenProvider | None) -> str | None:
    if token is None:
        return None
    if isinstance(token, str):
        return token or None
    value = token()
    if value is None:
        return None
    if not isinstance(value, str):
        raise TypeError(
            "token provider returned an awaitable; use AsyncTokulyClient "
            "with an async token provider"
        )
    return value or None


class ConnectTransport:
    """Minimal Connect client over ``urllib`` (sync, dependency-free)."""

    def __init__(self, options: TransportOptions) -> None:
        if not options.base_url:
            raise TypeError("base_url is required")
        self._options = options
        self.base_url = options.base_url.rstrip("/")

    # -- request plumbing -------------------------------------------------
    def _headers(self, content_type: str, extra: Mapping[str, str] | None) -> dict[str, str]:
        headers = {
            "Content-Type": content_type,
            "Connect-Protocol-Version": CONNECT_PROTOCOL_VERSION,
        }
        token = resolve_token_sync(self._options.access_token)
        if token:
            headers["Authorization"] = f"Bearer {token}"
        if self._options.client_platform:
            headers["X-Tokuly-Client"] = self._options.client_platform
        for key, value in dict(self._options.headers).items():
            headers[key] = value
        for key, value in dict(extra or {}).items():
            headers[key] = value
        return headers

    def _open(
        self,
        path: str,
        body: bytes,
        content_type: str,
        timeout: float | None,
        extra_headers: Mapping[str, str] | None,
    ):
        url = self.base_url + path
        request = urllib.request.Request(
            url, data=body, headers=self._headers(content_type, extra_headers), method="POST"
        )
        try:
            return urllib.request.urlopen(
                request, timeout=self._options.timeout if timeout is None else timeout
            )
        except urllib.error.HTTPError as exc:
            raw = exc.read()
            raise parse_error(exc.code, dict(exc.headers.items()), raw, path) from None

    @staticmethod
    def _response_headers(response) -> dict[str, str]:
        return {str(k).lower(): v for k, v in response.headers.items()}

    # -- unary ------------------------------------------------------------
    def unary(
        self,
        path: str,
        request: Message,
        response_class: type[Message],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Message:
        use_binary = self._options.use_binary_format
        if use_binary:
            body = request.SerializeToString()
            content_type = _UNARY_BINARY
        else:
            body = json_format.MessageToJson(request).encode("utf-8")
            content_type = _UNARY_JSON
        with self._open(path, body, content_type, timeout, headers) as response:
            data = response.read()
            resp_headers = self._response_headers(response)
        message = response_class()
        ctype = resp_headers.get("content-type", "")
        if "json" in ctype or not use_binary:
            text = data.decode("utf-8")
            if text.strip():
                json_format.Parse(text, message)
        else:
            message.ParseFromString(data)
        return message

    # -- server streaming (incremental) -----------------------------------
    def server_streaming(
        self,
        path: str,
        request: Message,
        response_class: type[Message],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Iterator[Message]:
        use_binary = self._options.use_binary_format
        if use_binary:
            body = request.SerializeToString()
            content_type = _STREAM_BINARY
        else:
            body = json_format.MessageToJson(request).encode("utf-8")
            content_type = _STREAM_JSON
        response = self._open(path, body, content_type, timeout, headers)
        try:
            yield from _iter_frames(response, response_class, path, use_binary)
        finally:
            response.close()


def _read_exact(fp, size: int) -> bytes:
    chunks: list[bytes] = []
    remaining = size
    while remaining:
        chunk = fp.read(remaining)
        if not chunk:
            raise TokulyApiError(
                "truncated Connect stream frame",
                http_status=200,
                code="internal",
            )
        chunks.append(chunk)
        remaining -= len(chunk)
    return b"".join(chunks)


def _iter_frames(response, response_class: type[Message], path: str, use_binary: bool) -> Iterator[Message]:
    fp = response
    while True:
        header = _read_exact(fp, 5)
        flags = header[0]
        (length,) = struct.unpack(">I", header[1:5])
        payload = _read_exact(fp, length) if length else b""
        if flags & _END_FLAG:
            if payload:
                try:
                    end = json.loads(payload.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError):
                    raise TokulyApiError(  # noqa: B904
                        "malformed Connect end-stream frame", http_status=200, path=path
                    )
                error = parse_end_frame(end)
                if error is not None:
                    error.http_status = 200
                    error.path = path
                    raise error
            return
        message = response_class()
        if use_binary:
            message.ParseFromString(payload)
        else:
            text = payload.decode("utf-8")
            if text.strip():
                json_format.Parse(text, message)
        yield message
