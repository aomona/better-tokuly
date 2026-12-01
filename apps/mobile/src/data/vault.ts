import type { Storage, Store } from "../../app.contract.d.ts";
import { normalizeServerUrl } from "./config.ts";
import { isBakeError } from "./errors.ts";

export const VAULT_SECRET_KEY = "tokuly_vault";
export const INSTALL_MARKER_PATH = "app:/data/tokuly.installed";

export interface VaultAccount {
  accountId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  token: string;
  refreshToken: string;
  sessionId: string;
  updatedAt: number;
}

export interface ServerVault {
  activeAccountId: string | null;
  accounts: Record<string, VaultAccount>;
}

export interface TokulyVault {
  version: 1;
  currentServer: string | null;
  servers: Record<string, ServerVault>;
}

let vaultQueue: Promise<unknown> = Promise.resolve();
let installChecked = false;

/** Serializes vault transitions so account switching/sign-in never interleave tokens. */
export function withParkedTokens<T>(task: () => Promise<T>): Promise<T> {
  const next = vaultQueue.then(task, task);
  vaultQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export function resetVaultRuntimeForTests(): void {
  vaultQueue = Promise.resolve();
  installChecked = false;
}

function emptyVault(): TokulyVault {
  return { version: 1, currentServer: null, servers: {} };
}

function isValidAccount(raw: unknown): raw is VaultAccount {
  if (!raw || typeof raw !== "object") return false;
  const rec = raw as Record<string, unknown>;
  return (
    typeof rec.accountId === "string" &&
    rec.accountId.length > 0 &&
    typeof rec.handle === "string" &&
    typeof rec.token === "string"
  );
}

/** Parses and sanitizes the persisted multi-account vault JSON. */
export function readVault(store: Store): TokulyVault {
  const raw = store.get(VAULT_SECRET_KEY);
  if (!raw) return emptyVault();
  try {
    const parsed = JSON.parse(raw) as Partial<TokulyVault> | null;
    if (!parsed || typeof parsed !== "object" || parsed.version !== 1) {
      return emptyVault();
    }
    const servers: Record<string, ServerVault> = {};
    for (const [serverKey, entry] of Object.entries(parsed.servers ?? {})) {
      const normalized = normalizeServerUrl(serverKey);
      if (!normalized.ok || !entry || typeof entry !== "object") continue;
      const accounts: Record<string, VaultAccount> = {};
      for (const [accId, acc] of Object.entries(entry.accounts ?? {})) {
        if (!isValidAccount(acc)) continue;
        accounts[accId] = {
          accountId: acc.accountId,
          handle: acc.handle,
          displayName: typeof acc.displayName === "string" ? acc.displayName : acc.handle,
          avatarUrl: typeof acc.avatarUrl === "string" ? acc.avatarUrl : "",
          token: acc.token,
          refreshToken: typeof acc.refreshToken === "string" ? acc.refreshToken : "",
          sessionId: typeof acc.sessionId === "string" ? acc.sessionId : "",
          updatedAt: typeof acc.updatedAt === "number" ? acc.updatedAt : 0,
        };
      }
      const activeId =
        typeof entry.activeAccountId === "string" && accounts[entry.activeAccountId]
          ? entry.activeAccountId
          : (Object.keys(accounts)[0] ?? null);
      servers[normalized.url] = { activeAccountId: activeId, accounts };
    }
    const currentNorm =
      typeof parsed.currentServer === "string" ? normalizeServerUrl(parsed.currentServer) : null;
    return {
      version: 1,
      currentServer: currentNorm?.ok ? currentNorm.url : null,
      servers,
    };
  } catch {
    return emptyVault();
  }
}

export function writeVault(store: Store, vault: TokulyVault): void {
  store.set(VAULT_SECRET_KEY, JSON.stringify(vault));
}

function isMissingFileError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  return code === "ENOENT" || code === "not_found";
}

/**
 * Ensures Keychain secrets left behind across OS uninstall/reinstall do not auto-sign in
 * when the sandboxed app:/data directory is fresh.
 */
export async function ensureVaultInitialized(
  store: Store,
  storage: Storage,
  defaultServer: string,
  nowMs: number,
): Promise<TokulyVault> {
  if (!installChecked) {
    let missing = false;
    try {
      await storage.fs.readFile(INSTALL_MARKER_PATH);
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (isMissingFileError(error)) {
        missing = true;
      }
    }

    if (missing) {
      store.forget(VAULT_SECRET_KEY);
      try {
        await storage.fs.mkdir("app:/data");
        const payload = new TextEncoder().encode(JSON.stringify({ installedAt: nowMs }));
        await storage.fs.atomicWriteFile(INSTALL_MARKER_PATH, payload);
      } catch (error) {
        if (isBakeError(error)) throw error;
      }
    }
    installChecked = true;
  }

  const vault = readVault(store);
  const norm = normalizeServerUrl(defaultServer);
  if (!vault.currentServer && norm.ok) {
    vault.currentServer = norm.url;
    writeVault(store, vault);
  }
  return vault;
}

