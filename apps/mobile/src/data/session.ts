import type { Storage, Store } from "../../app.contract.d.ts";
import { AccountService, AuthService, type Me } from "../../gen/tokuly/identity/v1/identity_pb.ts";
import { DEFAULT_LOCALE, normalizeServerUrl } from "./config.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "./errors.ts";
import licensesData from "./generated/licenses.json" with { type: "json" };
import { runBeforeEnd, runBeforeLeave, runForget, runForgetUser } from "./lifecycle.ts";
import {
  bumpAuthGen,
  callUnary,
  defaultClientInfo,
  getAuthGen,
  probeServer,
  serverHostLabel,
} from "./rpc.ts";
import {
  ensureVaultInitialized,
  getActiveAccount,
  getActiveServer,
  listAllSavedAccounts,
  readVault,
  removeAccountFromVault,
  switchAccountInVault,
  upsertAccountInVault,
  type VaultAccount,
  withParkedTokens,
  writeVault,
} from "./vault.ts";

export interface SessionSnapshot {
  status: string;
  serverUrl: string;
  serverName: string;
  allowRegistration: boolean;
  passkeysAvailable: boolean;
  accountId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  email: string;
  bio: string;
  minor: boolean;
  tooYoung: boolean;
  needsBirthdate: boolean;
  deletionScheduled: boolean;
  authGen: number;
  error: string;
}

export interface AgeEvaluation {
  valid: boolean;
  isoDate: string;
  ageYears: number;
  tooYoung: boolean;
  minor: boolean;
}

let cachedDefaultServer = "http://127.0.0.1:8787";
let cachedMe: Me | null = null;
let cachedPasskeysAvailable = false;
let hydratedSnapshot: SessionSnapshot | null = null;
let _hydratedBootTick = 0;

export function setDefaultServerUrl(url: string): void {
  const norm = normalizeServerUrl(url);
  if (norm.ok) cachedDefaultServer = norm.url;
}

export function getDefaultServerUrl(): string {
  return cachedDefaultServer;
}

export function clearSessionRuntimeCache(): void {
  cachedMe = null;
  cachedPasskeysAvailable = false;
  hydratedSnapshot = null;
  _hydratedBootTick = 0;
}

function parseStrictInt(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d{1,4}$/.test(trimmed)) return Number.NaN;
  return Number.parseInt(trimmed, 10);
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/** Validates YYYY-MM-DD and evaluates age thresholds (<13 block, 13..17 minor). */
export function evaluateBirthdate(
  year: number,
  month: number,
  day: number,
  nowMs: number,
): AgeEvaluation {
  const invalid: AgeEvaluation = {
    valid: false,
    isoDate: "",
    ageYears: 0,
    tooYoung: false,
    minor: false,
  };
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < 1900 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return invalid;
  }

  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return invalid;
  }

  const now = new Date(nowMs);
  const nowYear = now.getUTCFullYear();
  const nowMonth = now.getUTCMonth() + 1;
  const nowDay = now.getUTCDate();

  if (
    year > nowYear ||
    (year === nowYear && (month > nowMonth || (month === nowMonth && day > nowDay)))
  ) {
    return invalid;
  }

  let age = nowYear - year;
  if (nowMonth < month || (nowMonth === month && nowDay < day)) {
    age -= 1;
  }

  const isoDate = `${year}-${pad2(month)}-${pad2(day)}`;
  return {
    valid: true,
    isoDate,
    ageYears: age,
    tooYoung: age < 13,
    minor: age < 18,
  };
}

export function parseBirthdateString(
  raw: string,
): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
  };
}

function snapshotSignedOut(serverUrl: string, error = ""): SessionSnapshot {
  return {
    status: "signed_out",
    serverUrl,
    serverName: serverHostLabel(serverUrl),
    allowRegistration: true,
    passkeysAvailable: cachedPasskeysAvailable,
    accountId: "",
    handle: "",
    displayName: "",
    avatarUrl: "",
    email: "",
    bio: "",
    minor: false,
    tooYoung: false,
    needsBirthdate: false,
    deletionScheduled: false,
    authGen: getAuthGen(),
    error,
  };
}

