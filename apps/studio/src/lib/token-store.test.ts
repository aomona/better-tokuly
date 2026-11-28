import type { RefreshTokenStore } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { keychainWithMemory } from "./token-store";

function keychain(working: boolean) {
  let kept: string | null = "from-last-run";
  const store: RefreshTokenStore = {
    get: async () => {
      if (!working) throw new Error("no secret service");
      return kept;
    },
    set: async (token) => {
      if (!working) throw new Error("no secret service");
      kept = token;
    },
    clear: async () => {
      if (!working) throw new Error("no secret service");
      kept = null;
    },
  };
  return { store, kept: () => kept };
}

describe("refresh token store", () => {
  it("resumes from the keychain and keeps every rotated token there", async () => {
    const chain = keychain(true);
    const store = keychainWithMemory(chain.store, () => {});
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
    const store = keychainWithMemory(keychain(false).store, () => told++);
    expect(await store.get()).toBeNull();
    await store.set("first");
    await store.set("second");
    expect(await store.get()).toBe("second");
    expect(told).toBe(1);
    await store.clear();
    expect(await store.get()).toBeNull();
  });
});
