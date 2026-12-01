import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { Code, ConnectError } from "@connectrpc/connect";
import { Effect, Stream } from "effect";
import * as sdk from "../src/index.ts";
import {
  ask,
  Code as ReexportedCode,
  ConnectError as ReexportedConnectError,
  geo,
  identity,
  METHOD_COUNT,
  search,
  SERVICE_COUNT,
  SERVICES,
  SERVICE_NAMES,
  social,
  spaces,
  stamp,
  Tokuly,
  TokulyEffectClient,
  TokulyGatewayError,
} from "../src/index.ts";

type CapturedRequest = {
  url: string;
  method: string;
  headers: Headers;
  body: Uint8Array;
};

function mockFetch(
  handler: (request: CapturedRequest) => Response | Promise<Response>,
): { fetchImpl: typeof fetch; requests: CapturedRequest[] } {
  const requests: CapturedRequest[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request && init === undefined ? input : new Request(input, init);
    // Behave like a real fetch when the caller already aborted.
    if (request.signal.aborted) throw request.signal.reason;
    const captured: CapturedRequest = {
      url: request.url,
      method: request.method,
      headers: request.headers,
      body: new Uint8Array(await request.arrayBuffer()),
    };
    requests.push(captured);
    return handler(captured);
  }) as typeof fetch;
  return { fetchImpl, requests };
}