function snapshotFromAccount(
  serverUrl: string,
  account: VaultAccount,
  me: Me | null,
  error = "",
): SessionSnapshot {
  const birthdate = me?.birthdate ?? "";
  const tooYoung = Boolean(me?.tooYoung);
  const minor = Boolean(me?.minor);
  const needsBirthdate = me !== null && !birthdate && !me.bot && !tooYoung;
  return {
    status: "signed_in",
    serverUrl,
    serverName: serverHostLabel(serverUrl),
    allowRegistration: true,
    passkeysAvailable: cachedPasskeysAvailable,
    accountId: me?.user?.id ?? account.accountId,
    handle: me?.user?.handle ?? account.handle,
    displayName: me?.user?.displayName ?? account.displayName,
    avatarUrl: me?.user?.avatar?.url ?? account.avatarUrl,
    email: me?.email ?? "",
    bio: me?.bio ?? "",
    minor,
    tooYoung,
    needsBirthdate,
    deletionScheduled: Boolean(me?.deletionScheduledAt),
    authGen: getAuthGen(),
    error,
  };
}

function vaultAccountFromAuth(
  handleFallback: string,
  auth: {
    accessToken: string;
    refreshToken: string;
    sessionId: string;
    me?: Me;
  },
  nowMs: number,
): VaultAccount {
  const me = auth.me;
  return {
    accountId: me?.user?.id || `acc_${handleFallback}`,
    handle: me?.user?.handle || handleFallback,
    displayName: me?.user?.displayName || handleFallback,
    avatarUrl: me?.user?.avatar?.url || "",
    token: auth.accessToken,
    refreshToken: auth.refreshToken,
    sessionId: auth.sessionId,
    updatedAt: nowMs,
  };
}

/** Resolves the active session on startup and refreshes `Me` from the server if signed in. */
export async function bootSession(
  args: [number],
  store: Store,
  storage: Storage,
): Promise<SessionSnapshot> {
  const [_tick] = args;
  return withParkedTokens(async () => {
    const vault = await ensureVaultInitialized(store, storage, cachedDefaultServer, 0);
    if (hydratedSnapshot !== null) {
      return hydratedSnapshot;
    }
    const serverUrl = getActiveServer(vault, cachedDefaultServer);
    const account = getActiveAccount(vault, serverUrl);

    if (!account) {
      try {
        const probe = await probeServer(serverUrl);
        if (probe.ok) cachedPasskeysAvailable = probe.passkeysAvailable;
      } catch (error) {
        if (isBakeError(error)) throw error;
      }
      const out = snapshotSignedOut(serverUrl);
      hydratedSnapshot = out;
      return out;
    }

    const gen = getAuthGen();
    try {
      const meRes = await callUnary({
        serverUrl,
        method: AccountService.method.getMe,
        input: {},
        token: account.token,
        expectedGen: gen,
      });
      if (meRes.me) {
        cachedMe = meRes.me;
        const updated: VaultAccount = {
          ...account,
          accountId: meRes.me.user?.id || account.accountId,
          handle: meRes.me.user?.handle || account.handle,
          displayName: meRes.me.user?.displayName || account.displayName,
          avatarUrl: meRes.me.user?.avatar?.url || account.avatarUrl,
          updatedAt: account.updatedAt,
        };
        const nextVault = upsertAccountInVault(vault, serverUrl, updated, true);
        writeVault(store, nextVault);
        const out = snapshotFromAccount(serverUrl, updated, meRes.me);
        hydratedSnapshot = out;
        return out;
      }
      const out = snapshotFromAccount(serverUrl, account, null);
      hydratedSnapshot = out;
      return out;
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (error instanceof RpcError && error.code === "unauthenticated") {
        const cleaned = removeAccountFromVault(vault, serverUrl, account.accountId);
        writeVault(store, cleaned);
        cachedMe = null;
        const out = snapshotSignedOut(serverUrl, toUserErrorMessage(error));
        hydratedSnapshot = snapshotSignedOut(serverUrl);
        return out;
      }
      const out = snapshotFromAccount(serverUrl, account, cachedMe, toUserErrorMessage(error));
      hydratedSnapshot = out;
      return out;
    }
  });
}

export async function checkServer(args: [string]) {
  return probeServer(args[0]);
}

