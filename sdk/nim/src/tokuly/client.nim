## Tokuly Connect client: configuration plus unary/server-streaming transport.
##
## Wire format is Connect v1 with the protoJSON mapping. Unary RPCs use
## `application/json`; server-streaming RPCs use `application/connect+json`
## envelopes decoded incrementally (`decodeEnvelopes`). Request bodies are
## `JsonNode` values in protoJSON (lowerCamelCase) form.

import std/[asyncdispatch, httpclient, json, strutils, tables]
import ./connect
import ./errors
import ./schema

const TokulyNimUserAgent* = "tokuly-nim-sdk/0.1.0"

type
  TokulyClient* = ref object
    ## Shared client configuration. Create with `newTokulyClient` and reuse
    ## it across all generated service clients; it holds no connection state.
    baseUrl*: string
    accessToken*: string
    ## Static bearer token. Ignored when `tokenProvider` is set.
    tokenProvider*: proc(): string {.closure.}
    ## Dynamic bearer token source; called on every RPC.
    timeoutMs*: int
    ## Blocking-call timeout in milliseconds (`-1` disables). Async calls do
    ## not apply timeouts (stdlib `AsyncHttpClient` limitation).
    clientPlatform*: string
    ## Sent as `x-tokuly-client` when non-empty.
    extraHeaders*: Table[string, string]
    validateRequests*: bool
    ## Opt-in descriptor-driven request validation for every call.
    userAgent*: string

proc newTokulyClient*(
  baseUrl: string,
  accessToken = "",
  tokenProvider: proc(): string {.closure.} = nil,
  timeoutMs = 30_000,
  clientPlatform = "",
  extraHeaders: openArray[(string, string)] = [],
  validateRequests = false,
  userAgent = TokulyNimUserAgent,
): TokulyClient =
  ## Creates a client. `baseUrl` is the Connect endpoint root, e.g.
  ## `https://api.tokuly.example` (the `/service/Method` path is appended).
  ## HTTPS endpoints require compiling with `-d:ssl`.
  if baseUrl.strip().len == 0:
    raise newException(ValueError, "baseUrl is required")
  result = TokulyClient(
    baseUrl: baseUrl.strip().strip(leading = false, chars = {'/'}),
    accessToken: accessToken,
    tokenProvider: tokenProvider,
    timeoutMs: timeoutMs,
    clientPlatform: clientPlatform,
    validateRequests: validateRequests,
    userAgent: userAgent,
  )
  result.extraHeaders = initTable[string, string]()
  for (k, v) in extraHeaders:
    result.extraHeaders[k] = v

proc bearerToken*(c: TokulyClient): string =
  ## Resolves the bearer token (provider wins over the static token).
  if c.tokenProvider != nil:
    return c.tokenProvider()
  return c.accessToken

proc requestHeaders*(c: TokulyClient, contentType: string): HttpHeaders =
  ## Builds per-request headers. Extra headers apply first so the Connect
  ## protocol headers (`content-type`, `connect-protocol-version`,
  ## `authorization` when a token is configured, `x-tokuly-client`) always win.
  result = newHttpHeaders()
  for k, v in c.extraHeaders.pairs:
    result[k] = v
  result["Content-Type"] = contentType
  result["Connect-Protocol-Version"] = ConnectProtocolVersion
  # Each RPC uses a fresh connection (no client-side pooling), so ask for
  # `Connection: close` instead of relying on keep-alive reuse.
  result["Connection"] = "close"
  result["User-Agent"] = c.userAgent
  let tok = c.bearerToken()
  if tok.len > 0:
    result["Authorization"] = "Bearer " & tok
  if c.clientPlatform.len > 0:
    result["X-Tokuly-Client"] = c.clientPlatform

proc endpointUrl*(c: TokulyClient, path: string): string =
  ## Joins the base URL with a Connect RPC path (`/service/Method`).
  result = c.baseUrl & path

proc headersTable*(headers: HttpHeaders): Table[string, string] =
  ## Folds response headers into a lower-cased table.
  result = initTable[string, string]()
  if headers == nil:
    return result
  for k, v in headers.pairs:
    result[k.toLowerAscii()] = v

proc checkRequest*(c: TokulyClient, requestType: string, body: JsonNode,
    validate: bool) =
  ## Runs opt-in descriptor validation for one call.
  if validate or c.validateRequests:
    validateMessage(requestType, body)

# ---------------------------------------------------------------------------
# Blocking transport (std/httpclient)
# ---------------------------------------------------------------------------

proc postSync(
  c: TokulyClient, path, contentType: string, payload: string
): tuple[status: int, headers: Table[string, string], body: string] =
  var hc = newHttpClient(timeout = c.timeoutMs)
  hc.headers = c.requestHeaders(contentType)
  try:
    let resp = hc.request(c.endpointUrl(path), httpMethod = HttpPost,
        body = payload)
    result = (resp.code.int, headersTable(resp.headers), resp.body)
  finally:
    hc.close()

