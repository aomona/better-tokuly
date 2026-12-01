import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { Code, ConnectError } from "@connectrpc/connect";
import * as sdk from "../src/index.ts";
import { TokulyClient, geo, identity, search } from "../src/index.ts";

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


test("generated modules expose the complete protobuf service surface", () => {
  type RuntimeService = { kind: string; methods: Array<{ methodKind: string }> };
  const services = Object.values(sdk).flatMap((domain) =>
    typeof domain === "object" && domain !== null ? Object.values(domain) : [],
  ).filter((value): value is RuntimeService =>
    typeof value === "object" && value !== null && "kind" in value && value.kind === "service"
  );
  const rpcCount = services.reduce((sum, service) => sum + service.methods.length, 0);

  const catalog = JSON.parse(readFileSync(new URL("../../catalog/rpcs.json", import.meta.url), "utf8")) as {
    serviceCount: number;
    methodCount: number;
    services: Array<{ methods: Array<{ kind: string }> }>;
  };
  const streamingServices = catalog.services.filter((service) =>
    service.methods.some((method) => method.kind !== "unary")
  ).length;

  assert.equal(services.length, catalog.serviceCount);
  assert.equal(rpcCount, catalog.methodCount);
  assert.equal(
    services.filter((service) => service.methods.some((method) => method.methodKind !== "unary")).length,
    streamingServices,
  );
});

test("typed auth client uses Connect binary protobuf by default", async () => {
  const { fetchImpl, requests } = mockFetch(() =>
    binaryResponse(identity.CheckHandleResponseSchema, { available: true, normalized: "alice" }),
  );
  const client = new TokulyClient({
    baseUrl: "https://api.example.test/",
    accessToken: "token-123",
    clientPlatform: "typescript-test",
    headers: { "x-app": "sdk-test" },
    fetch: fetchImpl,
  });

  const response = await client.auth.checkHandle(create(identity.CheckHandleRequestSchema, { handle: "Alice" }));

  assert.equal(response.available, true);
  assert.equal(response.normalized, "alice");
  const request = requests[0]!;
  assert.equal(request.method, "POST");
  assert.equal(new URL(request.url).pathname, "/tokuly.identity.v1.AuthService/CheckHandle");
  assert.equal(request.headers.get("content-type"), "application/proto");
  assert.equal(request.headers.get("connect-protocol-version"), "1");
  assert.equal(request.headers.get("authorization"), "Bearer token-123");
  assert.equal(request.headers.get("x-tokuly-client"), "typescript-test");
  assert.equal(request.headers.get("x-app"), "sdk-test");
  assert.equal(fromBinary(identity.CheckHandleRequestSchema, request.body).handle, "Alice");
});

test("service() returns typed clients for every generated service descriptor", async () => {
  const { fetchImpl, requests } = mockFetch(() =>
    binaryResponse(identity.GetAuthCapabilitiesResponseSchema, {
      capabilities: { passkeysAvailable: true },
    }),
  );
  const client = new TokulyClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  const auth = client.service(identity.AuthService);
  const result = await auth.getAuthCapabilities(create(identity.GetAuthCapabilitiesRequestSchema, {}));

  assert.equal(result.capabilities?.passkeysAvailable, true);
  assert.equal(typeof client.service(search.SearchService).search, "function");
  assert.equal(client.service(identity.AuthService), auth, "typed clients are cached per descriptor");
  assert.equal(new URL(requests[0]!.url).pathname, "/tokuly.identity.v1.AuthService/GetAuthCapabilities");
});

test("Connect JSON remains available as an explicit debugging transport", async () => {
  const { fetchImpl, requests } = mockFetch(() => jsonResponse({ available: true, normalized: "alice" }));
  const client = new TokulyClient({
    baseUrl: "https://api.example.test",
    fetch: fetchImpl,
    useBinaryFormat: false,
  });

  const response = await client.auth.checkHandle({ handle: "Alice" });

  assert.equal(response.available, true);
  assert.equal(requests[0]!.headers.get("content-type"), "application/json");
  assert.deepEqual(JSON.parse(new TextDecoder().decode(requests[0]!.body)), { handle: "Alice" });
});

test("Connect errors keep code, message and response metadata", async () => {
  const { fetchImpl } = mockFetch(() =>
    jsonResponse({ code: "already_exists", message: "handle taken" }, 409, {
      "x-tokuly-error": "HANDLE_TAKEN",
    }),
  );
  const client = new TokulyClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });

  await assert.rejects(client.auth.checkHandle({ handle: "alice" }), (error: unknown) => {
    assert.ok(error instanceof ConnectError);
    assert.equal(error.code, Code.AlreadyExists);
    assert.match(error.message, /handle taken/);
    assert.equal(error.metadata.get("x-tokuly-error"), "HANDLE_TAKEN");
    return true;
  });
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
  const stream = new Uint8Array(frame(first).length + frame(second).length + frame(endPayload, true).length);
  stream.set(frame(first), 0);
  stream.set(frame(second), frame(first).length);
  stream.set(frame(endPayload, true), frame(first).length + frame(second).length);

  const { fetchImpl, requests } = mockFetch(
    () => new Response(stream, { status: 200, headers: { "content-type": "application/connect+proto" } }),
  );
  const client = new TokulyClient({ baseUrl: "https://api.example.test", fetch: fetchImpl });
  const locations = client.service(geo.LocationService);

  const userIds: string[] = [];
  for await (const message of locations.watchFriendLocations({})) {
    if (message.update.case === "location") userIds.push(message.update.value.userId);
  }

  assert.deepEqual(userIds, ["user-1", "user-2"]);
  const request = requests[0]!;
  assert.equal(request.headers.get("content-type"), "application/connect+proto");
  assert.equal(request.body[0], 0);
  const requestLength = new DataView(request.body.buffer, request.body.byteOffset).getUint32(1, false);
  const requestPayload = request.body.subarray(5, 5 + requestLength);
  assert.deepEqual(fromBinary(geo.WatchFriendLocationsRequestSchema, requestPayload), create(geo.WatchFriendLocationsRequestSchema, {}));
});
