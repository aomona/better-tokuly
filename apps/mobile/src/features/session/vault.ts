import type { RefreshTokenStore } from "@tokuly/api";
import { recordOf } from "@tokuly/core/stored";
import * as v from "valibot";
import { CHOSEN_SERVER_KEY, SERVER_URL, serverScope } from "#/lib/config";
import { readJson, readSecure, writeJson, writeSecure } from "#/platform/secure-storage";

/**
 * Where the refresh tokens of this device's accounts live: the active one
 * (the session's own store, rotated on every refresh) and the parked ones
 * (a main account, a 裏垢, a creator account), by their session ID. Only
 * this device ever holds them; the server never learns they belong together.
 *
 * Each server has a vault of its own (its origin's scope in every key), so
 * the accounts of one server never meet another's. A list of every server's
 * accounts can read them all from the servers this install has used
 * (`knownServers`), without moving anything.
 */
export function vaultKeys(origin: string) {
  const scope = serverScope(origin);
  return {
    active: `tokuly.session.active.${scope}`,
    parked: `tokuly.session.parked.${scope}`,
    departed: `tokuly.session.departed.${scope}`,
  };
}

/** The vault of the server this run talks to. */
export const VAULT = vaultKeys(SERVER_URL);
const ACTIVE_KEY = VAULT.active;
const PARKED_KEY = VAULT.parked;
const DEPARTED_KEY = VAULT.departed;

/** Before vaults were per server (development builds): their entries move into the current server's. */
const UNSCOPED = {
  active: "tokuly.session.active",
  parked: "tokuly.session.parked",
  departed: "tokuly.session.departed",
};

/** session ID → refresh token of each parked account. */
export type ParkedTokens = Record<string, string>;

export const activeTokenStore: RefreshTokenStore = {
  get: () => readSecure(ACTIVE_KEY),
  set: (token) => writeSecure(ACTIVE_KEY, token),
  clear: () => writeSecure(ACTIVE_KEY, null),
};

export function parkedTokens(): Promise<ParkedTokens> {
  return readJson(PARKED_KEY, recordOf(v.string()), {});
}

/**
 * Parks the active account: its token moves beside the others, under its
 * session ID. All or nothing: an account that stays the active one goes on
 * rotating its token, and a copy among the parked ones would be a spent one.
 */
export async function parkActive(sessionId: string): Promise<void> {
  const token = await activeTokenStore.get();
  if (!token || !sessionId) return;
  const parked = await parkedTokens();
  await writeJson(PARKED_KEY, { ...parked, [sessionId]: token });
  try {
    await activeTokenStore.clear();
  } catch (error) {
    await writeJson(PARKED_KEY, parked);
    throw error;
  }
}

/**
 * Keeps the token a parked account's session was just rotated to: the one it
 * had is spent, and the server revokes a session whose spent token comes back.
 */
export async function rotateParked(sessionId: string, token: string): Promise<void> {
  await writeJson(PARKED_KEY, { ...(await parkedTokens()), [sessionId]: token });
}

/** Forgets a parked account (it became the active one, or it was signed out of this device). */
export async function forgetParked(sessionId: string): Promise<void> {
  const { [sessionId]: _gone, ...rest } = await parkedTokens();
  await writeJson(PARKED_KEY, rest);
}

/** Keeps only the parked accounts the server still knows (`ListDeviceAccounts` leaves the others out). */
export async function keepParked(sessionIds: ReadonlySet<string>): Promise<void> {
  const tokens = await parkedTokens();
  const kept = Object.fromEntries(Object.entries(tokens).filter(([id]) => sessionIds.has(id)));
  if (Object.keys(kept).length !== Object.keys(tokens).length) await writeJson(PARKED_KEY, kept);
}

/**
 * The token store of one parked account: a refresh made for it (work its
 * session still owes, `asParked`) keeps the rotated token in its place, and a
 * session the server ended is forgotten.
 */
export function parkedTokenStore(sessionId: string): RefreshTokenStore {
  return {
    get: async () => (await parkedTokens())[sessionId] ?? null,
    set: (token) => rotateParked(sessionId, token),
    clear: () => forgetParked(sessionId),
  };
}

/** A session that left this device: its refresh token, and whether all of its account's sessions were to end. */
const DepartedSchema = v.object({ token: v.string(), allSessions: v.fallback(v.boolean(), false) });
export type Departed = v.InferOutput<typeof DepartedSchema>;

