## HTTP transport.
##
## The SDK speaks the Connect JSON protocol:
## unary RPCs use `application/json`, server-streaming RPCs use
## `application/connect+json`. The concrete HTTP backend is httr2 when
## available, httr otherwise; tests (and offline users) can inject a custom
## `http` function with the same request/response contract, so no real
## credentials or network are needed to exercise the client.

## Internal request: list(method, url, headers, body, timeout).
## Internal response: list(status, headers, body_text).
## An injected `http` function maps request -> response.

.tokuly_default_http <- function(req) {
  if (requireNamespace("httr2", quietly = TRUE)) {
    return(.tokuly_http_httr2(req))
  }
  if (requireNamespace("httr", quietly = TRUE)) {
    return(.tokuly_http_httr(req))
  }
  stop(paste(
    "no HTTP backend available: install 'httr2' (preferred) or 'httr',",
    "or pass a custom `http` function to tokuly_client() for tests."
  ), call. = FALSE)
}

.tokuly_http_httr2 <- function(req) {
  r <- httr2::request(req$url)
  r <- httr2::req_method(r, req$method)
  r <- httr2::req_timeout(r, req$timeout)
  if (length(req$headers) > 0L) {
    r <- do.call(httr2::req_headers, c(list(r), as.list(req$headers)))
  }
  if (!is.null(req$body)) {
    r <- httr2::req_body_raw(r, charToRaw(enc2utf8(req$body)))
  }
  resp <- tryCatch(httr2::req_perform(r),
    httr2_http = function(e) e$resp,
    error = function(e) stop(
      sprintf("tokuly transport error: %s", conditionMessage(e)),
      call. = FALSE))
  list(
    status = httr2::resp_status(resp),
    headers = as.list(httr2::resp_headers(resp)),
    body_text = httr2::resp_body_string(resp)
  )
}

.tokuly_http_httr <- function(req) {
  hdrs <- unlist(req$headers)
  resp <- tryCatch(
    httr::POST(req$url,
      httr::add_headers(.headers = hdrs),
      body = if (is.null(req$body)) NULL else charToRaw(enc2utf8(req$body)),
      encode = "raw",
      httr::timeout(req$timeout)),
    error = function(e) stop(
      sprintf("tokuly transport error: %s", conditionMessage(e)),
      call. = FALSE))
  list(
    status = httr::status_code(resp),
    headers = as.list(httr::headers(resp)),
    body_text = httr::content(resp, as = "text", encoding = "UTF-8")
  )
}

.tokuly_check_transport <- function(client) {
  if (!is.null(client$http)) {
    return(client$http)
  }
  .tokuly_default_http
}
