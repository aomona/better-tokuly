## Offline contract tests for the Nim Tokuly SDK.
##
## Spins up an in-process mock (std/asynchttpserver in a worker thread) that
## replays `sdk/contract/cases.json` with real Connect framing, then drives
## the generated service clients against it. No network, no credentials.
##
## Run: `nim c --threads:on -r tests/test_contract.nim`
##  or: `nimble test`

import std/[
  asyncdispatch, asynchttpserver, httpclient, json, net, os, strutils,
  tables,
]
import ../src/tokuly

const CasesDoc = staticRead("../../contract/cases.json")
const CatalogDoc = staticRead("../../catalog/rpcs.json")
const IrDoc = staticRead("../../ir/api.json")

var passes = 0
var failures = 0

template check(cond: bool, msg: string) =
  block:
    if cond:
      inc passes
      echo "ok - ", msg
    else:
      inc failures
      echo "FAIL - ", msg

# ---------------------------------------------------------------------------
# Mock server (replays contract cases with genuine Connect framing)
# ---------------------------------------------------------------------------

type LoggedRequest = object
  meth: string
  path: string
  headers: seq[(string, string)]
  body: string

var reqChan: Channel[LoggedRequest]
var mockServer {.threadvar.}: AsyncHttpServer

let cases = parseJson(CasesDoc)["cases"]

proc findCase(path: string): JsonNode =
  for c in cases:
    if c["request"]["path"].getStr() == path:
      return c
  return nil

proc findCaseGC(path: string): JsonNode {.gcsafe.} =
  ## `cases` is frozen before the server thread starts; the cast only quiets
  ## the GC-safety checker for this test mock.
  {.cast(gcsafe).}:
    result = findCase(path)

proc stopServer() {.gcsafe.} =
  mockServer.close()

proc handle(req: Request) {.async, gcsafe.} =
  let path = req.url.path
  if path == "/__ping":
    await req.respond(Http200, "pong", newHttpHeaders(
      [("Content-Type", "text/plain"), ("Connection", "close")]))
    return
  if path == "/__stop":
    await req.respond(Http200, "{}",
      newHttpHeaders([("Connection", "close")]))
    stopServer()
    return
  var rawBody = req.body
  var loggedHeaders: seq[(string, string)] = @[]
  for k, v in req.headers.pairs:
    loggedHeaders.add((k, v))
  reqChan.send(LoggedRequest(
    meth: $req.reqMethod, path: path, headers: loggedHeaders, body: rawBody))
  let found = findCaseGC(path)
  if found.isNil:
    await req.respond(Http404, """{"code":"not_found","message":"no case"}""",
      newHttpHeaders([("Content-Type", "application/json"),
        ("Connection", "close")]))
    return
  let resp = found["response"]
  var outHeaders = newHttpHeaders()
  outHeaders["Connection"] = "close"
  for k, v in resp.getOrDefault("headers").pairs:
    outHeaders[k] = v.str
  if resp.hasKey("bodyText"):
    await req.respond(HttpCode(resp["status"].getInt()), resp["bodyText"].getStr(),
      outHeaders)
    return
  if resp.hasKey("stream"):
    let stream = resp["stream"]
    var payload = ""
    for msg in stream.getOrDefault("messages"):
      payload &= encodeEnvelope($msg, EnvelopeData)
    let endObj = stream.getOrDefault("end")
    let endPayload =
      if endObj.isNil: "{}"
      else: $endObj
    payload &= encodeEnvelope(endPayload, EnvelopeEnd)
    if outHeaders.getOrDefault("content-type").len == 0:
      outHeaders["Content-Type"] = StreamContentType
    await req.respond(Http200, payload, outHeaders)
    return
  let status = resp.getOrDefault("status")
  let code =
    if status.isNil: 200
    else: status.getInt()
  await req.respond(HttpCode(code), $resp["body"], outHeaders)

proc serveThread(port: Port) {.thread.} =
  mockServer = newAsyncHttpServer()
  try:
    waitFor mockServer.serve(port, handle)
  except OSError:
    # Expected on shutdown: /__stop closes the listen socket, which wakes the
    # accept loop with EBADF. Swallow it so the test binary exits cleanly.
    discard

proc waitForServer(baseUrl: string) =
  for _ in 0 .. 200:
    var hc = newHttpClient(timeout = 500)
    hc.headers = newHttpHeaders([("Connection", "close")])
    try:
      if hc.get(baseUrl & "/__ping").code.int == 200:
        hc.close()
        return
    except CatchableError:
      discard
    hc.close()
    sleep(25)
  raise newException(OSError, "mock server did not start at " & baseUrl)