function jsonResponse(value: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function binaryResponse(schema: Parameters<typeof toBinary>[0], value: Parameters<typeof create>[1]): Response {
  return new Response(Buffer.from(toBinary(schema, create(schema, value as never))), {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}

function frame(payload: Uint8Array, end = false): Uint8Array {
  const result = new Uint8Array(5 + payload.length);
  result[0] = end ? 2 : 0;
  new DataView(result.buffer).setUint32(1, payload.length, false);
  result.set(payload, 5);
  return result;
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

test("generated modules expose the complete protobuf service surface", () => {
  type RuntimeService = {
    kind: string;
    typeName: string;
    method: Record<string, { name: string; localName: string; methodKind: string }>;
  };
  type CatalogMethod = { name: string; kind: string };
  type CatalogService = { name: string; methods: CatalogMethod[] };
  const catalog = JSON.parse(
    readFileSync(new URL("../../catalog/rpcs.json", import.meta.url), "utf8"),
  ) as { serviceCount: number; methodCount: number; services: CatalogService[] };
  const wantServices = catalog.serviceCount;
  const wantMethods = catalog.methodCount;
  const wantStreamingMethods = catalog.services
    .flatMap((service) => service.methods)
    .filter((method) => method.kind !== "unary").length;
  const wantStreamingServices = catalog.services.filter((service) =>
    service.methods.some((method) => method.kind !== "unary"),
  ).length;
  const services = Object.values(sdk)
    .flatMap((domain) => (typeof domain === "object" && domain !== null ? Object.values(domain) : []))
    .filter(
      (value): value is RuntimeService =>
        typeof value === "object" && value !== null && "kind" in value && value.kind === "service",
    );
  const rpcCount = services.reduce((sum, service) => sum + Object.keys(service.method).length, 0);

  assert.equal(services.length, wantServices);
  assert.equal(rpcCount, wantMethods);
  assert.equal(
    services.filter((service) =>
      Object.values(service.method).some((method) => method.methodKind !== "unary"),
    ).length,
    wantStreamingServices,
  );

  // The generated registry agrees with the generated modules.
  assert.equal(SERVICES.length, wantServices);
  assert.equal(SERVICE_NAMES.length, wantServices);
  assert.equal(SERVICE_COUNT, wantServices);
  assert.equal(METHOD_COUNT, wantMethods);
  const byName = new Map(services.map((service) => [service.typeName, service]));
  for (const entry of SERVICES) {
    const descriptor = byName.get(entry.name);
    assert.ok(descriptor, `registry service ${entry.name} has a generated descriptor`);
    for (const method of entry.methods) {
      const candidate: { name: string; localName: string; methodKind: string } | undefined =
        Object.values(descriptor.method).find((item) => item.name === method.name);
      assert.ok(candidate, `registry method ${entry.name}/${method.name} exists in generated types`);
      assert.equal(candidate.localName, method.localName);
      assert.equal(candidate.methodKind, method.kind);
    }
  }
  const streaming = SERVICES.flatMap((service) => service.methods).filter(
    (method) => method.kind === "server_streaming",
  );
  assert.equal(streaming.length, wantStreamingMethods);
});

test("unary Effects use Connect binary protobuf by default", async () => {
  const { fetchImpl, requests } = mockFetch(() =>
    binaryResponse(identity.CheckHandleResponseSchema, { available: true, normalized: "alice" }),
  );
  const client = new TokulyEffectClient({
    baseUrl: "https://api.example.test/",
    accessToken: "token-123",
    clientPlatform: "typescript-effect-test",
    headers: { "x-app": "sdk-effect-test" },
    fetch: fetchImpl,
  });

  const response = await Effect.runPromise(
    client.auth.checkHandle(create(identity.CheckHandleRequestSchema, { handle: "Alice" })),
  );

  assert.equal(response.available, true);
  assert.equal(response.normalized, "alice");
  const request = requests[0]!;
  assert.equal(request.method, "POST");
  assert.equal(new URL(request.url).pathname, "/tokuly.identity.v1.AuthService/CheckHandle");
  assert.equal(request.headers.get("content-type"), "application/proto");
  assert.equal(request.headers.get("connect-protocol-version"), "1");
  assert.equal(request.headers.get("authorization"), "Bearer token-123");
  assert.equal(request.headers.get("x-tokuly-client"), "typescript-effect-test");
  assert.equal(request.headers.get("x-app"), "sdk-effect-test");
  assert.equal(fromBinary(identity.CheckHandleRequestSchema, request.body).handle, "Alice");
});

test("service() returns cached Effect clients for every generated descriptor", async () => {
  const { fetchImpl, requests } = mockFetch(() =>
    binaryResponse(identity.GetAuthCapabilitiesResponseSchema, {
      capabilities: { passkeysAvailable: true },
    }),
  );
  const client = new TokulyEffectClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  const auth = client.service(identity.AuthService);
  const result = await Effect.runPromise(
    auth.getAuthCapabilities(create(identity.GetAuthCapabilitiesRequestSchema, {})),
  );

  assert.equal(result.capabilities?.passkeysAvailable, true);
  assert.equal(client.service(identity.AuthService), auth, "Effect clients are cached per descriptor");
  assert.equal(new URL(requests[0]!.url).pathname, "/tokuly.identity.v1.AuthService/GetAuthCapabilities");
  assert.equal(typeof client.service(search.SearchService).search, "function");
  assert.equal(typeof client.service(geo.LocationService).watchFriendLocations, "function");
});

test("access tokens can come from a provider function or an Effect", async () => {
  const responder = () =>
    binaryResponse(identity.GetAuthCapabilitiesResponseSchema, {
      capabilities: { passkeysAvailable: true },
    });

  const fromFunction = mockFetch(responder);
  const functionClient = new TokulyEffectClient({
    baseUrl: "https://api.example.test",
    accessToken: async () => "function-token",
    fetch: fromFunction.fetchImpl,
  });
  await Effect.runPromise(functionClient.auth.getAuthCapabilities({}));
  assert.equal(fromFunction.requests[0]!.headers.get("authorization"), "Bearer function-token");

  const fromEffect = mockFetch(responder);
  const effectClient = new TokulyEffectClient({
    baseUrl: "https://api.example.test",
    accessToken: Effect.succeed("effect-token"),
    fetch: fromEffect.fetchImpl,
  });
  await Effect.runPromise(effectClient.auth.getAuthCapabilities({}));
  assert.equal(fromEffect.requests[0]!.headers.get("authorization"), "Bearer effect-token");

  const anonymous = mockFetch(responder);
  const anonymousClient = new TokulyEffectClient({
    baseUrl: "https://api.example.test",
    fetch: anonymous.fetchImpl,
  });
  await Effect.runPromise(anonymousClient.auth.getAuthCapabilities({}));
  assert.equal(anonymous.requests[0]!.headers.has("authorization"), false);
});

test("Connect JSON remains available as an explicit debugging transport", async () => {
  const { fetchImpl, requests } = mockFetch(() => jsonResponse({ available: true, normalized: "alice" }));
  const client = new TokulyEffectClient({
    baseUrl: "https://api.example.test",
    fetch: fetchImpl,
    useBinaryFormat: false,
  });

  const response = await Effect.runPromise(client.auth.checkHandle({ handle: "Alice" }));

  assert.equal(response.available, true);
  assert.equal(requests[0]!.headers.get("content-type"), "application/json");
  assert.deepEqual(JSON.parse(new TextDecoder().decode(requests[0]!.body)), { handle: "Alice" });
});

test("protoJSON keeps lowerCamelCase, int64 strings, bytes base64, timestamps, enums and oneofs", async () => {
  const seen: Record<string, unknown>[] = [];
  const { fetchImpl } = mockFetch((request) => {
    seen.push(JSON.parse(new TextDecoder().decode(request.body)));
    return jsonResponse({});
  });
  const client = new TokulyEffectClient({
    baseUrl: "https://api.example.test",
    fetch: fetchImpl,
    useBinaryFormat: false,
  });

  await Effect.runPromise(
    client.service(social.FollowService).updateFollowPrefs({
      userId: "user-1",
      muted: true,
      muteSeconds: 3600n,
      notifyLevel: social.FollowNotifyLevel.ALL,
    }),
  );
  assert.deepEqual(seen[0], {
    userId: "user-1",
    muted: true,
    muteSeconds: "3600",
    notifyLevel: "FOLLOW_NOTIFY_LEVEL_ALL",
  });

  await Effect.runPromise(
    client.service(stamp.StampLibraryService).cutOutSubject({ image: new Uint8Array([1, 2, 3]) }),
  );
  assert.deepEqual(seen[1], { image: "AQID" });

  await Effect.runPromise(
    client.service(ask.QuestionBoxService).blockSender({ target: { case: "questionId", value: "q-1" } }),
  );
  assert.deepEqual(seen[2], { questionId: "q-1" });

  await Effect.runPromise(
    client.service(spaces.SpaceService).updateSpace({
      spaceId: "space-1",
      title: "勉強会",
      tags: ["study", "friends"],
      setTags: true,
      audience: spaces.SpaceAudience.FRIENDS,
      scheduledAt: timestampFromMs(Date.parse("2026-12-01T10:00:00Z")),
    }),
  );
  const updateSpace = seen[3]! as Record<string, unknown>;
  assert.equal(updateSpace["spaceId"], "space-1");
  assert.equal(updateSpace["scheduledAt"], "2026-12-01T10:00:00Z");
  assert.deepEqual(updateSpace["tags"], ["study", "friends"]);
  assert.equal(updateSpace["audience"], "SPACE_AUDIENCE_FRIENDS");
  assert.ok(!("scheduled_at" in updateSpace), "field names stay lowerCamelCase");
});

test("Connect errors fail the Effect with code, message, details and x-tokuly-error", async () => {
  const { fetchImpl } = mockFetch(() =>
    jsonResponse(
      {
        code: "already_exists",
        message: "handle taken",
        details: [{ type: "google.protobuf.StringValue", value: "HANDLE_TAKEN" }],
      },
      409,
      { "x-tokuly-error": "HANDLE_TAKEN" },
    ),
  );
  const client = new TokulyEffectClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  const caught = await Effect.runPromise(
    Effect.flip(client.auth.checkHandle({ handle: "alice" })),
  );
  assert.ok(caught instanceof ConnectError);
  assert.equal(caught.code, Code.AlreadyExists);
  assert.match(caught.message, /handle taken/);
  assert.equal(caught.metadata.get("x-tokuly-error"), "HANDLE_TAKEN");
  assert.ok(Array.isArray(caught.details) && caught.details.length === 1);
});

test("non-JSON gateway errors fail the Effect without losing status or body", async () => {
  const { fetchImpl } = mockFetch(
    () => new Response("bad gateway", { status: 502, headers: { "content-type": "text/plain" } }),
  );
  const client = new TokulyEffectClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  const caught = await Effect.runPromise(Effect.flip(client.auth.checkHandle({ handle: "alice" })));
  assert.ok(caught instanceof TokulyGatewayError);
  assert.ok(caught instanceof ConnectError);
  assert.equal(caught.code, Code.Unavailable);
  assert.equal(caught.httpStatus, 502);
  assert.equal(caught.rawBody, "bad gateway");
  assert.match(caught.message, /bad gateway/);
});

test("server streaming decodes Connect binary frames incrementally", async () => {
  const firstMessage = create(geo.WatchFriendLocationsResponseSchema, {
    update: { case: "location", value: { userId: "user-1" } },
  });
  const secondMessage = create(geo.WatchFriendLocationsResponseSchema, {
    update: { case: "location", value: { userId: "user-2" } },
  });
  const first = toBinary(geo.WatchFriendLocationsResponseSchema, firstMessage);
  const second = toBinary(geo.WatchFriendLocationsResponseSchema, secondMessage);
  const endPayload = new TextEncoder().encode("{}");
  const payload = concat([frame(first), frame(second), frame(endPayload, true)]);

  const { fetchImpl, requests } = mockFetch(
    () =>
      new Response(payload as BodyInit, {
        status: 200,
        headers: { "content-type": "application/connect+proto" },
      }),
  );
  const client = new TokulyEffectClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  const userIds: string[] = [];
  await Effect.runPromise(
    Stream.runForEach(client.service(geo.LocationService).watchFriendLocations({}), (message) =>
      Effect.sync(() => {
        if (message.update.case === "location") userIds.push(message.update.value.userId);
      }),
    ),
  );

  assert.deepEqual(userIds, ["user-1", "user-2"]);
  const request = requests[0]!;
  assert.equal(request.headers.get("content-type"), "application/connect+proto");
  const requestLength = new DataView(request.body.buffer, request.body.byteOffset).getUint32(1, false);
  const requestPayload = request.body.subarray(5, 5 + requestLength);
  assert.deepEqual(
    fromBinary(geo.WatchFriendLocationsRequestSchema, requestPayload),
    create(geo.WatchFriendLocationsRequestSchema, {}),
  );
});

test("streams yield messages without waiting for stream completion", { timeout: 30_000 }, async () => {
  const firstMessage = create(geo.WatchFriendLocationsResponseSchema, {
    update: { case: "location", value: { userId: "user-1" } },
  });
  const { fetchImpl } = mockFetch(
    () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(frame(toBinary(geo.WatchFriendLocationsResponseSchema, firstMessage)));
            // Never enqueue the end frame: take(1) must still resolve.
          },
        }),
        { status: 200, headers: { "content-type": "application/connect+proto" } },
      ),
  );
  const client = new TokulyEffectClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  const taken = await Effect.runPromise(
    Stream.runCollect(Stream.take(client.service(geo.LocationService).watchFriendLocations({}), 1)),
  );
  assert.equal(taken.length, 1);
});
test("streaming errors fail the Stream with the Connect error", async () => {
  const firstMessage = create(geo.WatchFriendLocationsResponseSchema, {
    update: { case: "location", value: { userId: "user-1" } },
  });
  const data = frame(toBinary(geo.WatchFriendLocationsResponseSchema, firstMessage));
  const endError = new TextEncoder().encode(
    JSON.stringify({
      error: { code: "permission_denied", message: "location sharing is disabled" },
    }),
  );
  const payload = concat([data, frame(endError, true)]);
  const { fetchImpl } = mockFetch(
    () =>
      new Response(payload as BodyInit, {
        status: 200,
        headers: { "content-type": "application/connect+proto" },
      }),
  );
  const client = new TokulyEffectClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  const seen: string[] = [];
  const caught = await Effect.runPromise(
    Effect.flip(
      Stream.runForEach(client.service(geo.LocationService).watchFriendLocations({}), (message) =>
        Effect.sync(() => {
          if (message.update.case === "location") seen.push(message.update.value.userId);
        }),
      ),
    ),
  );
  assert.deepEqual(seen, ["user-1"]);
  assert.ok(caught instanceof ConnectError);
  assert.equal(caught.code, Code.PermissionDenied);
  assert.match(caught.message, /location sharing is disabled/);
});

