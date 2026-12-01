import { afterEach, describe, expect, it } from "bun:test";
import { createHash } from "node:crypto";
import {
  create,
  type DescMessage,
  fromBinary,
  type MessageInitShape,
  type MessageShape,
  toBinary,
} from "@bufbuild/protobuf";
import {
  CreateWebHandoffRequestSchema,
  CreateWebHandoffResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { HANDOFF_VERIFIER_HEADER } from "../config.ts";
import { getWebRuntimeSnapshotForTests, sha256HexPortable, webHandlers } from "../features/web.ts";
import { runForget } from "../lifecycle.ts";
import { bumpAuthGen, resetAuthGenForTests } from "../rpc.ts";
import { upsertAccountInVault, VAULT_SECRET_KEY } from "../vault.ts";

function createMemoryStore(initial: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    forget: (k) => {
      map.delete(k);
    },
    has: (k) => map.has(k),
    locked: () => false,
    unlock: async (k) => map.get(k) ?? null,
    protect: async () => {},
    unprotect: async () => {},
    keepKey: async () => {},
    key: async () => null,
  };
}

function makeAuthedStore(
  serverUrl: string,
  account = { accountId: "u_alice", handle: "alice", token: "tok_alice" },
): Store {
  const vault = upsertAccountInVault(
    { version: 1, currentServer: serverUrl, servers: {} },
    serverUrl,
    {
      accountId: account.accountId,
      handle: account.handle,
      displayName: account.handle,
      avatarUrl: "",
      token: account.token,
      refreshToken: "ref_1",
      sessionId: "sess_current",
      updatedAt: 1000,
    },
    true,
  );
  return createMemoryStore({ [VAULT_SECRET_KEY]: JSON.stringify(vault) });
}

function protoOk<S extends DescMessage>(schema: S, value: MessageInitShape<S>): Response {
  const bytes = toBinary(schema, create(schema, value));
  return new Response(bytes.slice(), {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}

function connectError(status: number, code: string, message: string, tokulyCode = ""): Response {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (tokulyCode) headers["x-tokuly-error"] = tokulyCode;
  return new Response(
    JSON.stringify({
      code,
      message,
      details: tokulyCode ? [{ debug: { code: tokulyCode } }] : [],
    }),
    { status, headers },
  );
}

async function decodeReq<S extends DescMessage>(req: Request, schema: S): Promise<MessageShape<S>> {
  return fromBinary(schema, new Uint8Array(await req.arrayBuffer()));
}

function assertNoBigIntOrUndefined(value: unknown, path = "root"): void {
  if (value === undefined) {
    throw new Error(`Unexpected undefined at ${path}`);
  }
  if (typeof value === "bigint") {
    throw new Error(`Unexpected bigint at ${path}`);
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      assertNoBigIntOrUndefined(item, `${path}[${idx}]`);
    });
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertNoBigIntOrUndefined(v, `${path}.${k}`);
    }
  }
}

const activeServers: Array<{ stop(closeAll?: boolean): void }> = [];

function startMockWebServer(handler: (req: Request, url: URL) => Promise<Response> | Response): {
  serverUrl: string;
  stop: () => void;
} {
  const srv = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: (req) => handler(req, new URL(req.url)),
  });
  activeServers.push(srv);
  return {
    serverUrl: `http://127.0.0.1:${srv.port}`,
    stop: () => srv.stop(true),
  };
}

afterEach(() => {
  while (activeServers.length > 0) {
    activeServers.pop()?.stop(true);
  }
  runForget();
  resetAuthGenForTests();
});

describe("webHandlers portable crypto & state loading", () => {
  it("computes RFC 6234 SHA-256 hex digest matching node:crypto", () => {
    for (const sample of ["", "abc", "hello tokuly", "a".repeat(128)]) {
      const expected = createHash("sha256").update(sample).digest("hex");
      expect(sha256HexPortable(sample)).toBe(expected);
    }
  });

  it("loads handoff state, native bridge status, presets, and minor restrictions", () => {
    const store = makeAuthedStore("https://tokuly.app");

    const adult = webHandlers.webLoadHandoffState([1, false, ""], store);
    assertNoBigIntOrUndefined(adult);
    expect(adult.serverUrl).toBe("https://tokuly.app");
    expect(adult.serverOrigin).toBe("https://tokuly.app");
    expect(adult.originValid).toBe(true);
    expect(adult.bridgePhase).toBe("phase-3-native");
    expect(adult.bridgeModulesLoaded).toBe(true);
    expect(adult.webDataModuleName).toBe("tokuly-web-data");
    expect(adult.presets.map((p) => p.key)).toEqual([
      "settings",
      "notifications",
      "studio",
      "wallet",
    ]);
    expect(adult.presets.find((p) => p.key === "wallet")?.disabled).toBe(false);

    const minor = webHandlers.webLoadHandoffState([1, true, ""], store);
    assertNoBigIntOrUndefined(minor);
    expect(minor.isMinor).toBe(true);
    expect(minor.presets.find((p) => p.key === "settings")?.disabled).toBe(false);
    expect(minor.presets.find((p) => p.key === "notifications")?.disabled).toBe(false);
    expect(minor.presets.find((p) => p.key === "studio")?.disabled).toBe(false);
    expect(minor.presets.find((p) => p.key === "wallet")?.disabled).toBe(true);
    expect(minor.presets.find((p) => p.key === "wallet")?.minorAllowed).toBe(false);
  });
});

