import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { create, identity } from "@tokuly/api";
import { reloadAppAsync } from "expo";
import { api, resetApi } from "#/lib/api";
import { CHOSEN_SERVER_KEY, SERVER_URL } from "#/lib/config";
import { readSecure, writeJson } from "#/platform/secure-storage";
import type { Account } from "../account";
import { switchServer } from "../session";
import { useSessionStore } from "../store";
import { knownServers, parkedTokens, VAULT, vaultKeys } from "../vault";

/** A feature that sends for the account (its position, a push registration). */
const mockBeforeLeave = jest.fn<Promise<void> | void, [Account]>();
jest.mock("#/generated/seams/lifecycle", () => ({
  __esModule: true,
  default: [{ beforeLeave: (account: Account) => mockBeforeLeave(account) }],
}));

jest.mock("expo", () => ({
  ...jest.requireActual("expo"),
  reloadAppAsync: jest.fn(async () => {}),
}));

/** The server, at the edge: nothing to say for these. */
jest.mock("expo/fetch", () => ({
  fetch: async () =>
    new Response(new Uint8Array() as BodyInit, {
      status: 200,
      headers: { "content-type": "application/proto" },
    }),
}));

const ELSEWHERE = "https://elsewhere.example";

const answer = (user: string) =>
  create(identity.AuthResponseSchema, {
    accessToken: `access-${user}`,
    refreshToken: `rt-${user}`,
    accessTokenExpiresAt: timestampFromMs(Date.now() + 15 * 60_000),
    sessionId: `s-${user}`,
    me: { user: { id: user, handle: user } },
  });

beforeEach(async () => {
  mockBeforeLeave.mockReset();
  jest.mocked(reloadAppAsync).mockClear();
  await writeJson(VAULT.parked, {});
  resetApi();
});

describe("switching servers", () => {
  it("lets the account in use leave, parks it on this server and starts over on the other", async () => {
    await api().session.adopt(answer("main"));
    useSessionStore.setState({ state: api().session.state, generation: 0 });
    mockBeforeLeave.mockImplementation(async () => {
      // Its features stop sending while it is still the account in use.
      expect(await parkedTokens()).toEqual({});
    });

    await switchServer(ELSEWHERE);

    expect(mockBeforeLeave).toHaveBeenCalledWith(expect.objectContaining({ sessionId: "s-main" }));
    expect(await parkedTokens()).toEqual({ "s-main": "rt-main" });
    expect(await readSecure(VAULT.active)).toBeNull();
    // The other server's vault is untouched: its own accounts, none of this one's.
    expect(await readSecure(vaultKeys(ELSEWHERE).parked)).toBeNull();
    expect(await readSecure(CHOSEN_SERVER_KEY)).toBe(ELSEWHERE);
    expect(await knownServers()).toContain(ELSEWHERE);
    expect(reloadAppAsync).toHaveBeenCalledTimes(1);
  });

  it("moves at once when nobody is signed in", async () => {
    useSessionStore.setState({ state: { status: "signedOut" }, generation: 0 });

    await switchServer(ELSEWHERE);

    expect(mockBeforeLeave).not.toHaveBeenCalled();
    expect(await readSecure(CHOSEN_SERVER_KEY)).toBe(ELSEWHERE);
    expect(reloadAppAsync).toHaveBeenCalledTimes(1);
  });

  it("files each server's accounts under its own keys", () => {
    expect(VAULT).toEqual(vaultKeys(SERVER_URL));
    expect(vaultKeys("https://tokuly.example:8443").active).toMatch(
      /^tokuly\.session\.active\.[A-Za-z0-9_-]+$/,
    );
    expect(vaultKeys("https://a.example").parked).not.toBe(vaultKeys("https://b.example").parked);
  });
});
