import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { create, identity } from "@tokuly/api";
import { reloadAppAsync } from "expo";
import * as SecureStore from "expo-secure-store";
import { api, resetApi } from "#/lib/api";
import { CHOSEN_SERVER_KEY, SERVER_URL } from "#/lib/config";
import { readSecure, writeJson, writeSecure } from "#/platform/secure-storage";
import type { Account } from "../account";
import { switchServer } from "../session";
import { useSessionStore } from "../store";
import { activeTokenStore, knownServers, parkedTokens, VAULT, vaultKeys } from "../vault";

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
  await writeSecure(CHOSEN_SERVER_KEY, null);
  await writeJson("tokuly.servers", []);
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

/** The phone's secure storage refuses the first write of `key` from now on (full, locked, a Keystore error). */
function failWriteOf(key: string): void {
  const write = jest.mocked(SecureStore.setItemAsync);
  const real = write.getMockImplementation();
  let failed = false;
  write.mockImplementation(async (written, value, options) => {
    if (written === key && !failed) {
      failed = true;
      throw new Error("storage is full");
    }
    return real?.(written, value, options);
  });
}

describe("a switch the phone's storage cuts short", () => {
  const signedIn = async () => {
    await api().session.adopt(answer("main"));
    useSessionStore.setState({ state: api().session.state, generation: 0 });
  };
  const real = jest.mocked(SecureStore.setItemAsync).getMockImplementation();
  afterEach(() => {
    if (real) jest.mocked(SecureStore.setItemAsync).mockImplementation(real);
  });

  /** After the account was parked: signed out on this server, the account ready to continue as. */
  async function expectSignedOutHere() {
    expect(useSessionStore.getState().state.status).toBe("signedOut");
    expect(api().session.state.status).toBe("signedOut");
    expect(await activeTokenStore.get()).toBeNull();
    expect(await parkedTokens()).toEqual({ "s-main": "rt-main" });
    expect(await readSecure(CHOSEN_SERVER_KEY)).toBeNull();
    expect(reloadAppAsync).not.toHaveBeenCalled();
  }

  it("leaves the app signed out here when the chosen server cannot be written", async () => {
    await signedIn();
    failWriteOf(CHOSEN_SERVER_KEY);

    await expect(switchServer(ELSEWHERE)).rejects.toThrow("storage is full");

    await expectSignedOutHere();
  });

  it("leaves the app signed out here when the list of servers cannot be written", async () => {
    await signedIn();
    failWriteOf("tokuly.servers");

    await expect(switchServer(ELSEWHERE)).rejects.toThrow("storage is full");

    await expectSignedOutHere();
  });

  it("keeps the server it was on saved when the restart is refused", async () => {
    await signedIn();
    await writeSecure(CHOSEN_SERVER_KEY, "https://a.example");
    jest.mocked(reloadAppAsync).mockRejectedValueOnce(new Error("reload refused"));

    await expect(switchServer(ELSEWHERE)).rejects.toThrow("reload refused");

    // What is on screen (this server, signed out) is what the next start opens.
    expect(await readSecure(CHOSEN_SERVER_KEY)).toBe("https://a.example");
    expect(useSessionStore.getState().state.status).toBe("signedOut");
    expect(await activeTokenStore.get()).toBeNull();
    expect(await parkedTokens()).toEqual({ "s-main": "rt-main" });
  });

  it("keeps no server saved when none was, and the restart is refused", async () => {
    await signedIn();
    jest.mocked(reloadAppAsync).mockRejectedValueOnce(new Error("reload refused"));

    await expect(switchServer(ELSEWHERE)).rejects.toThrow("reload refused");

    expect(await readSecure(CHOSEN_SERVER_KEY)).toBeNull();
    expect(useSessionStore.getState().state.status).toBe("signedOut");
  });

  it("changes nothing when nobody was signed in", async () => {
    useSessionStore.setState({ state: { status: "signedOut" }, generation: 0 });
    failWriteOf(CHOSEN_SERVER_KEY);

    await expect(switchServer(ELSEWHERE)).rejects.toThrow("storage is full");

    expect(useSessionStore.getState().state.status).toBe("signedOut");
    expect(await readSecure(CHOSEN_SERVER_KEY)).toBeNull();
  });
});