export async function selectServer(
  args: [string, number],
  store: Store,
  storage: Storage,
): Promise<SessionSnapshot> {
  const [rawUrl, nowMs] = args;
  const probe = await probeServer(rawUrl);
  if (!probe.ok) {
    const current = getActiveServer(readVault(store), cachedDefaultServer);
    return snapshotSignedOut(current, probe.error);
  }

  return withParkedTokens(async () => {
    const vault = await ensureVaultInitialized(store, storage, cachedDefaultServer, nowMs);
    await runBeforeLeave();
    runForget();
    const gen = bumpAuthGen();
    cachedMe = null;
    cachedPasskeysAvailable = probe.passkeysAvailable;

    const nextVault = { ...vault, currentServer: probe.url };
    writeVault(store, nextVault);

    const active = getActiveAccount(nextVault, probe.url);
    if (!active) {
      const out = snapshotSignedOut(probe.url);
      hydratedSnapshot = out;
      return out;
    }

    try {
      const meRes = await callUnary({
        serverUrl: probe.url,
        method: AccountService.method.getMe,
        input: {},
        token: active.token,
        expectedGen: gen,
      });
      cachedMe = meRes.me ?? null;
      const out = snapshotFromAccount(probe.url, active, cachedMe);
      hydratedSnapshot = out;
      return out;
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (error instanceof RpcError && error.code === "unauthenticated") {
        writeVault(store, removeAccountFromVault(nextVault, probe.url, active.accountId));
        const out = snapshotSignedOut(probe.url);
        hydratedSnapshot = out;
        return out;
      }
      const out = snapshotFromAccount(probe.url, active, null, toUserErrorMessage(error));
      hydratedSnapshot = out;
      return out;
    }
  });
}

export async function signIn(
  args: [string, string, string, number],
  store: Store,
  storage: Storage,
): Promise<SessionSnapshot> {
  const [rawServerUrl, rawIdentifier, password, nowMs] = args;
  const norm = normalizeServerUrl(rawServerUrl || cachedDefaultServer);
  if (!norm.ok) {
    return snapshotSignedOut(cachedDefaultServer, norm.reason);
  }
  const serverUrl = norm.url;
  const identifier = rawIdentifier.trim();
  if (!identifier) {
    return snapshotSignedOut(serverUrl, "ユーザー名またはメールアドレスを入力してください。");
  }
  if (!password) {
    return snapshotSignedOut(serverUrl, "パスワードを入力してください。");
  }

  return withParkedTokens(async () => {
    const vault = await ensureVaultInitialized(store, storage, cachedDefaultServer, nowMs);
    const hasExisting = Boolean(getActiveAccount(vault, serverUrl));
    const gen = bumpAuthGen();

    try {
      const auth = await callUnary({
        serverUrl,
        method: AuthService.method.signIn,
        input: {
          identifier,
          password,
          totpCode: "",
          client: defaultClientInfo(DEFAULT_LOCALE),
          addAccount: hasExisting,
        },
        expectedGen: gen,
      });

      if (auth.mfaRequired) {
        return snapshotSignedOut(serverUrl, "2段階認証コードの入力が必要です。");
      }

      const acc = vaultAccountFromAuth(identifier.replace(/^@/, ""), auth, nowMs);
      let me = auth.me ?? null;
      if (!me) {
        try {
          const meRes = await callUnary({
            serverUrl,
            method: AccountService.method.getMe,
            input: {},
            token: acc.token,
            expectedGen: gen,
          });
          me = meRes.me ?? null;
        } catch (err) {
          if (isBakeError(err)) throw err;
        }
      }

      await runBeforeLeave();
      runForget();
      cachedMe = me;

      const updatedAcc = me
        ? {
            ...acc,
            accountId: me.user?.id || acc.accountId,
            handle: me.user?.handle || acc.handle,
            displayName: me.user?.displayName || acc.displayName,
            avatarUrl: me.user?.avatar?.url || acc.avatarUrl,
          }
        : acc;
      const nextVault = upsertAccountInVault(vault, serverUrl, updatedAcc, true);
      writeVault(store, nextVault);
      const out = snapshotFromAccount(serverUrl, updatedAcc, me);
      hydratedSnapshot = out;
      return out;
    } catch (error) {
      if (isBakeError(error)) throw error;
      return snapshotSignedOut(serverUrl, toUserErrorMessage(error));
    }
  });
}

