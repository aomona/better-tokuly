# Basic Tokuly R SDK example.
#
# This example runs fully offline: it injects a mock `http` transport, so no
# Tokuly credentials or network access are needed. Replace the mock with the
# default transport (drop `http = ...`) and a real `base_url`/`access_token`
# to talk to the live API.
#
# Run with:
#   R_LIBS=.Rlib Rscript examples/basic.R   # after R CMD INSTALL -l .Rlib ..

library(tokuly)

# --- 1. Client -----------------------------------------------------------------
demo_mock <- function(req) {
  cat("POST", sub("^https?://[^/]+", "", req$url), "\n")
  body <- jsonlite::fromJSON(req$body, simplifyVector = FALSE)
  cat("request body:", jsonlite::toJSON(body, auto_unbox = TRUE), "\n")
  list(
    status = 200L,
    headers = list("content-type" = "application/json"),
    body_text = paste0(
      '{"capabilities":{"passkeysAvailable":true},',
      '"echoHandle":', jsonlite::toJSON(body$handle, auto_unbox = TRUE), "}"
    )
  )
}

client <- tokuly_client(
  base_url = "https://api.tokuly.example",
  access_token = "demo-token",          # or function() Sys.getenv("TOKULY_TOKEN")
  client_platform = "tokuly-r-example",
  http = demo_mock
)
print(client)

# --- 2. Generic call -------------------------------------------------------------
caps <- tokuly_call(client, "tokuly.identity.v1.AuthService",
  "GetAuthCapabilities", body = list())
stopifnot(isTRUE(caps$capabilities$passkeysAvailable))

# --- 3. Generated service wrappers ------------------------------------------------
auth <- identity_auth_service(client)   # same as tokuly_service(client, ...)
print(auth)

handle <- tokuly_call(client, "tokuly.identity.v1.AuthService", "CheckHandle",
  body = list(handle = "alice"))       # snake_case or lowerCamelCase keys
cat("echoed handle:", handle$echoHandle, "\n")

# --- 4. Error handling --------------------------------------------------------------
client_429 <- tokuly_client(
  base_url = "https://api.tokuly.example",
  http = function(req) list(
    status = 429L,
    headers = list("content-type" = "application/json",
      "x-tokuly-error" = "RATE_LIMITED"),
    body_text = paste0(
      '{"code":"resource_exhausted","message":"too many handle checks",',
      '"details":[{"type":"google.protobuf.StringValue","value":"RATE_LIMITED"}]}')
  )
)
err <- tryCatch(
  tokuly_call(client_429, "tokuly.identity.v1.AuthService", "CheckHandle",
    body = list(handle = "rate-limited")),
  error = function(e) e
)
stopifnot(is_tokuly_error(err))
cat("caught:", conditionMessage(err), "\n")
cat("status:", tokuly_status(err), " code:", tokuly_code(err),
  " reason:", tokuly_reason(err), "\n")

# --- 5. Server streaming (offline demo) ---------------------------------------------
stream_client <- tokuly_client(
  base_url = "https://api.tokuly.example",
  http = function(req) list(
    status = 200L,
    headers = list("content-type" = "application/connect+json"),
    body_text = paste(
      '{"data":{"location":{"userId":"user-1"}}}',
      '{"data":{"location":{"userId":"user-2"}}}',
      '{}', sep = "\n")
  )
)
locations <- geo_location_service(stream_client)
frames <- locations$watch_friend_locations(list(), on_message = function(m) {
  cat("stream frame for:", m$location$userId, "\n")
})
stopifnot(length(frames) == 2L)

cat("OK: example finished\n")
