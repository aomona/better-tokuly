import { fromBinary, toBinary } from "@bufbuild/protobuf";
import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { create, identity, notify } from "@tokuly/api";
import { listOf } from "@tokuly/core/stored";
import * as v from "valibot";
import { settleDeparted, signOut, switchAccount } from "#/features/session/session";
import { useSessionStore } from "#/features/session/store";
import { parkedTokens, VAULT } from "#/features/session/vault";
import { api, resetApi } from "#/lib/api";
import { readJson } from "#/platform/secure-storage";
import { pushChoiceKey, UNREGISTER_OWED_KEY, usePush, usePushRegistration } from "../push";

/**
 * The server at the edge: every call is written down with the account it
 * was made as (its bearer token), so the tests can say whose session a
 * registration went to.
 */
const calls: string[] = [];
let unregisterFails = false;
let voipAvailable = false;
/** While set, GetPushConfig waits for it: a slow network at start-up. */
let configGate: Promise<void> | null = null;
/** While set, RegisterDevice answers only once it resolves: a registration in flight. */
let registerGate: Promise<void> | null = null;
/** The parked sessions cannot be resumed (the network is down for them). */
let refreshFails = false;
let switchAnswer: identity.AuthResponse;
/** No request reaches the server. */
let offline = false;
/** Sessions the server signed out: their refresh tokens are refused. */
const signedOutThere = new Set<string>();

const ok = (body: Uint8Array = new Uint8Array()) =>
  new Response(body as BodyInit, { status: 200, headers: { "content-type": "application/proto" } });

