import { create, toBinary } from "@bufbuild/protobuf";
import { describe, expect, it } from "vitest";
import { GetAuthCapabilitiesResponseSchema } from "./gen/tokuly/identity/v1/identity_pb.js";
import { checkServer } from "./server-check.js";

const answer = (body: BodyInit, contentType: string, status = 200) =>
  (async () =>
    new Response(body, { status, headers: { "content-type": contentType } })) as typeof fetch;

describe("checkServer", () => {
  it("is ok when the server answers the sign-in screen's call", async () => {
    const body = toBinary(
      GetAuthCapabilitiesResponseSchema,
      create(GetAuthCapabilitiesResponseSchema),
    );
    const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe(
        "https://tokuly.example/api/tokuly.identity.v1.AuthService/GetAuthCapabilities",
      );
      expect(init?.credentials).toBe("omit");
      return answer(body, "application/proto")(input, init);
    }) as typeof globalThis.fetch;
    await expect(checkServer("https://tokuly.example", { fetch })).resolves.toBe("ok");
  });

  it("tells a server that is not Tokuly from one that cannot be reached", async () => {
    await expect(
      checkServer("https://example.com", { fetch: answer("<html></html>", "text/html") }),
    ).resolves.toBe("notTokuly");
    await expect(
      checkServer("https://example.com", { fetch: answer("", "text/html", 404) }),
    ).resolves.toBe("notTokuly");
    const offline = (async () => {
      throw new TypeError("Network request failed");
    }) as typeof fetch;
    await expect(checkServer("https://nowhere.example", { fetch: offline })).resolves.toBe(
      "unreachable",
    );
  });
});