describe("webValidateOrigin & same-origin enforcement", () => {
  it("accepts same-origin relative and absolute targets and rejects malicious URLs", () => {
    const store = makeAuthedStore("https://tokuly.app");

    expect(webHandlers.webValidateOrigin([1, "", "/settings", false], store)).toMatchObject({
      ok: true,
      normalizedUrl: "https://tokuly.app/settings",
      targetPath: "/settings",
      serverOrigin: "https://tokuly.app",
    });
    expect(
      webHandlers.webValidateOrigin([1, "", "https://tokuly.app/studio?tab=live", false], store),
    ).toMatchObject({
      ok: true,
      normalizedUrl: "https://tokuly.app/studio?tab=live",
      targetPath: "/studio?tab=live",
    });

    for (const bad of [
      "https://evil.example/steal",
      "http://tokuly.app/settings",
      "https://sub.tokuly.app/settings",
      "//evil.example/settings",
      "\\\\evil",
      "/\\evil",
      "https://tokuly.app\\evil",
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "http:evil.example",
      "https://user:pass@tokuly.app/settings",
      "/settings/../../admin",
      "/settings/%2e%2e/admin",
      "   ",
    ]) {
      const res = webHandlers.webValidateOrigin([1, "", bad, false], store);
      expect(res.ok).toBe(false);
    }

    const minorWallet = webHandlers.webValidateOrigin([1, "", "/wallet", true], store);
    expect(minorWallet.ok).toBe(false);
    expect(minorWallet.minorBlocked).toBe(true);
  });
});

