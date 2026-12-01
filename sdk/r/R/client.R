## Client, service objects and RPC invocation.

## Resolve the access token (fixed string or zero-argument provider).
.tokuly_resolve_token <- function(access_token) {
  if (is.null(access_token)) {
    return(NULL)
  }
  if (is.function(access_token)) {
    token <- access_token()
    if (is.null(token) || !nzchar(token)) {
      return(NULL)
    }
    return(as.character(token)[[1L]])
  }
  token <- as.character(access_token)[[1L]]
  if (is.na(token) || !nzchar(token)) {
    return(NULL)
  }
  token
}

#' Create a Tokuly API client.
#'
#' @param base_url Base URL of the Tokuly API, e.g.
#'   `"https://api.tokuly.example"`.
#' @param access_token Bearer token string, or a zero-argument function
#'   returning one. The SDK sends it as `Authorization: Bearer <token>` but
#'   never refreshes or rotates it.
#' @param client_platform Optional application name sent as
#'   `x-tokuly-client`.
#' @param headers Optional extra headers as a named list/character vector.
#' @param timeout Timeout in seconds (default 30).
#' @param http Optional custom transport `function(req)` used instead of
#'   httr2/httr. `req` is `list(method, url, headers, body, timeout)` and the
#'   function must return `list(status, headers, body_text)`. Tests use this
#'   to run without network or credentials.
#' @return A `tokuly_client` object (an environment).
#' @export
tokuly_client <- function(base_url,
                          access_token = NULL,
                          client_platform = NULL,
                          headers = list(),
                          timeout = 30,
                          http = NULL) {
  if (missing(base_url) || is.null(base_url) || !nzchar(base_url)) {
    stop("base_url is required", call. = FALSE)
  }
  if (!is.null(http) && !is.function(http)) {
    stop("`http` must be a function(req) -> response", call. = FALSE)
  }
  client <- new.env(parent = emptyenv())
  client$base_url <- .tokuly_trim_slashes(as.character(base_url)[[1L]])
  client$access_token <- access_token
  client$client_platform <- client_platform
  client$headers <- headers
  client$timeout <- timeout
  client$http <- http
  class(client) <- c("tokuly_client", "environment")
  client
}

#' @export
print.tokuly_client <- function(x, ...) {
  cat(sprintf("<tokuly_client> base_url=%s services=%d rpcs=%d sha=%s\n",
    x$base_url, TOKULY_SERVICE_COUNT, TOKULY_RPC_COUNT,
    substr(TOKULY_DESCRIPTOR_SHA, 1L, 12L)))
  invisible(x)
}

## Build the outgoing headers for one RPC.
.tokuly_rpc_headers <- function(client, content_type) {
  headers <- list(
    "content-type" = content_type,
    "connect-protocol-version" = "1"
  )
  token <- .tokuly_resolve_token(client$access_token)
  if (!is.null(token)) {
    headers[["authorization"]] <- paste("Bearer", token)
  }
  if (!is.null(client$client_platform) && nzchar(client$client_platform)) {
    headers[["x-tokuly-client"]] <- as.character(client$client_platform)[[1L]]
  }
  if (!is.null(client$headers) && length(client$headers) > 0L) {
    for (nm in names(client$headers)) {
      headers[[tolower(nm)]] <- as.character(client$headers[[nm]])[[1L]]
    }
  }
  headers
}

## Look up one RPC entry; error on unknown service/method.
.tokuly_lookup_method <- function(service, method) {
  entry <- .tokuly_registry[[service]]
  if (is.null(entry)) {
    stop(sprintf("unknown service %s", service), call. = FALSE)
  }
  rpc <- entry$methods[[method]]
  if (is.null(rpc)) {
    stop(sprintf("unknown method %s/%s", service, method), call. = FALSE)
  }
  rpc
}

## Raise a tokuly_error from a failed unary HTTP response.
.tokuly_raise_unary_error <- function(resp) {
  ctype <- tolower(.tokuly_get_header(resp$headers, "content-type") %||% "")
  reason <- .tokuly_get_header(resp$headers, "x-tokuly-error")
  if (grepl("json", ctype, fixed = TRUE) &&
      nzchar(resp$body_text %||% "")) {
    parsed <- tryCatch(
      jsonlite::fromJSON(resp$body_text, simplifyVector = FALSE),
      error = function(e) NULL)
    if (is.list(parsed) && !is.null(parsed$code)) {
      cond <- tokuly_error(
        message = parsed$message %||% "",
        status = resp$status,
        code = parsed$code,
        reason = reason,
        details = parsed$details %||% list(),
        headers = resp$headers
      )
      stop(cond)
    }
  }
  # Non-JSON (gateway) error: keep status and raw text.
  cond <- tokuly_error(
    message = resp$body_text %||% "",
    status = resp$status,
    code = "unknown",
    reason = reason,
    details = list(),
    headers = resp$headers,
    raw_body = resp$body_text
  )
  stop(cond)
}

