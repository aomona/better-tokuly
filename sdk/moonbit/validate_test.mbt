///|
/// Descriptor-driven validation tests, mirroring the contract vectors.

///|
fn must_parse_validate(text : String) -> @json.Json {
  @json.parse(text) catch {
    _ => abort("invalid test JSON: \{text}")
  }
}

///|
fn must_find(service : String, method_name : String) -> @tokulysdk.RpcInfo {
  match @tokulysdk.find_rpc(service, method_name) {
    Some(info) => info
    None => abort("unknown rpc \{service}/\{method_name}")
  }
}

///|
fn expect_valid(info : @tokulysdk.RpcInfo, text : String) -> Unit raise {
  @tokulysdk.validate_rpc_body(info, must_parse_validate(text)) catch {
    @tokulysdk.SdkError::Validation(msg) =>
      fail("expected valid body, got \{msg}")
    _ => fail("expected valid body, got an unexpected error")
  }
}

///|
fn expect_invalid(info : @tokulysdk.RpcInfo, text : String) -> Unit raise {
  let mut raised = false
  @tokulysdk.validate_rpc_body(info, must_parse_validate(text)) catch {
    @tokulysdk.SdkError::Validation(_) => raised = true
    _ => fail("expected a validation error")
  }
  assert_true(raised, msg="expected validation to fail for: \{text}")
}

///|
test "empty request body validates" {
  let info = must_find("tokuly.identity.v1.AuthService", "GetAuthCapabilities")
  expect_valid(info, "{}")
}

///|
test "nested message with enum validates" {
  let info = must_find("tokuly.identity.v1.AuthService", "SignIn")
  expect_valid(
    info, "{\"identifier\":\"alice\",\"password\":\"secret\",\"client\":{\"platform\":\"PLATFORM_ANDROID\",\"deviceName\":\"Pixel 10\",\"appVersion\":\"1.0.0\",\"deviceId\":\"device-1\",\"locale\":\"ja-JP\",\"timeZone\":\"Asia/Tokyo\"},\"addAccount\":false}",
  )
  // Nested field with the wrong scalar type (non-integral number for enum).
  expect_invalid(
    info, "{\"identifier\":\"alice\",\"client\":{\"platform\":4.5}}",
  )
  // Integral enum numbers stay acceptable (protoJSON allows both forms).
  expect_valid(info, "{\"identifier\":\"alice\",\"client\":{\"platform\":2}}")
  // Unknown nested enum name.
  expect_invalid(
    info, "{\"identifier\":\"alice\",\"client\":{\"platform\":\"PLATFORM_NOPE\"}}",
  )
  // Unknown top-level field.
  expect_invalid(info, "{\"identifier\":\"alice\",\"frobnicate\":true}")
}

///|
test "well known types and repeated fields validate" {
  let info = must_find("tokuly.spaces.v1.SpaceService", "UpdateSpace")
  expect_valid(
    info, "{\"spaceId\":\"space-1\",\"title\":\"\u52c9\u5f37\u4f1a\",\"tags\":[\"study\",\"friends\"],\"setTags\":true,\"audience\":\"SPACE_AUDIENCE_FRIENDS\",\"scheduledAt\":\"2026-12-01T10:00:00Z\"}",
  )
  // Bad timestamp.
  expect_invalid(info, "{\"spaceId\":\"space-1\",\"scheduledAt\":\"tomorrow\"}")
  // Repeated field given a scalar.
  expect_invalid(info, "{\"spaceId\":\"space-1\",\"tags\":\"study\"}")
  // Enum given an unknown name, numeric enums stay acceptable.
  expect_invalid(info, "{\"spaceId\":\"space-1\",\"audience\":\"EVERYONE\"}")
  expect_valid(info, "{\"spaceId\":\"space-1\",\"audience\":2}")
}

///|
test "int64 travels as string and bytes as base64" {
  let follow = must_find("tokuly.social.v1.FollowService", "UpdateFollowPrefs")
  expect_valid(
    follow, "{\"userId\":\"user-1\",\"muted\":true,\"muteSeconds\":\"3600\",\"notifyLevel\":\"FOLLOW_NOTIFY_LEVEL_ALL\"}",
  )
  expect_invalid(follow, "{\"userId\":\"user-1\",\"muteSeconds\":\"soon\"}")
  expect_invalid(follow, "{\"userId\":\"user-1\",\"muteSeconds\":true}")
  let cut = must_find("tokuly.stamp.v1.StampLibraryService", "CutOutSubject")
  expect_valid(cut, "{\"image\":\"AQID\"}")
  expect_invalid(cut, "{\"image\":\"!!!\"}")
  expect_invalid(cut, "{\"image\":42}")
}

///|
test "oneof allows exactly one member" {
  let info = must_find("tokuly.ask.v1.QuestionBoxService", "BlockSender")
  expect_valid(info, "{\"questionId\":\"question-1\"}")
  expect_valid(info, "{\"promptResponseId\":\"resp-1\"}")
  expect_invalid(
    info, "{\"questionId\":\"question-1\",\"flameId\":\"flame-1\"}",
  )
}

///|
test "map fields validate keys and values" {
  let info = must_find("tokuly.media.v1.MediaService", "CreateUpload")
  let response_info = @tokulysdk.RpcInfo::{
    service: info.service,
    method_name: info.method_name,
    path: info.path,
    kind: info.kind,
    request_type: "tokuly.media.v1.CreateUploadResponse",
    response_type: "tokuly.media.v1.CreateUploadResponse",
  }
  expect_valid(
    response_info, "{\"assetId\":\"a\",\"putHeaders\":{\"x-a\":\"1\",\"x-b\":\"2\"},\"partSizeBytes\":\"64\",\"partCount\":2,\"expiresAt\":\"2026-12-01T10:00:00Z\"}",
  )
  expect_invalid(response_info, "{\"putHeaders\":[\"x-a\"]}")
  expect_invalid(response_info, "{\"putHeaders\":{\"x-a\":42}}")
}

///|
test "scalar type mismatches are rejected" {
  let info = must_find("tokuly.identity.v1.AuthService", "CheckHandle")
  expect_valid(info, "{\"handle\":\"alice\"}")
  expect_invalid(info, "{\"handle\":42}")
  expect_invalid(info, "[]")
}