proc callUnary*(
  c: TokulyClient, path, requestType: string, req: JsonNode,
  validate = false,
): JsonNode =
  ## Performs one unary RPC and returns the decoded protoJSON response.
  ## Raises `TokulyError` on failure and `TokulyValidationError` when
  ## validation is enabled and the request does not match the schema.
  let body = if req.isNil: newJObject() else: req
  c.checkRequest(requestType, body, validate)
  let (status, headers, respBody) = c.postSync(path, UnaryContentType, $body)
  if status in 200 .. 299:
    if respBody.strip().len == 0:
      return newJObject()
    try:
      return parseJson(respBody)
    except JsonParsingError as e:
      raise newTokulyError(
        status, "", "invalid JSON in success response: " & e.msg,
        nil, headers, "", respBody,
      )
  raise parseConnectError(status, headers, respBody)

proc streamServer*(
  c: TokulyClient, path, requestType: string, req: JsonNode,
  handler: proc(msg: JsonNode) {.closure.},
  validate = false,
) =
  ## Performs one server-streaming RPC, invoking `handler` for each data
  ## message in arrival order. Envelopes are decoded incrementally; a terminal
  ## end frame carrying an error raises `TokulyError`.
  let body = if req.isNil: newJObject() else: req
  c.checkRequest(requestType, body, validate)
  let (status, headers, respBody) = c.postSync(path, StreamContentType, $body)
  if status notin 200 .. 299:
    raise parseConnectError(status, headers, respBody)
  for env in decodeEnvelopes(respBody):
    if (env.flags and EnvelopeEnd) != 0:
      let endJson =
        try: parseJson(env.payload)
        except JsonParsingError: newJObject()
      let err = parseEndFrameError(headers, endJson)
      if err != nil:
        raise err
    else:
      handler(parseJson(env.payload))

type StreamCollector = ref object
  items: seq[JsonNode]

proc callServerStream*(
  c: TokulyClient, path, requestType: string, req: JsonNode,
  validate = false,
): seq[JsonNode] =
  ## Server-streaming RPC that collects all data messages into a sequence.
  ## Prefer `streamServer` for large streams.
  let acc = StreamCollector(items: @[])
  c.streamServer(path, requestType, req,
    proc(msg: JsonNode) {.closure.} = acc.items.add(msg), validate)
  result = acc.items

# ---------------------------------------------------------------------------
# Async transport (std/httpclient AsyncHttpClient + asyncdispatch)
# ---------------------------------------------------------------------------

proc callUnaryAsync*(
  c: TokulyClient, path, requestType: string, req: JsonNode,
  validate = false,
): Future[JsonNode] {.async.} =
  ## Async variant of `callUnary`.
  let body = if req.isNil: newJObject() else: req
  c.checkRequest(requestType, body, validate)
  var hc = newAsyncHttpClient()
  hc.headers = c.requestHeaders(UnaryContentType)
  try:
    let resp = await hc.request(c.endpointUrl(path), httpMethod = HttpPost,
        body = $body)
    let status = resp.code.int
    let headers = headersTable(resp.headers)
    let respBody = await resp.body
    if status in 200 .. 299:
      if respBody.strip().len == 0:
        return newJObject()
      try:
        return parseJson(respBody)
      except JsonParsingError as e:
        raise newTokulyError(
          status, "", "invalid JSON in success response: " & e.msg,
          nil, headers, "", respBody,
        )
    raise parseConnectError(status, headers, respBody)
  finally:
    hc.close()

proc callServerStreamAsync*(
  c: TokulyClient, path, requestType: string, req: JsonNode,
  validate = false,
): Future[seq[JsonNode]] {.async.} =
  ## Async variant of `callServerStream` (collects all data messages).
  let body = if req.isNil: newJObject() else: req
  c.checkRequest(requestType, body, validate)
  var hc = newAsyncHttpClient()
  hc.headers = c.requestHeaders(StreamContentType)
  try:
    let resp = await hc.request(c.endpointUrl(path), httpMethod = HttpPost,
        body = $body)
    let status = resp.code.int
    let headers = headersTable(resp.headers)
    let respBody = await resp.body
    if status notin 200 .. 299:
      raise parseConnectError(status, headers, respBody)
    result = @[]
    for env in decodeEnvelopes(respBody):
      if (env.flags and EnvelopeEnd) != 0:
        let endJson =
          try: parseJson(env.payload)
          except JsonParsingError: newJObject()
        let err = parseEndFrameError(headers, endJson)
        if err != nil:
          raise err
      else:
        result.add(parseJson(env.payload))
  finally:
    hc.close()

proc streamServerAsync*(
  c: TokulyClient, path, requestType: string, req: JsonNode,
  handler: proc(msg: JsonNode) {.closure.},
  validate = false,
): Future[void] {.async.} =
  ## Async variant of `streamServer` with a synchronous per-message handler.
  let messages = await c.callServerStreamAsync(path, requestType, req,
      validate)
  for msg in messages:
    handler(msg)