proc drainRequests(): seq[LoggedRequest] =
  result = @[]
  while true:
    let r = reqChan.tryRecv()
    if not r.dataAvailable:
      break
    result.add(r.msg)

proc findRequest(log: seq[LoggedRequest], path: string): LoggedRequest =
  for r in log:
    if r.path == path:
      return r
  raise newException(KeyError, "no request logged for " & path)

proc headerOf(r: LoggedRequest, name: string): string =
  for (k, v) in r.headers:
    if k.toLowerAscii() == name.toLowerAscii():
      return v
  return ""

# ---------------------------------------------------------------------------
# Unit tests: envelopes, errors, catalog, schema
# ---------------------------------------------------------------------------

proc testEnvelopes() =
  let framed = encodeEnvelope("""{"a":1}""", EnvelopeData) &
    encodeEnvelope("""{"metadata":{}}""", EnvelopeEnd)
  let envs = decodeEnvelopes(framed)
  check(envs.len == 2, "envelope decode yields two frames")
  check(envs[0].flags == EnvelopeData and envs[0].payload == """{"a":1}""",
    "data frame round-trips")
  check(envs[1].flags == EnvelopeEnd, "end frame flag survives")
  var raised = false
  try:
    discard decodeEnvelopes(framed[0 ..< framed.len - 2])
  except TokulyError as e:
    raised = true
    check("truncated" in e.msg, "truncated envelope raises TokulyError")
  check(raised, "truncated envelope raises at all")

proc testErrorParsing() =
  var hdrs = initTable[string, string]()
  hdrs["x-tokuly-error"] = "RATE_LIMITED"
  hdrs["content-type"] = "application/json"
  let err = parseConnectError(429, hdrs,
    """{"code":"resource_exhausted","message":"too many handle checks","details":[{"type":"x","value":"RATE_LIMITED"}]}""")
  check(err.httpStatus == 429, "error keeps HTTP status")
  check(err.code == "resource_exhausted", "error keeps Connect code")
  check(err.msg == "too many handle checks", "error keeps message")
  check(err.reason == "RATE_LIMITED", "error keeps x-tokuly-error reason")
  check(err.details != nil and err.details.len == 1, "error keeps details")
  let gw = parseConnectError(502, initTable[string, string](), "bad gateway")
  check(gw.httpStatus == 502 and gw.rawBody == "bad gateway",
    "non-JSON gateway error keeps status + raw body")
  check(gw.code == "", "non-JSON error has empty code")

proc testCatalogCoverage() =
  let catalog = parseJson(CatalogDoc)
  check(TokulyServiceCount == catalog["serviceCount"].getInt(),
    "service count matches rpcs.json")
  check(TokulyRpcCount == catalog["methodCount"].getInt(),
    "RPC count matches rpcs.json")
  check(TokulyRpcs.len == TokulyRpcCount, "TokulyRpcs table holds all RPCs")
  check(TokulyDescriptorSha256 == catalog["descriptorSha256"].getStr(),
    "descriptor hash matches rpcs.json")
  var kinds = initTable[string, int]()
  for s in catalog["services"]:
    for m in s["methods"]:
      let info = findRpc(s["name"].getStr(), m["name"].getStr())
      check(info.path == m["path"].getStr(), "path matches for " & info.path)
      check(info.kind == m["kind"].getStr(), "kind matches for " & info.path)
      check(info.requestType == m["requestType"].getStr(),
        "requestType matches for " & info.path)
      check(info.responseType == m["responseType"].getStr(),
        "responseType matches for " & info.path)
      kinds.mgetOrPut(info.kind, 0) += 1
  check(kinds.getOrDefault("server_streaming", 0) == 4,
    "all 4 server-streaming RPCs are covered")
  check(kinds.getOrDefault("unary", 0) == TokulyRpcCount - 4,
    "all unary RPCs are covered")

