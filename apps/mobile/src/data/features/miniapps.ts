import type { Store } from "../../../app.contract.d.ts";
import {
  type LocalizedText,
  SubjectType,
  type UserSummary,
} from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  AuthorizationService,
  type MiniApp,
  type MiniAppReview,
  MiniAppReviewService,
  MiniAppReviewState,
  type MiniAppScope,
  MiniAppService,
  type PublicApp,
  type ScopeInfo,
} from "../../../gen/tokuly/dev/v1/dev_pb.ts";
import {
  type Comment,
  CommentService,
  CommentSort,
  EngagementService,
  ReactionKind,
  ReactionService,
  ReportCategory,
  ReportService,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget, registerForgetUser } from "../lifecycle.ts";

export interface MiniAppScopeItem {
  scope: string;
  label: string;
  description: string;
  domain: string;
  write: boolean;
  sensitive: boolean;
  financial: boolean;
  granted: boolean;
  blockedForMinor: boolean;
}

export interface MiniAppSummaryItem {
  id: string;
  name: string;
  iconUrl: string;
  initial: string;
  launchUrl: string;
  origin: string;
  launchUrlSafe: boolean;
  launchUrlWarning: string;
  developerId: string;
  developerHandle: string;
  developerName: string;
  developerVerified: boolean;
  category: string;
  categoryLabel: string;
  scopesCsv: string;
  scopeCount: number;
  grantedScopesCsv: string;
  grantedCount: number;
  installed: boolean;
  pinned: boolean;
  recent: boolean;
  launchCount: number;
  lastLaunchedMs: number;
  lastLaunchedLabel: string;
  ageRestricted: boolean;
  hasFinancialScope: boolean;
  minorBlocked: boolean;
  minorReason: string;
  stateLabel: string;
}

export interface MiniAppCategoryOption {
  key: string;
  label: string;
  count: number;
}

export interface MiniAppReviewQueueItem {
  appId: string;
  appName: string;
  draftName: string;
  draftLaunchUrl: string;
  draftLaunchUrlSafe: boolean;
  draftScopesCsv: string;
  ownerId: string;
  ownerHandle: string;
  ownerName: string;
  stateCode: string;
  stateLabel: string;
  revision: number;
  reviewNote: string;
  submittedAtLabel: string;
  hasLiveCopy: boolean;
  liveLaunchUrl: string;
  isOwnApp: boolean;
}

export interface MiniAppsHomeResult {
  pinned: MiniAppSummaryItem[];
  installed: MiniAppSummaryItem[];
  recent: MiniAppSummaryItem[];
  recommended: MiniAppSummaryItem[];
  reviewQueue: MiniAppReviewQueueItem[];
  installedCount: number;
  pinnedCount: number;
  recentCount: number;
  authorizedCount: number;
  filteredMinorCount: number;
  canModerate: boolean;
  pendingReviewCount: number;
  error: string;
}

export interface MiniAppsStoreResult {
  query: string;
  category: string;
  apps: MiniAppSummaryItem[];
  categories: MiniAppCategoryOption[];
  nextCursor: string;
  hasMore: boolean;
  totalVisible: number;
  filteredMinorCount: number;
  error: string;
}

export interface MiniAppAuthorizedItem {
  appId: string;
  name: string;
  description: string;
  iconUrl: string;
  initial: string;
  homepageUrl: string;
  homepageUrlSafe: boolean;
  privacyPolicyUrl: string;
  ownerHandle: string;
  ownerName: string;
  ownerVerified: boolean;
  userCount: number;
  sourceKind: string;
  sourceLabel: string;
  scopes: MiniAppScopeItem[];
  scopeCount: number;
  hasSensitiveScope: boolean;
  hasFinancialScope: boolean;
  minorFlagged: boolean;
  authorizedAtMs: number;
  authorizedAtLabel: string;
  lastUsedAtMs: number;
  lastUsedAtLabel: string;
}

export interface MiniAppsPermsResult {
  items: MiniAppAuthorizedItem[];
  totalCount: number;
  oauthCount: number;
  miniappGrantCount: number;
  sensitiveCount: number;
  minorFlaggedCount: number;
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface MiniAppCommentReviewItem {
  id: string;
  authorHandle: string;
  authorName: string;
  authorVerified: boolean;
  text: string;
  likeCount: number;
  createdAtMs: number;
  createdAtLabel: string;
  isAuthor: boolean;
}

export interface MiniAppManifestReviewInfo {
  available: boolean;
  stateCode: string;
  stateLabel: string;
  revision: number;
  reviewNote: string;
  submittedAtLabel: string;
  reviewedAtLabel: string;
  approvedAtLabel: string;
}

export interface MiniAppDetailResult {
  found: boolean;
  app: MiniAppSummaryItem;
  description: string;
  homepageUrl: string;
  homepageUrlSafe: boolean;
  privacyPolicyUrl: string;
  privacyPolicyUrlSafe: boolean;
  userCount: number;
  createdAtLabel: string;
  scopes: MiniAppScopeItem[];
  grantedScopesCsv: string;
  manifestReview: MiniAppManifestReviewInfo;
  likeCount: number;
  commentCount: number;
  viewerLiked: boolean;
  interactionsEnabled: boolean;
  commentsEnabled: boolean;
  reviews: MiniAppCommentReviewItem[];
  reportedInSession: boolean;
  sandboxFlags: string;
  cspRule: string;
  bridgeMethodsCsv: string;
  error: string;
}

export interface MiniAppLaunchResult {
  ok: boolean;
  appId: string;
  appName: string;
  sessionId: string;
  resolvedUrl: string;
  origin: string;
  cardPath: string;
  sandboxFlags: string;
  cspRule: string;
  grantedScopesCsv: string;
  launchedAtMs: number;
  launchedAtLabel: string;
  launchCount: number;
  signInReady: boolean;
  message: string;
  error: string;
}

export interface MiniAppActionResult {
  ok: boolean;
  action: string;
  appId: string;
  targetId: string;
  active: boolean;
  message: string;
  error: string;
}

export interface MiniAppSignInResult {
  ok: boolean;
  appId: string;
  code: string;
  message: string;
  error: string;
}

export interface MiniAppsRuntimeSnapshot {
  accountKey: string;
  cachedAppIds: string[];
  installedIds: string[];
  pinnedIds: string[];
  recentIds: string[];
  reportedIds: string[];
  grantedScopeAppIds: string[];
}

interface RecentLaunchRecord {
  appId: string;
  launchedAtMs: number;
  launchCount: number;
}

interface PersistedMiniAppsState {
  installedIds: string[];
  pinnedIds: string[];
  recents: RecentLaunchRecord[];
  reportedIds: string[];
}

interface RuntimeState {
  accountKey: string;
  appCache: Map<string, MiniApp>;
  grantedScopesByAppId: Map<string, string[]>;
  scopeDescByKey: Map<string, string>;
  installedIds: string[];
  pinnedIds: string[];
  recents: RecentLaunchRecord[];
  reportedIds: Set<string>;
}

const STATE_STORE_PREFIX = "tokuly_miniapps_state_v1:";
const SANDBOX_FLAGS = "allow-scripts allow-forms";
const BRIDGE_METHODS_CSV = "hello, getProfile, pickFriends, shareCard, requestSignIn, close";
const MAX_SEARCH_QUERY_LEN = 50;
const MAX_CARD_PATH_LEN = 500;
const MAX_RECENT_ITEMS = 20;
const PKCE_CHALLENGE_RE = /^[A-Za-z0-9_-]{43}$/;
const AGE_RESTRICTED_EN_RE =
  /(?:^|[^a-z0-9])(18\+|r-?18|nsfw|adult|gambling|casino)(?:[^a-z0-9]|$)/i;
const AGE_RESTRICTED_JA_RE = /(?:成人向け|18禁|アダルト|年齢制限|ギャンブル|賭博|パチンコ|酒類)/i;
const FINANCIAL_SCOPE_RE =
  /(?:^|:|\.)(wallet|payment|payments|billing|coin|coins|money|payout|payouts|finance|financial|transfer|purchase|checkout|credit|bank)(?::|$|\.)/i;
// biome-ignore lint/suspicious/noControlCharactersInRegex: rejects ASCII control characters in card paths
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;

const runtimeState: RuntimeState = {
  accountKey: "",
  appCache: new Map(),
  grantedScopesByAppId: new Map(),
  scopeDescByKey: new Map(),
  installedIds: [],
  pinnedIds: [],
  recents: [],
  reportedIds: new Set(),
};

function resetMiniAppsState(): void {
  runtimeState.accountKey = "";
  runtimeState.appCache.clear();
  runtimeState.grantedScopesByAppId.clear();
  runtimeState.scopeDescByKey.clear();
  runtimeState.installedIds = [];
  runtimeState.pinnedIds = [];
  runtimeState.recents = [];
  runtimeState.reportedIds.clear();
}

registerForget("miniapps", resetMiniAppsState);

registerForgetUser("miniapps", (serverUrl, accountId) => {
  const prefix = `${serverUrl}::${accountId}::`;
  if (runtimeState.accountKey.startsWith(prefix)) {
    resetMiniAppsState();
  }
});

/** Exposes in-memory cache state for unit tests verifying `registerForget("miniapps", ...)`. */
export function getMiniAppsRuntimeSnapshotForTests(): MiniAppsRuntimeSnapshot {
  return {
    accountKey: runtimeState.accountKey,
    cachedAppIds: [...runtimeState.appCache.keys()],
    installedIds: [...runtimeState.installedIds],
    pinnedIds: [...runtimeState.pinnedIds],
    recentIds: runtimeState.recents.map((r) => r.appId),
    reportedIds: [...runtimeState.reportedIds],
    grantedScopeAppIds: [...runtimeState.grantedScopesByAppId.keys()],
  };
}

function ownerStorageKey(store: Store): { memKey: string; persistKey: string } {
  const ctx = activeAuthContext(store);
  if (!ctx) return { memKey: "", persistKey: "" };
  return {
    memKey: `${ctx.serverUrl}::${ctx.accountId}::${ctx.authGen}`,
    persistKey: `${ctx.serverUrl}::${ctx.accountId}`,
  };
}

function hydrateStateFromStore(store: Store, persistKey: string): void {
  runtimeState.installedIds = [];
  runtimeState.pinnedIds = [];
  runtimeState.recents = [];
  runtimeState.reportedIds.clear();
  if (!persistKey) return;

  const raw = store.get(`${STATE_STORE_PREFIX}${persistKey}`);
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedMiniAppsState> | null;
    if (!parsed || typeof parsed !== "object") return;

    if (Array.isArray(parsed.installedIds)) {
      const seen = new Set<string>();
      for (const id of parsed.installedIds) {
        if (typeof id === "string" && id.trim() && !seen.has(id.trim())) {
          seen.add(id.trim());
          runtimeState.installedIds.push(id.trim());
        }
      }
    }
    if (Array.isArray(parsed.pinnedIds)) {
      const seen = new Set<string>();
      for (const id of parsed.pinnedIds) {
        if (typeof id === "string" && id.trim() && !seen.has(id.trim())) {
          seen.add(id.trim());
          runtimeState.pinnedIds.push(id.trim());
        }
      }
    }
    if (Array.isArray(parsed.recents)) {
      const seen = new Set<string>();
      for (const item of parsed.recents) {
        if (
          item &&
          typeof item === "object" &&
          typeof item.appId === "string" &&
          item.appId.trim() &&
          !seen.has(item.appId.trim())
        ) {
          seen.add(item.appId.trim());
          runtimeState.recents.push({
            appId: item.appId.trim(),
            launchedAtMs: safeInt(item.launchedAtMs),
            launchCount: Math.max(1, safeInt(item.launchCount)),
          });
        }
      }
    }
    if (Array.isArray(parsed.reportedIds)) {
      for (const id of parsed.reportedIds) {
        if (typeof id === "string" && id.trim()) {
          runtimeState.reportedIds.add(id.trim());
        }
      }
    }
  } catch {
    // Ignore malformed persisted launcher state.
  }
}

