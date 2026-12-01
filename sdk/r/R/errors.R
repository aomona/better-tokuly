## Tokuly error condition.
##
## Every failed RPC signals a `tokuly_error` condition (an S3 class layered on
## top of `error`) so callers can branch on it mechanically. The condition
## always preserves the HTTP status, the Connect error `code`/`message`,
## the `details` list, response metadata (`headers`), the machine-readable
## `x-tokuly-error` reason and, for non-JSON bodies, the raw text.

#' Create a Tokuly error condition object.
#'
#' @param message Human readable message (usually the Connect `message`).
#' @param status HTTP status code (may be `NA_integer_` when unknown).
#' @param code Connect error code such as `"resource_exhausted"`.
#' @param reason Machine-readable reason from the `x-tokuly-error` header.
#' @param details Decoded Connect `details` list (possibly empty).
#' @param headers Response headers as a named list (names lowercased).
#' @param raw_body Raw response text for non-JSON error bodies.
#' @return An object of class `c("tokuly_error", "error", "condition")`.
#' @export
tokuly_error <- function(message = "unknown error",
                         status = NA_integer_,
                         code = "unknown",
                         reason = NULL,
                         details = list(),
                         headers = list(),
                         raw_body = NULL) {
  structure(
    list(
      message = as.character(message)[[1L]],
      status = suppressWarnings(as.integer(status))[[1L]],
      code = as.character(code %||% "unknown")[[1L]],
      reason = if (is.null(reason)) NULL else as.character(reason)[[1L]],
      details = if (is.null(details)) list() else details,
      headers = .tokuly_lower_names(headers),
      raw_body = raw_body
    ),
    class = c("tokuly_error", "error", "condition")
  )
}

`%||%` <- function(a, b) {
  if (is.null(a)) b else a
}

#' Test whether an object is a Tokuly error.
#' @param x Any R object.
#' @return `TRUE` for `tokuly_error` conditions.
#' @export
is_tokuly_error <- function(x) inherits(x, "tokuly_error")

#' @rdname tokuly_error
#' @param e A `tokuly_error` condition.
#' @return The HTTP status code.
#' @export
tokuly_status <- function(e) e$status

#' @rdname tokuly_error
#' @return The Connect error code.
#' @export
tokuly_code <- function(e) e$code

#' @rdname tokuly_error
#' @return The `x-tokuly-error` reason (`NULL` when absent).
#' @export
tokuly_reason <- function(e) e$reason

#' @rdname tokuly_error
#' @return The decoded Connect `details` list.
#' @export
tokuly_details <- function(e) e$details

#' @rdname tokuly_error
#' @return Response headers as a named list (names lowercased).
#' @export
tokuly_headers <- function(e) e$headers

#' @rdname tokuly_error
#' @return Raw body text for non-JSON errors (`NULL` otherwise).
#' @export
tokuly_raw_body <- function(e) e$raw_body

#' @export
print.tokuly_error <- function(x, ...) {
  reason <- if (is.null(x$reason)) "" else sprintf(" reason=%s", x$reason)
  cat(sprintf(
    "<tokuly_error> status=%s code=%s%s: %s\n",
    ifelse(is.na(x$status), "?", as.character(x$status)),
    x$code, reason, x$message
  ))
  invisible(x)
}

#' @export
conditionMessage.tokuly_error <- function(c) {
  reason <- if (is.null(c$reason)) "" else sprintf(" [%s]", c$reason)
  sprintf("tokuly/%s%s: %s", c$code, reason, c$message)
}
