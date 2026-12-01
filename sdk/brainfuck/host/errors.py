"""Error type for the Tokuly Brainfuck SDK (host bridge side).

Connect errors are surfaced as exceptions -- never as normal return values --
and preserve every machine-branchable field required by ``sdk/README.md``:
HTTP status, Connect ``code``/``message``/``details``, response metadata
(headers), the ``x-tokuly-error`` machine-readable reason, and the raw text
of non-JSON error bodies.
"""

from __future__ import annotations


class TokulyError(Exception):
    """A failed Connect RPC, or a failed stream end-frame.

    Attributes mirror the shared SDK error contract:

    - ``status``: HTTP status code (e.g. 429, 502).
    - ``code``: Connect error code string (e.g. ``"resource_exhausted"``),
      or ``None`` when the server did not return a Connect error envelope
      (non-JSON gateway errors).
    - ``message``: Human-readable Connect message, or the raw body for
      non-JSON errors.
    - ``details``: Connect error ``details`` list (may be empty).
    - ``reason``: Value of the ``x-tokuly-error`` response header, if present.
    - ``headers``: Response metadata as a lower-cased dict.
    - ``raw``: Raw response body text (always populated on failures).
    """

    def __init__(
        self,
        message: str = "",
        *,
        status: int | None = None,
        code: str | None = None,
        details: list | None = None,
        reason: str | None = None,
        headers: dict | None = None,
        raw: str = "",
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status = status
        self.code = code
        self.details = list(details) if details else []
        self.reason = reason
        self.headers = dict(headers) if headers else {}
        self.raw = raw

    def __str__(self) -> str:  # pragma: no cover - trivial
        parts = []
        if self.status is not None:
            parts.append(f"status={self.status}")
        if self.code:
            parts.append(f"code={self.code}")
        if self.reason:
            parts.append(f"reason={self.reason}")
        suffix = f" ({', '.join(parts)})" if parts else ""
        return f"{self.message}{suffix}"

    def __repr__(self) -> str:  # pragma: no cover - trivial
        return (
            f"TokulyError(status={self.status!r}, code={self.code!r}, "
            f"message={self.message!r}, reason={self.reason!r})"
        )
