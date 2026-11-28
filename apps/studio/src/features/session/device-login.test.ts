import { create } from "@bufbuild/protobuf";
import { Code, ConnectError } from "@connectrpc/connect";
import { common, identity } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { type DeviceCode, deviceLogin } from "./device-login";

const { DeviceLoginStatus } = identity;

/** A server that answers the polls with `answers` in turn (a function throws instead). */
function server(answers: (identity.DeviceLoginStatus | (() => never))[], expiresInSeconds = 600) {
  const polled: string[] = [];
  return {
    polled,
    auth: {
      startDeviceLogin: async () =>
        create(identity.StartDeviceLoginResponseSchema, {
          deviceCode: "secret-device-code",
          userCode: "TKLY-4827",
          verificationUrl: "https://tokuly.example/device?code=TKLY-4827",
          expiresInSeconds,
          pollIntervalSeconds: 5,
        }),
      pollDeviceLogin: async ({ deviceCode }: { deviceCode?: string }) => {
        polled.push(deviceCode ?? "");
        const next = answers.shift() ?? DeviceLoginStatus.PENDING;
        if (typeof next === "function") next();
        return create(identity.PollDeviceLoginResponseSchema, {
          status: next as identity.DeviceLoginStatus,
          auth: next === DeviceLoginStatus.APPROVED ? { accessToken: "access" } : undefined,
        });
      },
    },
  };
}

/** A clock that moves only when the login sleeps; records each wait. */
function clock() {
  let at = 0;
  const waits: number[] = [];
  return {
    waits,
    now: () => at,
    sleep: async (ms: number) => {
      waits.push(ms);
      at += ms;
    },
  };
}

const client = { platform: common.Platform.DESKTOP, deviceName: "Tokuly Studio (Linux)" };

describe("device login", () => {
  it("shows the code, polls with the device code and hands over the tokens once approved", async () => {
    const { auth, polled } = server([DeviceLoginStatus.PENDING, DeviceLoginStatus.APPROVED]);
    const time = clock();
    let shown: DeviceCode | undefined;
    const result = await deviceLogin({
      auth,
      client,
      onCode: (code) => {
        shown = code;
      },
      signal: new AbortController().signal,
      ...time,
    });
    expect(shown).toEqual({
      userCode: "TKLY-4827",
      verificationUrl: "https://tokuly.example/device?code=TKLY-4827",
      expiresAtMs: 600_000,
    });
    expect(polled).toEqual(["secret-device-code", "secret-device-code"]);
    expect(time.waits).toEqual([5000, 5000]);
    expect(result.kind === "approved" && result.auth.accessToken).toBe("access");
  });

  it("stops at a denial", async () => {
    const { auth } = server([DeviceLoginStatus.DENIED]);
    const result = await deviceLogin({
      auth,
      client,
      onCode: () => {},
      signal: new AbortController().signal,
      ...clock(),
    });
    expect(result).toEqual({ kind: "denied" });
  });

  it("slows down when rate-limited and goes on through a failed poll", async () => {
    const limited = () => {
      throw new ConnectError("slow down", Code.ResourceExhausted);
    };
    const offline = () => {
      throw new ConnectError("offline", Code.Unavailable);
    };
    const { auth, polled } = server([limited, offline, DeviceLoginStatus.APPROVED]);
    const time = clock();
    const result = await deviceLogin({
      auth,
      client,
      onCode: () => {},
      signal: new AbortController().signal,
      ...time,
    });
    expect(time.waits).toEqual([5000, 10_000, 10_000]);
    expect(polled).toHaveLength(3);
    expect(result.kind).toBe("approved");
  });

  it("gives up once the code has expired, without another poll", async () => {
    const { auth, polled } = server([], 12);
    const result = await deviceLogin({
      auth,
      client,
      onCode: () => {},
      signal: new AbortController().signal,
      ...clock(),
    });
    expect(result).toEqual({ kind: "expired" });
    expect(polled).toHaveLength(2);
  });

  it("ends when the person cancels", async () => {
    const { auth } = server([]);
    const controller = new AbortController();
    const login = deviceLogin({
      auth,
      client,
      onCode: () => controller.abort(),
      signal: controller.signal,
    });
    await expect(login).rejects.toThrow();
  });
});
