"""Synchronous Connect client for the Tokuly Brainfuck SDK (host bridge side).

Brainfuck has no sockets, no TLS, and no JSON, so network I/O lives in this
small standard-library-only host bridge. The Brainfuck programs in ``src/``
and ``examples/`` build request envelopes; this module sends them:

- Unary RPCs: ``POST {baseUrl}/{service}/{method}`` with
  ``content-type: application/json`` and ``connect-protocol-version: 1``.
  protoJSON bodies keep lowerCamelCase keys, int64-as-string, base64 bytes,
  enum names, and RFC 3339 timestamps exactly as the caller provides them
  (the SDK passes the JSON document through untouched).
- Server-streaming RPCs: ``POST`` with
  ``content-type: application/connect+json``; the response envelope stream
  is decoded incrementally (never buffered wholesale before yielding).
- Failures raise :class:`TokulyError` preserving HTTP status, Connect
  code/message/details, response headers, ``x-tokuly-error``, and raw
  non-JSON bodies.
"""

from __future__ import annotations

import http.client
import json
import urllib.parse
from typing import Callable, Iterator

from .errors import TokulyError
from .framing import EnvelopeDecoder, FLAG_DATA, FLAG_END

CONNECT_PROTOCOL_VERSION = "1"
DEFAULT_CLIENT_NAME = "brainfuck-sdk/0.1.0"

TokenProvider = Callable[[], str | None]


def _reason_from_headers(headers: dict[str, str]) -> str | None:
    for name, value in headers.items():
        if name.lower() == "x-tokuly-error":
            return value
    return None


def _parse_connect_error(status: int, headers: dict[str, str], raw: str) -> TokulyError:
    try:
        body = json.loads(raw) if raw else {}
    except ValueError:
        return TokulyError(
            raw or f"HTTP {status}",
            status=status,
            headers=headers,
            raw=raw,
        )
    if not isinstance(body, dict):
        return TokulyError(str(body), status=status, headers=headers, raw=raw)
    return TokulyError(
        body.get("message", f"HTTP {status}"),
        status=status,
        code=body.get("code"),
        details=body.get("details", []),
        reason=_reason_from_headers(headers),
        headers=headers,
        raw=raw,
    )


class TokulyClient:
    """Connect JSON client. ``access_token`` may be a string or a provider."""

    def __init__(
        self,
        base_url: str,
        access_token: str | TokenProvider | None = None,
        *,
        timeout: float = 30.0,
        client_name: str = DEFAULT_CLIENT_NAME,
    ) -> None:
        if not base_url:
            raise ValueError("base_url is required")
        self.base_url = base_url.rstrip("/")
        self._access_token = access_token
        self.timeout = timeout
        self.client_name = client_name

    # -- configuration ----------------------------------------------------
    def _token(self) -> str | None:
        token = self._access_token() if callable(self._access_token) else self._access_token
        return token or None

    def _headers(self, content_type: str) -> dict[str, str]:
        headers = {
            "Content-Type": content_type,
            "Connect-Protocol-Version": CONNECT_PROTOCOL_VERSION,
            "X-Tokuly-Client": self.client_name,
        }
        token = self._token()
        if token:
            headers["Authorization"] = f"Bearer {token}"
        return headers

    def _connection(self, url: str) -> tuple[http.client.HTTPConnection, str]:
        parts = urllib.parse.urlparse(url)
        host = parts.hostname or "127.0.0.1"
        port = parts.port or (443 if parts.scheme == "https" else 80)
        factory = http.client.HTTPSConnection if parts.scheme == "https" else http.client.HTTPConnection
        return factory(host, port, timeout=self.timeout), parts.path or "/"

    def _post(self, path: str, body: dict, content_type: str) -> tuple[int, dict[str, str], bytes]:
        payload = json.dumps(body if body is not None else {}, ensure_ascii=False).encode("utf-8")
        prefix = urllib.parse.urlparse(self.base_url).path.rstrip("/")
        target = f"{prefix}{path}" if prefix else path
        conn, _ = self._connection(self.base_url)
        try:
            conn.request("POST", target, body=payload, headers=self._headers(content_type))
            response = conn.getresponse()
            status = response.status
            headers = {name.lower(): value for name, value in response.getheaders()}
            data = response.read()
        finally:
            conn.close()
        return status, headers, data

    # -- unary ------------------------------------------------------------
    def call(self, service: str, method: str, body: dict | None = None) -> dict:
        """Invoke a unary RPC and return the decoded protoJSON response dict."""
        status, headers, data = self._post(
            f"/{service}/{method}", body or {}, "application/json"
        )
        raw = data.decode("utf-8", errors="replace")
        if 200 <= status < 300:
            if not raw:
                return {}
            try:
                parsed = json.loads(raw)
            except ValueError:
                raise TokulyError(
                    raw, status=status, headers=headers, raw=raw
                ) from None
            return parsed if isinstance(parsed, dict) else {"value": parsed}
        raise _parse_connect_error(status, headers, raw)

    # -- server streaming -------------------------------------------------
    def stream(
        self, service: str, method: str, body: dict | None = None
    ) -> Iterator[dict]:
        """Yield protoJSON response messages incrementally as frames arrive.

        Raises :class:`TokulyError` if the HTTP status is an error or the
        end-stream frame carries a Connect error.
        """
        payload = json.dumps(body if body is not None else {}, ensure_ascii=False).encode("utf-8")
        prefix = urllib.parse.urlparse(self.base_url).path.rstrip("/")
        target = f"{prefix}/{service}/{method}" if prefix else f"/{service}/{method}"
        conn, _ = self._connection(self.base_url)
        try:
            conn.request(
                "POST", target, body=payload,
                headers=self._headers("application/connect+json"),
            )
            response = conn.getresponse()
            headers = {name.lower(): value for name, value in response.getheaders()}
            if not 200 <= response.status < 300:
                raw = response.read().decode("utf-8", errors="replace")
                raise _parse_connect_error(response.status, headers, raw)
            decoder = EnvelopeDecoder()
            while True:
                chunk = response.read(65536)
                if not chunk:
                    break
                for flags, framed in decoder.feed(chunk):
                    if flags == FLAG_DATA:
                        try:
                            yield json.loads(framed.decode("utf-8"))
                        except ValueError:
                            raise TokulyError(
                                "invalid streaming data frame",
                                status=response.status,
                                headers=headers,
                                raw=framed.decode("utf-8", errors="replace"),
                            ) from None
                    elif flags == FLAG_END:
                        try:
                            end = json.loads(framed.decode("utf-8"))
                        except ValueError:
                            raise TokulyError(
                                "invalid end-stream frame",
                                status=response.status,
                                headers=headers,
                            ) from None
                        error = end.get("error") if isinstance(end, dict) else None
                        if error:
                            raise TokulyError(
                                error.get("message", ""),
                                status=response.status,
                                code=error.get("code"),
                                details=error.get("details", []),
                                reason=_reason_from_headers(headers),
                                headers=headers,
                                raw=json.dumps(end),
                            )
                    else:
                        raise TokulyError(
                            f"unsupported Connect envelope flags: {flags:#04x}",
                            status=response.status,
                            headers=headers,
                        )
            if decoder.pending_bytes():
                raise TokulyError(
                    "truncated Connect envelope in stream body",
                    status=response.status,
                    headers=headers,
                )
        finally:
            conn.close()

    def collect(self, service: str, method: str, body: dict | None = None) -> list[dict]:
        """Buffer a server-streaming RPC into a list (convenience helper)."""
        return list(self.stream(service, method, body))
