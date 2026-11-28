import type { Client } from "@connectrpc/connect";
import { type common, identity, isRateLimited, type MessageInitShape } from "@tokuly/api";

const { DeviceLoginStatus } = identity;

/** What the person is shown while the login waits for them. */
export interface DeviceCode {
  /** Short code they compare with the one their browser shows, e.g. "TKLY-4827". */
  userCode: string;
  /** The approval page; opened in their browser. */
  verificationUrl: string;
  expiresAtMs: number;
}

export type DeviceLoginResult =
  | { kind: "approved"; auth: identity.AuthResponse }
  | { kind: "denied" }
  | { kind: "expired" };

export interface DeviceLoginOptions {
  auth: Pick<Client<typeof identity.AuthService>, "startDeviceLogin" | "pollDeviceLogin">;
  client: MessageInitShape<typeof identity.ClientInfoSchema> & { platform: common.Platform };
  /** Called once the code is there, before the first poll. */
  onCode(code: DeviceCode): void;
  signal: AbortSignal;
  now?: () => number;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
}

/** How much longer to wait between polls each time the server says to slow down. */
const SLOW_DOWN_MS = 5_000;

/**
 * Signs in the way a device without a browser session does (`StartDeviceLogin`):
 * the person approves the code in a browser where they are already signed in,
 * with whatever second factor that took, and this app polls until the server
 * hands it the tokens — in the answer, never through a URL. Polls at the pace
 * the server asks for, slower after a rate limit; a failed poll (offline for
 * a moment) is tried again until the code expires. Rejects with the abort
 * reason when `signal` aborts.
 */
export async function deviceLogin({
  auth,
  client,
  onCode,
  signal,
  now = Date.now,
  sleep = abortableSleep,
}: DeviceLoginOptions): Promise<DeviceLoginResult> {
  const started = await auth.startDeviceLogin({ client }, { signal });
  const expiresAtMs = now() + started.expiresInSeconds * 1000;
  onCode({
    userCode: started.userCode,
    verificationUrl: started.verificationUrl,
    expiresAtMs,
  });
  let intervalMs = Math.max(1, started.pollIntervalSeconds || 5) * 1000;
  for (;;) {
    await sleep(intervalMs, signal);
    if (now() >= expiresAtMs) return { kind: "expired" };
    let answer: identity.PollDeviceLoginResponse;
    try {
      answer = await auth.pollDeviceLogin({ deviceCode: started.deviceCode }, { signal });
    } catch (error) {
      signal.throwIfAborted();
      if (isRateLimited(error)) intervalMs += SLOW_DOWN_MS;
      continue;
    }
    switch (answer.status) {
      case DeviceLoginStatus.APPROVED:
        if (answer.auth) return { kind: "approved", auth: answer.auth };
        return { kind: "expired" };
      case DeviceLoginStatus.DENIED:
        return { kind: "denied" };
      case DeviceLoginStatus.EXPIRED:
        return { kind: "expired" };
      default:
        break;
    }
  }
}

function abortableSleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    signal.addEventListener("abort", stop, { once: true });
  });
}