describe("webPrepareHandoff & webClearWebData", () => {
  it("calls AuthService.CreateWebHandoff with PKCE verifierHash and prepares same-origin session", async () => {
    const received: Array<{ path: string; verifierHash: string; auth: string; client: string }> =
      [];
    const srv = startMockWebServer(async (req, url) => {
      if (url.pathname === "/tokuly.identity.v1.AuthService/CreateWebHandoff") {
        const body = await decodeReq(req, CreateWebHandoffRequestSchema);
        received.push({
          path: body.path,
          verifierHash: body.verifierHash,
          auth: req.headers.get("authorization") ?? "",
          client: req.headers.get("x-tokuly-client") ?? "",
        });
        return protoOk(CreateWebHandoffResponseSchema, {
          url: "/api/auth/handoff?code=one_time_code_abc",
          expiresAt: { seconds: 1800000060n, nanos: 0 },
        });
      }
      return connectError(404, "not_found", "Unknown endpoint");
    });

    const store = makeAuthedStore(srv.serverUrl);
    const nowMs = 1_800_000_000_000;
    const prepared = await webHandlers.webPrepareHandoff(
      [`${srv.serverUrl}/settings?section=privacy`, false, "", nowMs],
      store,
    );
    assertNoBigIntOrUndefined(prepared);
    expect(prepared.ok).toBe(true);
    expect(prepared.path).toBe("/settings?section=privacy");
    expect(prepared.targetUrl).toBe(`${srv.serverUrl}/settings?section=privacy`);
    expect(prepared.handoffUrl).toBe(`${srv.serverUrl}/api/auth/handoff?code=one_time_code_abc`);
    expect(prepared.serverOrigin).toBe(srv.serverUrl);
    expect(prepared.verifierHeaderName).toBe(HANDOFF_VERIFIER_HEADER);
    expect(prepared.mode).toBe("server_handoff");
    expect(prepared.expiresAtMs).toBe(1_800_000_060_000);

    expect(received).toHaveLength(1);
    expect(received[0]?.path).toBe("/settings?section=privacy");
    expect(received[0]?.verifierHash).toMatch(/^[0-9a-f]{64}$/);
    expect(received[0]?.auth).toBe("Bearer tok_alice");
    expect(received[0]?.client).toContain("tokuly-mobile-exact");

    const stateAfter = webHandlers.webLoadHandoffState([1, false, ""], store);
    assertNoBigIntOrUndefined(stateAfter);
    expect(stateAfter.hasPrepared).toBe(true);
    expect(stateAfter.prepared.handoffUrl).toBe(prepared.handoffUrl);
    expect(stateAfter.auditEntries[0]?.kind).toBe("handoff");

    const cleared = await webHandlers.webClearWebData([nowMs + 5000], store);
    assertNoBigIntOrUndefined(cleared);
    expect(cleared.ok).toBe(true);
    expect(cleared.clearCount).toBe(1);

    const stateCleared = webHandlers.webLoadHandoffState([1, false, ""], store);
    expect(stateCleared.hasPrepared).toBe(false);
    expect(stateCleared.clearCount).toBe(1);
    expect(stateCleared.auditEntries[0]?.kind).toBe("clear");
  });

  it("rejects cross-origin targets, minor wallet paths, and compromised server redirects", async () => {
    let rpcCount = 0;
    const srv = startMockWebServer(async (req, url) => {
      if (url.pathname === "/tokuly.identity.v1.AuthService/CreateWebHandoff") {
        rpcCount += 1;
        await decodeReq(req, CreateWebHandoffRequestSchema);
        return protoOk(CreateWebHandoffResponseSchema, {
          url: "https://evil.example/hijack?code=x",
        });
      }
      return connectError(404, "not_found", "Unknown endpoint");
    });

    const store = makeAuthedStore(srv.serverUrl);
    const nowMs = 1_800_000_000_000;

    for (const bad of [
      "https://evil.example/steal",
      "//evil.example/steal",
      "\\\\evil",
      "javascript:alert(1)",
      "data:text/html,hi",
    ]) {
      const res = await webHandlers.webPrepareHandoff([bad, false, "", nowMs], store);
      expect(res.ok).toBe(false);
      expect(res.error.length).toBeGreaterThan(0);
    }
    expect(rpcCount).toBe(0);

    const minorWallet = await webHandlers.webPrepareHandoff(
      ["/wallet/payouts", true, "", nowMs],
      store,
    );
    expect(minorWallet.ok).toBe(false);
    expect(minorWallet.error).toContain("18歳未満");
    expect(rpcCount).toBe(0);

    const hijacked = await webHandlers.webPrepareHandoff(["/settings", false, "", nowMs], store);
    expect(rpcCount).toBe(1);
    expect(hijacked.ok).toBe(false);
    expect(hijacked.error).toContain("同一オリジン");
  });

  it("handles RPC errors cleanly and falls back safely when mock server returns 404 unimplemented", async () => {
    let failMode: "none" | "rate_limit" | "404" = "rate_limit";
    const srv = startMockWebServer(async (_req, url) => {
      if (url.pathname === "/tokuly.identity.v1.AuthService/CreateWebHandoff") {
        if (failMode === "rate_limit") {
          return connectError(429, "resource_exhausted", "Too many requests", "RATE_LIMITED");
        }
        if (failMode === "404") {
          return connectError(404, "not_found", "Unknown endpoint");
        }
      }
      return connectError(404, "not_found", "Unknown endpoint");
    });

    const store = makeAuthedStore(srv.serverUrl);
    const nowMs = 1_800_000_000_000;

    const rateLimited = await webHandlers.webPrepareHandoff(["/studio", false, "", nowMs], store);
    expect(rateLimited.ok).toBe(false);
    expect(rateLimited.error).toContain("リクエストが多すぎます");

    failMode = "404";
    const fallback = await webHandlers.webPrepareHandoff(
      ["/studio", false, "", nowMs + 1000],
      store,
    );
    assertNoBigIntOrUndefined(fallback);
    expect(fallback.ok).toBe(true);
    expect(fallback.mode).toBe("same_origin_direct");
    expect(fallback.handoffUrl).toBe(`${srv.serverUrl}/studio`);

    const unauthed = createMemoryStore();
    const noAuth = await webHandlers.webPrepareHandoff(
      ["/settings", false, srv.serverUrl, nowMs],
      unauthed,
    );
    expect(noAuth.ok).toBe(false);
    expect(noAuth.error).toContain("ログイン");
  });

  it("discards handoff response if account authGen switches mid-flight", async () => {
    let release!: () => void;
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    const srv = startMockWebServer(async () => {
      await wait;
      return protoOk(CreateWebHandoffResponseSchema, {
        url: "/api/auth/handoff?code=stale_code",
      });
    });

    const store = makeAuthedStore(srv.serverUrl);
    const pending = webHandlers.webPrepareHandoff(
      ["/settings", false, "", 1_800_000_000_000],
      store,
    );
    bumpAuthGen();
    release();

    const res = await pending;
    expect(res.ok).toBe(false);
    expect(getWebRuntimeSnapshotForTests().hasPrepared).toBe(false);
  });
});

