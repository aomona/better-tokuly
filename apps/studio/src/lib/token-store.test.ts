import type { RefreshTokenStore } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { keychainWithMemory, type Mark } from "./token-store";

/** The OS keychain with the token of the last run; `reachable` says whether it answers right now. */
function keychain(reachable = true) {
  let kept: string | null = "from-last-run";
  const chain = {
    reachable,
    kept: () => kept,
    store: {
      get: async () => {
        if (!chain.reachable) throw new Error("no secret service");
        return kept;
      },
      set: async (token) => {
        if (!chain.reachable) throw new Error("no secret service");
        kept = token;
      },
      clear: async () => {
        if (!chain.reachable) throw new Error("no secret service");
        kept = null;
      },
    } satisfies RefreshTokenStore,
  };
  return chain;
}

/** The webview's storage, which outlives a run. */
function mark(): Mark & { on: boolean } {
  const held = {
    on: false,
    read: () => held.on,
    write: (on: boolean) => {
      held.on = on;
    },
  };
  return held;
}

describe("refresh token store", () => {
  it("resumes from the keychain and keeps every rotated token there", async () => {
    const chain = keychain();
    const store = keychainWithMemory(chain.store, () => {}, mark());
    expect(await store.get()).toBe("from-last-run");
    await store.set("rotated");
    expect(chain.kept()).toBe("rotated");
    expect(await store.get()).toBe("rotated");
    await store.clear();
    expect(chain.kept()).toBeNull();
    expect(await store.get()).toBeNull();
  });

  it("stays signed in for this run when the keychain cannot be reached, and says so once", async () => {
    let told = 0;
    const store = keychainWithMemory(keychain(false).store, () => told++, mark());
    expect(await store.get()).toBeNull();
    await store.set("first");
    await store.set("second");
    expect(await store.get()).toBe("second");
    expect(told).toBe(1);
    await store.clear();
    expect(await store.get()).toBeNull();
  });
});

describe("signing out while the keychain cannot be reached", () => {
  /** Signed in from the keychain, then signed out while it was out of reach. */
  async function signedOutOffline() {
    const chain = keychain();
    const storage = mark();
    const run = keychainWithMemory(chain.store, () => {}, storage);
    expect(await run.get()).toBe("from-last-run");
    chain.reachable = false;
    await run.clear();
    expect(await run.get()).toBeNull();
    return { chain, storage, restart: () => keychainWithMemory(chain.store, () => {}, storage) };
  }

  it("does not sign back in on the next start: the token is deleted then", async () => {
    const { chain, restart } = await signedOutOffline();
    chain.reachable = true;
    expect(await restart().get()).toBeNull();
    expect(chain.kept()).toBeNull();
    // Done once: the start after it reads the keychain as usual.
    await chain.store.set("signed-in-again");
    expect(await restart().get()).toBe("signed-in-again");
  });

  it("reads nothing from the keychain while the token cannot be deleted", async () => {
    const { chain, storage, restart } = await signedOutOffline();
    chain.reachable = true;
    const deleteFails = { ...chain.store, clear: () => Promise.reject(new Error("locked")) };
    expect(await keychainWithMemory(deleteFails, () => {}, storage).get()).toBeNull();
    expect(chain.kept()).toBe("from-last-run");
    expect(await restart().get()).toBeNull();
  });

  it("keeps an account signed in after it, once the keychain holds its token", async () => {
    const { chain, restart } = await signedOutOffline();
    chain.reachable = true;
    const next = restart();
    await next.set("next-account");
    expect(await restart().get()).toBe("next-account");
  });
});