#' Call any Tokuly RPC by service and method name.
#'
#' This is the escape hatch behind every generated service wrapper: it
#' validates `body` against the descriptor metadata, sends a Connect JSON
#' unary request and returns the decoded response as a named list. Failures
#' signal a [tokuly_error()] condition preserving status, code, message,
#' details, headers and the `x-tokuly-error` reason.
#'
#' @param client A [tokuly_client()] object.
#' @param service Fully-qualified service name.
#' @param method RPC method name (PascalCase, e.g. `"SignIn"`).
#' @param body Named list request body (snake_case or lowerCamelCase keys).
#' @return Named list response body.
#' @export
tokuly_call <- function(client, service, method, body = list()) {
  rpc <- .tokuly_lookup_method(service, method)
  if (!identical(rpc$kind, "unary")) {
    stop(sprintf(
      "%s/%s is %s; use tokuly_call_stream() for streaming RPCs",
      service, method, rpc$kind), call. = FALSE)
  }
  wire <- tokuly_to_json_body(rpc$request, body)
  payload <- jsonlite::toJSON(wire,
    auto_unbox = TRUE, digits = 22L, null = "null")
  payload <- as.character(payload)
  req <- list(
    method = "POST",
    url = paste0(client$base_url, rpc$path),
    headers = .tokuly_rpc_headers(client, "application/json"),
    body = payload,
    timeout = client$timeout
  )
  resp <- .tokuly_check_transport(client)(req)
  if (resp$status >= 200L && resp$status < 300L) {
    text <- resp$body_text %||% ""
    if (!nzchar(trimws(text))) {
      return(list())
    }
    return(jsonlite::fromJSON(text, simplifyVector = FALSE))
  }
  .tokuly_raise_unary_error(resp)
}

#' Call a server-streaming Tokuly RPC.
#'
#' Frames are decoded incrementally; `on_message` (when given) is invoked
#' per message as it arrives. The collected messages are also returned.
#' A terminal Connect error frame signals a [tokuly_error()] condition.
#'
#' @param client A [tokuly_client()] object.
#' @param service Fully-qualified service name.
#' @param method RPC method name.
#' @param body Named list request body.
#' @param on_message Optional `function(message)` callback per frame.
#' @return List of decoded message frames.
#' @export
tokuly_call_stream <- function(client, service, method, body = list(),
                               on_message = NULL) {
  rpc <- .tokuly_lookup_method(service, method)
  if (identical(rpc$kind, "unary")) {
    stop(sprintf("%s/%s is unary; use tokuly_call()", service, method),
      call. = FALSE)
  }
  wire <- tokuly_to_json_body(rpc$request, body)
  payload <- jsonlite::toJSON(wire,
    auto_unbox = TRUE, digits = 22L, null = "null")
  req <- list(
    method = "POST",
    url = paste0(client$base_url, rpc$path),
    headers = .tokuly_rpc_headers(client, "application/connect+json"),
    body = as.character(payload),
    timeout = client$timeout
  )
  resp <- .tokuly_check_transport(client)(req)
  if (resp$status < 200L || resp$status >= 300L) {
    .tokuly_raise_unary_error(resp)
  }
  .tokuly_collect_stream(resp, on_message = on_message)
}

#' Build a service object exposing every RPC as an R function.
#'
#' Each RPC becomes a member function named after its snake_case method name
#' (e.g. `sign_in`); unary members take `(body)` and streaming members take
#' `(body, on_message = NULL)`. Generated per-service constructors (see
#' `R/generated_services.R`) are thin wrappers over this function.
#'
#' @param client A [tokuly_client()] object.
#' @param service Fully-qualified service name.
#' @return A `tokuly_service` object (environment) with one function per RPC.
#' @export
tokuly_service <- function(client, service) {
  entry <- .tokuly_registry[[service]]
  if (is.null(entry)) {
    stop(sprintf("unknown service %s", service), call. = FALSE)
  }
  svc <- new.env(parent = emptyenv())
  svc$service_name <- service
  svc$client <- client
  for (rpc_name in names(entry$methods)) {
    rpc <- entry$methods[[rpc_name]]
    member <- rpc$r_name
    if (identical(rpc$kind, "unary")) {
      fn <- eval(bquote(function(body = list()) {
        tokuly_call(client, .(service), .(rpc_name), body)
      }))
    } else {
      fn <- eval(bquote(function(body = list(), on_message = NULL) {
        tokuly_call_stream(client, .(service), .(rpc_name), body,
          on_message = on_message)
      }))
    }
    assign(member, fn, envir = svc)
  }
  class(svc) <- c("tokuly_service", "environment")
  svc
}

#' @export
print.tokuly_service <- function(x, ...) {
  entry <- .tokuly_registry[[x$service_name]]
  kinds <- vapply(entry$methods,
    function(m) m$kind, character(1L))
  cat(sprintf("<tokuly_service> %s (%d rpcs, %d streaming)\n",
    x$service_name, length(entry$methods), sum(kinds != "unary")))
  invisible(x)
}

#' List every known service.
#'
#' @return A data.frame with `service`, `domain`, `version`, `rpcs` and
#'   `streaming` columns covering the whole generated surface.
#' @export
tokuly_services <- function() {
  rows <- lapply(names(.tokuly_registry), function(name) {
    entry <- .tokuly_registry[[name]]
    kinds <- vapply(entry$methods,
      function(m) m$kind, character(1L))
    data.frame(
      service = name,
      domain = entry$domain,
      version = entry$version,
      rpcs = length(entry$methods),
      streaming = sum(kinds != "unary"),
      stringsAsFactors = FALSE
    )
  })
  df <- do.call(rbind, rows)
  df[order(df$service), , drop = FALSE]
}

#' List every RPC of a service.
#'
#' @param service Fully-qualified service name.
#' @return A data.frame with `rpc`, `r_name`, `path`, `kind`, `request` and
#'   `response` columns.
#' @export
tokuly_service_methods <- function(service) {
  entry <- .tokuly_registry[[service]]
  if (is.null(entry)) {
    stop(sprintf("unknown service %s", service), call. = FALSE)
  }
  rows <- lapply(names(entry$methods), function(name) {
    m <- entry$methods[[name]]
    data.frame(
      rpc = name,
      r_name = m$r_name,
      path = m$path,
      kind = m$kind,
      request = m$request,
      response = m$response,
      stringsAsFactors = FALSE
    )
  })
  do.call(rbind, rows)
}
