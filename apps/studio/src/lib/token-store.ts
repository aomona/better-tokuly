import type { RefreshTokenStore } from "@tokuly/api";

/**
 * A refresh-token store in front of the OS keychain that never loses the
 * session over the keychain: the token is also held in memory (always the
 * newest one, refresh tokens rotate), so a keychain that cannot be reached
 * (a Linux desktop without a Secret Service) leaves the person signed in for
 * this run, just not remembered for the next. `onUnavailable` is told the
 * first time a write fails. Nothing ever falls back to a file.
 */
export function keychainWithMemory(
  keychain: RefreshTokenStore,
  onUnavailable: () => void,
): RefreshTokenStore {
  let held: string | null = null;
  let told = false;
  const unavailable = () => {
    if (told) return;
    told = true;
    onUnavailable();
  };
  return {
    async get() {
      if (held) return held;
      try {
        return await keychain.get();
      } catch {
        return null;
      }
    },
    async set(token) {
      held = token;
      try {
        await keychain.set(token);
      } catch {
        unavailable();
      }
    },
    async clear() {
      held = null;
      try {
        await keychain.clear();
      } catch {
        // Nothing was kept there, or it cannot be reached: either way nothing is left to find.
      }
    },
  };
}