function persistStateToStore(store: Store, persistKey: string): void {
  if (!persistKey) return;
  const payload: PersistedMiniAppsState = {
    installedIds: [...runtimeState.installedIds],
    pinnedIds: [...runtimeState.pinnedIds],
    recents: runtimeState.recents.slice(0, MAX_RECENT_ITEMS),
    reportedIds: [...runtimeState.reportedIds],
  };
  store.set(`${STATE_STORE_PREFIX}${persistKey}`, JSON.stringify(payload));
}

function syncRuntimeAccount(store: Store): { memKey: string; persistKey: string } {
  const keys = ownerStorageKey(store);
  if (runtimeState.accountKey !== keys.memKey) {
    resetMiniAppsState();
    runtimeState.accountKey = keys.memKey;
    hydrateStateFromStore(store, keys.persistKey);
  }
  return keys;
}

const MINIAPPS_ERROR_MESSAGES_JA: Record<string, string> = {
  MINI_APP_NOT_FOUND:
    "このミニアプリは見つかりませんでした（未承認、削除済み、または停止中です）。",
  APP_NOT_FOUND: "対象のアプリケーションが見つかりませんでした。",
  APP_DISABLED: "このアプリケーションは現在モデレーションにより利用停止中です。",
  MINI_APP_SCOPE_UNKNOWN: "指定された権限はこのミニアプリでは要求されていません。",
  MINI_APP_SCOPE_NOT_GRANTED:
    "この操作に必要な権限が許可されていません。先に権限を許可してください。",
  MINI_APP_SCOPE_NEEDS_SECRET:
    "このミニアプリはアカウント連携シークレットが無効なためサインインできません。",
  CODE_CHALLENGE_INVALID: "PKCEコードチャレンジの形式が正しくありません。",
  QUERY_TOO_LONG: "検索キーワードは50文字以内で入力してください。",
  AUTHORIZATION_NOT_FOUND: "このアプリのアクセス許可はすでに取り消されています。",
  OWN_APP: "自分が作成したミニアプリは自分で審査できません。",
  REVIEW_OUTDATED:
    "審査対象のリビジョンが更新されたか、すでに判定済みです。画面を更新してください。",
  REVIEW_NOTE_REQUIRED: "却下する場合は審査理由（メモ）を入力してください。",
  REVIEW_NOTE_TOO_LONG: "審査メモは500文字以内で入力してください。",
  MINI_APP_UNCHANGED: "前回の審査から内容が変更されていません。",
  FORBIDDEN: "この操作を行う権限がありません。",
  CANNOT_REPORT_OWN: "自分が開発したミニアプリは通報できません。",
  ALREADY_REPORTED: "すでに通報済みです。運営チームの確認をお待ちください。",
  REPORT_CATEGORY_INVALID: "通報理由を選択してください。",
  REPORT_TEXT_TOO_LONG: "通報の詳細は1000文字以内で入力してください。",
  COMMENT_EMPTY: "レビュー内容を入力してください。",
  COMMENT_TOO_LONG: "レビューは1000文字以内で入力してください。",
  COMMENTS_DISABLED: "このミニアプリでは現在レビュー投稿がオフになっています。",
};

function miniappsErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = MINIAPPS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function isForbiddenError(error: unknown): boolean {
  if (error instanceof RpcError) {
    return (
      error.tokulyCode === "FORBIDDEN" || error.code === "permission_denied" || error.status === 403
    );
  }
  return false;
}

async function settleOptional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (isBakeError(error)) throw error;
    return null;
  }
}

function localizedTextJa(text: LocalizedText | undefined, fallback = ""): string {
  if (!text) return fallback;
  const ja = (text.ja ?? "").trim();
  if (ja) return ja;
  const en = (text.en ?? "").trim();
  return en || fallback;
}

function validateHttpsUrl(
  rawUrl: string,
  expectedOrigin = "",
): { safe: boolean; normalized: string; origin: string; warning: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { safe: false, normalized: "", origin: "", warning: "起動URLが設定されていません。" };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      safe: false,
      normalized: "",
      origin: "",
      warning: "起動URLの形式が正しくありません。",
    };
  }
  if (parsed.protocol !== "https:") {
    return {
      safe: false,
      normalized: "",
      origin: "",
      warning: `安全のため https:// 以外のURL（${parsed.protocol}）は開けません。`,
    };
  }
  if (parsed.username || parsed.password) {
    return {
      safe: false,
      normalized: "",
      origin: "",
      warning: "起動URLにユーザー名・パスワードを含めることはできません。",
    };
  }
  if (parsed.hash) {
    return {
      safe: false,
      normalized: "",
      origin: "",
      warning: "起動URLにフラグメント（#）を含めることはできません。",
    };
  }
  if (!parsed.hostname) {
    return { safe: false, normalized: "", origin: "", warning: "ホスト名が正しくありません。" };
  }
  const cleanExpectedOrigin = expectedOrigin.trim();
  if (cleanExpectedOrigin) {
    try {
      const exp = new URL(cleanExpectedOrigin);
      if (exp.protocol !== "https:" || exp.origin !== parsed.origin) {
        return {
          safe: false,
          normalized: "",
          origin: parsed.origin,
          warning: "承認されたオリジンと起動URLのオリジンが一致しません。",
        };
      }
    } catch {
      return {
        safe: false,
        normalized: "",
        origin: parsed.origin,
        warning: "承認されたオリジンの形式が正しくありません。",
      };
    }
  }
  return { safe: true, normalized: parsed.href, origin: parsed.origin, warning: "" };
}

