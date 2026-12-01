"""High-level Tokuly API clients (sync and async).

:class:`TokulyClient` is the sync entry point; :class:`AsyncTokulyClient` is
the asyncio entry point. Both expose:

- ``client.service("tokuly.identity.v1.AuthService")`` for any of the 123
  services, returning a fully typed service client generated in
  :mod:`tokuly.clients` (``AuthServiceClient``, ``AsyncAuthServiceClient``,
  ...), with one method per RPC.
- ``client.call(service, method, request)`` as a low-level escape hatch that
  takes the fully-qualified service name, the original ``MethodName``, and a
  protobuf message (or a plain mapping).
- ``client.auth`` as a convenience accessor for ``AuthService``.
"""

from __future__ import annotations

import asyncio
import queue
import threading
from collections.abc import AsyncIterator, Awaitable, Callable, Iterator, Mapping
from typing import Any

from google.protobuf import json_format
from google.protobuf.message import Message

from . import services as _services
from .errors import TokulyApiError
from .transport import ConnectTransport, TransportOptions

__all__ = [
    "TokulyClient",
    "AsyncTokulyClient",
    "ServiceClientBase",
    "AsyncServiceClientBase",
]

AccessToken = "str | Callable[[], str | None] | Callable[[], Awaitable[str | None]]"


def _coerce_request(request: Message | Mapping[str, Any], request_class: type[Message]) -> Message:
    if isinstance(request, Message):
        if not isinstance(request, request_class):
            raise TypeError(
                f"expected {request_class.DESCRIPTOR.full_name}, "
                f"got {type(request).__name__}"
            )
        return request
    if isinstance(request, Mapping):
        message = request_class()
        json_format.ParseDict(dict(request), message)
        return message
    raise TypeError("request must be a protobuf message or a mapping")


def _resolve_token_async(token) -> Awaitable[str | None]:
    async def _resolve() -> str | None:
        if token is None:
            return None
        if isinstance(token, str):
            return token or None
        value = token()
        if asyncio.iscoroutine(value) or isinstance(value, Awaitable):
            value = await value
        if value is None:
            return None
        if not isinstance(value, str):  # pragma: no cover - defensive
            raise TypeError("token provider must return a string or None")
        return value or None

    return _resolve()


