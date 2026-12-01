test_that("request path is {service}/{method} with Connect headers and token", {
  case <- tokuly_test_case("auth-capabilities-success")
  mock <- tokuly_mock_http(function(decoded, req) {
    tokuly_json_resp(case$response$body,
      headers = list("content-type" = "application/json"))
  })
  client <- tokuly_client(
    base_url = "https://api.tokuly.example/",
    access_token = "contract-token",
    http = mock
  )
  resp <- tokuly_call(client, case$request$service, case$request$method,
    body = list())
  expect_equal(resp$capabilities$passkeysAvailable, TRUE)

  reqs <- tokuly_mock_requests(mock)
  expect_length(reqs, 1L)
  req <- reqs[[1L]]
  expect_equal(req$method, "POST")
  expect_equal(
    sub("^https?://[^/]+", "", req$url),
    case$request$path
  )
  headers <- req$headers
  expect_equal(headers[["content-type"]], "application/json")
  expect_equal(headers[["connect-protocol-version"]], "1")
  expect_equal(headers[["authorization"]], "Bearer contract-token")
})

test_that("nested message, enum and boolean serialize as protoJSON", {
  case <- tokuly_test_case("sign-in-nested-scalars")
  mock <- tokuly_mock_http(function(decoded, req) {
    expect_equal(decoded$json$identifier, "alice")
    expect_equal(decoded$json$client$platform, "PLATFORM_ANDROID")
    expect_equal(decoded$json$client$deviceName, "Pixel 10")
    expect_equal(decoded$json$addAccount, FALSE)
    tokuly_json_resp(case$response$body)
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  resp <- tokuly_call(client, case$request$service, case$request$method, body = list(
    identifier = "alice",
    password = "secret",
    client = list(
      platform = "PLATFORM_ANDROID",
      device_name = "Pixel 10",
      app_version = "1.0.0",
      device_id = "device-1",
      locale = "ja-JP",
      time_zone = "Asia/Tokyo"
    ),
    add_account = FALSE
  ))
  expect_equal(resp$accessToken, "access-token")
  expect_equal(resp$sessionId, "session-1")
})

test_that("timestamp, repeated, enum and bool use protoJSON wire shape", {
  case <- tokuly_test_case("update-space-well-known-types")
  mock <- tokuly_mock_http(function(decoded, req) {
    expect_equal(decoded$json$spaceId, "space-1")
    expect_equal(decoded$json$tags, list("study", "friends"))
    expect_equal(decoded$json$audience, "SPACE_AUDIENCE_FRIENDS")
    expect_equal(decoded$json$scheduledAt, "2026-12-01T10:00:00Z")
    tokuly_json_resp(case$response$body)
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  resp <- tokuly_call(client, case$request$service, case$request$method, body = list(
    space_id = "space-1",
    title = "study group",
    tags = c("study", "friends"),
    set_tags = TRUE,
    audience = "SPACE_AUDIENCE_FRIENDS",
    scheduled_at = as.POSIXct("2026-12-01 10:00:00", tz = "UTC")
  ))
  expect_equal(length(resp), 0L)
})

test_that("int64 uses protoJSON string representation", {
  case <- tokuly_test_case("follow-prefs-int64")
  mock <- tokuly_mock_http(function(decoded, req) {
    expect_equal(decoded$json$muteSeconds, "3600")
    expect_equal(decoded$json$notifyLevel, "FOLLOW_NOTIFY_LEVEL_ALL")
    tokuly_json_resp(case$response$body)
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  tokuly_call(client, case$request$service, case$request$method, body = list(
    user_id = "user-1",
    muted = TRUE,
    mute_seconds = 3600,
    notify_level = "FOLLOW_NOTIFY_LEVEL_ALL"
  ))
})

test_that("bytes use protoJSON base64 representation", {
  case <- tokuly_test_case("cut-out-subject-bytes")
  mock <- tokuly_mock_http(function(decoded, req) {
    raw <- as.raw(c(0x01L, 0x02L, 0x03L))
    wire <- tokuly_to_json_body(
      "tokuly.stamp.v1.CutOutSubjectRequest", list(image = raw))
    expect_equal(as.character(decoded$json$image), as.character(wire$image))
    expect_equal(decoded$json$image, "AQID")
    tokuly_json_resp(case$response$body)
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  tokuly_call(client, case$request$service, case$request$method,
    body = list(image = as.raw(c(0x01L, 0x02L, 0x03L))))
})

test_that("oneof serializes exactly one member", {
  case <- tokuly_test_case("block-sender-oneof")
  mock <- tokuly_mock_http(function(decoded, req) {
    expect_equal(decoded$json$questionId, "question-1")
    expect_null(decoded$json$promptResponseId)
    tokuly_json_resp(case$response$body)
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  tokuly_call(client, case$request$service, case$request$method,
    body = list(question_id = "question-1"))
})

test_that("Connect errors keep status/code/message/details/reason", {
  case <- tokuly_test_case("connect-error")
  mock <- tokuly_mock_http(function(decoded, req) {
    list(
      status = case$response$status,
      headers = list(
        "content-type" = "application/json",
        "x-tokuly-error" = "RATE_LIMITED"
      ),
      body_text = jsonlite::toJSON(case$response$body, auto_unbox = TRUE)
    )
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  err <- expect_tokuly_error(
    tokuly_call(client, case$request$service, case$request$method,
      body = list(handle = "rate-limited")),
    status = case$expect$status,
    code = case$expect$code,
    reason = case$expect$reason
  )
  expect_match(conditionMessage(err), "too many handle checks")
  expect_equal(length(tokuly_details(err)), 1L)
  expect_equal(tokuly_headers(err)[["x-tokuly-error"]], "RATE_LIMITED")
})

test_that("non-JSON gateway errors keep status and raw body", {
  case <- tokuly_test_case("non-json-error")
  mock <- tokuly_mock_http(function(decoded, req) {
    list(
      status = case$response$status,
      headers = list("content-type" = "text/plain"),
      body_text = case$response$bodyText
    )
  })
  client <- tokuly_client(base_url = "https://api.tokuly.example", http = mock)
  err <- expect_tokuly_error(
    tokuly_call(client, case$request$service, case$request$method,
      body = list(token = "gateway-error")),
    status = case$expect$status
  )
  expect_equal(tokuly_raw_body(err), case$expect$rawBody)
})
