## Shared helpers for the contract-driven test suite.
##
## These tests never touch the network and need no Tokuly credentials: every
## HTTP exchange goes through an injected `http` function whose behaviour is
## derived from `sdk/contract/cases.json` (the language-neutral vectors).

.tokuly_find_repo_file <- function(...) {
  rel <- file.path(...)
  candidates <- c()
  env <- Sys.getenv("TOKULY_REPO_ROOT", "")
  if (nzchar(env)) {
    candidates <- c(candidates, file.path(env, rel))
  }
  dir <- normalizePath(getwd(), mustWork = FALSE)
  for (i in seq_len(12L)) {
    candidates <- c(candidates, file.path(dir, rel))
    parent <- dirname(dir)
    if (identical(parent, dir)) {
      break
    }
    dir <- parent
  }
  for (path in candidates) {
    if (file.exists(path)) {
      return(normalizePath(path))
    }
  }
  NULL
}

tokuly_test_contract <- function() {
  path <- .tokuly_find_repo_file("sdk", "contract", "cases.json")
  if (is.null(path)) {
    testthat::skip("sdk/contract/cases.json is not available here")
  }
  jsonlite::fromJSON(path, simplifyVector = FALSE)
}

tokuly_test_catalog <- function() {
  path <- .tokuly_find_repo_file("sdk", "catalog", "rpcs.json")
  if (is.null(path)) {
    testthat::skip("sdk/catalog/rpcs.json is not available here")
  }
  jsonlite::fromJSON(path, simplifyVector = FALSE)
}

tokuly_test_case <- function(id) {
  doc <- tokuly_test_contract()
  for (case in doc$cases) {
    if (identical(case$id, id)) {
      return(case)
    }
  }
  stop(sprintf("contract case %s not found", id))
}

## Build a mock `http` function from explicit expectations. `handler` sees
## the decoded request list (method/url/headers/body) and must return a
## transport response list(status/headers/body_text).
tokuly_mock_http <- function(handler) {
  requests <- list()
  mock <- function(req) {
    decoded <- req
    decoded$json <- if (is.null(req$body) || !nzchar(req$body)) {
      list()
    } else {
      jsonlite::fromJSON(req$body, simplifyVector = FALSE)
    }
    requests[[length(requests) + 1L]] <<- decoded
    handler(decoded, req)
  }
  attr(mock, "requests") <- function() requests
  mock
}

tokuly_mock_requests <- function(mock) attr(mock, "requests")()

tokuly_json_resp <- function(body, status = 200L, headers = list()) {
  list(
    status = status,
    headers = c(list("content-type" = "application/json"), headers),
    body_text = jsonlite::toJSON(body, auto_unbox = TRUE)
  )
}

## A mock that answers every unary RPC with `{}` (used for coverage sweeps).
tokuly_empty_mock <- function() {
  tokuly_mock_http(function(decoded, req) {
    list(status = 200L,
      headers = list("content-type" = "application/json"),
      body_text = "{}")
  })
}

expect_tokuly_error <- function(expr, status = NULL, code = NULL,
                                reason = NULL) {
  err <- tryCatch({ expr; NULL }, error = function(e) e)
  expect_true(is_tokuly_error(err),
    info = "expected a tokuly_error condition")
  if (!is.null(status)) {
    expect_equal(err$status, as.integer(status))
  }
  if (!is.null(code)) {
    expect_equal(err$code, code)
  }
  if (!is.null(reason)) {
    expect_equal(err$reason, reason)
  }
  invisible(err)
}

## Internal (non-exported) package objects used by the coverage tests.
.tokuly_registry <- getFromNamespace(".tokuly_registry", "tokuly")
TOKULY_SERVICE_COUNT <- getFromNamespace("TOKULY_SERVICE_COUNT", "tokuly")
TOKULY_RPC_COUNT <- getFromNamespace("TOKULY_RPC_COUNT", "tokuly")
TOKULY_DESCRIPTOR_SHA <- getFromNamespace("TOKULY_DESCRIPTOR_SHA", "tokuly")
.tokuly_parse_binary_frames <- getFromNamespace(
  ".tokuly_parse_binary_frames", "tokuly")
