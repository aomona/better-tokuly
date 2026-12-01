## Tokuly error types.
##
## Every Connect RPC failure surfaces as a `TokulyError` (never as a plain
## return value), preserving the HTTP status, the Connect `code` / `message` /
## `details`, the response headers/metadata, the `x-tokuly-error` machine
## readable reason, and the raw body for non-JSON gateway errors.

import std/[json, tables]

type
  TokulyError* = object of CatchableError
    ## Raised for every failed RPC (unary errors and streaming end-frame errors).
    httpStatus*: int
    ## HTTP status of the response (e.g. 429). Streaming end-frame errors
    ## arrive with HTTP 200; the Connect `code` field carries the failure then.
    code*: string
    ## Connect error code, e.g. "resource_exhausted", "permission_denied".
    details*: JsonNode
    ## Connect error `details` array (may be nil when the server sent none).
    headers*: Table[string, string]
    ## Response headers / trailers with lower-cased header names.
    reason*: string
    ## Value of the `x-tokuly-error` header (or end-frame metadata) when present.
    rawBody*: string
    ## Raw response body when the server did not return Connect JSON
    ## (e.g. a plain-text gateway error).

  TokulyValidationError* = object of CatchableError
    ## Raised by opt-in descriptor-driven request validation.
    messageType*: string
    ## Fully-qualified request message name that failed validation.
    path*: string
    ## JSON-pointer-ish location of the offending value ("" = whole body).

proc newTokulyError*(
  httpStatus: int,
  code: string,
  msg: string,
  details: JsonNode = nil,
  headers: Table[string, string] = initTable[string, string](),
  reason: string = "",
  rawBody: string = "",
): ref TokulyError =
  ## Builds a `TokulyError` exception. `msg` becomes the exception message.
  result = newException(TokulyError, msg)
  result.httpStatus = httpStatus
  result.code = code
  result.details = details
  result.headers = headers
  result.reason = reason
  result.rawBody = rawBody

proc newTokulyValidationError*(
  messageType, path, msg: string
): ref TokulyValidationError =
  ## Builds a `TokulyValidationError` exception.
  result = newException(
    TokulyValidationError,
    "invalid " & messageType & (if path.len > 0: " at " & path else: "") &
      ": " & msg,
  )
  result.messageType = messageType
  result.path = path
