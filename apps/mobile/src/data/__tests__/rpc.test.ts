import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import {
  AuthResponseSchema,
  AuthService,
  GetAuthCapabilitiesResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import { CLIENT_HEADER, CLIENT_VALUE } from "../config.ts";
import { decodeConnectError, RpcError } from "../errors.ts";
import { bumpAuthGen, callUnary, getAuthGen, probeServer, resetAuthGenForTests } from "../rpc.ts";

describe("rpc", () => {
  beforeEach(() => {
    resetAuthGenForTests();
  });

  it("decodes Connect JSON errors with x-tokuly-error header", () => {
    const headers = new Headers({
      "x-tokuly-error": "INVALID_CREDENTIALS",
    });
    const err = decodeConnectError(
      401,
      headers,
      JSON.stringify({ code: "unauthenticated", message: "bad password" }),
    );
    expect(err).toBeInstanceOf(RpcError);
    expect(err.code).toBe("unauthenticated");
    expect(err.tokulyCode).toBe("INVALID_CREDENTIALS");
    expect(err.message).toBe("bad password");
    expect(err.status).toBe(401);
  });

  it("sends Connect binary protobuf headers and drops stale authGen responses", async () => {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get(CLIENT_HEADER)).toBe(CLIENT_VALUE);
        expect(req.headers.get("content-type")).toBe("application/proto");
        expect(req.headers.get("connect-protocol-version")).toBe("1");

        if (url.pathname === "/tokuly.identity.v1.AuthService/GetAuthCapabilities") {
          const bytes = toBinary(
            GetAuthCapabilitiesResponseSchema,
            create(GetAuthCapabilitiesResponseSchema, {
              capabilities: { passkeysAvailable: true },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.AuthService/SignIn") {
          // Wait briefly so caller can bump authGen while in flight.
          await new Promise((r) => setTimeout(r, 25));
          const bytes = toBinary(
            AuthResponseSchema,
            create(AuthResponseSchema, {
              accessToken: "late_tok",
              refreshToken: "late_ref",
              mfaRequired: false,
              sessionId: "late_sess",
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        return new Response("not found", { status: 404 });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const probed = await probeServer(origin);
      expect(probed.ok).toBe(true);
      expect(probed.passkeysAvailable).toBe(true);

      const cap = await callUnary({
        serverUrl: origin,
        method: AuthService.method.getAuthCapabilities,
        input: {},
        token: "tok_check",
      });
      expect(cap.capabilities?.passkeysAvailable).toBe(true);

      // Generation fence test: bump authGen mid-flight.
      const gen = getAuthGen();
      const pending = callUnary({
        serverUrl: origin,
        method: AuthService.method.signIn,
        input: {
          identifier: "alice",
          password: "pw",
          totpCode: "",
          addAccount: false,
        },
        expectedGen: gen,
      });
      bumpAuthGen();
      await expect(pending).rejects.toThrow("セッションが切り替わりました。");

      // Verify raw decode matches protobuf schema cleanly.
      const sample = toBinary(
        AuthResponseSchema,
        create(AuthResponseSchema, { sessionId: "s1", mfaRequired: false }),
      );
      expect(fromBinary(AuthResponseSchema, sample).sessionId).toBe("s1");
    } finally {
      server.stop(true);
    }
  });
});