function resolveSafeCardUrl(
  launchUrl: string,
  origin: string,
  rawCardPath: string,
): { ok: boolean; resolvedUrl: string; cardPath: string; error: string } {
  const urlCheck = validateHttpsUrl(launchUrl, origin);
  if (!urlCheck.safe) {
    return { ok: false, resolvedUrl: "", cardPath: "/", error: urlCheck.warning };
  }
  const cleanPath = rawCardPath.trim();
  if (!cleanPath || cleanPath === "/") {
    const base = new URL(urlCheck.normalized);
    return {
      ok: true,
      resolvedUrl: urlCheck.normalized,
      cardPath: base.pathname + base.search || "/",
      error: "",
    };
  }
  if (
    Array.from(cleanPath).length > MAX_CARD_PATH_LEN ||
    !cleanPath.startsWith("/") ||
    cleanPath.startsWith("//") ||
    cleanPath.includes("\\") ||
    CONTROL_CHAR_RE.test(cleanPath)
  ) {
    return {
      ok: false,
      resolvedUrl: "",
      cardPath: cleanPath,
      error: "起動パスは `/` で始まる同一オリジン内の安全なパスを指定してください。",
    };
  }
  try {
    const resolved = new URL(cleanPath, urlCheck.origin);
    if (resolved.origin !== urlCheck.origin || resolved.protocol !== "https:") {
      return {
        ok: false,
        resolvedUrl: "",
        cardPath: cleanPath,
        error: "承認されたオリジン外へのパス遷移は許可されていません。",
      };
    }
    return {
      ok: true,
      resolvedUrl: resolved.href,
      cardPath: resolved.pathname + resolved.search,
      error: "",
    };
  } catch {
    return {
      ok: false,
      resolvedUrl: "",
      cardPath: cleanPath,
      error: "起動パスの解析に失敗しました。",
    };
  }
}

function isFinancialScope(scope: string, domain = ""): boolean {
  return FINANCIAL_SCOPE_RE.test(scope) || FINANCIAL_SCOPE_RE.test(domain);
}

function isAgeRestrictedContent(name: string, description: string, scopes: string[]): boolean {
  const combined = `${name}\n${description}\n${scopes.join(" ")}`;
  return AGE_RESTRICTED_EN_RE.test(combined) || AGE_RESTRICTED_JA_RE.test(combined);
}

function scopeLabelJa(scope: string): string {
  switch (scope) {
    case "profile":
      return "プロフィール情報";
    case "friends":
      return "ともだち選択";
    case "account":
      return "アカウント連携";
    default:
      return scope;
  }
}

function defaultScopeDescriptionJa(scope: string): string {
  switch (scope) {
    case "profile":
      return "このミニアプリ専用の識別子と表示名・アイコンを受け取ります";
    case "friends":
      return "あなたが選んだともだちだけをミニアプリに渡します（未成年のともだちは除外）";
    case "account":
      return "ワンタイムコードでミニアプリのサーバーへ安全にサインインします";
    default:
      return `${scope} に関するデータアクセス権限`;
  }
}

function mapMiniAppScope(
  scope: MiniAppScope,
  grantedSet: Set<string>,
  isMinor: boolean,
): MiniAppScopeItem {
  const key = (scope.scope ?? "").trim();
  const financial = isFinancialScope(key);
  const sensitive = financial || key === "account" || key === "friends";
  const cachedDesc = runtimeState.scopeDescByKey.get(key) ?? "";
  const desc = localizedTextJa(scope.description, cachedDesc || defaultScopeDescriptionJa(key));
  return {
    scope: key,
    label: scopeLabelJa(key),
    description: desc,
    domain: key.includes(":") ? (key.split(":")[0] ?? "miniapp") : "miniapp",
    write: key.endsWith(":write"),
    sensitive,
    financial,
    granted: grantedSet.has(key),
    blockedForMinor: isMinor && financial,
  };
}

function mapOAuthScope(scope: ScopeInfo, isMinor: boolean): MiniAppScopeItem {
  const key = (scope.scope ?? "").trim();
  const domain = (scope.domain ?? "").trim() || (key.split(":")[0] ?? "");
  const financial = isFinancialScope(key, domain);
  const sensitive = Boolean(scope.sensitive) || financial || key === "account";
  const desc = localizedTextJa(scope.description, defaultScopeDescriptionJa(key));
  return {
    scope: key,
    label: scope.write ? `${scopeLabelJa(key)}（書き込み可）` : scopeLabelJa(key),
    description: desc,
    domain,
    write: Boolean(scope.write),
    sensitive,
    financial,
    granted: true,
    blockedForMinor: isMinor && financial,
  };
}

function inferCategory(name: string, scopes: string[]): { key: string; label: string } {
  const lower = name.toLowerCase();
  if (/(ゲーム|クイズ|対戦|パズル|占い|ガチャ|game|quiz|play|puzzle|bingo|rpg)/i.test(lower)) {
    return { key: "games", label: "ゲーム・あそび" };
  }
  if (scopes.includes("friends") || /(ともだち|フレンド|パーティ|chat|group|party)/i.test(lower)) {
    return { key: "social", label: "ともだち・交流" };
  }
  if (scopes.includes("account")) {
    return { key: "account", label: "外部連携" };
  }
  return { key: "utility", label: "便利ツール" };
}

function formatDeveloperName(user: UserSummary | undefined): string {
  if (!user || user.deleted) return "不明な開発者";
  const display = (user.displayName ?? "").trim();
  if (display) return display;
  return user.handle ? `@${user.handle}` : "開発者";
}

function initialFromName(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : "M";
}

function pickBestIconUrl(icon: MiniApp["icon"] | PublicApp["icon"] | undefined): string {
  if (!icon) return "";
  if (icon.url) return icon.url;
  const variant = (icon.variants ?? []).find((v) => Boolean(v.url));
  return variant?.url ?? "";
}

function emptySummaryItem(): MiniAppSummaryItem {
  return {
    id: "",
    name: "",
    iconUrl: "",
    initial: "M",
    launchUrl: "",
    origin: "",
    launchUrlSafe: false,
    launchUrlWarning: "",
    developerId: "",
    developerHandle: "",
    developerName: "",
    developerVerified: false,
    category: "utility",
    categoryLabel: "便利ツール",
    scopesCsv: "",
    scopeCount: 0,
    grantedScopesCsv: "",
    grantedCount: 0,
    installed: false,
    pinned: false,
    recent: false,
    launchCount: 0,
    lastLaunchedMs: 0,
    lastLaunchedLabel: "",
    ageRestricted: false,
    hasFinancialScope: false,
    minorBlocked: false,
    minorReason: "",
    stateLabel: "利用可能",
  };
}

function emptyManifestReviewInfo(): MiniAppManifestReviewInfo {
  return {
    available: false,
    stateCode: "unspecified",
    stateLabel: "",
    revision: 0,
    reviewNote: "",
    submittedAtLabel: "",
    reviewedAtLabel: "",
    approvedAtLabel: "",
  };
}

function evaluateMinorRestriction(opts: {
  isMinor: boolean;
  developerVerified: boolean;
  ageRestricted: boolean;
  hasFinancialScope: boolean;
}): { blocked: boolean; reason: string } {
  if (!opts.isMinor) return { blocked: false, reason: "" };
  if (opts.ageRestricted) {
    return {
      blocked: true,
      reason: "未成年保護モードのため、年齢制限のあるミニアプリは利用できません。",
    };
  }
  if (opts.hasFinancialScope) {
    return {
      blocked: true,
      reason: "未成年保護モードのため、決済・ウォレット権限を要求するミニアプリは利用できません。",
    };
  }
  if (!opts.developerVerified) {
    return {
      blocked: true,
      reason: "未成年保護モードのため、未認証の開発者によるミニアプリは利用できません。",
    };
  }
  return { blocked: false, reason: "" };
}