export async function signUp(
  args: [string, string, string, string, string, string, string, string, number],
  store: Store,
  storage: Storage,
): Promise<SessionSnapshot> {
  const [
    rawServerUrl,
    rawHandle,
    rawDisplayName,
    rawEmail,
    password,
    rawYear,
    rawMonth,
    rawDay,
    nowMs,
  ] = args;
  const norm = normalizeServerUrl(rawServerUrl || cachedDefaultServer);
  if (!norm.ok) {
    return snapshotSignedOut(cachedDefaultServer, norm.reason);
  }
  const serverUrl = norm.url;
  const handle = rawHandle.trim().replace(/^@/, "");
  const displayName = rawDisplayName.trim() || handle;
  const email = rawEmail.trim() || `${handle}@example.invalid`;

  if (!/^[a-zA-Z0-9_]{3,32}$/.test(handle)) {
    return snapshotSignedOut(
      serverUrl,
      "ハンドルは3〜32文字の半角英数字とアンダースコアのみ使用できます。",
    );
  }
  if (password.length < 8) {
    return snapshotSignedOut(serverUrl, "パスワードは8文字以上で入力してください。");
  }
  const age = evaluateBirthdate(
    parseStrictInt(rawYear),
    parseStrictInt(rawMonth),
    parseStrictInt(rawDay),
    nowMs,
  );
  if (!age.valid) {
    return snapshotSignedOut(serverUrl, "正しい生年月日を入力してください。");
  }
  if (age.tooYoung) {
    return {
      ...snapshotSignedOut(serverUrl, "13歳未満の方はアカウントを作成できません。"),
      tooYoung: true,
    };
  }

  return withParkedTokens(async () => {
    const vault = await ensureVaultInitialized(store, storage, cachedDefaultServer, nowMs);
    const hasExisting = Boolean(getActiveAccount(vault, serverUrl));
    const gen = bumpAuthGen();

    try {
      const auth = await callUnary({
        serverUrl,
        method: AuthService.method.signUp,
        input: {
          email,
          password,
          handle,
          displayName,
          birthdate: age.isoDate,
          client: defaultClientInfo(DEFAULT_LOCALE),
          inviteCode: "",
          acceptTerms: true,
          addAccount: hasExisting,
        },
        expectedGen: gen,
      });

      const acc = vaultAccountFromAuth(handle, auth, nowMs);
      await runBeforeLeave();
      runForget();
      cachedMe = auth.me ?? null;
      const nextVault = upsertAccountInVault(vault, serverUrl, acc, true);
      writeVault(store, nextVault);
      const out = snapshotFromAccount(serverUrl, acc, cachedMe);
      hydratedSnapshot = out;
      return out;
    } catch (error) {
      if (isBakeError(error)) throw error;
      return snapshotSignedOut(serverUrl, toUserErrorMessage(error));
    }
  });
}

export async function setBirthdate(
  args: [string, string, string, number],
  store: Store,
  storage: Storage,
): Promise<SessionSnapshot> {
  const [rawYear, rawMonth, rawDay, nowMs] = args;
  return withParkedTokens(async () => {
    const vault = await ensureVaultInitialized(store, storage, cachedDefaultServer, nowMs);
    const serverUrl = getActiveServer(vault, cachedDefaultServer);
    const account = getActiveAccount(vault, serverUrl);
    if (!account) {
      return snapshotSignedOut(serverUrl, "ログインしてください。");
    }

    const evalAge = evaluateBirthdate(
      parseStrictInt(rawYear),
      parseStrictInt(rawMonth),
      parseStrictInt(rawDay),
      nowMs,
    );
    if (!evalAge.valid) {
      return snapshotFromAccount(
        serverUrl,
        account,
        cachedMe,
        "正しい生年月日を入力してください。",
      );
    }

    const gen = getAuthGen();
    try {
      const res = await callUnary({
        serverUrl,
        method: AccountService.method.setBirthdate,
        input: { birthdate: evalAge.isoDate },
        token: account.token,
        expectedGen: gen,
      });
      if (res.me) {
        cachedMe = res.me;
      } else if (cachedMe) {
        cachedMe = {
          ...cachedMe,
          birthdate: evalAge.isoDate,
          minor: evalAge.minor,
          tooYoung: evalAge.tooYoung,
        };
      }
      const out = snapshotFromAccount(serverUrl, account, cachedMe);
      hydratedSnapshot = out;
      return out;
    } catch (error) {
      if (isBakeError(error)) throw error;
      return snapshotFromAccount(serverUrl, account, cachedMe, toUserErrorMessage(error));
    }
  });
}

