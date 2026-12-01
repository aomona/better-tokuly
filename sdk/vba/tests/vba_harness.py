"""Python parity mirror of the VBA SDK core (sdk/vba/src/*.bas|cls).

VBA cannot execute on this Linux host, so this module re-implements the exact
transport logic of TokulyClient.cls / TokulyJson.bas / TokulyStream.bas /
TokulyServices.bas in Python. The contract tests drive this harness against a
local mock server; the VBA sources are checked for structural parity
(function names, headers, framing constants) by tests/test_generated.py.

Any behavior change here must be ported back to the corresponding VBA file.
"""

import json
import struct
import urllib.request
import urllib.error

PROTOCOL_VERSION = "1"
UNARY_CONTENT_TYPE = "application/json"
STREAM_CONTENT_TYPE = "application/connect+json"

FLAG_DATA = 0x00
FLAG_END = 0x02


class TokulyError(Exception):
    """Mirrors TokulyError.cls."""

    def __init__(self, status=0, code="unknown", message="", reason="",
                 details="", raw_body="", rpc=""):
        super().__init__("TokulyError status=%s code=%s message=%s%s" % (
            status, code, message, (" reason=" + reason) if reason else ""))
        self.http_status = status
        self.code = code
        self.message = message
        self.reason = reason
        self.details = details  # JSON text of Connect "details" array
        self.raw_body = raw_body
        self.rpc = rpc

    def is_not_found(self):
        return self.code == "not_found"

    def is_unauthenticated(self):
        return self.code == "unauthenticated" or self.http_status == 401


class TokulyConfig:
    """Mirrors TokulyConfig.cls."""

    def __init__(self, base_url, access_token="", timeout_ms=30000,
                 client_platform="vba"):
        if not (base_url or "").strip():
            raise ValueError("BaseUrl is required.")
        self.base_url = base_url.strip().rstrip("/")
        self.access_token = access_token
        self.timeout_ms = timeout_ms if timeout_ms and timeout_ms > 0 else 30000
        self.client_platform = client_platform


def service_url(config, service, method):
    """Mirrors TokulyClient.ServiceUrl / TokulyServices.TokulyServicePath."""
    return "%s/%s/%s" % (config.base_url, service, method)


def build_headers(config, content_type):
    """Mirrors TokulyClient.ApplyHeaders."""
    headers = {
        "Content-Type": content_type,
        "Accept": "application/json",
        "Connect-Protocol-Version": PROTOCOL_VERSION,
    }
    if config.access_token:
        headers["Authorization"] = "Bearer " + config.access_token
    if config.client_platform:
        headers["x-tokuly-client"] = config.client_platform
    return headers


def parse_error(status, body, reason="", rpc=""):
    """Mirrors TokulyClient.FailWithHttpError: Connect JSON or raw gateway body."""
    if body and _looks_like_json(body):
        try:
            doc = json.loads(body)
        except ValueError:
            doc = None
        if isinstance(doc, dict):
            details = doc.get("details", "")
            details_text = json.dumps(details) if details != "" else ""
            return TokulyError(status, doc.get("code", "unknown"),
                               doc.get("message", ""), reason,
                               details_text, "", rpc)
    # Non-JSON gateway body: keep HTTP status + raw text.
    return TokulyError(status, "unknown", body or "", reason, "", body or "", rpc)


def _looks_like_json(body):
    stripped = body.strip()[:1]
    return stripped in ("{", "[")


def send_unary(config, service, method, request_json=""):
    """Mirrors TokulyClient.SendUnary. Returns response text; raises TokulyError."""
    if not request_json:
        request_json = "{}"
    url = service_url(config, service, method)
    req = urllib.request.Request(url, data=request_json.encode("utf-8"),
                                 method="POST",
                                 headers=build_headers(config, UNARY_CONTENT_TYPE))
    try:
        with urllib.request.urlopen(req, timeout=config.timeout_ms / 1000.0) as resp:
            text = resp.read().decode("utf-8")
            return text if text else "{}"
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")
        reason = exc.headers.get("x-tokuly-error", "") or ""
        raise parse_error(exc.code, body, reason, "%s/%s" % (service, method))
    except OSError as exc:
        raise TokulyError(0, "unavailable", "transport error: %s" % exc,
                          "", "", "", "%s/%s" % (service, method))