export function getActiveServer(vault: TokulyVault, fallbackServer: string): string {
  if (vault.currentServer) return vault.currentServer;
  const norm = normalizeServerUrl(fallbackServer);
  return norm.ok ? norm.url : fallbackServer;
}

/** Returns only the active account scoped to `serverUrl` so tokens never cross servers. */
export function getActiveAccount(vault: TokulyVault, serverUrl: string): VaultAccount | null {
  const norm = normalizeServerUrl(serverUrl);
  if (!norm.ok) return null;
  const serverVault = vault.servers[norm.url];
  if (!serverVault?.activeAccountId) return null;
  return serverVault.accounts[serverVault.activeAccountId] ?? null;
}

export function getServerAccounts(vault: TokulyVault, serverUrl: string): VaultAccount[] {
  const norm = normalizeServerUrl(serverUrl);
  if (!norm.ok) return [];
  const serverVault = vault.servers[norm.url];
  if (!serverVault) return [];
  return Object.values(serverVault.accounts).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function upsertAccountInVault(
  vault: TokulyVault,
  serverUrl: string,
  account: VaultAccount,
  activate = true,
): TokulyVault {
  const norm = normalizeServerUrl(serverUrl);
  if (!norm.ok) throw new Error(norm.reason);
  const prevServer = vault.servers[norm.url] ?? {
    activeAccountId: null,
    accounts: {},
  };
  const nextServer: ServerVault = {
    activeAccountId: activate ? account.accountId : prevServer.activeAccountId,
    accounts: {
      ...prevServer.accounts,
      [account.accountId]: account,
    },
  };
  return {
    ...vault,
    currentServer: activate ? norm.url : vault.currentServer,
    servers: {
      ...vault.servers,
      [norm.url]: nextServer,
    },
  };
}

export function switchAccountInVault(
  vault: TokulyVault,
  serverUrl: string,
  accountId: string,
): TokulyVault | null {
  const norm = normalizeServerUrl(serverUrl);
  if (!norm.ok) return null;
  const serverVault = vault.servers[norm.url];
  if (!serverVault?.accounts[accountId]) return null;
  return {
    ...vault,
    currentServer: norm.url,
    servers: {
      ...vault.servers,
      [norm.url]: {
        ...serverVault,
        activeAccountId: accountId,
      },
    },
  };
}

export function removeAccountFromVault(
  vault: TokulyVault,
  serverUrl: string,
  accountId: string,
): TokulyVault {
  const norm = normalizeServerUrl(serverUrl);
  if (!norm.ok) return vault;
  const serverVault = vault.servers[norm.url];
  if (!serverVault?.accounts[accountId]) return vault;

  const restAccounts = { ...serverVault.accounts };
  delete restAccounts[accountId];
  const remainingIds = Object.keys(restAccounts);
  const nextActive =
    serverVault.activeAccountId === accountId
      ? (remainingIds[0] ?? null)
      : serverVault.activeAccountId;

  return {
    ...vault,
    servers: {
      ...vault.servers,
      [norm.url]: {
        activeAccountId: nextActive,
        accounts: restAccounts,
      },
    },
  };
}

export function listAllSavedAccounts(
  vault: TokulyVault,
  activeServerUrl: string,
): Array<{
  serverUrl: string;
  accountId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  active: boolean;
}> {
  const result: Array<{
    serverUrl: string;
    accountId: string;
    handle: string;
    displayName: string;
    avatarUrl: string;
    active: boolean;
  }> = [];

  for (const serverUrl of Object.keys(vault.servers).sort()) {
    const serverVault = vault.servers[serverUrl];
    if (!serverVault) continue;
    for (const acc of Object.values(serverVault.accounts).sort((a, b) =>
      a.handle.localeCompare(b.handle),
    )) {
      result.push({
        serverUrl,
        accountId: acc.accountId,
        handle: acc.handle,
        displayName: acc.displayName,
        avatarUrl: acc.avatarUrl,
        active: serverUrl === activeServerUrl && serverVault.activeAccountId === acc.accountId,
      });
    }
  }
  return result;
}
