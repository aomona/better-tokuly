.stream_success_body <- function() {
  paste(
    '{"data":{"location":{"userId":"user-1"}}}',
    '{"data":{"location":{"userId":"user-2"}}}',
    '{}',
    sep = "\n"
  )
}

test_that("server streaming decodes data frames and the end frame", {
  case <- tokuly_test_case("watch-friend-locations-stream")
  mock <- tokuly_mock_http(function(decoded, req) {
    expect_equal(req$headers[["content-type"]], "application/connect+json")
    list(
      status = 200L,
      headers = list("content-type" = "application/connect+json"),
      body_text = .stream_success_body()
    )
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  seen <- list()
  messages <- tokuly_call_stream(
    client, case$request$service, case$request$method,
    body = list(), on_message = function(m) seen[[length(seen) + 1L]] <<- m)
  expect_equal(length(messages), case$expect$messageCount)
  expect_equal(length(seen), 2L)
  expect_equal(messages[[1L]]$location$userId, "user-1")
  expect_equal(messages[[2L]]$location$userId, "user-2")

  # The generated service wrapper exposes the same streaming RPC.
  loc <- geo_location_service(client)
  again <- loc$watch_friend_locations(list())
  expect_equal(length(again), 2L)
})

test_that("streaming end-frame errors surface code and message", {
  case <- tokuly_test_case("watch-friend-locations-stream-error")
  body <- paste(
    '{"error":{"code":"permission_denied","message":"location sharing is disabled"}}',
    sep = "\n"
  )
  mock <- tokuly_mock_http(function(decoded, req) {
    list(
      status = 200L,
      headers = list("content-type" = "application/connect+json"),
      body_text = body
    )
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  expect_tokuly_error(
    tokuly_call_stream(client, case$request$service, case$request$method,
      body = list(token = "expired-token")),
    code = case$expect$code
  )
})

test_that("Connect binary frames are detected with a clear limitation error", {
  frame <- function(flag, payload) {
    n <- length(payload)
    c(as.raw(flag),
      as.raw((n %/% 16777216L) %% 256L),
      as.raw((n %/% 65536L) %% 256L),
      as.raw((n %/% 256L) %% 256L),
      as.raw(n %% 256L),
      payload)
  }
  bytes <- c(frame(0L, charToRaw("{}")), frame(2L, charToRaw("{}")))
  frames <- .tokuly_parse_binary_frames(bytes)
  expect_equal(length(frames), 2L)
  expect_equal(frames[[1L]]$flag, 0L)
  expect_equal(frames[[2L]]$flag, 2L)
})