/**
 * Accounts signed out of this device whose server may not know yet (signed
 * out offline, or left behind by a previous install), by session ID: kept
 * only until the server has removed their push registrations and ended them
 * — every session of the account when that was asked (`settleDeparted`).
 * The app shows nobody signed in for them.
 */
export function departedTokens(): Promise<Record<string, Departed>> {
  return readJson(DEPARTED_KEY, recordOf(DepartedSchema), {});
}

export async function addDeparted(sessionId: string, departed: Departed): Promise<void> {
  await writeJson(DEPARTED_KEY, { ...(await departedTokens()), [sessionId]: departed });
}

export async function forgetDeparted(sessionId: string): Promise<void> {
  const { [sessionId]: _gone, ...rest } = await departedTokens();
  await writeJson(DEPARTED_KEY, rest);
}

/**
 * The active store may still hold the token of an account that signed out
 * (it was set aside, then the phone refused to empty the store): that
 * account left, and is not resumed at the next start.
 */
export async function dropDepartedActive(): Promise<void> {
  const active = await activeTokenStore.get();
  if (!active) return;
  const departed = Object.values(await departedTokens());
  if (departed.some(({ token }) => token === active)) await activeTokenStore.clear();
}

/** The token store of one departed session: a refresh keeps the rotated token, a refused one ends it here. */
export function departedTokenStore(sessionId: string): RefreshTokenStore {
  return {
    get: async () => (await departedTokens())[sessionId]?.token ?? null,
    set: async (token) => {
      const held = (await departedTokens())[sessionId];
      await addDeparted(sessionId, { token, allSessions: held?.allSessions ?? false });
    },
    clear: () => forgetDeparted(sessionId),
  };
}

const SERVERS_KEY = "tokuly.servers";

/** Every server this install has talked to, in the order they were first chosen. */
export function knownServers(): Promise<string[]> {
  return readJson(SERVERS_KEY, v.array(v.string()), []);
}

export async function rememberServer(origin: string): Promise<void> {
  const known = await knownServers();
  if (!known.includes(origin)) await writeJson(SERVERS_KEY, [...known, origin]);
}

/**
 * What a new install forgets of a previous one's (`forgetPreviousInstall`):
 * the accounts of every server it used, and which server it was on. The
 * departed ones stay, to be ended on their servers.
 */
export async function previousInstallKeys(): Promise<string[]> {
  const scoped = (await knownServers()).flatMap((origin) => {
    const keys = vaultKeys(origin);
    return [keys.active, keys.parked];
  });
  return [...scoped, CHOSEN_SERVER_KEY];
}

/**
 * A new install found the accounts of a previous one in the keychain (iOS
 * keeps it across an uninstall): they are not signed in here, but their
 * sessions may be alive on their servers with this phone's push token, so
 * they go aside as departed, each in its server's vault, to be ended there
 * the next time the app is on that server.
 */
export async function departPreviousInstall(): Promise<void> {
  for (const origin of await knownServers()) {
    const keys = vaultKeys(origin);
    const active = await readSecure(keys.active);
    const parked = await readJson(keys.parked, recordOf(v.string()), {});
    const departed = await readJson(keys.departed, recordOf(DepartedSchema), {});
    if (active) departed["previous-install"] = { token: active, allSessions: false };
    for (const [sessionId, token] of Object.entries(parked))
      departed[sessionId] = { token, allSessions: false };
    await writeJson(keys.departed, departed);
  }
}

/**
 * Before vaults were per server, a build talked to its own server only
 * (`EXPO_PUBLIC_TOKULY_URL`, else the web dev server): that server issued
 * whatever the old vault holds.
 */
const UNSCOPED_ORIGIN = new URL(process.env.EXPO_PUBLIC_TOKULY_URL ?? "http://localhost:3000")
  .origin;

/**
 * The vault of an install from before vaults were per server moves into the
 * vault of the server that issued its tokens, never the one chosen now: a
 * token of one server is never sent to another. Runs with no server chosen
 * as well (it only moves entries in storage).
 */
export async function adoptUnscopedVault(): Promise<void> {
  const target = vaultKeys(UNSCOPED_ORIGIN);
  let moved = false;
  for (const name of ["active", "parked", "departed"] as const) {
    const value = await readSecure(UNSCOPED[name]);
    if (value === null) continue;
    if ((await readSecure(target[name])) === null) await writeSecure(target[name], value);
    await writeSecure(UNSCOPED[name], null);
    moved = true;
  }
  if (moved) await rememberServer(UNSCOPED_ORIGIN);
}
