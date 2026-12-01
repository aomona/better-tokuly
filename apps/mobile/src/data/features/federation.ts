import type { Store } from "../../../app.contract.d.ts";
import { SubjectType } from "../../../gen/tokuly/common/v1/common_pb.ts";
import { ReportCategory, ReportService } from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  FederationAdminService,
  FederationService,
  type FederationSettings,
  FederationUnavailableReason,
  type Instance,
  type InstanceAction,
  InstancePolicy,
  type RemoteAccount,
  type RemoteFollower,
  RemoteFollowState,
} from "../../../gen/tokuly/federation/v1/federation_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  errReply,
  formatRelativeDate,
  okReply,
  type ReplyShape,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface FederationRemoteAccountItem {
  id: string;
  actorUrl: string;
  address: string;
  host: string;
  displayName: string;
  summary: string;
  profileUrl: string;
  avatarUrl: string;
  headerUrl: string;
  bot: boolean;
  followState: string;
  followStateLabel: string;
  following: boolean;
  blocked: boolean;
  muted: boolean;
  serverHidden: boolean;
  fieldsSummary: string;
}

export interface FederationRemoteFollowerItem {
  id: string;
  actorUrl: string;
  address: string;
  host: string;
  displayName: string;
  profileUrl: string;
  followedAtMs: number;
  followedAtLabel: string;
}

export interface FederationHomeData {
  enabled: boolean;
  unavailableCode: string;
  unavailableReasonLabel: string;
  canToggle: boolean;
  minorRestricted: boolean;
  address: string;
  actorUrl: string;
  hasSigningKey: boolean;
  keyCreatedAtMs: number;
  keyCreatedAtLabel: string;
  remoteFollowerCount: number;
  remoteFollowingCount: number;
  hiddenServerCount: number;
  relayCount: number;
  deliveryStatus: string;
  deliveryStatusLabel: string;
  deliverySummary: string;
  following: FederationRemoteAccountItem[];
  followers: FederationRemoteFollowerItem[];
  hiddenHosts: string[];
  hasLastLookup: boolean;
  lastLookup: FederationRemoteAccountItem;
  error: string;
}

export interface FederationToggleReply {
  ok: boolean;
  enabled: boolean;
  address: string;
  actorUrl: string;
  keyCreatedAtLabel: string;
  error: string;
}

export interface FederationLookupReply {
  ok: boolean;
  found: boolean;
  minorRestricted: boolean;
  account: FederationRemoteAccountItem;
  error: string;
}

export interface FederationAccountActionReply {
  ok: boolean;
  actorUrl: string;
  followState: string;
  followStateLabel: string;
  blocked: boolean;
  muted: boolean;
  serverHidden: boolean;
  error: string;
}

export interface FederationRelayItem {
  id: string;
  url: string;
  host: string;
  label: string;
  actorUrl: string;
  status: string;
  statusLabel: string;
  syncDetail: string;
  addedAtMs: number;
  addedAtLabel: string;
  lastSyncedMs: number;
  lastSyncedLabel: string;
  linkedActor: boolean;
}

export interface FederationRelaysData {
  federationEnabled: boolean;
  minorRestricted: boolean;
  serverDisabled: boolean;
  connectedCount: number;
  relays: FederationRelayItem[];
  deliverySummary: string;
  error: string;
}

export interface FederationRelayActionReply {
  ok: boolean;
  relayId: string;
  url: string;
  status: string;
  statusLabel: string;
  error: string;
}

export interface FederationDomainItem {
  host: string;
  policy: string;
  policyLabel: string;
  personalRule: string;
  personalRuleLabel: string;
  hidden: boolean;
  allowlisted: boolean;
  reason: string;
  accountCount: number;
  followerCount: number;
  followingCount: number;
  interactionCount: number;
  lastSeenAtMs: number;
  lastSeenAtLabel: string;
  sourceLabel: string;
}

export interface FederationDomainActionItem {
  id: string;
  host: string;
  policyBeforeLabel: string;
  policyAfterLabel: string;
  transitionLabel: string;
  reason: string;
  staffName: string;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface FederationDomainsData {
  federationEnabled: boolean;
  minorRestricted: boolean;
  adminAvailable: boolean;
  query: string;
  filter: string;
  totalCount: number;
  hiddenCount: number;
  restrictedCount: number;
  domains: FederationDomainItem[];
  actions: FederationDomainActionItem[];
  error: string;
}

export interface FederationDomainActionReply {
  ok: boolean;
  host: string;
  hidden: boolean;
  policy: string;
  personalRule: string;
  error: string;
}

interface StoredRelayRecord {
  id: string;
  url: string;
  host: string;
  label: string;
  actorUrl: string;
  status: string;
  syncDetail: string;
  addedAtMs: number;
  lastSyncedMs: number;
}

interface StoredDomainPref {
  rule: "hidden" | "allowed" | "blocked";
  reason: string;
  updatedAtMs: number;
}

interface PersistedAccountPrefs {
  mutedActors: string[];
  relays: StoredRelayRecord[];
  domainPrefs: Record<string, StoredDomainPref>;
}

export interface FederationRuntimeSnapshot {
  accountKey: string;
  enabled: boolean;
  lastLookupAddress: string;
  mutedActors: string[];
  relayUrls: string[];
  domainPrefHosts: string[];
  adminAvailable: boolean;
}

const PREFS_STORE_PREFIX = "tokuly_federation_prefs_v1:";
const REMOTE_ADDRESS_RE = /^@?[A-Za-z0-9_.-]{1,64}@[A-Za-z0-9.-]+(?::\d+)?$/;
const HOSTNAME_RE =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+|localhost|127\.0\.0\.1)(?::\d{1,5})?$/;

const runtimeState = {
  accountKey: "",
  enabled: false,
  lastLookup: null as FederationRemoteAccountItem | null,
  mutedActors: new Set<string>(),
  relays: [] as StoredRelayRecord[],
  domainPrefs: new Map<string, StoredDomainPref>(),
  adminAvailable: false,
};

function resetFederationRuntimeState(): void {
  runtimeState.accountKey = "";
  runtimeState.enabled = false;
  runtimeState.lastLookup = null;
  runtimeState.mutedActors.clear();
  runtimeState.relays = [];
  runtimeState.domainPrefs.clear();
  runtimeState.adminAvailable = false;
}

registerForget("federation", () => {
  resetFederationRuntimeState();
});

export function getFederationRuntimeSnapshotForTests(): FederationRuntimeSnapshot {
  return {
    accountKey: runtimeState.accountKey,
    enabled: runtimeState.enabled,
    lastLookupAddress: runtimeState.lastLookup?.address ?? "",
    mutedActors: [...runtimeState.mutedActors],
    relayUrls: runtimeState.relays.map((r) => r.url),
    domainPrefHosts: [...runtimeState.domainPrefs.keys()],
    adminAvailable: runtimeState.adminAvailable,
  };
}

function accountKeyForStore(store: Store): string {
  const ctx = activeAuthContext(store);
  if (!ctx) return "";
  return `${ctx.serverUrl}::${ctx.accountId}`;
}

function hydratePrefsFromStore(store: Store, key: string): void {
  runtimeState.mutedActors.clear();
  runtimeState.relays = [];
  runtimeState.domainPrefs.clear();
  if (!key) return;
  const raw = store.get(`${PREFS_STORE_PREFIX}${key}`);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedAccountPrefs> | null;
    if (!parsed || typeof parsed !== "object") return;
    if (Array.isArray(parsed.mutedActors)) {
      for (const actor of parsed.mutedActors) {
        if (typeof actor === "string" && actor.trim()) {
          runtimeState.mutedActors.add(actor.trim());
        }
      }
    }
    if (Array.isArray(parsed.relays)) {
      for (const item of parsed.relays) {
        if (
          item &&
          typeof item === "object" &&
          typeof item.id === "string" &&
          typeof item.url === "string" &&
          typeof item.host === "string"
        ) {
          runtimeState.relays.push({
            id: item.id,
            url: item.url,
            host: item.host,
            label: typeof item.label === "string" ? item.label : item.host,
            actorUrl: typeof item.actorUrl === "string" ? item.actorUrl : "",
            status: typeof item.status === "string" ? item.status : "paused",
            syncDetail: typeof item.syncDetail === "string" ? item.syncDetail : "",
            addedAtMs: safeInt(item.addedAtMs),
            lastSyncedMs: safeInt(item.lastSyncedMs),
          });
        }
      }
    }
    if (parsed.domainPrefs && typeof parsed.domainPrefs === "object") {
      for (const [host, pref] of Object.entries(parsed.domainPrefs)) {
        if (
          pref &&
          typeof pref === "object" &&
          (pref.rule === "hidden" || pref.rule === "allowed" || pref.rule === "blocked")
        ) {
          runtimeState.domainPrefs.set(host.toLowerCase(), {
            rule: pref.rule,
            reason: typeof pref.reason === "string" ? pref.reason : "",
            updatedAtMs: safeInt(pref.updatedAtMs),
          });
        }
      }
    }
  } catch {
    // Ignore malformed persisted federation preferences.
  }
}

