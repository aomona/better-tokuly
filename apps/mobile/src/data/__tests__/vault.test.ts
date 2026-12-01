import { beforeEach, describe, expect, it } from "bun:test";
import type { Storage, Store } from "../../../app.contract.d.ts";
import {
  ensureVaultInitialized,
  getActiveAccount,
  INSTALL_MARKER_PATH,
  listAllSavedAccounts,
  readVault,
  removeAccountFromVault,
  resetVaultRuntimeForTests,
  switchAccountInVault,
  upsertAccountInVault,
  VAULT_SECRET_KEY,
  withParkedTokens,
  writeVault,
} from "../vault.ts";

function createMemoryStore(initial: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    forget: (k) => {
      map.delete(k);
    },
    has: (k) => map.has(k),
    locked: () => false,
    unlock: async (k) => map.get(k) ?? null,
    protect: async () => {},
    unprotect: async () => {},
    keepKey: async () => {},
    key: async () => null,
  };
}

function createMemoryStorage(initialFiles: Record<string, Uint8Array> = {}): Storage {
  const files = new Map<string, Uint8Array>(Object.entries(initialFiles));
  const enc = new TextEncoder();
  const notFound = () => Object.assign(new Error("ENOENT"), { code: "ENOENT" });
  return {
    fs: {
      readFile: async (path) => {
        const hit = files.get(path);
        if (!hit) throw notFound();
        return hit.slice().buffer;
      },
      writeFile: async (path, bytes) => {
        files.set(path, bytes instanceof Uint8Array ? bytes : enc.encode(String(bytes)));
      },
      atomicWriteFile: async (path, bytes) => {
        files.set(path, bytes instanceof Uint8Array ? bytes : enc.encode(String(bytes)));
      },
      appendFile: async () => {},
      rm: async (path) => {
        files.delete(path);
      },
      mkdir: async () => {},
      readdir: async () => [],
      stat: async () => {
        throw notFound();
      },
      rename: async () => {},
      copyFile: async () => {},
    } as unknown as Storage["fs"],
    sqlite: {} as Storage["sqlite"],
  };
}

describe("vault", () => {
  beforeEach(() => {
    resetVaultRuntimeForTests();
  });

  it("wipes stale keychain vault on fresh install when marker file is absent", async () => {
    const store = createMemoryStore({
      [VAULT_SECRET_KEY]: JSON.stringify({
        version: 1,
        currentServer: "https://a.example",
        servers: {
          "https://a.example": {
            activeAccountId: "u1",
            accounts: {
              u1: {
                accountId: "u1",
                handle: "stale",
                displayName: "Stale",
                avatarUrl: "",
                token: "old_tok",
                refreshToken: "old_ref",
                sessionId: "s1",
                updatedAt: 1,
              },
            },
          },
        },
      }),
    });
    const storage = createMemoryStorage();

    const vault = await ensureVaultInitialized(store, storage, "http://127.0.0.1:8787", 100);
    expect(Object.keys(vault.servers)).toHaveLength(0);
    expect(vault.currentServer).toBe("http://127.0.0.1:8787");
    const marker = await storage.fs.readFile(INSTALL_MARKER_PATH);
    expect(new TextDecoder().decode(marker)).toContain('"installedAt":100');
  });

  it("keeps vault intact across launches when install marker exists", async () => {
    const store = createMemoryStore();
    const storage = createMemoryStorage({
      [INSTALL_MARKER_PATH]: new TextEncoder().encode('{"installedAt":50}'),
    });
    let vault = readVault(store);
    vault = upsertAccountInVault(
      vault,
      "https://one.tokuly.app",
      {
        accountId: "u1",
        handle: "alice",
        displayName: "Alice",
        avatarUrl: "",
        token: "tok1",
        refreshToken: "ref1",
        sessionId: "s1",
        updatedAt: 10,
      },
      true,
    );
    writeVault(store, vault);

    const loaded = await ensureVaultInitialized(store, storage, "https://one.tokuly.app", 200);
    expect(getActiveAccount(loaded, "https://one.tokuly.app")?.token).toBe("tok1");
  });

  it("isolates tokens strictly per server", () => {
    let vault = readVault(createMemoryStore());
    vault = upsertAccountInVault(vault, "https://s1.example", {
      accountId: "u1",
      handle: "alice",
      displayName: "Alice",
      avatarUrl: "",
      token: "tok_s1",
      refreshToken: "",
      sessionId: "s1",
      updatedAt: 1,
    });
    vault = upsertAccountInVault(vault, "https://s2.example", {
      accountId: "u2",
      handle: "bob",
      displayName: "Bob",
      avatarUrl: "",
      token: "tok_s2",
      refreshToken: "",
      sessionId: "s2",
      updatedAt: 2,
    });

    expect(getActiveAccount(vault, "https://s1.example")?.token).toBe("tok_s1");
    expect(getActiveAccount(vault, "https://s2.example")?.token).toBe("tok_s2");
    expect(getActiveAccount(vault, "https://s3.example")).toBeNull();
    expect(listAllSavedAccounts(vault, "https://s2.example")).toHaveLength(2);
  });

  it("switches and removes accounts cleanly without cross-contamination", () => {
    let vault = readVault(createMemoryStore());
    vault = upsertAccountInVault(vault, "https://s1.example", {
      accountId: "u1",
      handle: "alice",
      displayName: "Alice",
      avatarUrl: "",
      token: "tok1",
      refreshToken: "r1",
      sessionId: "s1",
      updatedAt: 1,
    });
    vault = upsertAccountInVault(vault, "https://s1.example", {
      accountId: "u2",
      handle: "bob",
      displayName: "Bob",
      avatarUrl: "",
      token: "tok2",
      refreshToken: "r2",
      sessionId: "s2",
      updatedAt: 2,
    });

    expect(getActiveAccount(vault, "https://s1.example")?.accountId).toBe("u2");
    vault = switchAccountInVault(vault, "https://s1.example", "u1")!;
    expect(getActiveAccount(vault, "https://s1.example")?.accountId).toBe("u1");

    vault = removeAccountFromVault(vault, "https://s1.example", "u1");
    expect(getActiveAccount(vault, "https://s1.example")?.accountId).toBe("u2");
  });

  it("serializes concurrent vault operations via withParkedTokens", async () => {
    const order: string[] = [];
    await Promise.all([
      withParkedTokens(async () => {
        order.push("start-1");
        await new Promise((r) => setTimeout(r, 20));
        order.push("end-1");
      }),
      withParkedTokens(async () => {
        order.push("start-2");
        order.push("end-2");
      }),
    ]);
    expect(order).toEqual(["start-1", "end-1", "start-2", "end-2"]);
  });
});
