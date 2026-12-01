"""Error model for the Tokuly Python SDK.

Every failed Connect RPC raises :class:`TokulyApiError`, which preserves the
HTTP status, the Connect ``code``/``message``/``details``, the response
metadata (headers), the machine-readable ``x-tokuly-error`` reason, and the
raw body when the server (or an intermediate gateway) answers with non-JSON.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any


class TokulyApiError(Exception):
    """A failed Tokuly Connect RPC.

    Attributes:
        http_status: HTTP status code of the response.
        code: Connect error code (``snake_case``, e.g. ``"resource_exhausted"``),
            or ``None`` when the body carried no Connect error payload.
        message: Human-readable error message from the server.
        details: Tuple of ``google.protobuf.Any`` messages unpacked from the
            Connect ``details`` field where the type was recognised, plus any
            raw entries that could not be packed (see :attr:`details_raw`).
        details_raw: The raw decoded ``details`` JSON list from the wire.
        headers: Response headers as a plain ``dict`` (lower-cased names).
        reason: Value of the ``x-tokuly-error`` response header, when present.
        raw_body: Raw response text when the body was not Connect JSON.
        path: The Connect request path (``/{service}/{method}``).
    """

    def __init__(
        self,
        message: str = "",
        *,
        http_status: int | None = None,
        code: str | None = None,
        details: tuple[Any, ...] = (),
        details_raw: tuple[dict[str, Any], ...] = (),
        headers: Mapping[str, str] | None = None,
        reason: str | None = None,
        raw_body: str | None = None,
        path: str | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.http_status = http_status
        self.code = code
        self.details = tuple(details)
        self.details_raw = tuple(details_raw)
        self.headers = dict(headers) if headers else {}
        self.reason = reason
        self.raw_body = raw_body
        self.path = path

    def __str__(self) -> str:  # pragma: no cover - trivial
        parts = []
        if self.http_status is not None:
            parts.append(f"HTTP {self.http_status}")
        if self.code:
            parts.append(f"code={self.code}")
        if self.reason:
            parts.append(f"reason={self.reason}")
        head = " ".join(parts)
        if head and self.message:
            return f"{head}: {self.message}"
        return head or self.message or "TokulyApiError"

    def __repr__(self) -> str:  # pragma: no cover - trivial
        return (
            f"TokulyApiError(http_status={self.http_status!r}, code={self.code!r}, "
            f"message={self.message!r}, reason={self.reason!r}, path={self.path!r})"
        )