test("Effect interruption cancels the underlying request", async () => {
  const { fetchImpl } = mockFetch(() => binaryResponse(identity.CheckHandleResponseSchema, {}));
  const client = new TokulyEffectClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });
  const controller = new AbortController();
  controller.abort();

  const caught = await Effect.runPromise(
    Effect.flip(client.auth.checkHandle({ handle: "alice" }, { signal: controller.signal })),
  );
  assert.ok(caught instanceof ConnectError);
  assert.equal(caught.code, Code.Canceled);
});

test("a hanging server hits the configured timeout", async () => {
  const hangingFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    // Behaves like a real fetch against a hung server: it only settles
    // when the transport aborts the request's signal.
    await new Promise<never>((_resolve, reject) => {
      const signal = init?.signal;
      if (signal?.aborted) {
        reject(signal.reason);
        return;
      }
      signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
    throw new Error("unreachable");
  }) as typeof fetch;
  const client = new TokulyEffectClient({
    baseUrl: "https://api.example.test",
    fetch: hangingFetch,
    timeoutMs: 50,
  });

  const caught = await Effect.runPromise(Effect.flip(client.auth.checkHandle({ handle: "alice" })));
  assert.ok(caught instanceof ConnectError);
  assert.equal(caught.code, Code.DeadlineExceeded);
});