function mapMiniAppSummary(
  app: MiniApp,
  isMinor: boolean,
  explicitGrantedScopes?: string[],
  descriptionHint = "",
): MiniAppSummaryItem {
  const id = (app.appId ?? "").trim();
  const name = (app.name ?? "").trim() || "ミニアプリ";
  const scopeKeys = (app.scopes ?? []).map((s) => (s.scope ?? "").trim()).filter(Boolean);
  const granted = explicitGrantedScopes ?? runtimeState.grantedScopesByAppId.get(id) ?? [];
  if (explicitGrantedScopes) {
    runtimeState.grantedScopesByAppId.set(id, [...explicitGrantedScopes]);
  }
  if (id) {
    runtimeState.appCache.set(id, app);
  }

  const urlCheck = validateHttpsUrl(app.launchUrl ?? "", app.origin ?? "");
  const developerVerified = Boolean(app.developer?.verified);
  const hasFinancialScope = scopeKeys.some((s) => isFinancialScope(s));
  const ageRestricted = isAgeRestrictedContent(name, descriptionHint, scopeKeys);
  const minorCheck = evaluateMinorRestriction({
    isMinor,
    developerVerified,
    ageRestricted,
    hasFinancialScope,
  });

  const installed = runtimeState.installedIds.includes(id);
  const pinned = runtimeState.pinnedIds.includes(id);
  const recentRec = runtimeState.recents.find((r) => r.appId === id);
  const cat = inferCategory(name, scopeKeys);

  let stateLabel = "利用可能";
  if (minorCheck.blocked) stateLabel = "保護者確認・制限中";
  else if (!urlCheck.safe) stateLabel = "URL確認が必要";
  else if (pinned) stateLabel = "ピン留め中";
  else if (installed) stateLabel = "追加済み";
  else if (granted.length > 0) stateLabel = "権限許可済み";

  return {
    id,
    name,
    iconUrl: pickBestIconUrl(app.icon),
    initial: initialFromName(name),
    launchUrl: app.launchUrl ?? "",
    origin: urlCheck.origin || (app.origin ?? ""),
    launchUrlSafe: urlCheck.safe,
    launchUrlWarning: urlCheck.warning,
    developerId: app.developer?.id ?? "",
    developerHandle: app.developer?.handle ?? "",
    developerName: formatDeveloperName(app.developer),
    developerVerified,
    category: cat.key,
    categoryLabel: cat.label,
    scopesCsv: scopeKeys.join(", "),
    scopeCount: scopeKeys.length,
    grantedScopesCsv: granted.join(", "),
    grantedCount: granted.length,
    installed,
    pinned,
    recent: Boolean(recentRec),
    launchCount: recentRec?.launchCount ?? 0,
    lastLaunchedMs: recentRec?.launchedAtMs ?? 0,
    lastLaunchedLabel: recentRec ? formatRelativeDate(recentRec.launchedAtMs) : "",
    ageRestricted,
    hasFinancialScope,
    minorBlocked: minorCheck.blocked,
    minorReason: minorCheck.reason,
    stateLabel,
  };
}

function reviewStateMeta(state: MiniAppReviewState): { code: string; label: string } {
  switch (state) {
    case MiniAppReviewState.DRAFT:
      return { code: "draft", label: "下書き" };
    case MiniAppReviewState.IN_REVIEW:
      return { code: "in_review", label: "審査待ち" };
    case MiniAppReviewState.APPROVED:
      return { code: "approved", label: "承認済み" };
    case MiniAppReviewState.REJECTED:
      return { code: "rejected", label: "却下" };
    default:
      return { code: "unspecified", label: "" };
  }
}

function mapManifestReview(review: MiniAppReview | undefined): MiniAppManifestReviewInfo {
  if (!review) return emptyManifestReviewInfo();
  const meta = reviewStateMeta(review.state);
  return {
    available: true,
    stateCode: meta.code,
    stateLabel: meta.label,
    revision: safeInt(review.revision),
    reviewNote: review.reviewNote ?? "",
    submittedAtLabel: formatRelativeDate(timestampToEpochMs(review.submittedAt)),
    reviewedAtLabel: formatRelativeDate(timestampToEpochMs(review.reviewedAt)),
    approvedAtLabel: formatRelativeDate(timestampToEpochMs(review.approvedAt)),
  };
}

function mapReviewQueueItem(review: MiniAppReview, myAccountId: string): MiniAppReviewQueueItem {
  const meta = reviewStateMeta(review.state);
  const draft = review.draft;
  const owner = review.app?.owner;
  const draftUrl = draft?.launchUrl ?? "";
  const urlCheck = validateHttpsUrl(draftUrl);
  return {
    appId: review.appId ?? "",
    appName: review.app?.name ?? "",
    draftName: draft?.name ?? review.app?.name ?? "ミニアプリ",
    draftLaunchUrl: draftUrl,
    draftLaunchUrlSafe: urlCheck.safe,
    draftScopesCsv: (draft?.scopes ?? []).join(", "),
    ownerId: owner?.id ?? "",
    ownerHandle: owner?.handle ?? "",
    ownerName: formatDeveloperName(owner),
    stateCode: meta.code,
    stateLabel: meta.label,
    revision: safeInt(review.revision),
    reviewNote: review.reviewNote ?? "",
    submittedAtLabel: formatRelativeDate(timestampToEpochMs(review.submittedAt)),
    hasLiveCopy: Boolean(review.live),
    liveLaunchUrl: review.live?.launchUrl ?? "",
    isOwnApp: Boolean(myAccountId && owner?.id === myAccountId),
  };
}

function mapReviewComment(comment: Comment, myAccountId: string): MiniAppCommentReviewItem {
  const authorUser = comment.author?.user;
  const authorChannel = comment.author?.channel;
  const handle = authorChannel?.handle || authorUser?.handle || "";
  const name =
    authorChannel?.name ||
    (authorUser?.deleted ? "退会したユーザー" : authorUser?.displayName) ||
    (handle ? `@${handle}` : "ユーザー");
  const createdAtMs = timestampToEpochMs(comment.createdAt);
  return {
    id: comment.id ?? "",
    authorHandle: handle,
    authorName: name,
    authorVerified: Boolean(authorChannel?.verified || authorUser?.verified),
    text: comment.text ?? "",
    likeCount: safeInt(comment.likeCount),
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    isAuthor: Boolean(myAccountId && authorUser?.id === myAccountId),
  };
}

function parseReportCategory(raw: string): ReportCategory {
  switch (raw.trim().toLowerCase()) {
    case "spam":
      return ReportCategory.SPAM;
    case "harassment":
      return ReportCategory.HARASSMENT;
    case "hate":
      return ReportCategory.HATE;
    case "sexual":
      return ReportCategory.SEXUAL;
    case "violence":
      return ReportCategory.VIOLENCE;
    case "self_harm":
      return ReportCategory.SELF_HARM;
    case "illegal":
      return ReportCategory.ILLEGAL;
    case "impersonation":
      return ReportCategory.IMPERSONATION;
    case "copyright":
      return ReportCategory.COPYRIGHT;
    case "other":
      return ReportCategory.OTHER;
    default:
      return ReportCategory.UNSPECIFIED;
  }
}

function buildCategories(items: MiniAppSummaryItem[]): MiniAppCategoryOption[] {
  const defs: Array<{ key: string; label: string }> = [
    { key: "all", label: "すべて" },
    { key: "social", label: "ともだち・交流" },
    { key: "utility", label: "便利ツール" },
    { key: "games", label: "ゲーム・あそび" },
    { key: "account", label: "外部連携" },
    { key: "verified", label: "認証済み" },
  ];
  return defs.map((d) => ({
    key: d.key,
    label: d.label,
    count:
      d.key === "all"
        ? items.length
        : d.key === "verified"
          ? items.filter((a) => a.developerVerified).length
          : items.filter((a) => a.category === d.key).length,
  }));
}

function matchesCategory(app: MiniAppSummaryItem, category: string): boolean {
  if (!category || category === "all") return true;
  if (category === "verified") return app.developerVerified;
  return app.category === category;
}

async function hydrateScopeCatalogue(store: Store): Promise<void> {
  if (runtimeState.scopeDescByKey.size > 0) return;
  const res = await settleOptional(
    callAuthedUnary(store, MiniAppService.method.listMiniAppScopes, {}),
  );
  if (!res?.scopes) return;
  for (const s of res.scopes) {
    const key = (s.scope ?? "").trim();
    if (key) {
      runtimeState.scopeDescByKey.set(
        key,
        localizedTextJa(s.description, defaultScopeDescriptionJa(key)),
      );
    }
  }
}

