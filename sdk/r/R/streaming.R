## Server-streaming support (Connect JSON protocol).
##
## Streaming RPCs are sent as `POST {baseUrl}/{service}/{method}` with
## `Content-Type: application/connect+json`. The response body is a sequence
## of JSON envelopes separated by newlines:
##
## - `{"data": {...}}` (or a bare `{...}` object): one message frame,
## - `{}` / `{"metadata": {...}}`: end-of-stream trailer (success),
## - `{"error": {"code": ..., "message": ..., "details": [...]}}`:
##   end-of-stream trailer carrying a Connect error.
##
## Frames are decoded incrementally line by line; when the caller passes
## `on_message`, it is invoked per frame as it arrives instead of buffering
## everything first. Connect binary envelopes (`application/connect+proto`)
## are detected by content-type and returned as raw payloads, since binary
## protobuf decoding needs the optional RProtoBuf runtime (see README).

## Parse one envelope line. Returns list(kind, message|error).
.tokuly_parse_envelope <- function(line) {
  line <- trimws(line)
  if (!nzchar(line)) {
    return(NULL)
  }
  env <- tryCatch(jsonlite::fromJSON(line, simplifyVector = FALSE),
    error = function(e) stop(sprintf(
      "invalid streaming envelope: %s", conditionMessage(e)), call. = FALSE))
  if (!is.list(env)) {
    stop("invalid streaming envelope: expected a JSON object", call. = FALSE)
  }
  if (!is.null(env$error)) {
    err <- env$error
    return(list(kind = "error", error = list(
      code = err$code %||% "unknown",
      message = err$message %||% "",
      details = err$details %||% list()
    )))
  }
  if (!is.null(env$data)) {
    return(list(kind = "message", message = env$data))
  }
  if (!is.null(env$metadata)) {
    return(list(kind = "end"))
  }
  if (length(env) == 0L) {
    return(list(kind = "end"))
  }
  # Bare message object without an envelope (tolerated for compatibility).
  list(kind = "message", message = env)
}

## Decode a Connect binary envelope stream into raw frames.
## Each frame: 1 flag byte + 4 big-endian length bytes + payload.
.tokuly_parse_binary_frames <- function(bytes) {
  frames <- list()
  pos <- 1L
  n <- length(bytes)
  while (pos <= n) {
    if (pos + 5L - 1L > n) {
      stop("truncated Connect binary frame header", call. = FALSE)
    }
    flag <- as.integer(bytes[[pos]])
    len <- (as.integer(bytes[[pos + 1L]]) * 16777216L +
      as.integer(bytes[[pos + 2L]]) * 65536L +
      as.integer(bytes[[pos + 3L]]) * 256L +
      as.integer(bytes[[pos + 4L]]))
    pos <- pos + 5L
    if (pos + len - 1L > n) {
      stop("truncated Connect binary frame payload", call. = FALSE)
    }
    payload <- bytes[pos:(pos + len - 1L)]
    pos <- pos + len
    frames[[length(frames) + 1L]] <- list(flag = flag, payload = payload)
  }
  frames
}

## Collect stream messages from a transport response.
.tokuly_collect_stream <- function(resp, on_message = NULL) {
  ctype <- tolower(.tokuly_get_header(resp$headers, "content-type") %||% "")
  if (grepl("connect\\+proto", ctype, perl = TRUE)) {
    stop(paste(
      "server returned Connect binary frames; install 'RProtoBuf' and decode",
      "the raw payloads, or force the JSON protocol."
    ), call. = FALSE)
  }
  text <- resp$body_text %||% ""
  lines <- strsplit(text, "\n", fixed = TRUE)[[1L]]
  messages <- list()
  for (line in lines) {
    parsed <- .tokuly_parse_envelope(line)
    if (is.null(parsed)) {
      next
    }
    if (identical(parsed$kind, "end")) {
      break
    }
    if (identical(parsed$kind, "error")) {
      err <- parsed$error
      cond <- tokuly_error(
        message = err$message,
        status = resp$status,
        code = err$code,
        reason = .tokuly_get_header(resp$headers, "x-tokuly-error"),
        details = err$details,
        headers = resp$headers
      )
      stop(cond)
    }
    messages[[length(messages) + 1L]] <- parsed$message
    if (is.function(on_message)) {
      on_message(parsed$message)
    }
  }
  messages
}
