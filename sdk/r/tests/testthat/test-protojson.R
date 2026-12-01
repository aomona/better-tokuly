test_that("unknown fields and oneof violations are errors", {
  expect_error(
    tokuly_to_json_body("tokuly.identity.v1.SignInRequest",
      list(identifier = "a", no_such_field = 1)),
    "unknown field"
  )
  expect_error(
    tokuly_to_json_body("tokuly.ask.v1.BlockSenderRequest", list(
      question_id = "q-1", flame_id = "f-1")),
    "oneof"
  )
})

test_that("enum validation rejects unknown names and numbers", {
  expect_error(
    tokuly_to_json_body("tokuly.social.v1.UpdateFollowPrefsRequest", list(
      user_id = "u-1", notify_level = "NOPE")),
    "unknown"
  )
  expect_error(
    tokuly_to_json_body("tokuly.social.v1.UpdateFollowPrefsRequest", list(
      user_id = "u-1", notify_level = 424242)),
    "unknown"
  )
  # Numeric enum values map to their protoJSON names.
  wire <- tokuly_to_json_body(
    "tokuly.social.v1.UpdateFollowPrefsRequest",
    list(user_id = "u-1", notify_level = 0))
  expect_true(is.character(wire$notifyLevel))
})

test_that("snake_case and lowerCamelCase keys are both accepted", {
  a <- tokuly_to_json_body("tokuly.spaces.v1.UpdateSpaceRequest",
    list(space_id = "s-1"))
  b <- tokuly_to_json_body("tokuly.spaces.v1.UpdateSpaceRequest",
    list(spaceId = "s-1"))
  expect_equal(as.character(a$spaceId), "s-1")
  expect_equal(as.character(b$spaceId), "s-1")
})

test_that("NULL means unset; repeated scalars wrap to arrays", {
  wire <- tokuly_to_json_body("tokuly.spaces.v1.UpdateSpaceRequest", list(
    space_id = "s-1", title = NULL, tags = "solo"))
  expect_null(wire$title)
  expect_equal(lapply(wire$tags, as.character), list("solo"))
})

test_that("empty messages encode as {} not []", {
  wire <- tokuly_to_json_body(
    "tokuly.identity.v1.GetAuthCapabilitiesRequest", list())
  expect_equal(as.character(jsonlite::toJSON(wire, auto_unbox = TRUE)), "{}")
})

test_that("timestamps accept POSIXct and RFC3339 strings", {
  wire <- tokuly_to_json_body("tokuly.spaces.v1.UpdateSpaceRequest", list(
    space_id = "s-1",
    scheduled_at = as.POSIXct("2026-12-01 10:00:00", tz = "UTC")))
  expect_equal(as.character(wire$scheduledAt), "2026-12-01T10:00:00Z")
  wire <- tokuly_to_json_body("tokuly.spaces.v1.UpdateSpaceRequest", list(
    space_id = "s-1", scheduled_at = "2026-12-01T10:00:00+09:00"))
  expect_equal(as.character(wire$scheduledAt), "2026-12-01T10:00:00+09:00")
  expect_error(
    tokuly_to_json_body("tokuly.spaces.v1.UpdateSpaceRequest", list(
      space_id = "s-1", scheduled_at = "yesterday")),
    "RFC3339"
  )
})