function persistPrefsToStore(store: Store, key: string): void {
  if (!key) return;
  const domainPrefs: Record<string, StoredDomainPref> = {};
  for (const [host, pref] of runtimeState.domainPrefs.entries()) {
    domainPrefs[host] = pref;
  }
  const payload: PersistedAccountPrefs = {
    mutedActors: [...runtimeState.mutedActors],
    relays: runtimeState.relays,
    domainPrefs,
  };
  store.set(`${PREFS_STORE_PREFIX}${key}`, JSON.stringify(payload));
}

function syncRuntimeAccount(store: Store): string {
  const nextKey = accountKeyForStore(store);
  if (runtimeState.accountKey !== nextKey) {
    resetFederationRuntimeState();
    runtimeState.accountKey = nextKey;
    hydratePrefsFromStore(store, nextKey);
  }
  return nextKey;
}

const FEDERATION_ERROR_MESSAGES_JA: Record<string, string> = {
  SIGN_IN_REQUIRED: "ログインが必要です。",
  RATE_LIMITED: "リクエストが多すぎます。しばらくしてからやり直してください。",
  FEDERATION_UNAVAILABLE: "このサーバーでは連合（ActivityPub）が無効になっています。",
  MINORS_CANNOT_FEDERATE: "18歳未満のアカウントでは連合を利用できません。",
  FEDERATION_OFF: "連合がオフになっています。設定をオンにしてから試してください。",
  INVALID_ADDRESS: "アドレスの形式が正しくありません（例: @alice@mastodon.social）。",
  REMOTE_ACCOUNT_NOT_FOUND: "外部サーバーでアカウントが見つかりませんでした。",
  REMOTE_ACCOUNT_BLOCKED: "ブロック中のためフォローできません。",
  FOLLOWING_LIMIT_REACHED: "外部アカウントのフォロー上限に達しています。",
  FOLLOWER_NOT_FOUND: "指定されたリモートフォロワーが見つかりませんでした。",
  INVALID_HOST: "有効なドメイン名（例: mastodon.social）を入力してください。",
  HIDDEN_LIMIT_REACHED: "非表示にできるサーバー数の上限（1000件）に達しています。",
  REASON_REQUIRED: "理由を1〜500文字で入力してください。",
  FORBIDDEN: "この操作にはモデレーター権限が必要です。",
};

function federationReadError(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = FEDERATION_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function federationActionError(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = FEDERATION_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return { ok: false, error: mapped };
  }
  return errReply(error);
}

function isPermissionDenied(error: unknown): boolean {
  if (!(error instanceof RpcError)) return false;
  return (
    error.code === "permission_denied" || error.tokulyCode === "FORBIDDEN" || error.status === 403
  );
}

function isUnauthenticated(error: unknown): boolean {
  if (!(error instanceof RpcError)) return false;
  return (
    error.code === "unauthenticated" ||
    error.tokulyCode === "UNAUTHENTICATED" ||
    error.tokulyCode === "SIGN_IN_REQUIRED" ||
    error.status === 401
  );
}

function isIgnorableSubcallError(error: unknown): boolean {
  if (!(error instanceof RpcError)) return false;
  return error.tokulyCode === "FEDERATION_OFF" || error.code === "failed_precondition";
}

function hostFromUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    return new URL(trimmed).host.toLowerCase();
  } catch {
    return "";
  }
}

function hostFromAddress(address: string): string {
  const clean = address.trim().replace(/^@+/, "");
  const atIdx = clean.indexOf("@");
  if (atIdx < 0) return "";
  return clean.slice(atIdx + 1).toLowerCase();
}

export function normalizeFederationHost(
  raw: string,
): { ok: true; host: string } | { ok: false; error: string } {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) {
    return { ok: false, error: "ドメイン名（ホスト）を入力してください。" };
  }
  let candidate = trimmed;
  if (/^https?:\/\//i.test(candidate)) {
    candidate = hostFromUrl(candidate);
  } else {
    if (candidate.startsWith("@")) {
      const fromAddr = hostFromAddress(candidate);
      if (fromAddr) candidate = fromAddr;
    }
    const slashIdx = candidate.indexOf("/");
    if (slashIdx >= 0) candidate = candidate.slice(0, slashIdx);
  }
  if (!candidate || !HOSTNAME_RE.test(candidate)) {
    return { ok: false, error: "有効なドメイン名（例: mastodon.social）を入力してください。" };
  }
  return { ok: true, host: candidate };
}

function normalizeRemoteLookupInput(
  raw: string,
): { ok: true; address: string; isUrl: boolean } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "相手のアドレス（例: @alice@mastodon.social）を入力してください。" };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (!parsed.hostname) {
        return { ok: false, error: "有効なアクターURLを入力してください。" };
      }
      return { ok: true, address: parsed.toString(), isUrl: true };
    } catch {
      return { ok: false, error: "有効なアクターURLを入力してください。" };
    }
  }
  if (!REMOTE_ADDRESS_RE.test(trimmed)) {
    return {
      ok: false,
      error: "アドレスの形式が正しくありません（例: @alice@mastodon.social）。",
    };
  }
  const normalized = trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
  return { ok: true, address: normalized, isUrl: false };
}