export async function listAccounts(_args: [], store: Store, storage: Storage) {
  const vault = await ensureVaultInitialized(store, storage, cachedDefaultServer, 0);
  const activeServer = getActiveServer(vault, cachedDefaultServer);
  return listAllSavedAccounts(vault, activeServer);
}

export async function switchAccount(
  args: [string, string, number],
  store: Store,
  storage: Storage,
): Promise<SessionSnapshot> {
  const [targetServerRaw, targetAccountId, nowMs] = args;
  const norm = normalizeServerUrl(targetServerRaw);
  return withParkedTokens(async () => {
    const vault = await ensureVaultInitialized(store, storage, cachedDefaultServer, nowMs);
    const activeServer = getActiveServer(vault, cachedDefaultServer);
    if (!norm.ok) {
      const curr = getActiveAccount(vault, activeServer);
      return curr
        ? snapshotFromAccount(activeServer, curr, cachedMe, norm.reason)
        : snapshotSignedOut(activeServer, norm.reason);
    }

    const nextVault = switchAccountInVault(vault, norm.url, targetAccountId);
    if (!nextVault) {
      const curr = getActiveAccount(vault, activeServer);
      return curr
        ? snapshotFromAccount(activeServer, curr, cachedMe, "アカウントが見つかりません。")
        : snapshotSignedOut(activeServer, "アカウントが見つかりません。");
    }

    const targetAcc = getActiveAccount(nextVault, norm.url);
    if (!targetAcc) {
      return snapshotSignedOut(norm.url, "アカウントが見つかりません。");
    }

    await runBeforeLeave();
    runForget();
    const gen = bumpAuthGen();
    cachedMe = null;

    let finalAcc = targetAcc;
    let me: Me | null = null;
    try {
      if (targetAcc.refreshToken && norm.url === activeServer) {
        const switched = await callUnary({
          serverUrl: norm.url,
          method: AuthService.method.switchAccount,
          input: {
            sessionId: targetAcc.sessionId,
            refreshToken: targetAcc.refreshToken,
            totpCode: "",
          },
          token: targetAcc.token,
          expectedGen: gen,
        });
        if (switched.accessToken) {
          finalAcc = {
            ...finalAcc,
            token: switched.accessToken,
            refreshToken: switched.refreshToken || finalAcc.refreshToken,
            sessionId: switched.sessionId || finalAcc.sessionId,
            updatedAt: nowMs,
          };
        }
        me = switched.me ?? null;
      }
      if (!me) {
        const meRes = await callUnary({
          serverUrl: norm.url,
          method: AccountService.method.getMe,
          input: {},
          token: finalAcc.token,
          expectedGen: gen,
        });
        me = meRes.me ?? null;
      }
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (error instanceof RpcError && error.code === "unauthenticated") {
        writeVault(store, removeAccountFromVault(nextVault, norm.url, targetAcc.accountId));
        const out = snapshotSignedOut(norm.url, toUserErrorMessage(error));
        hydratedSnapshot = snapshotSignedOut(norm.url);
        return out;
      }
    }

    cachedMe = me;
    const savedVault = upsertAccountInVault(nextVault, norm.url, finalAcc, true);
    writeVault(store, savedVault);
    const out = snapshotFromAccount(norm.url, finalAcc, me);
    hydratedSnapshot = out;
    return out;
  });
}

