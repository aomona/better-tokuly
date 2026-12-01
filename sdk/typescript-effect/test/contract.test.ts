/**
 * Runs the language-neutral contract vectors in `sdk/contract/cases.json`
 * against this package's Effect client through a local Connect mock server.
 *
 * The server is built with `@connectrpc/connect-node` over this package's
 * own protobuf-es generated descriptors (same approach as
 * `sdk/contract/mock-server.mjs`, which is hard-wired to the reference
 * TypeScript SDK import). No real Tokuly credentials or network are needed.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { equals, fromJson, toJson, type DescMessage, type DescMethod, type DescService, type JsonValue, type Message } from "@bufbuild/protobuf";
import { StringValueSchema, timestampFromMs } from "@bufbuild/protobuf/wkt";
import { Code, ConnectError, type ConnectRouter } from "@connectrpc/connect";
import { connectNodeAdapter } from "@connectrpc/connect-node";
import { Effect, Stream } from "effect";
import * as sdk from "../src/index.ts";
import { TokulyEffectClient } from "../src/index.ts";

type ContractDocument = {
  cases: Array<{
    id: string;
    request: { service: string; method: string; path: string; body?: unknown };
    response: {
      status: number;
      headers?: Record<string, string>;
      body?: Record<string, unknown>;
      bodyText?: string;
      stream?: { messages?: unknown[]; end?: { error?: { code: string; message: string } } };
    };
    expect: {
      kind: string;
      requiredRequestHeaders?: Record<string, string>;
      status?: number;
      code?: string;
      message?: string;
      reason?: string;
      rawBody?: string;
      messageCount?: number;
    };
  }>;
};

type ServiceDescriptor = DescService;

type MethodDescriptor = DescMethod;

function serviceDescriptors(): Map<string, ServiceDescriptor> {
  const services = new Map<string, ServiceDescriptor>();
  for (const domain of Object.values(sdk)) {
    if (typeof domain !== "object" || domain === null) continue;
    for (const value of Object.values(domain)) {
      if (typeof value === "object" && value !== null && (value as { kind?: unknown }).kind === "service") {
        const descriptor = value as unknown as ServiceDescriptor;
        services.set(descriptor.typeName, descriptor);
      }
    }
  }
  return services;
}

function findMethod(services: Map<string, ServiceDescriptor>, service: string, method: string): MethodDescriptor {
  const descriptor = services.get(service);
  if (!descriptor) throw new Error(`unknown service ${service}`);
  const candidate = Object.values(descriptor.method).find((item) => item.name === method);
  if (!candidate) throw new Error(`unknown method ${service}/${method}`);
  return candidate;
}

function connectCode(name: string): Code {
  for (const [key, value] of Object.entries(Code)) {
    if (typeof value !== "number") continue;
    const snake = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`).replace(/^_/, "");
    if (snake === name) return value;
  }
  throw new Error(`unknown Connect error code ${name}`);
}

function contractError(body: Record<string, unknown>, headers: Record<string, string>): ConnectError {
  const details = ((body["details"] as Array<{ type: string; value: string }>) ?? []).map((detail) => {
    if (detail.type !== "google.protobuf.StringValue") {
      throw new Error(`unsupported contract detail type ${detail.type}`);
    }
    return { desc: StringValueSchema, value: { value: detail.value } };
  });
  return new ConnectError(String(body["message"] ?? ""), connectCode(String(body["code"] ?? "unknown")), headers, details);
}

async function readBody(request: http.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function startServer(document: ContractDocument): Promise<{
  url: string;
  requests: () => Promise<Array<Record<string, unknown>>>;
  close: () => Promise<void>;
}> {
  const requests: Array<Record<string, unknown>> = [];
  const services = serviceDescriptors();
  const methods = new Map<string, { desc: MethodDescriptor; cases: ContractDocument["cases"] }>();

  for (const item of document.cases) {
    const key = `${item.request.service}/${item.request.method}`;
    const entry = methods.get(key) ?? { desc: findMethod(services, item.request.service, item.request.method), cases: [] };
    entry.cases.push(item);
    methods.set(key, entry);
  }

  const selectCase = (entry: { desc: MethodDescriptor; cases: ContractDocument["cases"] }, request: unknown) =>
    entry.cases.find((item) =>
      equals(entry.desc.input, request as Message, fromJson(entry.desc.input, (item.request.body ?? {}) as JsonValue)),
    );

  const adapter = connectNodeAdapter({
    routes(router: ConnectRouter) {
      for (const entry of methods.values()) {
        if (entry.desc.methodKind === "unary") {
          router.rpc(entry.desc, ((request: unknown, context: unknown) => {
            const ctx = context as { requestMethod: string; url: string; requestHeader: Headers };
            requests.push({
              method: ctx.requestMethod,
              path: new URL(ctx.url, "http://contract.invalid").pathname,
              headers: Object.fromEntries(ctx.requestHeader.entries()),
              body: toJson(entry.desc.input, request as Message),
            });
            const found = selectCase(entry, request);
            if (!found) {
              throw new ConnectError(`no contract case for ${entry.desc.parent.typeName}/${entry.desc.name}`, Code.NotFound);
            }
            if ((found.response.body as Record<string, unknown> | undefined)?.["code"]) {
              throw contractError(found.response.body as Record<string, unknown>, found.response.headers ?? {});
            }
            return fromJson(entry.desc.output, (found.response.body ?? {}) as JsonValue);
          }) as never);
        } else {
          router.rpc(entry.desc, ((request: unknown, context: unknown) => {
            const ctx = context as { requestMethod: string; url: string; requestHeader: Headers };
            requests.push({
              method: ctx.requestMethod,
              path: new URL(ctx.url, "http://contract.invalid").pathname,
              headers: Object.fromEntries(ctx.requestHeader.entries()),
              body: toJson(entry.desc.input, request as Message),
              streaming: true,
            });
            const found = selectCase(entry, request);
            if (!found) {
              throw new ConnectError(`no contract case for ${entry.desc.parent.typeName}/${entry.desc.name}`, Code.NotFound);
            }
            const stream = found.response.stream;
            if (!stream) throw new ConnectError("contract case is not streaming", Code.Internal);
            return (async function* () {
              for (const message of stream.messages ?? []) {
                yield fromJson(entry.desc.output, message as JsonValue);
              }
              if (stream.end?.error) {
                throw contractError(
                  { code: stream.end.error.code, message: stream.end.error.message },
                  found.response.headers ?? {},
                );
              }
            })();
          }) as never);
        }
      }
    },
  });

  const nonJsonCases = document.cases.filter((item) => Object.hasOwn(item.response, "bodyText"));
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://contract.invalid");
    if (url.pathname === "/__contract/requests" && request.method === "GET") {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ requests }));
      return;
    }
    const nonJson = nonJsonCases.find((item) => item.request.path === url.pathname);
    if (nonJson) {
      const rawBody = await readBody(request);
      requests.push({
        method: request.method,
        path: url.pathname,
        headers: request.headers,
        body: rawBody ? JSON.parse(rawBody) : {},
        rawBody,
        nonCompliantResponse: true,
      });
      response.writeHead(nonJson.response.status, nonJson.response.headers ?? {});
      response.end(nonJson.response.bodyText);
      return;
    }
    adapter(request, response);
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (typeof address !== "object" || address === null) throw new Error("mock server did not bind");
  return {
    url: `http://127.0.0.1:${address.port}`,
    requests: async () => {
      const res = await fetch(`${`http://127.0.0.1:${address.port}`}/__contract/requests`);
      return ((await res.json()) as { requests: Array<Record<string, unknown>> }).requests;
    },
    close: () => new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

const document = JSON.parse(
  await readFile(new URL("../../contract/cases.json", import.meta.url), "utf8"),
) as ContractDocument;

const { url, requests, close } = await startServer(document);
test.after(async () => {
  await close();
});

function clientForCase() {
  return new TokulyEffectClient({
    baseUrl: url,
    accessToken: "contract-token",
    clientPlatform: "sdk-effect-contract",
    useBinaryFormat: false,
  });
}

function recordedFor(path: string, entries: Array<Record<string, unknown>>): Record<string, unknown> {
  const entry = entries.find((item) => item["path"] === path);
  assert.ok(entry, `mock server recorded a request for ${path}`);
  return entry;
}

function assertRequiredHeaders(entry: Record<string, unknown>, required: Record<string, string>): void {
  const headers = entry["headers"] as Record<string, string>;
  const lowered = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]));
  for (const [name, value] of Object.entries(required)) {
    assert.equal(lowered[name.toLowerCase()], value, `request header ${name}`);
  }
}

test("contract: empty unary request with bearer token and protoJSON response", async () => {
  const item = document.cases.find((candidate) => candidate.id === "auth-capabilities-success")!;
  const client = clientForCase();
  const output = findMethod(serviceDescriptors(), item.request.service, item.request.method).output;
  const result = await Effect.runPromise(
    client.service(sdk.identity.AuthService).getAuthCapabilities({}),
  );
  assert.deepEqual(toJson(output, result), item.response.body);
  const entries = await requests();
  const entry = recordedFor(item.request.path, entries);
  assert.equal(entry["method"], "POST");
  assertRequiredHeaders(entry, item.expect.requiredRequestHeaders!);
});

test("contract: nested message, enums and booleans use lowerCamelCase", async () => {
  const item = document.cases.find((candidate) => candidate.id === "sign-in-nested-scalars")!;
  const client = clientForCase();
  const result = await Effect.runPromise(
    client.service(sdk.identity.AuthService).signIn({
      identifier: "alice",
      password: "secret",
      client: {
        platform: sdk.common.Platform.ANDROID,
        deviceName: "Pixel 10",
        appVersion: "1.0.0",
        deviceId: "device-1",
        locale: "ja-JP",
        timeZone: "Asia/Tokyo",
      },
      addAccount: false,
    }),
  );
  assert.equal(result.accessToken, "access-token");
  const entries = await requests();
  const entry = recordedFor(item.request.path, entries);
  // protoJSON omits default-valued scalars (e.g. `addAccount: false`), so
  // compare against the canonical schema-driven form, not the raw literal.
  const input = findMethod(serviceDescriptors(), item.request.service, item.request.method).input;
  const canonical = toJson(input, fromJson(input, item.request.body as JsonValue));
  assert.deepEqual(entry["body"], canonical);
});

test("contract: well-known types, repeated fields and enums in one request", async () => {
  const item = document.cases.find((candidate) => candidate.id === "update-space-well-known-types")!;
  const client = clientForCase();
  await Effect.runPromise(
    client.service(sdk.spaces.SpaceService).updateSpace({
      spaceId: "space-1",
      title: "勉強会",
      tags: ["study", "friends"],
      setTags: true,
      audience: sdk.spaces.SpaceAudience.FRIENDS,
      scheduledAt: timestampFromMs(Date.parse("2026-12-01T10:00:00Z")),
    }),
  );
  const entries = await requests();
  const entry = recordedFor(item.request.path, entries);
  assert.deepEqual(entry["body"], item.request.body);
});

test("contract: int64 stays a protoJSON string", async () => {
  const item = document.cases.find((candidate) => candidate.id === "follow-prefs-int64")!;
  const client = clientForCase();
  await Effect.runPromise(
    client.service(sdk.social.FollowService).updateFollowPrefs({
      userId: "user-1",
      muted: true,
      muteSeconds: 3600n,
      notifyLevel: sdk.social.FollowNotifyLevel.ALL,
    }),
  );
  const entries = await requests();
  assert.deepEqual(recordedFor(item.request.path, entries)["body"], item.request.body);
});

test("contract: bytes stay base64 protoJSON", async () => {
  const item = document.cases.find((candidate) => candidate.id === "cut-out-subject-bytes")!;
  const client = clientForCase();
  await Effect.runPromise(
    client.service(sdk.stamp.StampLibraryService).cutOutSubject({ image: new Uint8Array([1, 2, 3]) }),
  );
  const entries = await requests();
  assert.deepEqual(recordedFor(item.request.path, entries)["body"], item.request.body);
});

test("contract: oneof serializes exactly one member", async () => {
  const item = document.cases.find((candidate) => candidate.id === "block-sender-oneof")!;
  const client = clientForCase();
  await Effect.runPromise(
    client.service(sdk.ask.QuestionBoxService).blockSender({ target: { case: "questionId", value: "question-1" } }),
  );
  const entries = await requests();
  assert.deepEqual(recordedFor(item.request.path, entries)["body"], item.request.body);
});

test("contract: Connect error keeps code, message, details and reason", async () => {
  const item = document.cases.find((candidate) => candidate.id === "connect-error")!;
  const client = clientForCase();
  const caught = await Effect.runPromise(
    Effect.flip(client.service(sdk.identity.AuthService).checkHandle({ handle: "rate-limited" })),
  );
  assert.ok(caught instanceof ConnectError);
  assert.equal(caught.code, connectCode(item.expect.code!));
  assert.match(caught.message, new RegExp(item.expect.message!));
  assert.equal(caught.metadata.get("x-tokuly-error"), item.expect.reason);
  assert.equal(caught.details.length, 1);
  assert.ok(JSON.stringify(caught.details).includes(item.expect.reason!));
  const entries = await requests();
  assert.equal(recordedFor(item.request.path, entries)["path"], item.request.path);
});

test("contract: non-JSON gateway error keeps status and raw body", async () => {
  const item = document.cases.find((candidate) => candidate.id === "non-json-error")!;
  const client = clientForCase();
  const caught = await Effect.runPromise(
    Effect.flip(client.service(sdk.identity.AuthService).verifyEmail({ token: "gateway-error" })),
  );
  assert.ok(caught instanceof ConnectError);
  assert.match(caught.message, new RegExp(item.expect.rawBody!));
});

test("contract: server-streaming success yields each message", async () => {
  const item = document.cases.find((candidate) => candidate.id === "watch-friend-locations-stream")!;
  const client = clientForCase();
  const collected = await Effect.runPromise(
    Stream.runCollect(client.service(sdk.geo.LocationService).watchFriendLocations({})),
  );
  assert.equal(collected.length, item.expect.messageCount);
  assert.deepEqual(
    Array.from(collected).map((message) =>
      message.update.case === "location" ? message.update.value.userId : undefined,
    ),
    ["user-1", "user-2"],
  );
  const entries = await requests();
  const entry = recordedFor(item.request.path, entries);
  assertRequiredHeaders(entry, item.expect.requiredRequestHeaders!);
});

test("contract: server-streaming end frame can carry a structured error", async () => {
  const item = document.cases.find((candidate) => candidate.id === "watch-friend-locations-stream-error")!;
  const client = clientForCase();
  const caught = await Effect.runPromise(
    Effect.flip(
      Stream.runCollect(client.service(sdk.geo.LocationService).watchLiveShare({ token: "expired-token" })),
    ),
  );
  assert.ok(caught instanceof ConnectError);
  assert.equal(caught.code, connectCode(item.expect.code!));
  assert.match(caught.message, new RegExp(item.expect.message!));
});