class ServiceClientBase:
    """Shared base for generated sync service clients."""

    SERVICE = ""

    def __init__(self, transport: ConnectTransport, default_timeout: float | None = None) -> None:
        self._transport = transport
        self._default_timeout = default_timeout

    @property
    def _spec(self) -> dict[str, Any]:
        try:
            return _services.SERVICES[self.SERVICE]
        except KeyError:
            raise TokulyApiError(f"unknown service {self.SERVICE!r}") from None

    def _method_spec(self, method_name: str) -> dict[str, Any]:
        try:
            return self._spec["methods"][method_name]
        except KeyError:
            raise TokulyApiError(
                f"unknown method {self.SERVICE}/{method_name}"
            ) from None

    def _unary(
        self,
        method_name: str,
        request: Message | Mapping[str, Any],
        request_class: type[Message],
        response_class: type[Message],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Message:
        spec = self._method_spec(method_name)
        if spec["server_streaming"]:
            raise TokulyApiError(f"{method_name} is server-streaming; iterate it instead")
        return self._transport.unary(
            spec["path"],
            _coerce_request(request, request_class),
            response_class,
            timeout=self._default_timeout if timeout is None else timeout,
            headers=headers,
        )

    def _server_streaming(
        self,
        method_name: str,
        request: Message | Mapping[str, Any],
        request_class: type[Message],
        response_class: type[Message],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Iterator[Message]:
        spec = self._method_spec(method_name)
        if not spec["server_streaming"]:
            raise TokulyApiError(f"{method_name} is not a streaming RPC")
        return self._transport.server_streaming(
            spec["path"],
            _coerce_request(request, request_class),
            response_class,
            timeout=self._default_timeout if timeout is None else timeout,
            headers=headers,
        )

    def call(
        self,
        method_name: str,
        request: Message | Mapping[str, Any],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Message | Iterator[Message]:
        """Escape hatch: call any RPC of this service by original ``MethodName``."""
        from . import clients as _clients  # deferred to avoid a cycle

        spec = self._method_spec(method_name)
        request_class = _clients.message_class(spec["request_module"], spec["request_class"])
        response_class = _clients.message_class(spec["response_module"], spec["response_class"])
        if spec["server_streaming"]:
            return self._server_streaming(
                method_name, request, request_class, response_class,
                timeout=timeout, headers=headers,
            )
        return self._unary(
            method_name, request, request_class, response_class,
            timeout=timeout, headers=headers,
        )


class AsyncServiceClientBase:
    """Shared base for generated async service clients."""

    SERVICE = ""

    def __init__(
        self,
        client: "AsyncTokulyClient",
        default_timeout: float | None = None,
    ) -> None:
        self._client = client
        self._default_timeout = default_timeout

    @property
    def _spec(self) -> dict[str, Any]:
        try:
            return _services.SERVICES[self.SERVICE]
        except KeyError:
            raise TokulyApiError(f"unknown service {self.SERVICE!r}") from None

    def _method_spec(self, method_name: str) -> dict[str, Any]:
        try:
            return self._spec["methods"][method_name]
        except KeyError:
            raise TokulyApiError(
                f"unknown method {self.SERVICE}/{method_name}"
            ) from None

    async def _unary(
        self,
        method_name: str,
        request: Message | Mapping[str, Any],
        request_class: type[Message],
        response_class: type[Message],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Message:
        from . import clients as _clients  # deferred to avoid a cycle

        spec = self._method_spec(method_name)
        if spec["server_streaming"]:
            raise TokulyApiError(f"{method_name} is server-streaming; iterate it instead")
        coerced = _coerce_request(request, request_class)
        transport = self._client._transport
        token = await _resolve_token_async(self._client._async_token)
        effective = self._default_timeout if timeout is None else timeout
        request_classes = (spec["path"], coerced, response_class, effective, headers, token)
        return await asyncio.to_thread(_unary_with_token, transport, *request_classes)

    def _server_streaming(
        self,
        method_name: str,
        request: Message | Mapping[str, Any],
        request_class: type[Message],
        response_class: type[Message],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> AsyncIterator[Message]:
        spec = self._method_spec(method_name)
        if not spec["server_streaming"]:
            raise TokulyApiError(f"{method_name} is not a streaming RPC")
        return self._client._stream(
            spec["path"],
            _coerce_request(request, request_class),
            response_class,
            timeout=self._default_timeout if timeout is None else timeout,
            headers=headers,
        )

    async def call(
        self,
        method_name: str,
        request: Message | Mapping[str, Any],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Message | AsyncIterator[Message]:
        """Escape hatch: call any RPC of this service by original ``MethodName``."""
        from . import clients as _clients  # deferred to avoid a cycle

        spec = self._method_spec(method_name)
        request_class = _clients.message_class(spec["request_module"], spec["request_class"])
        response_class = _clients.message_class(spec["response_module"], spec["response_class"])
        if spec["server_streaming"]:
            return self._server_streaming(
                method_name, request, request_class, response_class,
                timeout=timeout, headers=headers,
            )
        return await self._unary(
            method_name, request, request_class, response_class,
            timeout=timeout, headers=headers,
        )


def _unary_with_token(transport, path, request, response_class, timeout, headers, token):
    """Run a unary call on a worker thread with an already-resolved token."""
    options = transport._options
    override = TransportOptions(
        base_url=options.base_url,
        access_token=token,
        timeout=options.timeout,
        client_platform=options.client_platform,
        headers=options.headers,
        use_binary_format=options.use_binary_format,
    )
    return ConnectTransport(override).unary(
        path, request, response_class, timeout=timeout, headers=headers
    )


class _Base:
    def __init__(
        self,
        base_url: str,
        *,
        access_token: str | Callable[[], Any] | None = None,
        timeout: float | None = None,
        client_platform: str | None = None,
        headers: Mapping[str, str] | None = None,
        use_binary_format: bool = True,
    ) -> None:
        if not base_url:
            raise TypeError("base_url is required")
        self.base_url = base_url.rstrip("/")
        self._access_token = access_token
        self._timeout = timeout
        options = TransportOptions(
            base_url=self.base_url,
            # NOTE: an async token provider raises a clear TypeError when a
            # *sync* client tries to resolve it; use AsyncTokulyClient then.
            access_token=access_token,  # type: ignore[arg-type]
            timeout=timeout,
            client_platform=client_platform,
            headers=dict(headers or {}),
            use_binary_format=use_binary_format,
        )
        self._transport = ConnectTransport(options)
        self.use_binary_format = use_binary_format


class TokulyClient(_Base):
    """Sync Tokuly API client backed by generated protobuf types.

    Args:
        base_url: API origin, e.g. ``"https://api.tokuly.example"``.
        access_token: Bearer token string, a sync zero-arg callable returning
            one, or an async callable (only usable via :class:`AsyncTokulyClient`).
        timeout: Default per-request timeout in seconds (``None`` = no timeout).
        client_platform: Optional ``X-Tokuly-Client`` identifier.
        headers: Extra headers sent on every request.
        use_binary_format: ``True`` (default) uses Connect binary;
            ``False`` uses Connect JSON (protoJSON, lowerCamelCase).
    """

    def service(self, full_name: str) -> ServiceClientBase:
        """Return the typed sync client for any fully-qualified service name."""
        from . import clients as _clients

        try:
            cls = _clients.SERVICE_CLIENTS[full_name]
        except KeyError:
            raise TokulyApiError(f"unknown service {full_name!r}") from None
        return cls(self._transport, self._timeout)

    def call(
        self,
        service: str,
        method: str,
        request: Message | Mapping[str, Any],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Message | Iterator[Message]:
        """Call any RPC by ``(service, MethodName)`` without a typed client."""
        return self.service(service).call(method, request, timeout=timeout, headers=headers)

    @property
    def auth(self) -> ServiceClientBase:
        """Convenience accessor for ``tokuly.identity.v1.AuthService``."""
        return self.service("tokuly.identity.v1.AuthService")


class AsyncTokulyClient(_Base):
    """Asyncio Tokuly API client.

    Unary RPCs run the dependency-free sync transport on a worker thread;
    server-streaming RPCs are exposed as async generators fed incrementally
    from a background reader thread, so messages surface as they arrive.
    """

    def __init__(self, base_url: str, **kwargs: Any) -> None:
        super().__init__(base_url, **kwargs)
        self._async_token = self._access_token

    def service(self, full_name: str) -> AsyncServiceClientBase:
        """Return the typed async client for any fully-qualified service name."""
        from . import clients as _clients

        try:
            cls = _clients.ASYNC_SERVICE_CLIENTS[full_name]
        except KeyError:
            raise TokulyApiError(f"unknown service {full_name!r}") from None
        return cls(self, self._timeout)

    async def call(
        self,
        service: str,
        method: str,
        request: Message | Mapping[str, Any],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> Message | AsyncIterator[Message]:
        """Call any RPC by ``(service, MethodName)`` without a typed client."""
        return await self.service(service).call(method, request, timeout=timeout, headers=headers)

    @property
    def auth(self) -> AsyncServiceClientBase:
        """Convenience accessor for ``tokuly.identity.v1.AuthService``."""
        return self.service("tokuly.identity.v1.AuthService")

    async def _stream(
        self,
        path: str,
        request: Message,
        response_class: type[Message],
        *,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> AsyncIterator[Message]:
        token = await _resolve_token_async(self._async_token)
        options = self._transport._options
        override = TransportOptions(
            base_url=options.base_url,
            access_token=token,
            timeout=options.timeout,
            client_platform=options.client_platform,
            headers=options.headers,
            use_binary_format=options.use_binary_format,
        )
        transport = ConnectTransport(override)
        items: queue.Queue = queue.Queue()
        sentinel = object()

        def _pump() -> None:
            try:
                for message in transport.server_streaming(
                    path, request, response_class, timeout=timeout, headers=headers
                ):
                    items.put(message)
            except BaseException as exc:  # noqa: BLE001 - forwarded to the consumer
                items.put(exc)
            finally:
                items.put(sentinel)

        thread = threading.Thread(target=_pump, daemon=True)
        thread.start()
        loop = asyncio.get_running_loop()
        while True:
            item = await loop.run_in_executor(None, items.get)
            if item is sentinel:
                break
            if isinstance(item, BaseException):
                raise item
            yield item