test("the client is shared through a Layer", async () => {
  const { fetchImpl } = mockFetch(() =>
    binaryResponse(identity.GetAuthCapabilitiesResponseSchema, {
      capabilities: { passkeysAvailable: true },
    }),
  );
  const Live = Tokuly.Live({
    baseUrl: "https://api.example.test",
    accessToken: "layer-token",
    fetch: fetchImpl,
  });

  const result = await Effect.runPromise(
    Effect.provide(
      Effect.flatMap(Tokuly, (client) => client.auth.getAuthCapabilities({})),
      Live,
    ),
  );
  assert.equal(result.capabilities?.passkeysAvailable, true);

  const fromEffect = await Effect.runPromise(
    Effect.provide(
      Effect.flatMap(Tokuly, (client) => Effect.succeed(client.baseUrl)),
      Tokuly.LiveEffect(Effect.succeed({ baseUrl: "https://api.example.test/", fetch: fetchImpl })),
    ),
  );
  assert.equal(fromEffect, "https://api.example.test");
});

test("the promise client stays available for non-Effect interop", async () => {
  const { fetchImpl } = mockFetch(() =>
    binaryResponse(identity.CheckHandleResponseSchema, { available: true }),
  );
  const client = new TokulyEffectClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  const response = await client.promise(identity.AuthService).checkHandle({ handle: "alice" });
  assert.equal(response.available, true);
});

test("Effect and ConnectError re-exports resolve to the canonical classes", () => {
  assert.equal(ReexportedConnectError, ConnectError);
  assert.equal(ReexportedCode, Code);
});