def build_data_frame(payload_json):
    """Mirrors TokulyStream.TokulyBuildDataFrame."""
    payload = payload_json.encode("utf-8")
    return struct.pack(">BI", FLAG_DATA, len(payload))[:1] + struct.pack(
        ">I", len(payload)) + payload


def build_end_frame(error_json=""):
    """Mirrors TokulyStream.TokulyBuildEndFrame."""
    if error_json:
        payload = ('{"metadata":{},' + '"error":' + error_json + "}").encode("utf-8")
    else:
        payload = b'{"metadata":{}}'
    return (bytes((FLAG_END,)) + struct.pack(">I", len(payload)) + payload)


def parse_frames(data):
    """Mirrors TokulyStream.TokulyParseFrames.

    Returns {"messages": [...], "has_end_error": bool, "end_code": str,
    "end_message": str, "end_details": str}.
    """
    messages = []
    has_end_error = False
    end_code = end_message = end_details = ""
    pos = 0
    while pos < len(data):
        if pos + 5 > len(data):
            raise ValueError("Truncated Connect envelope header at offset %d" % pos)
        flags = data[pos]
        (length,) = struct.unpack(">I", data[pos + 1:pos + 5])
        pos += 5
        if pos + length > len(data):
            raise ValueError("Truncated Connect frame payload at offset %d" % pos)
        payload = data[pos:pos + length].decode("utf-8")
        pos += length
        if flags & 0x01:
            raise ValueError("Compressed Connect frames are not supported.")
        if flags & FLAG_END:
            if payload:
                doc = json.loads(payload)
                err = doc.get("error") if isinstance(doc, dict) else None
                if isinstance(err, dict):
                    has_end_error = True
                    end_code = err.get("code", "")
                    end_message = err.get("message", "")
                    if "details" in err and err["details"] != "":
                        end_details = json.dumps(err["details"])
        elif flags & 0xFE:
            raise ValueError("Unknown Connect frame flags 0x%02x" % flags)
        else:
            messages.append(payload)
    return {"messages": messages, "has_end_error": has_end_error,
            "end_code": end_code, "end_message": end_message,
            "end_details": end_details}


def stream_call(config, service, method, request_json="", on_message=None):
    """Mirrors TokulyClient.StreamCall. Returns list of message JSON strings."""
    if not request_json:
        request_json = "{}"
    url = service_url(config, service, method)
    req = urllib.request.Request(url, data=request_json.encode("utf-8"),
                                 method="POST",
                                 headers=build_headers(config, STREAM_CONTENT_TYPE))
    try:
        with urllib.request.urlopen(req, timeout=config.timeout_ms / 1000.0) as resp:
            status = resp.status
            data = resp.read()
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")
        reason = exc.headers.get("x-tokuly-error", "") or ""
        raise parse_error(exc.code, body, reason, "%s/%s" % (service, method))
    except OSError as exc:
        raise TokulyError(0, "unavailable", "transport error: %s" % exc,
                          "", "", "", "%s/%s" % (service, method))
    parsed = parse_frames(data)
    for index, message in enumerate(parsed["messages"], 1):
        if on_message is not None:
            on_message(message, index)
    if parsed["has_end_error"]:
        raise TokulyError(status, parsed["end_code"], parsed["end_message"], "",
                          parsed["end_details"], "", "%s/%s" % (service, method))
    return parsed["messages"]


# ---- catalog helpers (mirror TokulyServices.bas + generated registrar) ----

def load_catalog(rpcs_path):
    with open(rpcs_path, encoding="utf-8") as fh:
        catalog = json.load(fh)
    table = {}
    for service in catalog["services"]:
        for method in service["methods"]:
            table["%s/%s" % (service["name"], method["name"])] = method["kind"]
    return table


def rpc_kind(table, service, method):
    return table.get("%s/%s" % (service, method), "")
