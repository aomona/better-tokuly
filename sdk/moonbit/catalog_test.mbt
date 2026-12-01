///|
/// Catalog coverage tests: every service/RPC from the IR is reachable.
/// Counts are derived from the generator (which reads sdk/catalog/rpcs.json
/// + sdk/ir/api.json), never hard-coded: the tests assert internal
/// consistency, while tests/contract_runner.py compares the running CLI
/// against the live catalog file.

///|
test "catalog covers all services and rpcs" {
  // Internal consistency of the generated catalog: the embedded counts must
  // match the generated tables. Cross-checks against sdk/catalog/rpcs.json
  // live in tests/contract_runner.py (dynamic, no literals).
  assert_eq(
    @tokulysdk.generated_service_count,
    @tokulysdk.service_names().length(),
  )
  assert_eq(@tokulysdk.generated_rpc_count, @tokulysdk.all_rpcs().length())
  assert_eq(
    @tokulysdk.generated_unary_count + @tokulysdk.generated_streaming_count,
    @tokulysdk.generated_rpc_count,
  )
  assert_true(@tokulysdk.generated_service_count > 0)
  assert_true(@tokulysdk.generated_rpc_count > 0)
  assert_eq(@tokulysdk.descriptor_sha256.length(), 64)
}

///|
test "find rpc resolves unary metadata" {
  match
    @tokulysdk.find_rpc("tokuly.identity.v1.AuthService", "GetAuthCapabilities") {
    Some(info) => {
      assert_eq(
        info.path,
        "/tokuly.identity.v1.AuthService/GetAuthCapabilities",
      )
      assert_eq(
        info.request_type,
        "tokuly.identity.v1.GetAuthCapabilitiesRequest",
      )
      assert_true(info.kind is Unary)
    }
    None => fail("expected to find GetAuthCapabilities")
  }
  assert_true(@tokulysdk.find_rpc("tokuly.nope.v1.NopeService", "Nope") is None)
}

///|
test "all four server streaming rpcs are marked streaming" {
  for
    (service, method_name) in [
      ("tokuly.geo.v1.LocationService", "WatchFriendLocations"),
      ("tokuly.geo.v1.LocationService", "WatchLiveShare"),
      ("tokuly.media.v1.MediaService", "WatchAsset"),
      ("tokuly.social.v1.FriendService", "DiscoverNearby"),
    ] {
    match @tokulysdk.find_rpc(service, method_name) {
      Some(info) => {
        assert_true(info.kind is ServerStreaming)
        assert_eq(info.path, "/\{service}/\{method_name}")
      }
      None => fail("expected to find \{service}/\{method_name}")
    }
  }
}

///|
test "service name constants match the catalog" {
  assert_eq(
    @tokulysdk.identity_v1_auth_service, "tokuly.identity.v1.AuthService",
  )
  assert_eq(@tokulysdk.geo_v1_location_service, "tokuly.geo.v1.LocationService")
  assert_true(
    @tokulysdk.service_names().contains(@tokulysdk.identity_v1_auth_service),
  )
  assert_true(
    @tokulysdk.service_names().contains(@tokulysdk.geo_v1_location_service),
  )
}

///|
test "message and enum tables resolve generated types" {
  match @tokulysdk.message_info("tokuly.ask.v1.BlockSenderRequest") {
    Some(minfo) => {
      assert_eq(minfo.fields.length(), 3)
      assert_eq(minfo.oneofs, ["target"])
    }
    None => fail("expected BlockSenderRequest metadata")
  }
  assert_true(@tokulysdk.message_info("tokuly.nope.v1.Nope") is None)
  match @tokulysdk.enum_info("tokuly.common.v1.Visibility") {
    Some(einfo) => {
      assert_true(einfo.values.contains("VISIBILITY_PUBLIC"))
      assert_eq(einfo.values.length(), einfo.numbers.length())
    }
    None => fail("expected Visibility metadata")
  }
  assert_true(@tokulysdk.enum_info("tokuly.nope.v1.Nope") is None)
}

///|
test "to snake converts camelcase names" {
  assert_eq(@tokulysdk.to_snake("ListAnnouncements"), "list_announcements")
  assert_eq(@tokulysdk.to_snake("WatchLiveShare"), "watch_live_share")
  assert_eq(@tokulysdk.to_snake("GetAuthCapabilities"), "get_auth_capabilities")
}