export async function signOutCurrent(
  args: [number],
  store: Store,
  storage: Storage,
): Promise<SessionSnapshot> {
  const [nowMs] = args;
  return withParkedTokens(async () => {
    const vault = await ensureVaultInitialized(store, storage, cachedDefaultServer, nowMs);
    const serverUrl = getActiveServer(vault, cachedDefaultServer);
    const active = getActiveAccount(vault, serverUrl);
    const gen = bumpAuthGen();

    await runBeforeLeave();
    await runBeforeEnd();

    if (active?.token) {
      try {
        await callUnary({
          serverUrl,
          method: AuthService.method.signOut,
          input: {
            allSessions: false,
            allAccountsOnDevice: false,
            parkedRefreshTokens: [],
          },
          token: active.token,
          expectedGen: gen,
          timeoutMs: 5000,
        });
      } catch (error) {
        if (isBakeError(error)) throw error;
      }
    }

    runForget();
    cachedMe = null;
    if (active) {
      await runForgetUser(serverUrl, active.accountId);
    }

    const updatedVault = active
      ? removeAccountFromVault(vault, serverUrl, active.accountId)
      : vault;
    const anyLeft = Object.values(updatedVault.servers).some(
      (s) => Object.keys(s.accounts).length > 0,
    );
    if (anyLeft) {
      writeVault(store, updatedVault);
    } else {
      store.forget("tokuly_vault");
    }

    const nextActive = getActiveAccount(updatedVault, serverUrl);
    if (!nextActive) {
      const out = snapshotSignedOut(serverUrl);
      hydratedSnapshot = out;
      return out;
    }

    try {
      const meRes = await callUnary({
        serverUrl,
        method: AccountService.method.getMe,
        input: {},
        token: nextActive.token,
        expectedGen: gen,
      });
      cachedMe = meRes.me ?? null;
      const out = snapshotFromAccount(serverUrl, nextActive, cachedMe);
      hydratedSnapshot = out;
      return out;
    } catch (error) {
      if (isBakeError(error)) throw error;
      const out = snapshotFromAccount(serverUrl, nextActive, null);
      hydratedSnapshot = out;
      return out;
    }
  });
}

export async function removeAccount(
  args: [string, string, number],
  store: Store,
  storage: Storage,
): Promise<SessionSnapshot> {
  const [serverRaw, accountId, nowMs] = args;
  const vault = readVault(store);
  const currentServer = getActiveServer(vault, cachedDefaultServer);
  const currentActive = getActiveAccount(vault, currentServer);
  const norm = normalizeServerUrl(serverRaw);

  if (norm.ok && norm.url === currentServer && currentActive?.accountId === accountId) {
    return signOutCurrent([nowMs], store, storage);
  }

  return withParkedTokens(async () => {
    const curVault = await ensureVaultInitialized(store, storage, cachedDefaultServer, nowMs);
    const serverUrl = norm.ok ? norm.url : currentServer;
    const target = curVault.servers[serverUrl]?.accounts[accountId];
    if (target && currentActive?.token) {
      try {
        await callUnary({
          serverUrl,
          method: AuthService.method.removeDeviceAccount,
          input: {
            sessionId: target.sessionId,
            refreshToken: target.refreshToken,
          },
          token: currentActive.token,
          timeoutMs: 5000,
        });
      } catch (error) {
        if (isBakeError(error)) throw error;
      }
    }
    await runForgetUser(serverUrl, accountId);
    const updated = removeAccountFromVault(curVault, serverUrl, accountId);
    writeVault(store, updated);

    const active = getActiveAccount(updated, currentServer);
    const out = active
      ? snapshotFromAccount(currentServer, active, cachedMe)
      : snapshotSignedOut(currentServer);
    hydratedSnapshot = out;
    return out;
  });
}

export async function requestAccountDeletion(
  args: [string, string],
  store: Store,
): Promise<{ ok: boolean; error: string }> {
  const [password, reason] = args;
  const vault = readVault(store);
  const serverUrl = getActiveServer(vault, cachedDefaultServer);
  const active = getActiveAccount(vault, serverUrl);
  if (!active) return { ok: false, error: "ログインしていません。" };

  try {
    await callUnary({
      serverUrl,
      method: AccountService.method.requestAccountDeletion,
      input: { currentPassword: password, reason },
      token: active.token,
    });
    return { ok: true, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: toUserErrorMessage(error) };
  }
}

export async function cancelAccountDeletion(
  _args: [],
  store: Store,
): Promise<{ ok: boolean; error: string }> {
  const vault = readVault(store);
  const serverUrl = getActiveServer(vault, cachedDefaultServer);
  const active = getActiveAccount(vault, serverUrl);
  if (!active) return { ok: false, error: "ログインしていません。" };

  try {
    await callUnary({
      serverUrl,
      method: AccountService.method.cancelAccountDeletion,
      input: {},
      token: active.token,
    });
    return { ok: true, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: toUserErrorMessage(error) };
  }
}

export function loadLicenses(): Array<{
  name: string;
  version: string;
  license: string;
  url: string;
  text: string;
}> {
  return licensesData.map((entry) => ({
    name: String(entry.name),
    version: String(entry.version),
    license: String(entry.license),
    url: String(entry.url),
    text: String(entry.text),
  }));
}