/** Loads the user's pinned, installed, recent, and recommended mini-apps plus moderator review queue if permitted. */
export async function miniappsLoadHome(
  args: [boolean, number] | unknown[],
  store: Store,
): Promise<MiniAppsHomeResult> {
  const isMinor = args[0] === true;
  syncRuntimeAccount(store);

  const emptyResult = (error: string): MiniAppsHomeResult => ({
    pinned: [],
    installed: [],
    recent: [],
    recommended: [],
    reviewQueue: [],
    installedCount: 0,
    pinnedCount: 0,
    recentCount: 0,
    authorizedCount: 0,
    filteredMinorCount: 0,
    canModerate: false,
    pendingReviewCount: 0,
    error,
  });

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyResult("ログインが必要です。");
  }

  try {
    const [listRes, authRes] = await Promise.all([
      callAuthedUnary(store, MiniAppService.method.listMiniApps, {
        query: "",
        page: { limit: 50, cursor: "" },
      }),
      settleOptional(
        callAuthedUnary(store, AuthorizationService.method.listAuthorizedApps, {
          page: { limit: 50, cursor: "" },
        }),
      ),
      hydrateScopeCatalogue(store),
    ]);

    const rawById = new Map<string, MiniApp>();
    for (const app of listRes.miniApps ?? []) {
      if (app.appId) rawById.set(app.appId, app);
    }

    // Fetch any locally installed/recent apps that were not in the first store page.
    const missingIds = [
      ...new Set([...runtimeState.installedIds, ...runtimeState.recents.map((r) => r.appId)]),
    ]
      .filter((id) => !rawById.has(id))
      .slice(0, 6);
    if (missingIds.length > 0) {
      const fetched = await Promise.all(
        missingIds.map((appId) =>
          settleOptional(callAuthedUnary(store, MiniAppService.method.getMiniApp, { appId })),
        ),
      );
      for (const item of fetched) {
        if (item?.miniApp?.appId) {
          rawById.set(item.miniApp.appId, item.miniApp);
          runtimeState.grantedScopesByAppId.set(
            item.miniApp.appId,
            (item.grantedScopes ?? []).map(String),
          );
        }
      }
    }

    let filteredMinorCount = 0;
    const mappedById = new Map<string, MiniAppSummaryItem>();
    for (const [id, raw] of rawById.entries()) {
      const mapped = mapMiniAppSummary(raw, isMinor);
      if (mapped.minorBlocked) {
        filteredMinorCount += 1;
      } else {
        mappedById.set(id, mapped);
      }
    }

    const pinned = runtimeState.pinnedIds
      .map((id) => mappedById.get(id))
      .filter((a): a is MiniAppSummaryItem => Boolean(a));
    const installed = runtimeState.installedIds
      .map((id) => mappedById.get(id))
      .filter((a): a is MiniAppSummaryItem => Boolean(a));
    const recent = runtimeState.recents
      .map((r) => mappedById.get(r.appId))
      .filter((a): a is MiniAppSummaryItem => Boolean(a));
    const installedSet = new Set(runtimeState.installedIds);
    const recommended = [...mappedById.values()].filter((a) => !installedSet.has(a.id)).slice(0, 8);

    let canModerate = false;
    let reviewQueue: MiniAppReviewQueueItem[] = [];
    try {
      const revRes = await callAuthedUnary(store, MiniAppReviewService.method.listMiniAppReviews, {
        page: { limit: 20, cursor: "" },
      });
      canModerate = true;
      reviewQueue = (revRes.reviews ?? []).map((r) => mapReviewQueueItem(r, ctx.accountId));
    } catch (revErr) {
      if (isBakeError(revErr)) throw revErr;
      if (!isForbiddenError(revErr)) {
        // Non-forbidden review queue unavailability is ignored gracefully on Home.
      }
    }

    return {
      pinned,
      installed,
      recent,
      recommended,
      reviewQueue,
      installedCount: installed.length,
      pinnedCount: pinned.length,
      recentCount: recent.length,
      authorizedCount: (authRes?.apps ?? []).length,
      filteredMinorCount,
      canModerate,
      pendingReviewCount: reviewQueue.length,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(miniappsErrorMessage(error));
  }
}