async function mockServer(input: string, init: { body: Uint8Array; headers?: HeadersInit }) {
  const method = new URL(input).pathname.split("/").pop() ?? "";
  const bearer = new Headers(init.headers).get("authorization")?.replace("Bearer access-", "");
  if (offline) throw new TypeError("Network request failed");
  switch (method) {
    case "GetPushConfig":
      if (configGate) await configGate;
      return ok(
        toBinary(
          notify.GetPushConfigResponseSchema,
          create(notify.GetPushConfigResponseSchema, {
            channels: [
              notify.PushChannelKind.APNS,
              ...(voipAvailable ? [notify.PushChannelKind.APNS_VOIP] : []),
              notify.PushChannelKind.FCM,
            ],
          }),
        ),
      );
    case "RegisterDevice": {
      const request = fromBinary(notify.RegisterDeviceRequestSchema, init.body);
      calls.push(`register as ${bearer}: ${request.token.case}`);
      if (registerGate) {
        await registerGate;
        calls.push(`registered as ${bearer}`);
      }
      return ok();
    }
    case "UnregisterDevice":
      calls.push(`unregister as ${bearer}`);
      if (unregisterFails)
        return new Response(JSON.stringify({ code: "unavailable", message: "down" }), {
          status: 503,
          headers: { "content-type": "application/json" },
        });
      return ok();
    case "RefreshToken": {
      if (refreshFails) throw new TypeError("Network request failed");
      // A parked account's session, woken for what it still owes: its token rotates.
      const request = fromBinary(identity.RefreshTokenRequestSchema, init.body);
      calls.push(`refresh ${request.refreshToken}`);
      const user = request.refreshToken.replace(/^rt-/, "").replace(/-\d+$/, "");
      if (signedOutThere.has(user))
        return new Response(JSON.stringify({ code: "unauthenticated", message: "signed out" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      const answer = signedInAs(user, `s-${user}`);
      answer.refreshToken = `rt-${user}-2`;
      return ok(toBinary(identity.AuthResponseSchema, answer));
    }
    case "SignOut":
      calls.push(`SignOut as ${bearer}`);
      if (bearer) signedOutThere.add(bearer);
      return ok();
    case "SwitchAccount":
      calls.push(`switch as ${bearer}`);
      return ok(toBinary(identity.AuthResponseSchema, switchAnswer));
    default:
      calls.push(`${method} as ${bearer}`);
      return ok();
  }
}
jest.mock("expo/fetch", () => ({
  fetch: (input: string, init: { body: Uint8Array; headers?: HeadersInit }) =>
    mockServer(input, init),
}));

jest.mock("#/platform/call-screen", () => ({
  voipDeviceToken: jest.fn(async () => "d4e5f6"),
  onVoipTokenChange: jest.fn(() => () => {}),
}));

/** The device: notifications allowed, one APNs token, a tray that can be cleared. */
const device: string[] = [];
jest.mock("expo-notifications", () => ({
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  AndroidNotificationVisibility: { PRIVATE: 2 },
  getPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
  getDevicePushTokenAsync: jest.fn(async () => ({ type: "ios", data: "a1b2c3" })),
  unregisterForNotificationsAsync: jest.fn(async () => void device.push("token dropped")),
  dismissAllNotificationsAsync: jest.fn(async () => void device.push("tray cleared")),
  setBadgeCountAsync: jest.fn(async () => true),
  addPushTokenListener: jest.fn(() => ({ remove: () => {} })),
}));

const signedInAs = (user: string, sessionId: string) =>
  create(identity.AuthResponseSchema, {
    accessToken: `access-${user}`,
    refreshToken: `rt-${user}`,
    accessTokenExpiresAt: timestampFromMs(Date.now() + 15 * 60_000),
    sessionId,
    me: { user: { id: user, handle: user } },
  });

const { writeSecure, writeJson } = jest.requireActual("#/platform/secure-storage");

/** `main` is signed in and said yes to push on this device; `alt` is parked and never decided. */
async function signedInMain() {
  resetApi();
  await api().session.adopt(signedInAs("main", "s-main"));
  useSessionStore.setState({ state: api().session.state, generation: 0 });
  await writeJson(VAULT.parked, { "s-alt": "rt-alt" });
  await writeSecure(pushChoiceKey("main"), "on");
  await writeSecure(pushChoiceKey("alt"), null);
  await writeSecure(UNREGISTER_OWED_KEY, null);
  return renderHook(() => usePushRegistration());
}

beforeEach(() => {
  calls.length = 0;
  device.length = 0;
  unregisterFails = false;
  voipAvailable = false;
  configGate = null;
  registerGate = null;
  refreshFails = false;
  offline = false;
  signedOutThere.clear();
  switchAnswer = signedInAs("alt", "s-alt");
});

describe("push registration", () => {
  it("registers the device for the account that said yes on it", async () => {
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toEqual(["register as main: apns"]));
    await hook.unmount();
  });

  it("registers a separate account-scoped VoIP token when this server supports calls", async () => {
    voipAvailable = true;
    const hook = await signedInMain();
    await waitFor(() =>
      expect(calls).toEqual(["register as main: apns", "register as main: apnsVoip"]),
    );
    expect(usePush.getState().voipAvailable).toBe(true);
    await hook.unmount();
  });

  it("unregisters the account before another one takes over, and not for the next one unasked", async () => {
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toContain("register as main: apns"));

    await act(async () => {
      await expect(switchAccount("s-alt")).resolves.toBe("switched");
    });
    // The leaving account's registration went while its session still worked.
    expect(calls).toEqual(["register as main: apns", "switch as main", "unregister as main"]);
    expect(device).toEqual(["tray cleared"]);

    // The next account starts undecided: nothing is registered for it.
    await hook.rerender({});
    await waitFor(() => expect(usePush.getState()).toMatchObject({ userId: "alt", loaded: true }));
    expect(usePush.getState().choice).toBeNull();
    expect(calls.filter((call) => call.startsWith("register"))).toEqual(["register as main: apns"]);
    await hook.unmount();
  });

  it("unregisters the account that leaves before its start-up finished", async () => {
    let release = () => {};
    configGate = new Promise((resolve) => {
      release = resolve;
    });
    const hook = await signedInMain();
    // Still asking the server for its push channels when the switch comes:
    // a registration from an earlier launch may be alive all the same.
    await act(async () => {
      await expect(switchAccount("s-alt")).resolves.toBe("switched");
    });
    expect(calls).toContain("unregister as main");
    release();
    await hook.rerender({});
    await waitFor(() => expect(usePush.getState()).toMatchObject({ userId: "alt", loaded: true }));
    expect(calls.filter((call) => call.startsWith("register"))).toEqual([]);
    await hook.unmount();
  });

  it("unregisters only once a registration in flight has been answered", async () => {
    let release = () => {};
    registerGate = new Promise((resolve) => {
      release = resolve;
    });
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toContain("register as main: apns"));

    // Signing out while the registration is still on its way.
    const leaving = act(() => signOut());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(calls).not.toContain("unregister as main");
    release();
    await leaving;
    expect(calls.indexOf("registered as main")).toBeLessThan(calls.indexOf("unregister as main"));
    await hook.unmount();
  });

  it("registers the next account when it said yes here before", async () => {
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toContain("register as main: apns"));
    await writeSecure(pushChoiceKey("alt"), "on");

    await act(() => switchAccount("s-alt"));
    await hook.rerender({});
    await waitFor(() => expect(calls).toContain("register as alt: apns"));
    await hook.unmount();
  });

  it("unregisters before signing out", async () => {
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toContain("register as main: apns"));

    await act(() => signOut());
    expect(calls.indexOf("unregister as main")).toBeGreaterThan(-1);
    expect(calls.indexOf("unregister as main")).toBeLessThan(calls.indexOf("SignOut as main"));
    await hook.unmount();
  });

  it("throws the device token away when the server cannot be told", async () => {
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toContain("register as main: apns"));
    unregisterFails = true;

    await act(() => signOut());
    expect(calls).toContain("unregister as main");
    expect(device).toEqual(["token dropped", "tray cleared"]);
    await hook.unmount();
  });

  it("removes, on the next start, a registration a switch could not remove", async () => {
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toContain("register as main: apns"));
    unregisterFails = true;
    await act(() => switchAccount("s-alt"));
    expect(calls).toContain("unregister as main");
    await hook.unmount();

    // Next launch, as the other account: the parked session that still owes it is woken for it.
    unregisterFails = false;
    calls.length = 0;
    const next = await renderHook(() => usePushRegistration());
    // (The switch's own start already tried once, offline still.)
    await waitFor(() => expect(calls).toEqual(["refresh rt-main-2", "unregister as main"]));
    // The parked token rotated by the refresh is the one kept.
    await waitFor(async () => expect((await parkedTokens())["s-main"]).toBe("rt-main-2"));

    // Owed once: a later start has nothing left to do.
    await next.unmount();
    calls.length = 0;
    const later = await renderHook(() => usePushRegistration());
    await waitFor(() => expect(usePush.getState()).toMatchObject({ userId: "alt", loaded: true }));
    expect(calls).toEqual([]);
    await later.unmount();
  });

  it("keeps a removal that outlasts the leave hook for the account that left, and owes it meanwhile", async () => {
    let release = () => {};
    registerGate = new Promise((resolve) => {
      release = resolve;
    });
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toContain("register as main: apns"));

    // The registration hangs past the leave hook's 3 s: the switch goes on without it.
    refreshFails = true; // (and the next start cannot settle it as the parked session yet)
    await act(() => switchAccount("s-alt"));
    expect(await readJson(UNREGISTER_OWED_KEY, listOf(v.string()), [])).toEqual(["s-main"]);

    // When it is answered at last, the removal still goes out as the account that left.
    release();
    await waitFor(() => expect(calls).toContain("unregister as main"));
    expect(calls).not.toContain("unregister as alt");
    await waitFor(async () =>
      expect(await readJson(UNREGISTER_OWED_KEY, listOf(v.string()), [])).toEqual([]),
    );
    await hook.unmount();
  }, 15_000);

  it("signs out offline at once, and tells the server on the next start", async () => {
    const hook = await signedInMain();
    await waitFor(() => expect(calls).toContain("register as main: apns"));

    offline = true;
    await act(() => signOut());
    expect(useSessionStore.getState().state.status).toBe("signedOut");
    await hook.unmount();

    // Back online, the next start: the session that left still owes its removal and its end.
    offline = false;
    calls.length = 0;
    await act(() => settleDeparted());
    expect(calls).toEqual(["refresh rt-main", "unregister as main", "SignOut as main"]);

    // Done once: nothing is left to tell.
    calls.length = 0;
    await act(() => settleDeparted());
    expect(calls).toEqual([]);
  });
});