function normalizeRelayUrl(
  raw: string,
):
  | { ok: true; url: string; host: string; isRemoteAddress: boolean }
  | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "リレーサーバーのURLを入力してください。" };
  }
  if (REMOTE_ADDRESS_RE.test(trimmed)) {
    const addr = trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
    const host = hostFromAddress(addr);
    if (!host) {
      return { ok: false, error: "有効なリレーアドレスを入力してください。" };
    }
    return { ok: true, url: addr, host, isRemoteAddress: true };
  }

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const isLoopback = /^(localhost|127\.0\.0\.1)(?::\d{1,5})?(?:\/.*)?$/i.test(trimmed);
  const withScheme = hasScheme ? trimmed : `${isLoopback ? "http" : "https"}://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { ok: false, error: "有効なリレーURL形式で入力してください。" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "http または https のリレーURLを指定してください。" };
  }
  if (parsed.username || parsed.password || !parsed.hostname) {
    return { ok: false, error: "有効なリレーURL（ホスト名を含む）を指定してください。" };
  }
  const pathname = parsed.pathname === "/" ? "/inbox" : parsed.pathname.replace(/\/+$/, "");
  return {
    ok: true,
    url: `${parsed.origin}${pathname}`,
    host: parsed.host.toLowerCase(),
    isRemoteAddress: false,
  };
}

function followStateCode(state: RemoteFollowState | undefined): string {
  switch (state) {
    case RemoteFollowState.PENDING:
      return "pending";
    case RemoteFollowState.FOLLOWING:
      return "following";
    default:
      return "none";
  }
}

function followStateLabel(state: RemoteFollowState | undefined): string {
  switch (state) {
    case RemoteFollowState.PENDING:
      return "承認待ち";
    case RemoteFollowState.FOLLOWING:
      return "フォロー中";
    default:
      return "未フォロー";
  }
}

function unavailableCode(
  reason: FederationUnavailableReason | undefined,
  isMinor: boolean,
): string {
  if (isMinor || reason === FederationUnavailableReason.MINOR) return "minor";
  if (reason === FederationUnavailableReason.SERVER) return "server";
  return "none";
}

function unavailableReasonLabel(code: string): string {
  switch (code) {
    case "minor":
      return "18歳未満（または生年月日未設定）のため連合は利用できません。";
    case "server":
      return "このサーバーでは管理設定により連合が無効化されています。";
    default:
      return "";
  }
}

function policyCode(policy: InstancePolicy | undefined): string {
  switch (policy) {
    case InstancePolicy.SILENCE:
      return "silence";
    case InstancePolicy.LIMIT:
      return "limit";
    case InstancePolicy.SUSPEND:
      return "suspend";
    default:
      return "none";
  }
}

function policyLabel(policy: InstancePolicy | undefined): string {
  switch (policy) {
    case InstancePolicy.SILENCE:
      return "サイレンス";
    case InstancePolicy.LIMIT:
      return "制限";
    case InstancePolicy.SUSPEND:
      return "停止";
    default:
      return "制限なし";
  }
}

function personalRuleLabel(rule: string): string {
  switch (rule) {
    case "hidden":
      return "個人で非表示";
    case "blocked":
      return "個人ブロック";
    case "allowed":
      return "個人で許可";
    default:
      return "標準";
  }
}

export function emptyRemoteAccountItem(): FederationRemoteAccountItem {
  return {
    id: "",
    actorUrl: "",
    address: "",
    host: "",
    displayName: "",
    summary: "",
    profileUrl: "",
    avatarUrl: "",
    headerUrl: "",
    bot: false,
    followState: "none",
    followStateLabel: "未フォロー",
    following: false,
    blocked: false,
    muted: false,
    serverHidden: false,
    fieldsSummary: "",
  };
}

function toRemoteAccountItem(account: RemoteAccount): FederationRemoteAccountItem {
  const actorUrl = account.actorUrl ?? "";
  const address = account.address ?? "";
  const host =
    hostFromAddress(address) || hostFromUrl(actorUrl) || hostFromUrl(account.profileUrl ?? "");
  const displayName = (account.displayName ?? "").trim() || address || actorUrl || "外部アカウント";
  const fieldsSummary = (account.fields ?? [])
    .map((f) => `${(f.name ?? "").trim()}: ${(f.value ?? "").trim()}`)
    .filter((line) => line !== ":")
    .join("\n");
  const stateCode = followStateCode(account.followState);
  return {
    id: account.id ?? "",
    actorUrl,
    address,
    host,
    displayName,
    summary: account.summary ?? "",
    profileUrl: account.profileUrl ?? "",
    avatarUrl: account.avatar?.url ?? "",
    headerUrl: account.header?.url ?? "",
    bot: Boolean(account.bot),
    followState: stateCode,
    followStateLabel: followStateLabel(account.followState),
    following: stateCode !== "none",
    blocked: Boolean(account.blocked),
    muted: actorUrl ? runtimeState.mutedActors.has(actorUrl) : false,
    serverHidden: Boolean(account.serverHidden),
    fieldsSummary,
  };
}

function toRemoteFollowerItem(follower: RemoteFollower, idx: number): FederationRemoteFollowerItem {
  const actorUrl = follower.actorUrl ?? "";
  const address = follower.address ?? "";
  const host =
    hostFromAddress(address) || hostFromUrl(actorUrl) || hostFromUrl(follower.profileUrl ?? "");
  const followedAtMs = timestampToEpochMs(follower.followedAt);
  return {
    id: (follower.id ?? "").trim() || actorUrl || address || `follower-${idx}`,
    actorUrl,
    address,
    host,
    displayName: (follower.displayName ?? "").trim() || address || "リモートフォロワー",
    profileUrl: follower.profileUrl ?? "",
    followedAtMs,
    followedAtLabel: formatRelativeDate(followedAtMs),
  };
}

function toReportCategory(categoryKey: string): ReportCategory {
  switch (categoryKey.trim().toLowerCase()) {
    case "harassment":
      return ReportCategory.HARASSMENT;
    case "hate":
      return ReportCategory.HATE;
    case "sexual":
      return ReportCategory.SEXUAL;
    case "violence":
      return ReportCategory.VIOLENCE;
    case "illegal":
      return ReportCategory.ILLEGAL;
    case "other":
      return ReportCategory.OTHER;
    default:
      return ReportCategory.SPAM;
  }
}

function deliveryStatusFromSettings(
  settings: FederationSettings | undefined,
  minorRestricted: boolean,
): { status: string; label: string; summary: string } {
  if (minorRestricted) {
    return {
      status: "minor_restricted",
      label: "未成年保護により制限中",
      summary:
        "18歳未満の保護ルールにより、外部サーバーとの公開配信やリモートフォローは無効化されています。",
    };
  }
  if (settings?.unavailableReason === FederationUnavailableReason.SERVER) {
    return {
      status: "server_disabled",
      label: "サーバー無効",
      summary: "このサーバーの運営設定により ActivityPub 連合は停止しています。",
    };
  }
  if (settings?.enabled) {
    const followers = safeInt(settings.remoteFollowerCount);
    const following = safeInt(settings.remoteFollowingCount);
    return {
      status: "active",
      label: "配信正常",
      summary: `「みんなに公開」のノートのみ ActivityPub で配信されます（外部フォロワー ${followers}人 / フォロー中 ${following}人）。`,
    };
  }
  return {
    status: "off",
    label: "停止中",
    summary: "現在ほかのサーバーへは公開されていません。オンにすると公開ノートが配信されます。",
  };
}

function relayStatusForRecord(
  record: StoredRelayRecord,
  federationEnabled: boolean,
  minorRestricted: boolean,
  serverDisabled: boolean,
  hiddenHosts: Set<string>,
  instancePolicies: Map<string, InstancePolicy>,
): FederationRelayItem {
  const policy = instancePolicies.get(record.host);
  let status = record.status || "connected";
  let statusLabel = "接続中";
  let syncDetail = record.syncDetail || "ActivityPub 配信対象として登録済み";

  if (minorRestricted) {
    status = "restricted";
    statusLabel = "未成年保護停止";
    syncDetail = "未成年保護モードのため外部リレー配信は停止中";
  } else if (serverDisabled) {
    status = "restricted";
    statusLabel = "サーバー無効";
    syncDetail = "サーバー側の連合設定が無効です";
  } else if (policy === InstancePolicy.SUSPEND) {
    status = "restricted";
    statusLabel = "インスタンス停止";
    syncDetail = "このドメインはサーバー管理者により停止されています";
  } else if (policy === InstancePolicy.LIMIT) {
    status = "restricted";
    statusLabel = "制限中";
    syncDetail = "新規フォローが制限されているドメインです";
  } else if (hiddenHosts.has(record.host)) {
    status = "hidden";
    statusLabel = "非表示中";
    syncDetail = "個人設定で非表示中のドメインです";
  } else if (!federationEnabled) {
    status = "paused";
    statusLabel = "連合オフ（待機）";
    syncDetail = "アカウントの連合をオンにすると同期を開始します";
  } else if (record.status === "error") {
    status = "error";
    statusLabel = "エラー";
  } else {
    status = "connected";
    statusLabel = "接続中";
  }

  return {
    id: record.id,
    url: record.url,
    host: record.host,
    label: record.label || record.host,
    actorUrl: record.actorUrl,
    status,
    statusLabel,
    syncDetail,
    addedAtMs: record.addedAtMs,
    addedAtLabel: formatRelativeDate(record.addedAtMs),
    lastSyncedMs: record.lastSyncedMs,
    lastSyncedLabel: formatRelativeDate(record.lastSyncedMs),
    linkedActor: Boolean(record.actorUrl),
  };
}

export async function federationLoadHome(
  args: [number, boolean] | [number] | [],
  store: Store,
): Promise<FederationHomeData> {
  const propMinor = Boolean(args[1]);
  const emptyLookup = emptyRemoteAccountItem();
  try {
    syncRuntimeAccount(store);
    const settingsRes = await callAuthedUnary(
      store,
      FederationService.method.getFederationSettings,
      {},
    );
    const s = settingsRes.settings;
    const unavail = unavailableCode(s?.unavailableReason, propMinor);
    const minorRestricted = unavail === "minor";
    const enabled = minorRestricted ? false : Boolean(s?.enabled);
    runtimeState.enabled = enabled;

    const [followingRes, followersRes, hiddenRes] = await Promise.all([
      callAuthedUnary(store, FederationService.method.listRemoteFollowing, {
        page: { limit: 30, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        if (isIgnorableSubcallError(err)) return null;
        return null;
      }),
      callAuthedUnary(store, FederationService.method.listRemoteFollowers, {
        page: { limit: 30, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        if (isIgnorableSubcallError(err)) return null;
        return null;
      }),
      callAuthedUnary(store, FederationService.method.listHiddenRemoteServers, {
        page: { limit: 50, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        return null;
      }),
    ]);

    const following = (followingRes?.accounts ?? [])
      .filter((a) => Boolean(a.actorUrl))
      .map(toRemoteAccountItem);
    const followers = (followersRes?.followers ?? [])
      .filter((f) => Boolean(f.id || f.actorUrl || f.address))
      .map(toRemoteFollowerItem);
    const hiddenHosts = (hiddenRes?.hosts ?? []).filter((h) => h.trim().length > 0);
    const keyCreatedAtMs = timestampToEpochMs(s?.keyCreatedAt);
    const delivery = deliveryStatusFromSettings(s, minorRestricted);

    const lastLookup = runtimeState.lastLookup
      ? {
          ...runtimeState.lastLookup,
          muted: runtimeState.lastLookup.actorUrl
            ? runtimeState.mutedActors.has(runtimeState.lastLookup.actorUrl)
            : false,
          serverHidden: runtimeState.lastLookup.host
            ? hiddenHosts.includes(runtimeState.lastLookup.host)
            : runtimeState.lastLookup.serverHidden,
        }
      : emptyLookup;

    return {
      enabled,
      unavailableCode: unavail,
      unavailableReasonLabel: unavailableReasonLabel(unavail),
      canToggle: unavail === "none",
      minorRestricted,
      address: s?.address ?? "",
      actorUrl: s?.actorUrl ?? "",
      hasSigningKey: keyCreatedAtMs > 0 || Boolean(s?.actorUrl),
      keyCreatedAtMs,
      keyCreatedAtLabel: formatRelativeDate(keyCreatedAtMs),
      remoteFollowerCount:
        safeInt(s?.remoteFollowerCount) > 0 ? safeInt(s?.remoteFollowerCount) : followers.length,
      remoteFollowingCount:
        safeInt(s?.remoteFollowingCount) > 0 ? safeInt(s?.remoteFollowingCount) : following.length,
      hiddenServerCount: hiddenHosts.length,
      relayCount: runtimeState.relays.length,
      deliveryStatus: delivery.status,
      deliveryStatusLabel: delivery.label,
      deliverySummary: delivery.summary,
      following,
      followers,
      hiddenHosts,
      hasLastLookup: Boolean(runtimeState.lastLookup && lastLookup.actorUrl),
      lastLookup,
      error: "",
    };
  } catch (error) {
    return {
      enabled: false,
      unavailableCode: propMinor ? "minor" : "none",
      unavailableReasonLabel: propMinor ? unavailableReasonLabel("minor") : "",
      canToggle: false,
      minorRestricted: propMinor,
      address: "",
      actorUrl: "",
      hasSigningKey: false,
      keyCreatedAtMs: 0,
      keyCreatedAtLabel: "",
      remoteFollowerCount: 0,
      remoteFollowingCount: 0,
      hiddenServerCount: 0,
      relayCount: 0,
      deliveryStatus: propMinor ? "minor_restricted" : "off",
      deliveryStatusLabel: propMinor ? "未成年保護により制限中" : "読込エラー",
      deliverySummary: "",
      following: [],
      followers: [],
      hiddenHosts: [],
      hasLastLookup: false,
      lastLookup: emptyLookup,
      error: federationReadError(error),
    };
  }
}

export async function federationToggleEnabled(
  args: [boolean, boolean] | [boolean],
  store: Store,
): Promise<FederationToggleReply> {
  const enabled = Boolean(args[0]);
  const isMinor = Boolean(args[1]);
  if (isMinor && enabled) {
    return {
      ok: false,
      enabled: false,
      address: "",
      actorUrl: "",
      keyCreatedAtLabel: "",
      error: "18歳未満のアカウントでは外部サーバーとの連合を有効にできません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, FederationService.method.updateFederationSettings, {
      enabled,
    });
    const s = res.settings;
    const nextEnabled = Boolean(s?.enabled ?? enabled);
    runtimeState.enabled = nextEnabled;
    if (!nextEnabled) {
      runtimeState.lastLookup = null;
    }
    return {
      ok: true,
      enabled: nextEnabled,
      address: s?.address ?? "",
      actorUrl: s?.actorUrl ?? "",
      keyCreatedAtLabel: formatRelativeDate(timestampToEpochMs(s?.keyCreatedAt)),
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      enabled: false,
      address: "",
      actorUrl: "",
      keyCreatedAtLabel: "",
      error: reply.error,
    };
  }
}

export async function federationRotateKey(
  args: [boolean] | [],
  store: Store,
): Promise<FederationToggleReply> {
  const isMinor = Boolean(args[0]);
  if (isMinor) {
    return {
      ok: false,
      enabled: false,
      address: "",
      actorUrl: "",
      keyCreatedAtLabel: "",
      error: "18歳未満のアカウントでは署名鍵の更新はできません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, FederationService.method.rotateFederationKey, {});
    const s = res.settings;
    return {
      ok: true,
      enabled: Boolean(s?.enabled ?? true),
      address: s?.address ?? "",
      actorUrl: s?.actorUrl ?? "",
      keyCreatedAtLabel: formatRelativeDate(timestampToEpochMs(s?.keyCreatedAt)),
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      enabled: false,
      address: "",
      actorUrl: "",
      keyCreatedAtLabel: "",
      error: reply.error,
    };
  }
}

export async function federationLookupAccount(
  args: [string, boolean] | [string],
  store: Store,
): Promise<FederationLookupReply> {
  const rawAddress = args[0] ?? "";
  const isMinor = Boolean(args[1]);
  if (isMinor) {
    return {
      ok: false,
      found: false,
      minorRestricted: true,
      account: emptyRemoteAccountItem(),
      error: "未成年保護モードでは外部アカウントの検索・フォローは利用できません。",
    };
  }
  const normalized = normalizeRemoteLookupInput(rawAddress);
  if (!normalized.ok) {
    return {
      ok: false,
      found: false,
      minorRestricted: false,
      account: emptyRemoteAccountItem(),
      error: normalized.error,
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, FederationService.method.lookUpRemoteAccount, {
      address: normalized.address,
    });
    if (!res.account || (!res.account.actorUrl && !res.account.address)) {
      return {
        ok: false,
        found: false,
        minorRestricted: false,
        account: emptyRemoteAccountItem(),
        error: "外部サーバーでアカウントが見つかりませんでした。",
      };
    }
    const item = toRemoteAccountItem(res.account);
    runtimeState.lastLookup = item;
    return {
      ok: true,
      found: true,
      minorRestricted: false,
      account: item,
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      found: false,
      minorRestricted: false,
      account: emptyRemoteAccountItem(),
      error: reply.error,
    };
  }
}

export async function federationFollowRemote(
  args: [string, boolean] | [string],
  store: Store,
): Promise<FederationAccountActionReply> {
  const actorUrl = (args[0] ?? "").trim();
  const isMinor = Boolean(args[1]);
  if (isMinor) {
    return {
      ok: false,
      actorUrl,
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: "未成年保護モードでは外部アカウントをフォローできません。",
    };
  }
  if (!actorUrl) {
    return {
      ok: false,
      actorUrl: "",
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: "対象のアクターURLが指定されていません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, FederationService.method.followRemoteAccount, {
      actorUrl,
    });
    const item = res.account ? toRemoteAccountItem(res.account) : null;
    const state = item?.followState ?? "pending";
    const stateLabel = item?.followStateLabel ?? "承認待ち";
    if (runtimeState.lastLookup?.actorUrl === actorUrl) {
      runtimeState.lastLookup = item ?? {
        ...runtimeState.lastLookup,
        followState: state,
        followStateLabel: stateLabel,
        following: true,
      };
    }
    return {
      ok: true,
      actorUrl,
      followState: state,
      followStateLabel: stateLabel,
      blocked: item?.blocked ?? false,
      muted: runtimeState.mutedActors.has(actorUrl),
      serverHidden: item?.serverHidden ?? false,
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      actorUrl,
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: reply.error,
    };
  }
}

export async function federationUnfollowRemote(
  args: [string],
  store: Store,
): Promise<FederationAccountActionReply> {
  const actorUrl = (args[0] ?? "").trim();
  if (!actorUrl) {
    return {
      ok: false,
      actorUrl: "",
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: "対象のアクターURLが指定されていません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, FederationService.method.unfollowRemoteAccount, { actorUrl });
    if (runtimeState.lastLookup?.actorUrl === actorUrl) {
      runtimeState.lastLookup = {
        ...runtimeState.lastLookup,
        followState: "none",
        followStateLabel: "未フォロー",
        following: false,
      };
    }
    return {
      ok: true,
      actorUrl,
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: runtimeState.mutedActors.has(actorUrl),
      serverHidden: false,
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      actorUrl,
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: reply.error,
    };
  }
}

export async function federationSetRemoteBlock(
  args: [string, boolean],
  store: Store,
): Promise<FederationAccountActionReply> {
  const actorUrl = (args[0] ?? "").trim();
  const block = Boolean(args[1]);
  if (!actorUrl) {
    return {
      ok: false,
      actorUrl: "",
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: "対象のアクターURLが指定されていません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    if (block) {
      await callAuthedUnary(store, FederationService.method.blockRemoteAccount, { actorUrl });
    } else {
      await callAuthedUnary(store, FederationService.method.unblockRemoteAccount, { actorUrl });
    }
    if (runtimeState.lastLookup?.actorUrl === actorUrl) {
      runtimeState.lastLookup = {
        ...runtimeState.lastLookup,
        blocked: block,
        followState: block ? "none" : runtimeState.lastLookup.followState,
        followStateLabel: block ? "未フォロー" : runtimeState.lastLookup.followStateLabel,
        following: block ? false : runtimeState.lastLookup.following,
      };
    }
    return {
      ok: true,
      actorUrl,
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: block,
      muted: runtimeState.mutedActors.has(actorUrl),
      serverHidden: false,
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      actorUrl,
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: reply.error,
    };
  }
}

export async function federationSetRemoteMute(
  args: [string, boolean],
  store: Store,
): Promise<FederationAccountActionReply> {
  const actorUrl = (args[0] ?? "").trim();
  const mute = Boolean(args[1]);
  if (!actorUrl) {
    return {
      ok: false,
      actorUrl: "",
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: "対象のアクターURLが指定されていません。",
    };
  }
  try {
    const key = syncRuntimeAccount(store);
    await callAuthedUnary(store, FederationService.method.getFederationSettings, {});
    if (mute) {
      runtimeState.mutedActors.add(actorUrl);
    } else {
      runtimeState.mutedActors.delete(actorUrl);
    }
    persistPrefsToStore(store, key);
    if (runtimeState.lastLookup?.actorUrl === actorUrl) {
      runtimeState.lastLookup = {
        ...runtimeState.lastLookup,
        muted: mute,
      };
    }
    return {
      ok: true,
      actorUrl,
      followState:
        runtimeState.lastLookup?.actorUrl === actorUrl
          ? runtimeState.lastLookup.followState
          : "none",
      followStateLabel:
        runtimeState.lastLookup?.actorUrl === actorUrl
          ? runtimeState.lastLookup.followStateLabel
          : "未フォロー",
      blocked:
        runtimeState.lastLookup?.actorUrl === actorUrl ? runtimeState.lastLookup.blocked : false,
      muted: mute,
      serverHidden: false,
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      actorUrl,
      followState: "none",
      followStateLabel: "未フォロー",
      blocked: false,
      muted: false,
      serverHidden: false,
      error: reply.error,
    };
  }
}

export async function federationRemoveFollower(
  args: [string, boolean],
  store: Store,
): Promise<ReplyShape> {
  const followerId = (args[0] ?? "").trim();
  const block = Boolean(args[1]);
  if (!followerId) {
    return { ok: false, error: "フォロワーIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, FederationService.method.removeRemoteFollower, {
      followerId,
      block,
    });
    return okReply();
  } catch (error) {
    return federationActionError(error);
  }
}

export async function federationReportRemoteAccount(
  args: [string, string, string, boolean],
  store: Store,
): Promise<ReplyShape> {
  const accountId = (args[0] ?? "").trim();
  const categoryKey = args[1] ?? "spam";
  const text = (args[2] ?? "").trim().slice(0, 1000);
  const forwardToRemote = Boolean(args[3]);
  if (!accountId) {
    return { ok: false, error: "通報対象のアカウントIDが見つかりませんでした。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, ReportService.method.createReport, {
      subject: {
        type: SubjectType.REMOTE_ACCOUNT,
        id: accountId,
      },
      category: toReportCategory(categoryKey),
      text,
      forwardToRemote,
    });
    return okReply();
  } catch (error) {
    return federationActionError(error);
  }
}

async function fetchBestEffortInstancePolicies(
  store: Store,
  query = "",
): Promise<{ adminAvailable: boolean; instances: Instance[] }> {
  try {
    const res = await callAuthedUnary(store, FederationAdminService.method.listInstances, {
      query,
      page: { limit: 100, cursor: "" },
    });
    runtimeState.adminAvailable = true;
    return { adminAvailable: true, instances: res.instances ?? [] };
  } catch (error) {
    if (isBakeError(error)) throw error;
    if (isUnauthenticated(error)) throw error;
    if (isPermissionDenied(error)) {
      runtimeState.adminAvailable = false;
      return { adminAvailable: false, instances: [] };
    }
    return { adminAvailable: false, instances: [] };
  }
}

export async function federationLoadRelays(
  args: [number, boolean] | [number] | [],
  store: Store,
): Promise<FederationRelaysData> {
  const propMinor = Boolean(args[1]);
  try {
    syncRuntimeAccount(store);
    const settingsRes = await callAuthedUnary(
      store,
      FederationService.method.getFederationSettings,
      {},
    );
    const s = settingsRes.settings;
    const minorRestricted = propMinor || s?.unavailableReason === FederationUnavailableReason.MINOR;
    const serverDisabled = s?.unavailableReason === FederationUnavailableReason.SERVER;
    const federationEnabled = !minorRestricted && !serverDisabled && Boolean(s?.enabled);

    const [followingRes, hiddenRes, adminRes] = await Promise.all([
      callAuthedUnary(store, FederationService.method.listRemoteFollowing, {
        page: { limit: 50, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        return null;
      }),
      callAuthedUnary(store, FederationService.method.listHiddenRemoteServers, {
        page: { limit: 100, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        return null;
      }),
      fetchBestEffortInstancePolicies(store),
    ]);

    const hiddenHosts = new Set((hiddenRes?.hosts ?? []).map((h) => h.toLowerCase()));
    const policyMap = new Map<string, InstancePolicy>();
    for (const inst of adminRes.instances) {
      if (inst.host) {
        policyMap.set(inst.host.toLowerCase(), inst.policy);
      }
    }

    const items: FederationRelayItem[] = [];
    const seenUrls = new Set<string>();
    for (const rec of runtimeState.relays) {
      seenUrls.add(rec.url.toLowerCase());
      items.push(
        relayStatusForRecord(
          rec,
          federationEnabled,
          minorRestricted,
          serverDisabled,
          hiddenHosts,
          policyMap,
        ),
      );
    }

    // Surface bot/relay accounts already followed via FederationService.
    for (const acc of followingRes?.accounts ?? []) {
      if (!acc.bot) continue;
      const addr = acc.address ?? "";
      const actorUrl = acc.actorUrl ?? "";
      if (!addr && !actorUrl) continue;
      const keyUrl = (actorUrl || addr).toLowerCase();
      if (seenUrls.has(keyUrl)) continue;
      const host = hostFromAddress(addr) || hostFromUrl(actorUrl);
      if (!host) continue;
      seenUrls.add(keyUrl);
      items.push(
        relayStatusForRecord(
          {
            id: `actor:${actorUrl || addr}`,
            url: actorUrl || addr,
            host,
            label: (acc.displayName ?? "").trim() || addr || host,
            actorUrl,
            status: acc.followState === RemoteFollowState.FOLLOWING ? "connected" : "paused",
            syncDetail:
              acc.followState === RemoteFollowState.PENDING
                ? "リモートサーバーの承認待ち"
                : "リモートBot/リレーアカウントをフォロー中",
            addedAtMs: 0,
            lastSyncedMs: 0,
          },
          federationEnabled,
          minorRestricted,
          serverDisabled,
          hiddenHosts,
          policyMap,
        ),
      );
    }

    const connectedCount = items.filter((r) => r.status === "connected").length;
    const deliverySummary = minorRestricted
      ? "未成年保護モードが有効なため、リレーサーバーとの通信は停止しています。"
      : serverDisabled
        ? "サーバー設定により連合が無効化されています。"
        : federationEnabled
          ? `公開ノートが有効なリレーと連携可能です（接続中 ${connectedCount}件 / 登録 ${items.length}件）。`
          : "連合設定がオフのため、登録したリレーは待機状態で保持されます。";

    return {
      federationEnabled,
      minorRestricted,
      serverDisabled,
      connectedCount,
      relays: items,
      deliverySummary,
      error: "",
    };
  } catch (error) {
    return {
      federationEnabled: false,
      minorRestricted: propMinor,
      serverDisabled: false,
      connectedCount: 0,
      relays: [],
      deliverySummary: "",
      error: federationReadError(error),
    };
  }
}

export async function federationSubscribeRelay(
  args: [string, string, number, boolean] | [string, string, number],
  store: Store,
): Promise<FederationRelayActionReply> {
  const rawUrl = args[0] ?? "";
  const rawLabel = (args[1] ?? "").trim();
  const nowMs = safeInt(args[2]);
  const isMinor = Boolean(args[3]);

  if (isMinor) {
    return {
      ok: false,
      relayId: "",
      url: rawUrl.trim(),
      status: "restricted",
      statusLabel: "未成年保護停止",
      error: "未成年保護モードでは外部リレーサーバーを追加できません。",
    };
  }

  const parsed = normalizeRelayUrl(rawUrl);
  if (!parsed.ok) {
    return {
      ok: false,
      relayId: "",
      url: rawUrl.trim(),
      status: "error",
      statusLabel: "エラー",
      error: parsed.error,
    };
  }

  try {
    const key = syncRuntimeAccount(store);
    const settingsRes = await callAuthedUnary(
      store,
      FederationService.method.getFederationSettings,
      {},
    );
    const s = settingsRes.settings;
    if (s?.unavailableReason === FederationUnavailableReason.MINOR) {
      return {
        ok: false,
        relayId: "",
        url: parsed.url,
        status: "restricted",
        statusLabel: "未成年保護停止",
        error: "18歳未満のアカウントでは外部リレーを利用できません。",
      };
    }
    if (s?.unavailableReason === FederationUnavailableReason.SERVER) {
      return {
        ok: false,
        relayId: "",
        url: parsed.url,
        status: "restricted",
        statusLabel: "サーバー無効",
        error: "このサーバーでは連合が無効のためリレーを登録できません。",
      };
    }

    // Check if the host is suspended by instance admin policy (best-effort).
    const adminRes = await fetchBestEffortInstancePolicies(store, parsed.host);
    const matchedInstance = adminRes.instances.find((i) => i.host.toLowerCase() === parsed.host);
    if (matchedInstance?.policy === InstancePolicy.SUSPEND) {
      return {
        ok: false,
        relayId: "",
        url: parsed.url,
        status: "restricted",
        statusLabel: "停止ドメイン",
        error: `${parsed.host} はサーバー管理者により連合停止されています。`,
      };
    }

    let linkedActorUrl = "";
    if (s?.enabled && parsed.isRemoteAddress) {
      try {
        const lookup = await callAuthedUnary(store, FederationService.method.lookUpRemoteAccount, {
          address: parsed.url,
        });
        if (lookup.account?.actorUrl) {
          linkedActorUrl = lookup.account.actorUrl;
          await callAuthedUnary(store, FederationService.method.followRemoteAccount, {
            actorUrl: linkedActorUrl,
          });
        }
      } catch (subErr) {
        if (isBakeError(subErr)) throw subErr;
        if (isUnauthenticated(subErr)) throw subErr;
      }
    }

    const federationEnabled = Boolean(s?.enabled);
    const nextStatus = federationEnabled ? "connected" : "paused";
    const nextStatusLabel = federationEnabled ? "接続中" : "連合オフ（待機）";
    const id = `relay:${parsed.url}`;
    const existingIdx = runtimeState.relays.findIndex(
      (r) => r.id === id || r.url.toLowerCase() === parsed.url.toLowerCase(),
    );
    const nextRecord: StoredRelayRecord = {
      id,
      url: parsed.url,
      host: parsed.host,
      label: rawLabel || parsed.host,
      actorUrl: linkedActorUrl,
      status: nextStatus,
      syncDetail: federationEnabled
        ? "リレー登録完了・配信待機中"
        : "アカウントの連合をオンにすると同期を開始します",
      addedAtMs: existingIdx >= 0 ? (runtimeState.relays[existingIdx]?.addedAtMs ?? nowMs) : nowMs,
      lastSyncedMs: nowMs,
    };
    if (existingIdx >= 0) {
      runtimeState.relays[existingIdx] = nextRecord;
    } else {
      runtimeState.relays.unshift(nextRecord);
    }
    persistPrefsToStore(store, key);

    return {
      ok: true,
      relayId: id,
      url: parsed.url,
      status: nextStatus,
      statusLabel: nextStatusLabel,
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      relayId: "",
      url: parsed.url,
      status: "error",
      statusLabel: "エラー",
      error: reply.error,
    };
  }
}

export async function federationUnsubscribeRelay(
  args: [string],
  store: Store,
): Promise<FederationRelayActionReply> {
  const relayIdOrUrl = (args[0] ?? "").trim();
  if (!relayIdOrUrl) {
    return {
      ok: false,
      relayId: "",
      url: "",
      status: "error",
      statusLabel: "エラー",
      error: "解除するリレーが指定されていません。",
    };
  }
  try {
    const key = syncRuntimeAccount(store);
    await callAuthedUnary(store, FederationService.method.getFederationSettings, {});
    const target = runtimeState.relays.find((r) => r.id === relayIdOrUrl || r.url === relayIdOrUrl);
    const actorUrl =
      target?.actorUrl || (relayIdOrUrl.startsWith("actor:") ? relayIdOrUrl.slice(6) : "");
    if (actorUrl) {
      await callAuthedUnary(store, FederationService.method.unfollowRemoteAccount, {
        actorUrl,
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
      });
    }
    runtimeState.relays = runtimeState.relays.filter(
      (r) => r.id !== relayIdOrUrl && r.url !== relayIdOrUrl,
    );
    persistPrefsToStore(store, key);
    return {
      ok: true,
      relayId: relayIdOrUrl,
      url: target?.url ?? relayIdOrUrl,
      status: "removed",
      statusLabel: "解除済み",
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      relayId: relayIdOrUrl,
      url: "",
      status: "error",
      statusLabel: "エラー",
      error: reply.error,
    };
  }
}

export async function federationTestRelay(
  args: [string, number, boolean] | [string, number],
  store: Store,
): Promise<FederationRelayActionReply> {
  const relayIdOrUrl = (args[0] ?? "").trim();
  const nowMs = safeInt(args[1]);
  const isMinor = Boolean(args[2]);
  if (isMinor) {
    return {
      ok: false,
      relayId: relayIdOrUrl,
      url: "",
      status: "restricted",
      statusLabel: "未成年保護停止",
      error: "未成年保護モードでは外部リレーとの接続テストは利用できません。",
    };
  }
  if (!relayIdOrUrl) {
    return {
      ok: false,
      relayId: "",
      url: "",
      status: "error",
      statusLabel: "エラー",
      error: "テストするリレーが指定されていません。",
    };
  }

  try {
    const key = syncRuntimeAccount(store);
    const settingsRes = await callAuthedUnary(
      store,
      FederationService.method.getFederationSettings,
      {},
    );
    const s = settingsRes.settings;
    const idx = runtimeState.relays.findIndex(
      (r) => r.id === relayIdOrUrl || r.url === relayIdOrUrl,
    );
    const targetUrl =
      idx >= 0
        ? (runtimeState.relays[idx]?.url ?? relayIdOrUrl)
        : relayIdOrUrl.replace(/^actor:/, "");
    const targetHost =
      idx >= 0
        ? (runtimeState.relays[idx]?.host ?? "")
        : hostFromAddress(targetUrl) || hostFromUrl(targetUrl);

    const [hiddenRes, adminRes] = await Promise.all([
      callAuthedUnary(store, FederationService.method.listHiddenRemoteServers, {
        page: { limit: 100, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        return null;
      }),
      fetchBestEffortInstancePolicies(store, targetHost),
    ]);

    const isHidden = (hiddenRes?.hosts ?? []).some((h) => h.toLowerCase() === targetHost);
    const matched = adminRes.instances.find((i) => i.host.toLowerCase() === targetHost);
    let nextStatus = "connected";
    let nextLabel = "接続正常";
    let nextDetail = "ActivityPub 疎通チェック完了";

    if (s?.unavailableReason === FederationUnavailableReason.SERVER) {
      nextStatus = "restricted";
      nextLabel = "サーバー無効";
      nextDetail = "サーバーの連合設定が無効です";
    } else if (s?.unavailableReason === FederationUnavailableReason.MINOR) {
      nextStatus = "restricted";
      nextLabel = "未成年保護停止";
      nextDetail = "未成年保護のため利用できません";
    } else if (matched?.policy === InstancePolicy.SUSPEND) {
      nextStatus = "restricted";
      nextLabel = "インスタンス停止";
      nextDetail = "管理者により停止されているドメインです";
    } else if (isHidden) {
      nextStatus = "hidden";
      nextLabel = "非表示中";
      nextDetail = "個人設定で非表示中のため通知が届きません";
    } else if (!s?.enabled) {
      nextStatus = "paused";
      nextLabel = "連合オフ（待機）";
      nextDetail = "アカウント連合をオンにすると配信されます";
    }

    if (idx >= 0 && runtimeState.relays[idx]) {
      runtimeState.relays[idx] = {
        ...runtimeState.relays[idx],
        status: nextStatus,
        syncDetail: nextDetail,
        lastSyncedMs: nowMs,
      };
      persistPrefsToStore(store, key);
    }

    return {
      ok: true,
      relayId: idx >= 0 ? (runtimeState.relays[idx]?.id ?? relayIdOrUrl) : relayIdOrUrl,
      url: targetUrl,
      status: nextStatus,
      statusLabel: nextLabel,
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      relayId: relayIdOrUrl,
      url: "",
      status: "error",
      statusLabel: "エラー",
      error: reply.error,
    };
  }
}

function toInstancePolicyParam(filter: string): InstancePolicy | undefined {
  switch (filter.trim().toLowerCase()) {
    case "silence":
      return InstancePolicy.SILENCE;
    case "limit":
      return InstancePolicy.LIMIT;
    case "suspend":
      return InstancePolicy.SUSPEND;
    default:
      return undefined;
  }
}

function toDomainActionItem(action: InstanceAction, idx: number): FederationDomainActionItem {
  const beforeLabel = policyLabel(action.policyBefore);
  const afterLabel = policyLabel(action.policyAfter);
  const createdAtMs = timestampToEpochMs(action.createdAt);
  const staffName = action.staff
    ? (action.staff.displayName ?? "").trim() || `@${action.staff.handle}`
    : "";
  return {
    id: (action.id ?? "").trim() || `${action.host ?? "domain"}-${createdAtMs}-${idx}`,
    host: action.host ?? "",
    policyBeforeLabel: beforeLabel,
    policyAfterLabel: afterLabel,
    transitionLabel: `${beforeLabel} → ${afterLabel}`,
    reason: action.reason ?? "",
    staffName,
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
  };
}

export async function federationLoadDomains(
  args: [number, string, string, boolean] | [number, string, string],
  store: Store,
): Promise<FederationDomainsData> {
  const query = (args[1] ?? "").trim().toLowerCase();
  const filter = (args[2] ?? "all").trim().toLowerCase() || "all";
  const propMinor = Boolean(args[3]);

  try {
    syncRuntimeAccount(store);
    const settingsRes = await callAuthedUnary(
      store,
      FederationService.method.getFederationSettings,
      {},
    );
    const s = settingsRes.settings;
    const minorRestricted = propMinor || s?.unavailableReason === FederationUnavailableReason.MINOR;
    const federationEnabled = !minorRestricted && Boolean(s?.enabled);

    const [hiddenRes, followingRes, followersRes] = await Promise.all([
      callAuthedUnary(store, FederationService.method.listHiddenRemoteServers, {
        page: { limit: 100, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        return null;
      }),
      callAuthedUnary(store, FederationService.method.listRemoteFollowing, {
        page: { limit: 100, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        return null;
      }),
      callAuthedUnary(store, FederationService.method.listRemoteFollowers, {
        page: { limit: 100, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        return null;
      }),
    ]);

    const policyParam = toInstancePolicyParam(filter);
    let adminAvailable = false;
    let adminInstances: Instance[] = [];
    let adminActions: InstanceAction[] = [];

    try {
      const instRes = await callAuthedUnary(store, FederationAdminService.method.listInstances, {
        policy: policyParam,
        query: "",
        page: { limit: 100, cursor: "" },
      });
      adminAvailable = true;
      runtimeState.adminAvailable = true;
      adminInstances = instRes.instances ?? [];
      const actRes = await callAuthedUnary(
        store,
        FederationAdminService.method.listInstanceActions,
        {
          host: "",
          page: { limit: 30, cursor: "" },
        },
      ).catch((err) => {
        if (isBakeError(err)) throw err;
        if (isUnauthenticated(err)) throw err;
        return null;
      });
      adminActions = actRes?.actions ?? [];
    } catch (err) {
      if (isBakeError(err)) throw err;
      if (isUnauthenticated(err)) throw err;
      if (isPermissionDenied(err)) {
        adminAvailable = false;
        runtimeState.adminAvailable = false;
      }
    }

    const hiddenSet = new Set((hiddenRes?.hosts ?? []).map((h) => h.toLowerCase()));
    const byHost = new Map<string, FederationDomainItem>();

    const ensureHost = (hostRaw: string, sourceLabel: string): FederationDomainItem | null => {
      const host = hostRaw.trim().toLowerCase();
      if (!host) return null;
      const existing = byHost.get(host);
      if (existing) return existing;
      const pref = runtimeState.domainPrefs.get(host);
      const hidden = hiddenSet.has(host) || pref?.rule === "hidden" || pref?.rule === "blocked";
      const personalRule = hidden
        ? pref?.rule === "blocked"
          ? "blocked"
          : "hidden"
        : pref?.rule === "allowed"
          ? "allowed"
          : "none";
      const item: FederationDomainItem = {
        host,
        policy: "none",
        policyLabel: "制限なし",
        personalRule,
        personalRuleLabel: personalRuleLabel(personalRule),
        hidden,
        allowlisted: personalRule === "allowed",
        reason: pref?.reason ?? "",
        accountCount: 0,
        followerCount: 0,
        followingCount: 0,
        interactionCount: 0,
        lastSeenAtMs: 0,
        lastSeenAtLabel: "",
        sourceLabel,
      };
      byHost.set(host, item);
      return item;
    };

    for (const inst of adminInstances) {
      const host = (inst.host ?? "").trim().toLowerCase();
      if (!host) continue;
      const pref = runtimeState.domainPrefs.get(host);
      const hidden = hiddenSet.has(host) || pref?.rule === "hidden" || pref?.rule === "blocked";
      const personalRule = hidden
        ? pref?.rule === "blocked"
          ? "blocked"
          : "hidden"
        : pref?.rule === "allowed"
          ? "allowed"
          : "none";
      const lastSeenAtMs = timestampToEpochMs(inst.lastSeenAt);
      const pCode = policyCode(inst.policy);
      byHost.set(host, {
        host,
        policy: pCode,
        policyLabel: policyLabel(inst.policy),
        personalRule,
        personalRuleLabel: personalRuleLabel(personalRule),
        hidden,
        allowlisted: personalRule === "allowed",
        reason: inst.reason || pref?.reason || "",
        accountCount: safeInt(inst.accountCount),
        followerCount: safeInt(inst.followerCount),
        followingCount: safeInt(inst.followingCount),
        interactionCount: safeInt(inst.interactionCount),
        lastSeenAtMs,
        lastSeenAtLabel: formatRelativeDate(lastSeenAtMs),
        sourceLabel: "サーバー認識済みインスタンス",
      });
    }

    for (const host of hiddenSet) {
      ensureHost(host, "個人非表示リスト");
    }
    for (const acc of followingRes?.accounts ?? []) {
      const host = hostFromAddress(acc.address ?? "") || hostFromUrl(acc.actorUrl ?? "");
      const item = ensureHost(host, "フォロー中のサーバー");
      if (item && item.sourceLabel === "フォロー中のサーバー") {
        item.followingCount += 1;
      }
    }
    for (const fol of followersRes?.followers ?? []) {
      const host = hostFromAddress(fol.address ?? "") || hostFromUrl(fol.actorUrl ?? "");
      const item = ensureHost(host, "フォロワーのサーバー");
      if (item && item.sourceLabel === "フォロワーのサーバー") {
        item.followerCount += 1;
      }
    }
    for (const host of runtimeState.domainPrefs.keys()) {
      ensureHost(host, "個人ルール設定");
    }

    const allItems = [...byHost.values()];
    const hiddenCount = allItems.filter((d) => d.hidden).length;
    const restrictedCount = allItems.filter((d) => d.policy !== "none").length;

    const filtered = allItems.filter((d) => {
      if (query && !d.host.includes(query)) return false;
      if (filter === "hidden") return d.hidden;
      if (filter === "allow") return d.allowlisted || (!d.hidden && d.policy === "none");
      if (filter === "silence") return d.policy === "silence";
      if (filter === "limit") return d.policy === "limit";
      if (filter === "suspend") return d.policy === "suspend";
      return true;
    });

    return {
      federationEnabled,
      minorRestricted,
      adminAvailable,
      query,
      filter,
      totalCount: allItems.length,
      hiddenCount,
      restrictedCount,
      domains: filtered,
      actions: adminActions.map(toDomainActionItem),
      error: "",
    };
  } catch (error) {
    return {
      federationEnabled: false,
      minorRestricted: propMinor,
      adminAvailable: false,
      query,
      filter,
      totalCount: 0,
      hiddenCount: 0,
      restrictedCount: 0,
      domains: [],
      actions: [],
      error: federationReadError(error),
    };
  }
}

export async function federationHideDomain(
  args: [string, boolean, boolean] | [string, boolean],
  store: Store,
): Promise<FederationDomainActionReply> {
  const rawHost = args[0] ?? "";
  const hide = Boolean(args[1]);
  const isMinor = Boolean(args[2]);

  if (isMinor && !hide) {
    return {
      ok: false,
      host: rawHost.trim().toLowerCase(),
      hidden: true,
      policy: "none",
      personalRule: "hidden",
      error: "未成年保護モードでは非表示ドメインの解除・許可はできません。",
    };
  }

  const normalized = normalizeFederationHost(rawHost);
  if (!normalized.ok) {
    return {
      ok: false,
      host: rawHost.trim(),
      hidden: false,
      policy: "none",
      personalRule: "none",
      error: normalized.error,
    };
  }

  try {
    const key = syncRuntimeAccount(store);
    if (hide) {
      await callAuthedUnary(store, FederationService.method.hideRemoteServer, {
        host: normalized.host,
      });
      runtimeState.domainPrefs.set(normalized.host, {
        rule: "hidden",
        reason: "",
        updatedAtMs: 0,
      });
    } else {
      await callAuthedUnary(store, FederationService.method.unhideRemoteServer, {
        host: normalized.host,
      });
      runtimeState.domainPrefs.delete(normalized.host);
    }
    persistPrefsToStore(store, key);
    return {
      ok: true,
      host: normalized.host,
      hidden: hide,
      policy: "none",
      personalRule: hide ? "hidden" : "none",
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      host: normalized.host,
      hidden: false,
      policy: "none",
      personalRule: "none",
      error: reply.error,
    };
  }
}

export async function federationSetDomainRule(
  args: [string, string, string, number, boolean] | [string, string, string, number],
  store: Store,
): Promise<FederationDomainActionReply> {
  const rawHost = args[0] ?? "";
  const ruleMode = (args[1] ?? "hide").trim().toLowerCase();
  const reason = (args[2] ?? "").trim();
  const nowMs = safeInt(args[3]);
  const isMinor = Boolean(args[4]);

  if (isMinor && (ruleMode === "allow" || ruleMode === "unhide" || ruleMode === "none")) {
    return {
      ok: false,
      host: rawHost.trim().toLowerCase(),
      hidden: true,
      policy: "none",
      personalRule: "hidden",
      error: "未成年保護モードでは外部ドメインの許可や制限解除はできません。",
    };
  }

  const normalized = normalizeFederationHost(rawHost);
  if (!normalized.ok) {
    return {
      ok: false,
      host: rawHost.trim(),
      hidden: false,
      policy: "none",
      personalRule: "none",
      error: normalized.error,
    };
  }

  try {
    const key = syncRuntimeAccount(store);
    if (ruleMode === "hide" || ruleMode === "block_personal") {
      await callAuthedUnary(store, FederationService.method.hideRemoteServer, {
        host: normalized.host,
      });
      const rule = ruleMode === "block_personal" ? "blocked" : "hidden";
      runtimeState.domainPrefs.set(normalized.host, {
        rule,
        reason,
        updatedAtMs: nowMs,
      });
      persistPrefsToStore(store, key);
      return {
        ok: true,
        host: normalized.host,
        hidden: true,
        policy: "none",
        personalRule: rule,
        error: "",
      };
    }

    if (ruleMode === "allow" || ruleMode === "unhide") {
      await callAuthedUnary(store, FederationService.method.unhideRemoteServer, {
        host: normalized.host,
      });
      if (ruleMode === "allow") {
        runtimeState.domainPrefs.set(normalized.host, {
          rule: "allowed",
          reason,
          updatedAtMs: nowMs,
        });
      } else {
        runtimeState.domainPrefs.delete(normalized.host);
      }
      persistPrefsToStore(store, key);
      return {
        ok: true,
        host: normalized.host,
        hidden: false,
        policy: "none",
        personalRule: ruleMode === "allow" ? "allowed" : "none",
        error: "",
      };
    }

    // Server-wide moderation policy via FederationAdminService.SetInstancePolicy
    const policy =
      ruleMode === "silence"
        ? InstancePolicy.SILENCE
        : ruleMode === "limit"
          ? InstancePolicy.LIMIT
          : ruleMode === "suspend"
            ? InstancePolicy.SUSPEND
            : InstancePolicy.UNSPECIFIED;

    const effectiveReason = reason || "モデレーターによるドメインポリシー設定";
    if (effectiveReason.length > 500) {
      return {
        ok: false,
        host: normalized.host,
        hidden: false,
        policy: policyCode(policy),
        personalRule: "none",
        error: "理由は500文字以内で入力してください。",
      };
    }

    await callAuthedUnary(store, FederationAdminService.method.setInstancePolicy, {
      host: normalized.host,
      policy,
      reason: effectiveReason,
    });
    return {
      ok: true,
      host: normalized.host,
      hidden: false,
      policy: policyCode(policy),
      personalRule: "none",
      error: "",
    };
  } catch (error) {
    const reply = federationActionError(error);
    return {
      ok: false,
      host: normalized.host,
      hidden: false,
      policy: "none",
      personalRule: "none",
      error: reply.error,
    };
  }
}

export const federationHandlers = {
  federationLoadHome,
  federationToggleEnabled,
  federationRotateKey,
  federationLookupAccount,
  federationFollowRemote,
  federationUnfollowRemote,
  federationSetRemoteBlock,
  federationSetRemoteMute,
  federationRemoveFollower,
  federationReportRemoteAccount,
  federationLoadRelays,
  federationSubscribeRelay,
  federationUnsubscribeRelay,
  federationTestRelay,
  federationLoadDomains,
  federationHideDomain,
  federationSetDomainRule,
} as const;