/** Loads and searches the Mini App Store catalog with category filters and minor safety guards. */
export async function miniappsLoadStore(
  args: [string, string, boolean, string, number] | unknown[],
  store: Store,
): Promise<MiniAppsStoreResult> {
  const query = typeof args[0] === "string" ? args[0].trim().slice(0, MAX_SEARCH_QUERY_LEN) : "";
  const category =
    typeof args[1] === "string" && args[1].trim() ? args[1].trim().toLowerCase() : "all";
  const isMinor = args[2] === true;
  const cursor = typeof args[3] === "string" ? args[3].trim() : "";
  syncRuntimeAccount(store);

  const emptyResult = (error: string): MiniAppsStoreResult => ({
    query,
    category,
    apps: [],
    categories: buildCategories([]),
    nextCursor: "",
    hasMore: false,
    totalVisible: 0,
    filteredMinorCount: 0,
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    const [res] = await Promise.all([
      callAuthedUnary(store, MiniAppService.method.listMiniApps, {
        query,
        page: { limit: 30, cursor },
      }),
      hydrateScopeCatalogue(store),
    ]);

    const safeApps: MiniAppSummaryItem[] = [];
    let filteredMinorCount = 0;
    for (const raw of res.miniApps ?? []) {
      const mapped = mapMiniAppSummary(raw, isMinor);
      if (mapped.minorBlocked) {
        filteredMinorCount += 1;
      } else {
        safeApps.push(mapped);
      }
    }

    const categories = buildCategories(safeApps);
    const filteredApps = safeApps.filter((a) => matchesCategory(a, category));

    return {
      query,
      category,
      apps: filteredApps,
      categories,
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      totalVisible: filteredApps.length,
      filteredMinorCount,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(miniappsErrorMessage(error));
  }
}

/** Loads granted OAuth & Mini-App permissions from `AuthorizationService` and `MiniAppService`. */
export async function miniappsLoadPerms(
  args: [boolean, string, number] | unknown[],
  store: Store,
): Promise<MiniAppsPermsResult> {
  const isMinor = args[0] === true;
  const cursor = typeof args[1] === "string" ? args[1].trim() : "";
  syncRuntimeAccount(store);

  const emptyResult = (error: string): MiniAppsPermsResult => ({
    items: [],
    totalCount: 0,
    oauthCount: 0,
    miniappGrantCount: 0,
    sensitiveCount: 0,
    minorFlaggedCount: 0,
    nextCursor: "",
    hasMore: false,
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    const [authRes, listRes] = await Promise.all([
      callAuthedUnary(store, AuthorizationService.method.listAuthorizedApps, {
        page: { limit: 50, cursor },
      }),
      settleOptional(
        callAuthedUnary(store, MiniAppService.method.listMiniApps, {
          query: "",
          page: { limit: 30, cursor: "" },
        }),
      ),
      hydrateScopeCatalogue(store),
    ]);

    const itemById = new Map<string, MiniAppAuthorizedItem>();
    for (const entry of authRes.apps ?? []) {
      const pub: PublicApp | undefined = entry.app;
      const appId = (pub?.id ?? "").trim();
      if (!appId) continue;

      const scopes = (entry.scopes ?? []).map((s) => mapOAuthScope(s, isMinor));
      const hasSensitiveScope = scopes.some((s) => s.sensitive);
      const hasFinancialScope = scopes.some((s) => s.financial);
      const hpCheck = validateHttpsUrl(pub?.homepageUrl ?? "");
      const authorizedAtMs = timestampToEpochMs(entry.authorizedAt);
      const lastUsedAtMs = timestampToEpochMs(entry.lastUsedAt);
      const name = (pub?.name ?? "").trim() || "連携アプリ";

      itemById.set(appId, {
        appId,
        name,
        description: pub?.description ?? "",
        iconUrl: pickBestIconUrl(pub?.icon),
        initial: initialFromName(name),
        homepageUrl: pub?.homepageUrl ?? "",
        homepageUrlSafe: hpCheck.safe,
        privacyPolicyUrl: pub?.privacyPolicyUrl ?? "",
        ownerHandle: pub?.owner?.handle ?? "",
        ownerName: formatDeveloperName(pub?.owner),
        ownerVerified: Boolean(pub?.owner?.verified),
        userCount: safeInt(pub?.userCount),
        sourceKind: "oauth",
        sourceLabel: "OAuth連携",
        scopes,
        scopeCount: scopes.length,
        hasSensitiveScope,
        hasFinancialScope,
        minorFlagged: isMinor && (hasFinancialScope || hasSensitiveScope || !pub?.owner?.verified),
        authorizedAtMs,
        authorizedAtLabel: formatRelativeDate(authorizedAtMs),
        lastUsedAtMs,
        lastUsedAtLabel: formatRelativeDate(lastUsedAtMs),
      });
    }

    // Check granted mini-app bridge scopes for known/installed mini-apps.
    const candidateIds = new Set<string>([
      ...runtimeState.installedIds,
      ...runtimeState.grantedScopesByAppId.keys(),
      ...(listRes?.miniApps ?? []).slice(0, 12).map((a) => a.appId),
    ]);
    const detailChecks = await Promise.all(
      [...candidateIds]
        .filter((id) => id.length > 0)
        .slice(0, 16)
        .map((appId) =>
          settleOptional(callAuthedUnary(store, MiniAppService.method.getMiniApp, { appId })),
        ),
    );

    let miniappGrantCount = 0;
    for (const res of detailChecks) {
      const app = res?.miniApp;
      const granted = (res?.grantedScopes ?? []).map(String).filter(Boolean);
      if (!app?.appId) continue;
      runtimeState.appCache.set(app.appId, app);
      runtimeState.grantedScopesByAppId.set(app.appId, granted);
      if (granted.length === 0) continue;

      miniappGrantCount += 1;
      const grantedSet = new Set(granted);
      const miniScopes = (app.scopes ?? [])
        .filter((s) => grantedSet.has(s.scope))
        .map((s) => mapMiniAppScope(s, grantedSet, isMinor));
      const existing = itemById.get(app.appId);
      if (existing) {
        const mergedScopes = [...existing.scopes];
        const existingKeys = new Set(mergedScopes.map((s) => s.scope));
        for (const ms of miniScopes) {
          if (!existingKeys.has(ms.scope)) mergedScopes.push(ms);
        }
        existing.sourceKind = "both";
        existing.sourceLabel = "OAuth + ミニアプリ";
        existing.scopes = mergedScopes;
        existing.scopeCount = mergedScopes.length;
        existing.hasSensitiveScope = mergedScopes.some((s) => s.sensitive);
        existing.hasFinancialScope = mergedScopes.some((s) => s.financial);
        existing.minorFlagged =
          isMinor &&
          (existing.hasFinancialScope || existing.hasSensitiveScope || !existing.ownerVerified);
      } else {
        const hasSensitiveScope = miniScopes.some((s) => s.sensitive);
        const hasFinancialScope = miniScopes.some((s) => s.financial);
        const name = (app.name ?? "").trim() || "ミニアプリ";
        itemById.set(app.appId, {
          appId: app.appId,
          name,
          description: "",
          iconUrl: pickBestIconUrl(app.icon),
          initial: initialFromName(name),
          homepageUrl: app.origin ?? "",
          homepageUrlSafe: validateHttpsUrl(app.launchUrl ?? "", app.origin ?? "").safe,
          privacyPolicyUrl: "",
          ownerHandle: app.developer?.handle ?? "",
          ownerName: formatDeveloperName(app.developer),
          ownerVerified: Boolean(app.developer?.verified),
          userCount: 0,
          sourceKind: "miniapp",
          sourceLabel: "ミニアプリ権限",
          scopes: miniScopes,
          scopeCount: miniScopes.length,
          hasSensitiveScope,
          hasFinancialScope,
          minorFlagged:
            isMinor && (hasFinancialScope || hasSensitiveScope || !app.developer?.verified),
          authorizedAtMs: 0,
          authorizedAtLabel: "",
          lastUsedAtMs: 0,
          lastUsedAtLabel: "",
        });
      }
    }

    const items = [...itemById.values()];
    return {
      items,
      totalCount: items.length,
      oauthCount: (authRes.apps ?? []).length,
      miniappGrantCount,
      sensitiveCount: items.filter((i) => i.hasSensitiveScope).length,
      minorFlaggedCount: items.filter((i) => i.minorFlagged).length,
      nextCursor: authRes.page?.nextCursor ?? "",
      hasMore: Boolean(authRes.page?.hasMore),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(miniappsErrorMessage(error));
  }
}

/** Loads mini-app details, requested scopes, developer metadata, manifest review, and user reviews. */
export async function miniappsLoadDetail(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<MiniAppDetailResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const isMinor = args[1] === true;
  syncRuntimeAccount(store);

  const emptyResult = (error: string): MiniAppDetailResult => ({
    found: false,
    app: emptySummaryItem(),
    description: "",
    homepageUrl: "",
    homepageUrlSafe: false,
    privacyPolicyUrl: "",
    privacyPolicyUrlSafe: false,
    userCount: 0,
    createdAtLabel: "",
    scopes: [],
    grantedScopesCsv: "",
    manifestReview: emptyManifestReviewInfo(),
    likeCount: 0,
    commentCount: 0,
    viewerLiked: false,
    interactionsEnabled: true,
    commentsEnabled: true,
    reviews: [],
    reportedInSession: false,
    sandboxFlags: SANDBOX_FLAGS,
    cspRule: "",
    bridgeMethodsCsv: BRIDGE_METHODS_CSV,
    error,
  });

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyResult("ログインが必要です。");
  }
  if (!appId) {
    return emptyResult("ミニアプリIDが指定されていません。");
  }

  try {
    const [appRes, pubRes, reviewRes, engRes, commentsRes] = await Promise.all([
      callAuthedUnary(store, MiniAppService.method.getMiniApp, { appId }),
      settleOptional(callAuthedUnary(store, AuthorizationService.method.getPublicApp, { appId })),
      settleOptional(callAuthedUnary(store, MiniAppService.method.getMiniAppReview, { appId })),
      settleOptional(
        callAuthedUnary(store, EngagementService.method.getEngagement, {
          subject: { type: SubjectType.APP, id: appId },
        }),
      ),
      settleOptional(
        callAuthedUnary(store, CommentService.method.listComments, {
          subject: { type: SubjectType.APP, id: appId },
          sort: CommentSort.NEWEST,
          page: { limit: 20, cursor: "" },
        }),
      ),
      hydrateScopeCatalogue(store),
    ]);

    const miniApp = appRes.miniApp;
    if (!miniApp) {
      return emptyResult("このミニアプリは見つかりませんでした。");
    }

    const grantedScopes = (appRes.grantedScopes ?? []).map(String).filter(Boolean);
    const grantedSet = new Set(grantedScopes);
    const pubApp = pubRes?.app;
    const description = (pubApp?.description ?? "").trim();
    const mappedApp = mapMiniAppSummary(miniApp, isMinor, grantedScopes, description);
    const scopes = (miniApp.scopes ?? []).map((s) => mapMiniAppScope(s, grantedSet, isMinor));

    const homepageUrl = pubApp?.homepageUrl ?? "";
    const privacyPolicyUrl = pubApp?.privacyPolicyUrl ?? "";
    const reactions = engRes?.engagement?.reactions;
    const viewerLiked = Boolean(
      reactions?.viewerReaction?.kind === ReactionKind.LIKE ||
        (reactions?.viewerReactions ?? []).some((r) => r.kind === ReactionKind.LIKE),
    );
    const likeCount = safeInt(reactions?.likeCount);
    const commentCount = safeInt(commentsRes?.totalCount ?? engRes?.engagement?.commentCount);

    return {
      found: true,
      app: mappedApp,
      description,
      homepageUrl,
      homepageUrlSafe: validateHttpsUrl(homepageUrl).safe,
      privacyPolicyUrl,
      privacyPolicyUrlSafe: validateHttpsUrl(privacyPolicyUrl).safe,
      userCount: safeInt(pubApp?.userCount),
      createdAtLabel: formatRelativeDate(timestampToEpochMs(pubApp?.createdAt)),
      scopes,
      grantedScopesCsv: grantedScopes.join(", "),
      manifestReview: mapManifestReview(reviewRes?.review),
      likeCount,
      commentCount,
      viewerLiked,
      interactionsEnabled: engRes?.engagement
        ? Boolean(engRes.engagement.interactionsEnabled)
        : true,
      commentsEnabled: commentsRes ? Boolean(commentsRes.commentsEnabled) : true,
      reviews: (commentsRes?.comments ?? []).map((c) => mapReviewComment(c, ctx.accountId)),
      reportedInSession: runtimeState.reportedIds.has(appId),
      sandboxFlags: SANDBOX_FLAGS,
      cspRule: mappedApp.origin ? `frame-src ${mappedApp.origin}` : "frame-src 'none'",
      bridgeMethodsCsv: BRIDGE_METHODS_CSV,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(miniappsErrorMessage(error));
  }
}

/** Installs an approved mini-app into the user's launcher after verifying URL and minor safety. */
export async function miniappsInstallApp(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const isMinor = args[1] === true;
  const keys = syncRuntimeAccount(store);

  if (!keys.memKey) {
    return {
      ok: false,
      action: "install",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action: "install",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "ミニアプリIDが指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, MiniAppService.method.getMiniApp, { appId });
    if (!res.miniApp) {
      return {
        ok: false,
        action: "install",
        appId,
        targetId: "",
        active: false,
        message: "",
        error: "このミニアプリは見つかりませんでした。",
      };
    }
    const mapped = mapMiniAppSummary(res.miniApp, isMinor, (res.grantedScopes ?? []).map(String));
    if (mapped.minorBlocked) {
      return {
        ok: false,
        action: "install",
        appId,
        targetId: "",
        active: false,
        message: "",
        error: mapped.minorReason,
      };
    }
    if (!mapped.launchUrlSafe) {
      return {
        ok: false,
        action: "install",
        appId,
        targetId: "",
        active: false,
        message: "",
        error: mapped.launchUrlWarning,
      };
    }

    if (!runtimeState.installedIds.includes(appId)) {
      runtimeState.installedIds = [appId, ...runtimeState.installedIds];
      persistStateToStore(store, keys.persistKey);
    }

    return {
      ok: true,
      action: "install",
      appId,
      targetId: appId,
      active: true,
      message: `「${mapped.name}」を追加しました！`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "install",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Uninstalls a mini-app from the launcher and revokes its mini-app bridge grants. */
export async function miniappsUninstallApp(
  args: [string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const keys = syncRuntimeAccount(store);

  if (!keys.memKey) {
    return {
      ok: false,
      action: "uninstall",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action: "uninstall",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "ミニアプリIDが指定されていません。",
    };
  }

  try {
    await callAuthedUnary(store, MiniAppService.method.revokeMiniAppGrant, { appId });
    runtimeState.grantedScopesByAppId.delete(appId);
    runtimeState.installedIds = runtimeState.installedIds.filter((id) => id !== appId);
    runtimeState.pinnedIds = runtimeState.pinnedIds.filter((id) => id !== appId);
    persistStateToStore(store, keys.persistKey);

    return {
      ok: true,
      action: "uninstall",
      appId,
      targetId: appId,
      active: false,
      message: "ミニアプリを削除し、許可した権限を取り消しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "uninstall",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Pins or unpins an installed mini-app on the home launcher. */
export async function miniappsTogglePin(
  args: [string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const keys = syncRuntimeAccount(store);

  if (!keys.memKey) {
    return {
      ok: false,
      action: "pin",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action: "pin",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "ミニアプリIDが指定されていません。",
    };
  }

  const currentlyPinned = runtimeState.pinnedIds.includes(appId);
  if (currentlyPinned) {
    runtimeState.pinnedIds = runtimeState.pinnedIds.filter((id) => id !== appId);
  } else {
    runtimeState.pinnedIds = [appId, ...runtimeState.pinnedIds];
    if (!runtimeState.installedIds.includes(appId)) {
      runtimeState.installedIds = [appId, ...runtimeState.installedIds];
    }
  }
  persistStateToStore(store, keys.persistKey);

  return {
    ok: true,
    action: "pin",
    appId,
    targetId: appId,
    active: !currentlyPinned,
    message: currentlyPinned ? "ピン留めを解除しました。" : "ホームにピン留めしました！",
    error: "",
  };
}

/** Clears one or all entries from the recent mini-app launch history. */
export async function miniappsClearRecent(
  args: [string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const keys = syncRuntimeAccount(store);

  if (!keys.memKey) {
    return {
      ok: false,
      action: "clear_recent",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }

  if (appId) {
    runtimeState.recents = runtimeState.recents.filter((r) => r.appId !== appId);
  } else {
    runtimeState.recents = [];
  }
  persistStateToStore(store, keys.persistKey);

  return {
    ok: true,
    action: "clear_recent",
    appId,
    targetId: appId,
    active: false,
    message: appId ? "最近の履歴から外しました。" : "最近使った履歴をすべて消去しました。",
    error: "",
  };
}

/** Grants requested mini-app bridge scopes (`MiniAppService.grantMiniApp`) with minor safety checks. */
export async function miniappsGrantScopes(
  args: [string, string, boolean] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const scopesCsv = typeof args[1] === "string" ? args[1].trim() : "";
  const isMinor = args[2] === true;
  const keys = syncRuntimeAccount(store);

  if (!keys.memKey) {
    return {
      ok: false,
      action: "grant",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action: "grant",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "ミニアプリIDが指定されていません。",
    };
  }

  try {
    const info = await callAuthedUnary(store, MiniAppService.method.getMiniApp, { appId });
    if (!info.miniApp) {
      return {
        ok: false,
        action: "grant",
        appId,
        targetId: "",
        active: false,
        message: "",
        error: "このミニアプリは見つかりませんでした。",
      };
    }

    const mapped = mapMiniAppSummary(info.miniApp, isMinor, (info.grantedScopes ?? []).map(String));
    if (mapped.minorBlocked) {
      return {
        ok: false,
        action: "grant",
        appId,
        targetId: "",
        active: false,
        message: "",
        error: mapped.minorReason,
      };
    }
    if (!mapped.launchUrlSafe) {
      return {
        ok: false,
        action: "grant",
        appId,
        targetId: "",
        active: false,
        message: "",
        error: mapped.launchUrlWarning,
      };
    }

    const manifestScopes = (info.miniApp.scopes ?? [])
      .map((s) => (s.scope ?? "").trim())
      .filter(Boolean);
    const requested = scopesCsv
      ? scopesCsv
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : manifestScopes;

    if (isMinor && requested.some((s) => isFinancialScope(s))) {
      return {
        ok: false,
        action: "grant",
        appId,
        targetId: "",
        active: false,
        message: "",
        error: "未成年保護モードでは決済・ウォレット権限を許可できません。",
      };
    }

    const res = await callAuthedUnary(store, MiniAppService.method.grantMiniApp, {
      appId,
      scopes: requested,
    });
    const granted = (res.grantedScopes ?? []).map(String).filter(Boolean);
    runtimeState.grantedScopesByAppId.set(appId, granted);
    if (!runtimeState.installedIds.includes(appId)) {
      runtimeState.installedIds = [appId, ...runtimeState.installedIds];
      persistStateToStore(store, keys.persistKey);
    }

    return {
      ok: true,
      action: "grant",
      appId,
      targetId: appId,
      active: true,
      message:
        granted.length > 0
          ? `権限を許可しました（${granted.join(", ")}）。`
          : "権限を更新しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "grant",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Revokes OAuth authorization (`AuthorizationService`) and/or mini-app bridge grants (`MiniAppService`). */
export async function miniappsRevokePermission(
  args: [string, string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const rawKind = typeof args[1] === "string" ? args[1].trim().toLowerCase() : "oauth";
  const sourceKind = rawKind === "miniapp" || rawKind === "both" ? rawKind : "oauth";
  const keys = syncRuntimeAccount(store);

  if (!keys.memKey) {
    return {
      ok: false,
      action: "revoke",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action: "revoke",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "対象のアプリIDが指定されていません。",
    };
  }

  try {
    if (sourceKind === "miniapp") {
      await callAuthedUnary(store, MiniAppService.method.revokeMiniAppGrant, { appId });
      runtimeState.grantedScopesByAppId.delete(appId);
    } else if (sourceKind === "both") {
      await Promise.all([
        callAuthedUnary(store, AuthorizationService.method.revokeAuthorizedApp, { appId }),
        callAuthedUnary(store, MiniAppService.method.revokeMiniAppGrant, { appId }),
      ]);
      runtimeState.grantedScopesByAppId.delete(appId);
    } else {
      await callAuthedUnary(store, AuthorizationService.method.revokeAuthorizedApp, { appId });
    }

    return {
      ok: true,
      action: "revoke",
      appId,
      targetId: appId,
      active: false,
      message: "アプリのアクセス許可を取り消しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "revoke",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Validates launch URL & minor safety, starts a sandboxed mini-app launch session, and records recent usage. */
export async function miniappsLaunchSession(
  args: [string, string, boolean, number] | unknown[],
  store: Store,
): Promise<MiniAppLaunchResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const rawCardPath = typeof args[1] === "string" ? args[1].trim() : "/";
  const isMinor = args[2] === true;
  const nowMs =
    typeof args[3] === "number" && Number.isFinite(args[3]) && args[3] > 0
      ? Math.trunc(args[3])
      : 0;
  const keys = syncRuntimeAccount(store);

  const fail = (error: string): MiniAppLaunchResult => ({
    ok: false,
    appId,
    appName: "",
    sessionId: "",
    resolvedUrl: "",
    origin: "",
    cardPath: rawCardPath || "/",
    sandboxFlags: SANDBOX_FLAGS,
    cspRule: "frame-src 'none'",
    grantedScopesCsv: "",
    launchedAtMs: 0,
    launchedAtLabel: "",
    launchCount: 0,
    signInReady: false,
    message: "",
    error,
  });

  if (!keys.memKey) {
    return fail("ログインが必要です。");
  }
  if (!appId) {
    return fail("ミニアプリIDが指定されていません。");
  }

  try {
    const res = await callAuthedUnary(store, MiniAppService.method.getMiniApp, { appId });
    const miniApp = res.miniApp;
    if (!miniApp) {
      return fail("このミニアプリは見つかりませんでした。");
    }

    const grantedScopes = (res.grantedScopes ?? []).map(String).filter(Boolean);
    const mapped = mapMiniAppSummary(miniApp, isMinor, grantedScopes);
    if (mapped.minorBlocked) {
      return fail(mapped.minorReason);
    }

    const resolved = resolveSafeCardUrl(miniApp.launchUrl ?? "", miniApp.origin ?? "", rawCardPath);
    if (!resolved.ok) {
      return fail(resolved.error);
    }

    const prevRecent = runtimeState.recents.find((r) => r.appId === appId);
    const nextCount = (prevRecent?.launchCount ?? 0) + 1;
    runtimeState.recents = [
      { appId, launchedAtMs: nowMs, launchCount: nextCount },
      ...runtimeState.recents.filter((r) => r.appId !== appId),
    ].slice(0, MAX_RECENT_ITEMS);
    if (!runtimeState.installedIds.includes(appId)) {
      runtimeState.installedIds = [appId, ...runtimeState.installedIds];
    }
    persistStateToStore(store, keys.persistKey);

    return {
      ok: true,
      appId,
      appName: mapped.name,
      sessionId: `sess_${appId}_${nextCount}_${nowMs}`,
      resolvedUrl: resolved.resolvedUrl,
      origin: mapped.origin,
      cardPath: resolved.cardPath,
      sandboxFlags: SANDBOX_FLAGS,
      cspRule: `frame-src ${mapped.origin}`,
      grantedScopesCsv: grantedScopes.join(", "),
      launchedAtMs: nowMs,
      launchedAtLabel: formatRelativeDate(nowMs),
      launchCount: nextCount,
      signInReady: grantedScopes.includes("account"),
      message: `「${mapped.name}」のサンドボックスセッションを開始しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return fail(miniappsErrorMessage(error));
  }
}

/** Issues a one-time PKCE authorization code for a mini-app (`StartMiniAppSignIn`). */
export async function miniappsStartSignIn(
  args: [string, string, boolean] | unknown[],
  store: Store,
): Promise<MiniAppSignInResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const codeChallenge = typeof args[1] === "string" ? args[1].trim() : "";
  const isMinor = args[2] === true;
  syncRuntimeAccount(store);

  if (!activeAuthContext(store)) {
    return { ok: false, appId, code: "", message: "", error: "ログインが必要です。" };
  }
  if (!appId) {
    return {
      ok: false,
      appId: "",
      code: "",
      message: "",
      error: "ミニアプリIDが指定されていません。",
    };
  }
  if (!PKCE_CHALLENGE_RE.test(codeChallenge)) {
    return {
      ok: false,
      appId,
      code: "",
      message: "",
      error: "codeChallenge は43文字のBase64URL（S256）形式で指定してください。",
    };
  }

  try {
    const info = await callAuthedUnary(store, MiniAppService.method.getMiniApp, { appId });
    if (info.miniApp) {
      const mapped = mapMiniAppSummary(
        info.miniApp,
        isMinor,
        (info.grantedScopes ?? []).map(String),
      );
      if (mapped.minorBlocked) {
        return { ok: false, appId, code: "", message: "", error: mapped.minorReason };
      }
    }

    const res = await callAuthedUnary(store, MiniAppService.method.startMiniAppSignIn, {
      appId,
      codeChallenge,
    });
    return {
      ok: true,
      appId,
      code: res.code ?? "",
      message: "ワンタイム認証コードを発行しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, appId, code: "", message: "", error: miniappsErrorMessage(error) };
  }
}

/** Toggles a like reaction on a mini-app (`SubjectType.APP`). */
export async function miniappsToggleLike(
  args: [string, boolean] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const currentlyLiked = args[1] === true;
  const action = currentlyLiked ? "unlike" : "like";
  syncRuntimeAccount(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action,
      appId,
      targetId: "",
      active: currentlyLiked,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action,
      appId: "",
      targetId: "",
      active: currentlyLiked,
      message: "",
      error: "ミニアプリIDが指定されていません。",
    };
  }

  try {
    const subject = { type: SubjectType.APP, id: appId };
    const reaction = { kind: ReactionKind.LIKE, emoji: "" };
    if (currentlyLiked) {
      await callAuthedUnary(store, ReactionService.method.removeReaction, { subject, reaction });
      return {
        ok: true,
        action,
        appId,
        targetId: appId,
        active: false,
        message: "いいねを取り消しました。",
        error: "",
      };
    }
    await callAuthedUnary(store, ReactionService.method.setReaction, { subject, reaction });
    return {
      ok: true,
      action,
      appId,
      targetId: appId,
      active: true,
      message: "ミニアプリにいいねしました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action,
      appId,
      targetId: "",
      active: currentlyLiked,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Submits a star rating & user review comment on a mini-app (`SubjectType.APP`). */
export async function miniappsSubmitReview(
  args: [string, number, string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const rating = typeof args[1] === "number" && Number.isFinite(args[1]) ? Math.trunc(args[1]) : 0;
  const rawText = typeof args[2] === "string" ? args[2].trim() : "";
  syncRuntimeAccount(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "review",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action: "review",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "ミニアプリIDが指定されていません。",
    };
  }
  if (!rawText) {
    return {
      ok: false,
      action: "review",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "レビュー内容を入力してください。",
    };
  }

  const boundedRating = rating >= 1 && rating <= 5 ? rating : 5;
  const stars = `${"★".repeat(boundedRating)}${"☆".repeat(5 - boundedRating)} `;
  const text = `${stars}${rawText}`.trim();
  if (Array.from(text).length > 1000) {
    return {
      ok: false,
      action: "review",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "レビューは1000文字以内で入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, CommentService.method.createComment, {
      subject: { type: SubjectType.APP, id: appId },
      parentId: "",
      text,
      stampId: "",
      imageAssetId: "",
    });
    return {
      ok: true,
      action: "review",
      appId,
      targetId: res.comment?.id ?? "",
      active: true,
      message: "レビューを投稿しました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "review",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Deletes the caller's own review comment on a mini-app. */
export async function miniappsDeleteReview(
  args: [string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const commentId = typeof args[0] === "string" ? args[0].trim() : "";
  syncRuntimeAccount(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "delete_review",
      appId: "",
      targetId: commentId,
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!commentId) {
    return {
      ok: false,
      action: "delete_review",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "コメントIDが指定されていません。",
    };
  }

  try {
    await callAuthedUnary(store, CommentService.method.deleteComment, { commentId });
    return {
      ok: true,
      action: "delete_review",
      appId: "",
      targetId: commentId,
      active: false,
      message: "レビューを削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "delete_review",
      appId: "",
      targetId: commentId,
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Reports a mini-app to the moderation team (`ReportService.createReport` on `SubjectType.APP`). */
export async function miniappsReportApp(
  args: [string, string, string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const categoryRaw = typeof args[1] === "string" ? args[1] : "";
  const reasonText = typeof args[2] === "string" ? args[2].trim() : "";
  const keys = syncRuntimeAccount(store);

  if (!keys.memKey) {
    return {
      ok: false,
      action: "report",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action: "report",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "通報対象のミニアプリIDが指定されていません。",
    };
  }
  const category = parseReportCategory(categoryRaw);
  if (category === ReportCategory.UNSPECIFIED) {
    return {
      ok: false,
      action: "report",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "通報理由を選択してください。",
    };
  }
  if (Array.from(reasonText).length > 1000) {
    return {
      ok: false,
      action: "report",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "通報の詳細は1000文字以内で入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, ReportService.method.createReport, {
      subject: { type: SubjectType.APP, id: appId },
      category,
      text: reasonText,
      forwardToRemote: false,
    });
    runtimeState.reportedIds.add(appId);
    persistStateToStore(store, keys.persistKey);
    return {
      ok: true,
      action: "report",
      appId,
      targetId: res.report?.id ?? appId,
      active: true,
      message: "通報を送信しました。運営チームが確認します。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "report",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Moderator action: approves or rejects a mini-app manifest revision (`MiniAppReviewService.reviewMiniApp`). */
export async function miniappsModerateReview(
  args: [string, number, boolean, string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  const revision =
    typeof args[1] === "number" && Number.isFinite(args[1]) ? Math.trunc(args[1]) : 0;
  const approve = args[2] === true;
  const note = typeof args[3] === "string" ? args[3].trim() : "";
  syncRuntimeAccount(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: approve ? "approve_manifest" : "reject_manifest",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId || revision <= 0) {
    return {
      ok: false,
      action: approve ? "approve_manifest" : "reject_manifest",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "審査対象のミニアプリ情報またはリビジョン番号が不正です。",
    };
  }
  if (!approve && !note) {
    return {
      ok: false,
      action: "reject_manifest",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "却下する場合は審査理由（メモ）を入力してください。",
    };
  }
  if (Array.from(note).length > 500) {
    return {
      ok: false,
      action: approve ? "approve_manifest" : "reject_manifest",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "審査メモは500文字以内で入力してください。",
    };
  }

  try {
    await callAuthedUnary(store, MiniAppReviewService.method.reviewMiniApp, {
      appId,
      revision,
      approve,
      note,
    });
    return {
      ok: true,
      action: approve ? "approve_manifest" : "reject_manifest",
      appId,
      targetId: appId,
      active: approve,
      message: approve
        ? "ミニアプリを承認し、ストアに公開しました。"
        : "ミニアプリの申請を却下しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: approve ? "approve_manifest" : "reject_manifest",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

/** Submits the developer's own draft mini-app manifest for moderation review (`SubmitMiniApp`). */
export async function miniappsSubmitManifestReview(
  args: [string] | unknown[],
  store: Store,
): Promise<MiniAppActionResult> {
  const appId = typeof args[0] === "string" ? args[0].trim() : "";
  syncRuntimeAccount(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "submit_manifest",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!appId) {
    return {
      ok: false,
      action: "submit_manifest",
      appId: "",
      targetId: "",
      active: false,
      message: "",
      error: "ミニアプリIDが指定されていません。",
    };
  }

  try {
    await callAuthedUnary(store, MiniAppService.method.submitMiniApp, { appId });
    return {
      ok: true,
      action: "submit_manifest",
      appId,
      targetId: appId,
      active: true,
      message: "マニフェストを審査に提出しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "submit_manifest",
      appId,
      targetId: "",
      active: false,
      message: "",
      error: miniappsErrorMessage(error),
    };
  }
}

export const miniappsHandlers = {
  miniappsLoadHome,
  miniappsLoadStore,
  miniappsLoadPerms,
  miniappsLoadDetail,
  miniappsInstallApp,
  miniappsUninstallApp,
  miniappsTogglePin,
  miniappsClearRecent,
  miniappsGrantScopes,
  miniappsRevokePermission,
  miniappsLaunchSession,
  miniappsStartSignIn,
  miniappsToggleLike,
  miniappsSubmitReview,
  miniappsDeleteReview,
  miniappsReportApp,
  miniappsModerateReview,
  miniappsSubmitManifestReview,
} as const;
