import { fromBinary, toBinary } from "@bufbuild/protobuf";
import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { waitFor } from "@testing-library/react-native";
import { create, identity } from "@tokuly/api";
import { CHOSEN_SERVER_KEY, SERVER_URL } from "#/lib/config";
import { readSecure, writeSecure } from "#/platform/secure-storage";
import { startSession } from "../session";
import { useSessionStore } from "../store";
import { knownServers, rememberServer, VAULT, vaultKeys } from "../vault";

/** The server a test build talks to, and so the one an old shared vault belonged to. */
const BUILD_ORIGIN = "http://localhost:3000";

// Of the features' hooks (`#/seams/lifecycle`), the one a session that left meets (its push
// registrations go), and what live keeps for the device's accounts (an unanswered gift).
jest.mock("#/generated/seams/lifecycle", () => {
  const push = jest.requireActual("#/features/notifications/lifecycle").default;
  const live = jest.requireActual("#/features/live/lifecycle").default;
  return {
    __esModule: true,
    default: [{ beforeEnd: push.beforeEnd }, { secureKeys: live.secureKeys }],
  };
});

/** The app's own storage, at the edge: empty, as after a reinstall (the keychain outlived it). */
const files = new Set<string>();
jest.mock("expo-file-system", () => ({
  Paths: { document: "documents" },
  File: class {
    private readonly path: string;
    constructor(directory: string, name: string) {
      this.path = `${directory}/${name}`;
    }
    get exists() {
      return mockFiles().has(this.path);
    }
    create() {
      mockFiles().add(this.path);
    }
  },
}));
const mockFiles = () => files;

/** The server, at the edge: the previous install's sessions are still alive on it. */
const calls: string[] = [];
async function mockServer(input: string, init: { body: Uint8Array; headers?: HeadersInit }) {
  const method = new URL(input).pathname.split("/").pop() ?? "";
  const bearer = new Headers(init.headers).get("authorization")?.replace("Bearer access-", "");
  if (method === "RefreshToken") {
    const { refreshToken } = fromBinary(identity.RefreshTokenRequestSchema, init.body);
    calls.push(`refresh ${refreshToken}`);
    const user = refreshToken.replace(/^rt-/, "");
    const answer = create(identity.AuthResponseSchema, {
      accessToken: `access-${user}`,
      refreshToken: `${refreshToken}-2`,
      accessTokenExpiresAt: timestampFromMs(Date.now() + 15 * 60_000),
      sessionId: `s-${user}`,
      me: { user: { id: user, handle: user } },
    });
    return new Response(toBinary(identity.AuthResponseSchema, answer) as BodyInit, {
      status: 200,
      headers: { "content-type": "application/proto" },
    });
  }
  calls.push(`${method} as ${bearer}`);
  return new Response(new Uint8Array() as BodyInit, {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}
jest.mock("expo/fetch", () => ({
  fetch: (input: string, init: { body: Uint8Array; headers?: HeadersInit }) =>
    mockServer(input, init),
}));

describe("a reinstall", () => {
  it("signs the previous install's accounts out on the server before forgetting them", async () => {
    await rememberServer(SERVER_URL);
    await writeSecure(VAULT.active, "rt-before");
    await writeSecure(VAULT.parked, JSON.stringify({ "s-other": "rt-other" }));
    // An account on another server the previous install was on.
    const elsewhere = vaultKeys("https://elsewhere.example");
    await rememberServer("https://elsewhere.example");
    await writeSecure(elsewhere.parked, JSON.stringify({ "s-far": "rt-far" }));
    await writeSecure(
      "tokuly.live.gifts",
      JSON.stringify({ before: { streamId: "s1", key: "gift-k", coins: "100", message: "" } }),
    );

    await startSession();
    expect(useSessionStore.getState().state.status).toBe("signedOut");
    expect(await readSecure(VAULT.active)).toBeNull();
    expect(await readSecure(VAULT.parked)).toBeNull();
    expect(await readSecure(elsewhere.parked)).toBeNull();
    // That server's account is ended the next time the app is on it.
    expect(JSON.parse((await readSecure(elsewhere.departed)) ?? "{}")).toEqual({
      "s-far": { token: "rt-far", allSessions: false },
    });
    // A gift the previous install left unanswered is not the new install's to repeat.
    expect(await readSecure("tokuly.live.gifts")).toBeNull();

    // Best effort, in the background: each session's push registrations go, then the session.
    await waitFor(() =>
      expect(calls).toEqual([
        "refresh rt-before",
        "UnregisterDevice as before",
        "SignOut as before",
        "refresh rt-other",
        "UnregisterDevice as other",
        "SignOut as other",
      ]),
    );
    await waitFor(async () => expect(await readSecure(VAULT.departed)).toBe("{}"));
  });

  it("ends what a build from before vaults were per server left, on that build's server", async () => {
    // A fresh reinstall again: no marker, no servers known, only the old shared vault.
    files.clear();
    calls.length = 0;
    for (const key of [VAULT.active, VAULT.parked, VAULT.departed, CHOSEN_SERVER_KEY])
      await writeSecure(key, null);
    await writeSecure("tokuly.servers", null);
    await writeSecure("tokuly.session.active", "rt-old");
    await writeSecure("tokuly.session.parked", JSON.stringify({ "s-old2": "rt-old2" }));

    await startSession();

    // Nothing is left behind unended: the old keys are gone, and so are the build server's.
    expect(useSessionStore.getState().state.status).toBe("signedOut");
    expect(await readSecure("tokuly.session.active")).toBeNull();
    expect(await readSecure("tokuly.session.parked")).toBeNull();
    expect(await readSecure(VAULT.active)).toBeNull();
    expect(await knownServers()).toEqual([BUILD_ORIGIN]);
    // This test build talks to that same server, so they are ended at once.
    await waitFor(() =>
      expect(calls).toEqual([
        "refresh rt-old",
        "UnregisterDevice as old",
        "SignOut as old",
        "refresh rt-old2",
        "UnregisterDevice as old2",
        "SignOut as old2",
      ]),
    );
    await waitFor(async () => expect(await readSecure(VAULT.departed)).toBe("{}"));
  });
});