describe("webResolveDeepLink & runForget", () => {
  it("resolves tokuly:// schemes and same-origin https:// links into internal app routes", () => {
    const store = makeAuthedStore("https://tokuly.app");

    const cases: Array<[string, string]> = [
      ["tokuly://notes/n1", "/notes/n1"],
      ["tokuly:///notes/n2", "/notes/n2"],
      ["tokuly://u/alice", "/u/alice"],
      ["tokuly://u/@alice", "/u/alice"],
      ["https://tokuly.app/u/alice", "/u/alice"],
      ["https://tokuly.app/@bob", "/u/bob"],
      ["tokuly://chat/c1", "/chat/c1"],
      ["tokuly://places/p1", "/places/p1"],
      ["tokuly://stamps/s1", "/stamps/s1"],
      ["tokuly://quest/q1", "/quest/q1"],
      ["tokuly://video/v1", "/video/v1"],
      ["tokuly://watch/v2?t=90", "/video/v2?t=90"],
      ["tokuly://live/l1", "/live/l1"],
      ["tokuly://community/g1", "/community/g1"],
      ["tokuly://g/g2", "/community/g2"],
      ["tokuly://map", "/"],
      ["tokuly://open?u=tokuly%3A%2F%2Fnotes%2Fn99", "/notes/n99"],
      ["/open?u=https%3A%2F%2Ftokuly.app%2Fu%2Falice", "/u/alice"],
    ];

    for (const [input, expectedRoute] of cases) {
      const resolved = webHandlers.webResolveDeepLink([input, false, "", 0], store);
      assertNoBigIntOrUndefined(resolved);
      expect(resolved.ok).toBe(true);
      expect(resolved.routePath).toBe(expectedRoute);
    }

    const webOnly = webHandlers.webResolveDeepLink(
      ["https://tokuly.app/studio", false, "", 0],
      store,
    );
    expect(webOnly.ok).toBe(true);
    expect(webOnly.opensWebHandoff).toBe(true);
    expect(webOnly.routePath).toBe("/me/web");
    expect(webOnly.handoffPath).toBe("/studio");
  });

  it("rejects untrusted external origins, traversal, dangerous schemes, and minor wallet links", () => {
    const store = makeAuthedStore("https://tokuly.app");

    for (const bad of [
      "https://evil.example/notes/n1",
      "http://tokuly.app/u/alice",
      "https://evil.tokuly.app/u/alice",
      "//evil.example/notes/n1",
      "javascript:alert(1)",
      "data:text/html,hi",
      "tokuly://notes/../../admin",
      "tokuly://notes/n1\\evil",
      "https://user:pass@tokuly.app/u/alice",
      "tokuly://open?u=tokuly%3A%2F%2Fopen%3Fu%3Dtokuly%3A%2F%2Fnotes%2Fn1",
      "tokuly://unknown-area/foo",
      "",
    ]) {
      const res = webHandlers.webResolveDeepLink([bad, false, "", 1_800_000_000_000], store);
      assertNoBigIntOrUndefined(res);
      expect(res.ok).toBe(false);
      expect(res.routePath).toBe("");
    }

    const minorWallet = webHandlers.webResolveDeepLink(
      ["tokuly://wallet/payouts", true, "", 0],
      store,
    );
    expect(minorWallet.ok).toBe(false);
    expect(minorWallet.blockedByMinor).toBe(true);
  });

  it("resets in-memory web state cleanly on runForget()", async () => {
    const store = makeAuthedStore("https://tokuly.app");
    await webHandlers.webClearWebData([1_800_000_000_000], store);
    webHandlers.webResolveDeepLink(["tokuly://notes/n1", false, "", 1_800_000_001_000], store);
    expect(getWebRuntimeSnapshotForTests().clearCount).toBe(1);
    expect(getWebRuntimeSnapshotForTests().auditCount).toBe(2);

    runForget();
    expect(getWebRuntimeSnapshotForTests()).toEqual({
      accountKey: "",
      hasPrepared: false,
      preparedPath: "",
      preparedHandoffUrl: "",
      clearCount: 0,
      lastClearedAtMs: 0,
      auditCount: 0,
    });
  });
});