proc testSchema() =
  let ir = parseJson(IrDoc)
  check(schemaMessageCount() == ir["summary"]["messageCount"].getInt(),
    "vendored schema message count matches ir/api.json")
  check(schemaDescriptorSha256() == TokulyDescriptorSha256,
    "schema hash matches generated services hash")
  check(knownMessage("tokuly.spaces.v1.UpdateSpaceRequest"),
    "request message is known to the schema")
  validateMessage("tokuly.spaces.v1.UpdateSpaceRequest", %* {
    "spaceId": "space-1", "tags": ["study"], "setTags": true,
    "scheduledAt": "2026-12-01T10:00:00Z"})
  check(true, "valid nested/repeated/timestamp body passes validation")
  validateMessage("tokuly.social.v1.UpdateFollowPrefsRequest",
    %* {"userId": "user-1", "muteSeconds": "3600"})
  check(true, "int64-as-string passes validation")
  validateMessage("tokuly.stamp.v1.CutOutSubjectRequest", %* {"image": "AQID"})
  check(true, "bytes-as-base64 passes validation")
  var bad = 0
  try:
    validateMessage("tokuly.spaces.v1.UpdateSpaceRequest",
      %* {"spaceId": "s", "noSuchField": 1})
  except TokulyValidationError as e:
    bad += 1
    check("noSuchField" in e.msg, "unknown field raises validation error")
  try:
    validateMessage("tokuly.spaces.v1.UpdateSpaceRequest",
      %* {"spaceId": "s", "setTags": "yes"})
  except TokulyValidationError:
    bad += 1
  try:
    validateMessage("tokuly.stamp.v1.CutOutSubjectRequest",
      %* {"image": "!!!not-base64!!!"})
  except TokulyValidationError:
    bad += 1
  check(bad == 3, "all three invalid bodies raise TokulyValidationError")

# ---------------------------------------------------------------------------
# Server-backed contract tests
# ---------------------------------------------------------------------------

proc bodyOf(path: string): JsonNode =
  findCase(path)["request"].getOrDefault("body")

proc testUnary(baseUrl: string) =
  let authed = newTokulyClient(baseUrl, accessToken = "contract-token")

  let caps = authed.authService().getAuthCapabilities(bodyOf(
    "/tokuly.identity.v1.AuthService/GetAuthCapabilities"))
  check(caps == %* {"capabilities": {"passkeysAvailable": true}},
    "auth-capabilities success body decodes")

  let signInBody = bodyOf("/tokuly.identity.v1.AuthService/SignIn")
  let signInResp = authed.authService().signIn(signInBody)
  check(signInResp["accessToken"].getStr() == "access-token",
    "sign-in nested/enum scalars decode")

  let updBody = bodyOf("/tokuly.spaces.v1.SpaceService/UpdateSpace")
  discard authed.spaceService().updateSpace(updBody)
  check(true, "update-space (timestamp/repeated/enum) succeeds")

  let followBody = bodyOf("/tokuly.social.v1.FollowService/UpdateFollowPrefs")
  discard authed.followService().updateFollowPrefs(followBody)
  check(true, "follow-prefs (int64 string) succeeds")

  let cutBody = bodyOf("/tokuly.stamp.v1.StampLibraryService/CutOutSubject")
  discard authed.stampLibraryService().cutOutSubject(cutBody)
  check(true, "cut-out-subject (bytes base64) succeeds")

  let blockBody = bodyOf("/tokuly.ask.v1.QuestionBoxService/BlockSender")
  discard authed.questionBoxService().blockSender(blockBody)
  check(true, "block-sender (oneof) succeeds")

  let log = drainRequests()
  check(log.len == 6, "six unary requests were recorded, got " & $log.len)

  let capsReq = findRequest(log,
    "/tokuly.identity.v1.AuthService/GetAuthCapabilities")
  check(capsReq.meth == "POST", "request method is POST")
  check(headerOf(capsReq, "content-type") == "application/json",
    "unary content-type is application/json")
  check(headerOf(capsReq, "connect-protocol-version") == "1",
    "connect-protocol-version header is sent")
  check(headerOf(capsReq, "authorization") == "Bearer contract-token",
    "bearer token is sent")

  let signInReq = findRequest(log, "/tokuly.identity.v1.AuthService/SignIn")
  check(parseJson(signInReq.body) == signInBody,
    "nested/enum protoJSON body is preserved")
  check(parseJson(signInReq.body)["client"]["platform"].getStr() ==
    "PLATFORM_ANDROID", "enum string value is preserved")

  let updReq = findRequest(log, "/tokuly.spaces.v1.SpaceService/UpdateSpace")
  check(parseJson(updReq.body) == updBody,
    "timestamp/repeated/enum lowerCamelCase body is preserved")

  let followReq = findRequest(log,
    "/tokuly.social.v1.FollowService/UpdateFollowPrefs")
  check(parseJson(followReq.body)["muteSeconds"].getStr() == "3600",
    "int64 stays a protoJSON string")

  let cutReq = findRequest(log,
    "/tokuly.stamp.v1.StampLibraryService/CutOutSubject")
  check(parseJson(cutReq.body)["image"].getStr() == "AQID",
    "bytes stay base64")

  let blockReq = findRequest(log,
    "/tokuly.ask.v1.QuestionBoxService/BlockSender")
  check(parseJson(blockReq.body) == blockBody, "oneof body is preserved")

