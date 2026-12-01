"""Tokuly Python SDK — typed Connect client for the Tokuly public API (Tier 1).

Quick start::

    from tokuly import TokulyClient
    from tokuly.identity.v1 import identity_pb2

    client = TokulyClient("https://api.tokuly.example", access_token="tok_...")
    response = client.auth.get_auth_capabilities(identity_pb2.GetAuthCapabilitiesRequest())
    print(response.capabilities.passkeys_available)
"""

from __future__ import annotations

from .client import AsyncTokulyClient, TokulyClient

__version__ = "0.1.0"

__all__ = ["TokulyClient", "AsyncTokulyClient", "__version__"]