proc testErrors(baseUrl: string) =
  let c = newTokulyClient(baseUrl, accessToken = "contract-token")
  try:
    discard c.authService().checkHandle(%* {"handle": "rate-limited"})
    check(false, "connect error should raise")
  except TokulyError as e:
    check(e.httpStatus == 429, "error keeps HTTP 429")
    check(e.code == "resource_exhausted", "error keeps Connect code")
    check(e.msg == "too many handle checks", "error keeps message")
    check(e.reason == "RATE_LIMITED", "error keeps x-tokuly-error reason")
    check(e.details != nil and e.details.len == 1 and
      e.details[0]["value"].getStr() == "RATE_LIMITED",
      "error keeps details")
  try:
    discard c.authService().verifyEmail(%* {"token": "gateway-error"})
    check(false, "gateway error should raise")
  except TokulyError as e:
    check(e.httpStatus == 502 and e.rawBody == "bad gateway",
      "gateway error keeps status + raw body")

proc testStreaming(baseUrl: string) =
  let c = newTokulyClient(baseUrl, accessToken = "contract-token")
  let loc = c.locationService()
  let msgs = loc.watchFriendLocations(%* {})
  check(msgs.len == 2, "stream yields two data messages")
  check(msgs[0]["location"]["userId"].getStr() == "user-1" and
    msgs[1]["location"]["userId"].getStr() == "user-2",
    "stream message contents decode")
  var count = 0
  loc.watchFriendLocationsStream(%* {},
    proc(msg: JsonNode) {.closure.} = inc count)
  check(count == 2, "callback streaming visits each message once")
  try:
    discard loc.watchLiveShare(%* {"token": "expired-token"})
    check(false, "stream end-frame error should raise")
  except TokulyError as e:
    check(e.code == "permission_denied", "stream error keeps Connect code")
    check(e.msg == "location sharing is disabled",
      "stream error keeps message")
  let log = drainRequests()
  let streamReq = findRequest(log,
    "/tokuly.geo.v1.LocationService/WatchFriendLocations")
  check(headerOf(streamReq, "content-type") == "application/connect+json",
    "streaming uses application/connect+json")
  check(headerOf(streamReq, "connect-protocol-version") == "1",
    "streaming sends connect-protocol-version")

proc testAsyncAndHatch(baseUrl: string) =
  let c = newTokulyClient(baseUrl, accessToken = "contract-token")
  let caps = waitFor c.authService().getAuthCapabilitiesAsync(bodyOf(
    "/tokuly.identity.v1.AuthService/GetAuthCapabilities"))
  check(caps["capabilities"]["passkeysAvailable"].getBool(),
    "async unary wrapper works")
  let msgs = waitFor c.locationService().watchFriendLocationsAsync(%* {})
  check(msgs.len == 2, "async streaming collect works")
  let viaHatch = c.call("tokuly.identity.v1.AuthService",
    "GetAuthCapabilities", bodyOf(
    "/tokuly.identity.v1.AuthService/GetAuthCapabilities"))
  check(viaHatch == caps, "escape-hatch call() matches typed wrapper")
  var n = 0
  c.callStream("tokuly.geo.v1.LocationService", "WatchFriendLocations", %* {},
    proc(msg: JsonNode) {.closure.} = inc n)
  check(n == 2, "escape-hatch callStream() streams")
  # token provider + validation opt-in
  let withProvider = newTokulyClient(baseUrl,
    tokenProvider = proc(): string = "contract-token",
    validateRequests = true)
  discard withProvider.authService().getAuthCapabilities()
  check(true, "token provider authenticates")
  var vraised = false
  try:
    discard withProvider.spaceService().updateSpace(%* {"bogus": 1})
  except TokulyValidationError:
    vraised = true
  check(vraised, "opt-in validation rejects unknown fields pre-flight")
  discard drainRequests()

proc main() =
  reqChan.open()
  var probe = newSocket()
  probe.bindAddr(Port(0))
  let (_, freePort) = probe.getLocalAddr()
  probe.close()
  var thr: Thread[Port]
  createThread(thr, serveThread, freePort)
  let baseUrl = "http://127.0.0.1:" & $freePort.int
  waitForServer(baseUrl)
  try:
    testEnvelopes()
    testErrorParsing()
    testCatalogCoverage()
    testSchema()
    testUnary(baseUrl)
    testErrors(baseUrl)
    testStreaming(baseUrl)
    testAsyncAndHatch(baseUrl)
  finally:
    var stopper = newHttpClient()
    try:
      discard stopper.post(baseUrl & "/__stop", body = "{}")
    except CatchableError:
      discard
    stopper.close()
    joinThread(thr)
  echo ""
  echo "passes: " & $passes & ", failures: " & $failures
  if failures > 0:
    quit(1)

when isMainModule:
  main()
