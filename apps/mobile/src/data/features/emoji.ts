import type { Store } from "../../../app.contract.d.ts";
import {
  type Image,
  SubjectType,
  type UserSummary,
} from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type Category,
  type CustomEmoji,
  type EmojiDetail,
  EmojiService,
  EmojiState,
  EmojiSubmissionService,
  type PickerItem,
  type SubmitterProfile,
} from "../../../gen/tokuly/emoji/v1/emoji_pb.ts";
import { ReportCategory, ReportService } from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export const EMOJI_DECK_MAX = 100;
export const EMOJI_MAX_ALIASES = 16;
export const EMOJI_LICENSE_MAX = 1024;
export const UNCATEGORIZED_PACK_ID = "__uncategorized__";

const SHORTCODE_NAME_PATTERN = /^[a-z0-9_]{2,32}$/;
const SHORTCODE_HAS_ALNUM = /[a-z0-9]/;

export interface EmojiCategoryItem {
  name: string;
  label: string;
  emojiCount: number;
}

export interface EmojiItemData {
  id: string;
  name: string;
  shortcode: string;
  imageUrl: string;
  previewUrl: string;
  animated: boolean;
  category: string;
  aliases: string[];
  aliasesText: string;
  sensitive: boolean;
  sensitiveBlocked: boolean;
  localOnly: boolean;
  isCustom: boolean;
  favorited: boolean;
  addedAtMs: number;
  addedAtLabel: string;
}

export interface EmojiBrowseResult {
  mode: string;
  query: string;
  category: string;
  sort: string;
  items: EmojiItemData[];
  categories: EmojiCategoryItem[];
  deckCount: number;
  deckIsDefault: boolean;
  catalogVersion: number;
  uncategorizedCount: number;
  error: string;
}

export interface EmojiPackItem {
  id: string;
  name: string;
  description: string;
  emojiCount: number;
  installedCount: number;
  installed: boolean;
  favorited: boolean;
  coverImageUrl: string;
  sampleShortcodes: string;
  previewEmojis: EmojiItemData[];
}

export interface EmojiPacksResult {
  filter: string;
  packs: EmojiPackItem[];
  deckItems: EmojiItemData[];
  deckCount: number;
  deckMax: number;
  deckIsDefault: boolean;
  allPacksCount: number;
  installedPacksCount: number;
  favoritePacksCount: number;
  error: string;
}

export interface EmojiDetailResult {
  found: boolean;
  emoji: EmojiItemData;
  state: number;
  stateCode: string;
  stateLabel: string;
  authorId: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string;
  authorVerified: boolean;
  packName: string;
  license: string;
  useCount: number;
  createdAtLabel: string;
  updatedAtLabel: string;
  reviewNote: string;
  reviewedAtLabel: string;
  canEdit: boolean;
  favorited: boolean;
  sensitiveBlocked: boolean;
  reportedInSession: boolean;
  authorEmojis: EmojiItemData[];
  error: string;
}

export interface EmojiSubmitterProfileData {
  trusted: boolean;
  pendingCount: number;
  maxPending: number;
  approvedCount: number;
  maxImageBytes: number;
  maxImageKb: number;
  minImageEdge: number;
  maxAliases: number;
  queueFull: boolean;
}

export interface EmojiSubmissionItem {
  id: string;
  name: string;
  shortcode: string;
  imageUrl: string;
  mediaRef: string;
  category: string;
  aliases: string[];
  aliasesText: string;
  license: string;
  sensitive: boolean;
  state: number;
  stateCode: string;
  stateLabel: string;
  reviewNote: string;
  canEdit: boolean;
  createdAtLabel: string;
  reviewedAtLabel: string;
}

export interface EmojiSubmissionsResult {
  stateFilter: string;
  profile: EmojiSubmitterProfileData;
  categories: EmojiCategoryItem[];
  submissions: EmojiSubmissionItem[];
  error: string;
}

export interface EmojiNameCheckResult {
  ok: boolean;
  available: boolean;
  name: string;
  shortcode: string;
  reason: string;
  message: string;
}

export interface EmojiSubmissionMutationResult {
  ok: boolean;
  action: string;
  emojiId: string;
  name: string;
  shortcode: string;
  stateCode: string;
  approvedImmediately: boolean;
  message: string;
  error: string;
}

export interface EmojiActionResult {
  ok: boolean;
  action: string;
  targetId: string;
  active: boolean;
  count: number;
  message: string;
  error: string;
}

export interface EmojiRuntimeSnapshot {
  ownerKey: string;
  cachedEmojiIds: string[];
  favoritePackIds: string[];
  reportedEmojiIds: string[];
}

let cachedOwnerKey = "";
const emojiCacheById = new Map<string, EmojiItemData>();
const emojiCacheByName = new Map<string, EmojiItemData>();
const favoritePackIds = new Set<string>();
const reportedEmojiIds = new Set<string>();

function resetEmojiState(): void {
  cachedOwnerKey = "";
  emojiCacheById.clear();
  emojiCacheByName.clear();
  favoritePackIds.clear();
  reportedEmojiIds.clear();
}

registerForget("emoji", resetEmojiState);

function ownerKeyFromStore(store: Store): string {
  const ctx = activeAuthContext(store);
  return ctx ? `${ctx.serverUrl}::${ctx.accountId}::${ctx.authGen}` : "";
}

function syncOwnerCache(store: Store): void {
  const key = ownerKeyFromStore(store);
  if (key !== cachedOwnerKey) {
    resetEmojiState();
    cachedOwnerKey = key;
  }
}

/** Exposes in-memory cache state for unit tests verifying `registerForget("emoji", ...)`. */
export function getEmojiRuntimeSnapshotForTests(): EmojiRuntimeSnapshot {
  return {
    ownerKey: cachedOwnerKey,
    cachedEmojiIds: [...emojiCacheById.keys()],
    favoritePackIds: [...favoritePackIds],
    reportedEmojiIds: [...reportedEmojiIds],
  };
}

const EMOJI_ERROR_MESSAGES_JA: Record<string, string> = {
  EMOJI_NOT_FOUND: "その絵文字は見つかりませんでした。",
  QUERY_TOO_LONG: "検索ワードは64文字以内で入力してください。",
  DECK_TOO_LONG: "お気に入り（デッキ）には最大100個まで登録できます。",
  DECK_ITEM_INVALID: "この絵文字はお気に入りに登録できません。",
  TOO_MANY_ITEMS: "一度に記録できる絵文字が多すぎます。",
  VERSION_INVALID: "カタログのバージョンが正しくありません。",
  NAME_INVALID:
    "ショートコードは英小文字(a-z)・数字(0-9)・アンダースコア(_)の2〜32文字（英数字を1文字以上含む）で入力してください。",
  NAME_RESERVED: "このショートコードは予約されているため使えません。",
  NAME_TAKEN: "同じショートコードの絵文字がすでに存在します。",
  ASSET_NOT_FOUND: "指定されたメディアアセットが見つかりません。",
  ASSET_WRONG_PURPOSE: "カスタム絵文字用の画像アセットを指定してください。",
  ASSET_NOT_READY: "画像の処理がまだ完了していません。少し待ってからやり直してください。",
  ASSET_FAILED: "画像の読み込みに失敗しました。別の画像でお試しください。",
  ASSET_NOT_IMAGE: "画像ファイル（PNG・WebP・JPEG・GIF）のアセットを指定してください。",
  IMAGE_TOO_LARGE: "画像サイズが大きすぎます。",
  IMAGE_TOO_SMALL: "画像の解像度が小さすぎます。",
  CATEGORY_NOT_FOUND: "指定されたカテゴリが見つかりません。",
  ALIASES_INVALID: "エイリアスは最大16個、各1〜32文字で入力してください。",
  LICENSE_TOO_LONG: "ライセンス・クレジットは1024文字以内で入力してください。",
  TOO_MANY_PENDING: "審査待ちの申請数が上限に達しています。審査完了後にお試しください。",
  EMOJI_NOT_EDITABLE: "承認済みまたは公開停止中の絵文字は編集できません。",
  EMOJI_NOT_WITHDRAWABLE: "審査中または見送りの申請のみ取り下げできます。",
  CANNOT_REPORT_OWN: "自分の絵文字は通報できません。",
  ALREADY_REPORTED: "すでに通報済みです。運営チームの確認をお待ちください。",
  REPORT_CATEGORY_INVALID: "通報の理由を選択してください。",
  REPORT_TEXT_TOO_LONG: "通報の詳細は1000文字以内で入力してください。",
  FORBIDDEN: "この操作を行う権限がありません。",
  RATE_LIMITED: "リクエストが多すぎます。しばらくしてからやり直してください。",
};

function emojiErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = EMOJI_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

async function settleOptional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (isBakeError(error)) throw error;
    return null;
  }
}

function foldForMatch(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

export function normalizeShortcodeName(raw: string): string {
  return raw
    .trim()
    .replace(/^:+|:+$/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

export function isValidShortcodeName(name: string): boolean {
  return SHORTCODE_NAME_PATTERN.test(name) && SHORTCODE_HAS_ALNUM.test(name);
}

function formatShortcode(name: string): string {
  const clean = normalizeShortcodeName(name);
  return clean ? `:${clean}:` : "";
}

function parseAliasesList(raw: string, maxAliases = EMOJI_MAX_ALIASES): string[] {
  const limit = maxAliases > 0 ? Math.min(maxAliases, EMOJI_MAX_ALIASES) : EMOJI_MAX_ALIASES;
  return raw
    .split(/[\s,、，/]+/)
    .map((word) => word.trim().toLowerCase().slice(0, 32))
    .filter((word, idx, arr) => word.length > 0 && arr.indexOf(word) === idx)
    .slice(0, limit);
}

function pickPreviewUrl(image: Image | undefined): string {
  if (!image) return "";
  const variants = Array.isArray(image.variants) ? [...image.variants] : [];
  if (variants.length > 0) {
    variants.sort((a, b) => safeInt(a.size) - safeInt(b.size));
    const suitable = variants.find((v) => safeInt(v.size) >= 64 && v.url);
    if (suitable?.url) return suitable.url;
    const last = variants[variants.length - 1];
    if (last?.url) return last.url;
  }
  return image.url ?? "";
}

export function emptyEmojiItem(): EmojiItemData {
  return {
    id: "",
    name: "",
    shortcode: "",
    imageUrl: "",
    previewUrl: "",
    animated: false,
    category: "",
    aliases: [],
    aliasesText: "",
    sensitive: false,
    sensitiveBlocked: false,
    localOnly: false,
    isCustom: true,
    favorited: false,
    addedAtMs: 0,
    addedAtLabel: "",
  };
}

export function emptySubmitterProfile(): EmojiSubmitterProfileData {
  return {
    trusted: false,
    pendingCount: 0,
    maxPending: 5,
    approvedCount: 0,
    maxImageBytes: 1024 * 1024,
    maxImageKb: 1024,
    minImageEdge: 32,
    maxAliases: EMOJI_MAX_ALIASES,
    queueFull: false,
  };
}

function emojiStateMeta(state: EmojiState): { code: string; label: string } {
  switch (state) {
    case EmojiState.PENDING:
      return { code: "pending", label: "審査中" };
    case EmojiState.APPROVED:
      return { code: "approved", label: "承認済み" };
    case EmojiState.REJECTED:
      return { code: "rejected", label: "見送り" };
    case EmojiState.DISABLED:
      return { code: "disabled", label: "公開停止" };
    default:
      return { code: "unspecified", label: "不明" };
  }
}

function parseEmojiStateFilter(raw: unknown): { code: string; value: EmojiState } {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  switch (v) {
    case "pending":
      return { code: "pending", value: EmojiState.PENDING };
    case "approved":
      return { code: "approved", value: EmojiState.APPROVED };
    case "rejected":
      return { code: "rejected", value: EmojiState.REJECTED };
    case "disabled":
      return { code: "disabled", value: EmojiState.DISABLED };
    default:
      return { code: "all", value: EmojiState.UNSPECIFIED };
  }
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

function cacheEmojiItem(item: EmojiItemData): void {
  if (!item.isCustom) return;
  if (item.id) emojiCacheById.set(item.id, item);
  if (item.name) emojiCacheByName.set(item.name.toLowerCase(), item);
}

function mapCustomEmoji(
  emoji: CustomEmoji,
  deckCodes: Set<string>,
  isMinor: boolean,
): EmojiItemData {
  const name = (emoji.name ?? "").trim().toLowerCase();
  const shortcode = name ? `:${name}:` : "";
  const sensitive = Boolean(emoji.sensitive);
  const sensitiveBlocked = isMinor && sensitive;
  const rawImageUrl = emoji.image?.url ?? "";
  const rawPreviewUrl = pickPreviewUrl(emoji.image);
  const aliases = Array.isArray(emoji.aliases) ? emoji.aliases.map((a) => String(a)) : [];
  const addedAtMs = timestampToEpochMs(emoji.addedAt);
  const mapped: EmojiItemData = {
    id: emoji.id ?? "",
    name,
    shortcode,
    imageUrl: sensitiveBlocked ? "" : rawImageUrl,
    previewUrl: sensitiveBlocked ? "" : rawPreviewUrl,
    animated: Boolean(emoji.animated),
    category: emoji.category ?? "",
    aliases,
    aliasesText: aliases.join(" / "),
    sensitive,
    sensitiveBlocked,
    localOnly: Boolean(emoji.localOnly),
    isCustom: true,
    favorited: shortcode ? deckCodes.has(shortcode) : false,
    addedAtMs,
    addedAtLabel: formatRelativeDate(addedAtMs),
  };
  cacheEmojiItem(mapped);
  return mapped;
}

function mapPickerItem(
  item: PickerItem,
  deckCodes: Set<string>,
  isMinor: boolean,
): EmojiItemData | null {
  if (item.custom) {
    return mapCustomEmoji(item.custom, deckCodes, isMinor);
  }
  const code = (item.emoji ?? "").trim();
  if (!code) return null;
  if (code.startsWith(":") && code.endsWith(":")) {
    // Custom emoji no longer in catalog: check cache or expose minimal reference.
    const clean = normalizeShortcodeName(code);
    const cached = emojiCacheByName.get(clean);
    if (cached) {
      return {
        ...cached,
        favorited: deckCodes.has(cached.shortcode),
      };
    }
    return null;
  }
  return {
    id: `unicode:${code}`,
    name: code,
    shortcode: code,
    imageUrl: "",
    previewUrl: "",
    animated: false,
    category: "Unicode",
    aliases: [],
    aliasesText: "",
    sensitive: false,
    sensitiveBlocked: false,
    localOnly: false,
    isCustom: false,
    favorited: deckCodes.has(code),
    addedAtMs: 0,
    addedAtLabel: "",
  };
}

function mapCategory(cat: Category): EmojiCategoryItem {
  const name = cat.name ?? "";
  return {
    name,
    label: name || "未分類",
    emojiCount: safeInt(cat.emojiCount),
  };
}

function mapSubmitterProfile(profile: SubmitterProfile | undefined): EmojiSubmitterProfileData {
  if (!profile) return emptySubmitterProfile();
  const maxBytes = safeInt(profile.maxImageBytes) || 1024 * 1024;
  const pendingCount = safeInt(profile.pendingCount);
  const maxPending = safeInt(profile.maxPending);
  const trusted = Boolean(profile.trusted);
  return {
    trusted,
    pendingCount,
    maxPending,
    approvedCount: safeInt(profile.approvedCount),
    maxImageBytes: maxBytes,
    maxImageKb: Math.max(1, Math.round(maxBytes / 1024)),
    minImageEdge: safeInt(profile.minImageEdge) || 32,
    maxAliases: safeInt(profile.maxAliases) || EMOJI_MAX_ALIASES,
    queueFull: !trusted && maxPending > 0 && pendingCount >= maxPending,
  };
}

function mapSubmissionDetail(detail: EmojiDetail, isMinor: boolean): EmojiSubmissionItem {
  const emoji = detail.emoji;
  const name = (emoji?.name ?? "").trim().toLowerCase();
  const shortcode = name ? `:${name}:` : "";
  const stateMeta = emojiStateMeta(detail.state);
  const aliases = Array.isArray(emoji?.aliases) ? emoji.aliases.map((a) => String(a)) : [];
  const sensitive = Boolean(emoji?.sensitive);
  const sensitiveBlocked = isMinor && sensitive;
  return {
    id: emoji?.id ?? "",
    name,
    shortcode,
    imageUrl: sensitiveBlocked ? "" : (emoji?.image?.url ?? ""),
    mediaRef: emoji?.image?.assetId ?? "",
    category: emoji?.category ?? "",
    aliases,
    aliasesText: aliases.join(", "),
    license: detail.license ?? "",
    sensitive,
    state: safeInt(detail.state),
    stateCode: stateMeta.code,
    stateLabel: stateMeta.label,
    reviewNote: detail.reviewNote ?? "",
    canEdit: Boolean(detail.canEdit),
    createdAtLabel: formatRelativeDate(timestampToEpochMs(detail.createdAt)),
    reviewedAtLabel: formatRelativeDate(timestampToEpochMs(detail.reviewedAt)),
  };
}

function formatAuthorName(user: UserSummary | undefined): string {
  if (!user || user.deleted) return "クレジットなし";
  const display = (user.displayName ?? "").trim();
  if (display) return display;
  return user.handle ? `@${user.handle}` : "ユーザー";
}

function matchesEmojiQuery(item: EmojiItemData, rawQuery: string): boolean {
  const q = foldForMatch(rawQuery)
    .replace(/^:+|:+$/g, "")
    .trim();
  if (!q) return true;
  if (foldForMatch(item.name).includes(q)) return true;
  if (foldForMatch(item.shortcode).includes(q)) return true;
  if (foldForMatch(item.category).includes(q)) return true;
  return item.aliases.some((alias) => foldForMatch(alias).includes(q));
}

function buildCategoriesFromEmojis(
  emojis: EmojiItemData[],
  serverCategories: Category[],
  uncategorizedCountHint: number,
): { categories: EmojiCategoryItem[]; uncategorizedCount: number } {
  if (serverCategories.length > 0) {
    return {
      categories: serverCategories.map(mapCategory),
      uncategorizedCount: uncategorizedCountHint,
    };
  }
  const counts = new Map<string, number>();
  let uncategorized = 0;
  for (const e of emojis) {
    if (!e.isCustom) continue;
    if (!e.category) {
      uncategorized += 1;
    } else {
      counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
    }
  }
  return {
    categories: [...counts.entries()].map(([name, emojiCount]) => ({
      name,
      label: name,
      emojiCount,
    })),
    uncategorizedCount: uncategorized || uncategorizedCountHint,
  };
}

async function resolveEmojiShortcodeForDeck(store: Store, rawTarget: string): Promise<string> {
  const trimmed = rawTarget.trim();
  if (!trimmed) return "";

  const byId = emojiCacheById.get(trimmed);
  if (byId?.shortcode) return byId.shortcode;

  if (trimmed.startsWith(":") && trimmed.endsWith(":") && trimmed.length >= 4) {
    const norm = normalizeShortcodeName(trimmed);
    return norm ? `:${norm}:` : trimmed;
  }

  const byName = emojiCacheByName.get(trimmed.toLowerCase());
  if (byName?.shortcode) return byName.shortcode;

  if (SHORTCODE_NAME_PATTERN.test(trimmed.toLowerCase()) && !trimmed.includes("-")) {
    return `:${trimmed.toLowerCase()}:`;
  }

  // UUID or non-cached custom emoji ID: resolve via GetEmoji, else treat as Unicode glyph.
  if (/^[0-9a-f-]{8,}$/i.test(trimmed) || trimmed.includes("-")) {
    const detail = await settleOptional(
      callAuthedUnary(store, EmojiService.method.getEmoji, { emoji: trimmed }),
    );
    const resolvedName = detail?.emoji?.emoji?.name?.trim().toLowerCase();
    if (resolvedName) return `:${resolvedName}:`;
  }

  return trimmed;
}

/** Loads custom emojis for the Browse screen across all, favorites (deck), custom, recent, and search modes. */
export async function emojiLoadBrowse(
  args: [string, string, string, string, boolean, number] | unknown[],
  store: Store,
): Promise<EmojiBrowseResult> {
  const rawMode = typeof args[0] === "string" ? args[0].trim().toLowerCase() : "all";
  const query = typeof args[1] === "string" ? args[1].trim().slice(0, 64) : "";
  const category = typeof args[2] === "string" ? args[2].trim() : "";
  const rawSort = typeof args[3] === "string" ? args[3].trim().toLowerCase() : "all";
  const isMinor = args[4] === true;
  syncOwnerCache(store);

  const mode =
    rawMode === "favorites" || rawMode === "custom" || rawMode === "recent" ? rawMode : "all";
  const sort = rawSort === "popular" || rawSort === "new" ? rawSort : "all";
  const effectiveMode = query && mode === "all" ? "search" : mode;

  const emptyResult = (error: string): EmojiBrowseResult => ({
    mode: effectiveMode,
    query,
    category,
    sort,
    items: [],
    categories: [],
    deckCount: 0,
    deckIsDefault: true,
    catalogVersion: 0,
    uncategorizedCount: 0,
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    const [deckRes, catsRes] = await Promise.all([
      settleOptional(callAuthedUnary(store, EmojiService.method.getDeck, {})),
      settleOptional(callAuthedUnary(store, EmojiService.method.listCategories, {})),
    ]);

    const deckCodes = new Set<string>(
      (deckRes?.items ?? []).map((item) => item.emoji.trim()).filter(Boolean),
    );
    const deckCount = deckCodes.size;
    const deckIsDefault = deckRes ? Boolean(deckRes.isDefault) : true;
    const serverCategories = catsRes?.categories ?? [];
    const uncategorizedHint = safeInt(catsRes?.uncategorizedCount);

    if (mode === "favorites") {
      const mapped = (deckRes?.items ?? [])
        .map((item) => mapPickerItem(item, deckCodes, isMinor))
        .filter((x): x is EmojiItemData => x !== null)
        .filter((item) => matchesEmojiQuery(item, query));
      const built = buildCategoriesFromEmojis(mapped, serverCategories, uncategorizedHint);
      return {
        mode: "favorites",
        query,
        category,
        sort,
        items: mapped,
        categories: built.categories,
        deckCount,
        deckIsDefault,
        catalogVersion: 0,
        uncategorizedCount: built.uncategorizedCount,
        error: "",
      };
    }

    if (mode === "recent") {
      const recentRes = await callAuthedUnary(store, EmojiService.method.listRecentEmoji, {
        limit: 64,
      });
      const mapped = (recentRes.items ?? [])
        .map((item) => mapPickerItem(item, deckCodes, isMinor))
        .filter((x): x is EmojiItemData => x !== null)
        .filter((item) => matchesEmojiQuery(item, query));
      const built = buildCategoriesFromEmojis(mapped, serverCategories, uncategorizedHint);
      return {
        mode: "recent",
        query,
        category,
        sort,
        items: mapped,
        categories: built.categories,
        deckCount,
        deckIsDefault,
        catalogVersion: 0,
        uncategorizedCount: built.uncategorizedCount,
        error: "",
      };
    }

    if (query) {
      const searchRes = await callAuthedUnary(store, EmojiService.method.searchEmoji, {
        query: normalizeShortcodeName(query) || query,
        category: category === UNCATEGORIZED_PACK_ID ? "" : category ? category : undefined,
        limit: 60,
      });
      const items = (searchRes.emojis ?? []).map((e) => mapCustomEmoji(e, deckCodes, isMinor));
      const built = buildCategoriesFromEmojis(items, serverCategories, uncategorizedHint);
      return {
        mode: "search",
        query,
        category,
        sort,
        items,
        categories: built.categories,
        deckCount,
        deckIsDefault,
        catalogVersion: 0,
        uncategorizedCount: built.uncategorizedCount,
        error: "",
      };
    }

    if (category) {
      const catRes = await callAuthedUnary(store, EmojiService.method.searchEmoji, {
        query: "",
        category: category === UNCATEGORIZED_PACK_ID ? "" : category,
        limit: 100,
      });
      const items = (catRes.emojis ?? []).map((e) => mapCustomEmoji(e, deckCodes, isMinor));
      const built = buildCategoriesFromEmojis(items, serverCategories, uncategorizedHint);
      return {
        mode: mode === "custom" ? "custom" : "all",
        query: "",
        category,
        sort,
        items,
        categories: built.categories,
        deckCount,
        deckIsDefault,
        catalogVersion: 0,
        uncategorizedCount: built.uncategorizedCount,
        error: "",
      };
    }

    if (mode === "all" && sort === "popular") {
      const popRes = await callAuthedUnary(store, EmojiService.method.listPopularEmoji, {
        limit: 60,
      });
      const items = (popRes.emojis ?? []).map((e) => mapCustomEmoji(e, deckCodes, isMinor));
      const built = buildCategoriesFromEmojis(items, serverCategories, uncategorizedHint);
      return {
        mode: "all",
        query: "",
        category: "",
        sort: "popular",
        items,
        categories: built.categories,
        deckCount,
        deckIsDefault,
        catalogVersion: 0,
        uncategorizedCount: built.uncategorizedCount,
        error: "",
      };
    }

    if (mode === "all" && sort === "new") {
      const newRes = await callAuthedUnary(store, EmojiService.method.listNewestEmoji, {
        page: { limit: 60, cursor: "" },
      });
      const items = (newRes.emojis ?? []).map((e) => mapCustomEmoji(e, deckCodes, isMinor));
      const built = buildCategoriesFromEmojis(items, serverCategories, uncategorizedHint);
      return {
        mode: "all",
        query: "",
        category: "",
        sort: "new",
        items,
        categories: built.categories,
        deckCount,
        deckIsDefault,
        catalogVersion: 0,
        uncategorizedCount: built.uncategorizedCount,
        error: "",
      };
    }

    const catalogRes = await callAuthedUnary(store, EmojiService.method.getCatalog, {});
    const items = (catalogRes.emojis ?? []).map((e) => mapCustomEmoji(e, deckCodes, isMinor));
    const catalogCategories =
      (catalogRes.categories ?? []).length > 0 ? catalogRes.categories : serverCategories;
    const built = buildCategoriesFromEmojis(items, catalogCategories, uncategorizedHint);

    return {
      mode: mode === "custom" ? "custom" : "all",
      query: "",
      category: "",
      sort,
      items,
      categories: built.categories,
      deckCount,
      deckIsDefault,
      catalogVersion: safeInt(catalogRes.version),
      uncategorizedCount: built.uncategorizedCount,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(emojiErrorMessage(error));
  }
}

/** Loads category-based emoji packs and the user's installed/pinned deck from `EmojiService`. */
export async function emojiLoadPacks(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<EmojiPacksResult> {
  const rawFilter = typeof args[0] === "string" ? args[0].trim().toLowerCase() : "all";
  const filter = rawFilter === "installed" || rawFilter === "favorites" ? rawFilter : "all";
  const isMinor = args[1] === true;
  syncOwnerCache(store);

  const emptyResult = (error: string): EmojiPacksResult => ({
    filter,
    packs: [],
    deckItems: [],
    deckCount: 0,
    deckMax: EMOJI_DECK_MAX,
    deckIsDefault: true,
    allPacksCount: 0,
    installedPacksCount: 0,
    favoritePacksCount: 0,
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    const [catalogRes, catsRes, deckRes] = await Promise.all([
      callAuthedUnary(store, EmojiService.method.getCatalog, {}),
      settleOptional(callAuthedUnary(store, EmojiService.method.listCategories, {})),
      callAuthedUnary(store, EmojiService.method.getDeck, {}),
    ]);

    const deckCodes = new Set<string>(
      (deckRes.items ?? []).map((item) => item.emoji.trim()).filter(Boolean),
    );
    const catalogEmojis = (catalogRes.emojis ?? []).map((e) =>
      mapCustomEmoji(e, deckCodes, isMinor),
    );

    const byCategory = new Map<string, EmojiItemData[]>();
    for (const item of catalogEmojis) {
      const packId = item.category || UNCATEGORIZED_PACK_ID;
      const list = byCategory.get(packId);
      if (list) list.push(item);
      else byCategory.set(packId, [item]);
    }

    const orderedPackIds: string[] = [];
    const seen = new Set<string>();
    const combinedCats =
      (catsRes?.categories ?? []).length > 0
        ? (catsRes?.categories ?? [])
        : (catalogRes.categories ?? []);
    for (const c of combinedCats) {
      if (c.name && !seen.has(c.name)) {
        seen.add(c.name);
        orderedPackIds.push(c.name);
      }
    }
    for (const key of byCategory.keys()) {
      if (!seen.has(key)) {
        seen.add(key);
        orderedPackIds.push(key);
      }
    }

    const countHintByCat = new Map<string, number>();
    for (const c of combinedCats) {
      countHintByCat.set(c.name, safeInt(c.emojiCount));
    }

    const allPacks: EmojiPackItem[] = orderedPackIds.map((packId) => {
      const members = byCategory.get(packId) ?? [];
      const isUncat = packId === UNCATEGORIZED_PACK_ID;
      const name = isUncat ? "未分類コレクション" : packId;
      const installedCount = members.filter((m) => m.favorited).length;
      const installed = members.length > 0 && installedCount === members.length;
      const firstVisible = members.find((m) => m.previewUrl || m.imageUrl);
      const count = Math.max(members.length, countHintByCat.get(packId) ?? 0);
      return {
        id: packId,
        name,
        description: isUncat
          ? "カテゴリ未指定のカスタム絵文字をまとめたコレクション"
          : `「${name}」カテゴリのカスタム絵文字パック`,
        emojiCount: count,
        installedCount,
        installed,
        favorited: favoritePackIds.has(packId),
        coverImageUrl: firstVisible?.previewUrl || firstVisible?.imageUrl || "",
        sampleShortcodes: members
          .slice(0, 4)
          .map((m) => m.shortcode)
          .join(" "),
        previewEmojis: members.slice(0, 6),
      };
    });

    const installedPacksCount = allPacks.filter((p) => p.installed).length;
    const favoritePacksCount = allPacks.filter((p) => p.favorited).length;
    const packs =
      filter === "installed"
        ? allPacks.filter((p) => p.installed)
        : filter === "favorites"
          ? allPacks.filter((p) => p.favorited)
          : allPacks;

    const deckItems = (deckRes.items ?? [])
      .map((item) => mapPickerItem(item, deckCodes, isMinor))
      .filter((x): x is EmojiItemData => x !== null);

    return {
      filter,
      packs,
      deckItems,
      deckCount: deckCodes.size,
      deckMax: EMOJI_DECK_MAX,
      deckIsDefault: Boolean(deckRes.isDefault),
      allPacksCount: allPacks.length,
      installedPacksCount,
      favoritePacksCount,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(emojiErrorMessage(error));
  }
}

/** Loads a custom emoji's full detail, creator attribution, aliases, favorite status, and author siblings. */
export async function emojiLoadDetail(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<EmojiDetailResult> {
  const itemId = typeof args[0] === "string" ? args[0].trim() : "";
  const isMinor = args[1] === true;
  syncOwnerCache(store);

  const emptyResult = (error: string): EmojiDetailResult => ({
    found: false,
    emoji: emptyEmojiItem(),
    state: EmojiState.UNSPECIFIED,
    stateCode: "unspecified",
    stateLabel: "",
    authorId: "",
    authorHandle: "",
    authorName: "クレジットなし",
    authorAvatarUrl: "",
    authorVerified: false,
    packName: "",
    license: "",
    useCount: 0,
    createdAtLabel: "",
    updatedAtLabel: "",
    reviewNote: "",
    reviewedAtLabel: "",
    canEdit: false,
    favorited: false,
    sensitiveBlocked: false,
    reportedInSession: false,
    authorEmojis: [],
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }
  if (!itemId) {
    return emptyResult("絵文字IDまたはショートコードが指定されていません。");
  }

  try {
    const [detailRes, deckRes] = await Promise.all([
      callAuthedUnary(store, EmojiService.method.getEmoji, { emoji: itemId }),
      settleOptional(callAuthedUnary(store, EmojiService.method.getDeck, {})),
    ]);

    const detail = detailRes.emoji;
    if (!detail?.emoji) {
      return emptyResult("その絵文字は見つかりませんでした。");
    }

    const deckCodes = new Set<string>(
      (deckRes?.items ?? []).map((item) => item.emoji.trim()).filter(Boolean),
    );
    const mapped = mapCustomEmoji(detail.emoji, deckCodes, isMinor);
    const stateMeta = emojiStateMeta(detail.state);
    const author = detail.author;
    const authorId = author && !author.deleted ? (author.id ?? "") : "";

    let authorEmojis: EmojiItemData[] = [];
    if (authorId) {
      const authorRes = await settleOptional(
        callAuthedUnary(store, EmojiService.method.listAuthorEmoji, {
          userId: authorId,
          page: { limit: 8, cursor: "" },
        }),
      );
      if (authorRes?.emojis) {
        authorEmojis = authorRes.emojis
          .map((e) => mapCustomEmoji(e, deckCodes, isMinor))
          .filter((e) => e.id !== mapped.id && e.name !== mapped.name)
          .slice(0, 6);
      }
    }

    return {
      found: true,
      emoji: mapped,
      state: safeInt(detail.state),
      stateCode: stateMeta.code,
      stateLabel: stateMeta.label,
      authorId,
      authorHandle: author && !author.deleted ? (author.handle ?? "") : "",
      authorName: formatAuthorName(author),
      authorAvatarUrl: author && !author.deleted ? (author.avatar?.url ?? "") : "",
      authorVerified: Boolean(author && !author.deleted && author.verified),
      packName: mapped.category || "未分類",
      license: detail.license ?? "",
      useCount: safeInt(detail.useCount),
      createdAtLabel: formatRelativeDate(timestampToEpochMs(detail.createdAt)),
      updatedAtLabel: formatRelativeDate(timestampToEpochMs(detail.updatedAt)),
      reviewNote: detail.reviewNote ?? "",
      reviewedAtLabel: formatRelativeDate(timestampToEpochMs(detail.reviewedAt)),
      canEdit: Boolean(detail.canEdit),
      favorited: mapped.favorited,
      sensitiveBlocked: mapped.sensitiveBlocked,
      reportedInSession:
        reportedEmojiIds.has(mapped.id) ||
        reportedEmojiIds.has(mapped.name) ||
        reportedEmojiIds.has(itemId),
      authorEmojis,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(emojiErrorMessage(error));
  }
}

/** Loads the caller's submitter profile, categories, and submission history via `EmojiSubmissionService`. */
export async function emojiLoadSubmissions(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<EmojiSubmissionsResult> {
  const filterMeta = parseEmojiStateFilter(args[0]);
  const isMinor = args[1] === true;
  syncOwnerCache(store);

  const emptyResult = (error: string): EmojiSubmissionsResult => ({
    stateFilter: filterMeta.code,
    profile: emptySubmitterProfile(),
    categories: [],
    submissions: [],
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    const [profileRes, subsRes, catsRes] = await Promise.all([
      settleOptional(callAuthedUnary(store, EmojiSubmissionService.method.getSubmitterProfile, {})),
      callAuthedUnary(store, EmojiSubmissionService.method.listMySubmissions, {
        state: filterMeta.value,
        page: { limit: 50, cursor: "" },
      }),
      settleOptional(callAuthedUnary(store, EmojiService.method.listCategories, {})),
    ]);

    return {
      stateFilter: filterMeta.code,
      profile: mapSubmitterProfile(profileRes?.profile),
      categories: (catsRes?.categories ?? []).map(mapCategory),
      submissions: (subsRes.emojis ?? []).map((item) => mapSubmissionDetail(item, isMinor)),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(emojiErrorMessage(error));
  }
}

/** Validates `:shortcode:` syntax locally and checks availability via `EmojiSubmissionService.CheckName`. */
export async function emojiCheckName(
  args: [string] | unknown[],
  store: Store,
): Promise<EmojiNameCheckResult> {
  const rawName = typeof args[0] === "string" ? args[0] : "";
  const name = normalizeShortcodeName(rawName);
  const shortcode = formatShortcode(name);
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      available: false,
      name,
      shortcode,
      reason: "UNAUTHENTICATED",
      message: "ログインが必要です。",
    };
  }

  if (!isValidShortcodeName(name)) {
    return {
      ok: true,
      available: false,
      name,
      shortcode,
      reason: "NAME_INVALID",
      message: EMOJI_ERROR_MESSAGES_JA.NAME_INVALID ?? "ショートコードの形式が正しくありません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, EmojiSubmissionService.method.checkName, { name });
    const normalized = normalizeShortcodeName(res.name || name);
    const code = formatShortcode(normalized || name);
    if (res.available) {
      return {
        ok: true,
        available: true,
        name: normalized || name,
        shortcode: code,
        reason: "",
        message: `${code} は利用できます！`,
      };
    }
    const reason = res.reason || "NAME_TAKEN";
    return {
      ok: true,
      available: false,
      name: normalized || name,
      shortcode: code,
      reason,
      message: EMOJI_ERROR_MESSAGES_JA[reason] ?? "このショートコードは使用できません。",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      available: false,
      name,
      shortcode,
      reason: "ERROR",
      message: emojiErrorMessage(error),
    };
  }
}

/** Submits a new custom emoji proposal via `EmojiSubmissionService.SubmitEmoji`. */
export async function emojiSubmitProposal(
  args: [string, string, string, string, string, boolean, boolean] | unknown[],
  store: Store,
): Promise<EmojiSubmissionMutationResult> {
  const rawName = typeof args[0] === "string" ? args[0] : "";
  const mediaRef = typeof args[1] === "string" ? args[1].trim() : "";
  const category = typeof args[2] === "string" ? args[2].trim() : "";
  const aliasesRaw = typeof args[3] === "string" ? args[3] : "";
  const license = typeof args[4] === "string" ? args[4].trim() : "";
  const sensitive = args[5] === true;
  const isMinor = args[6] === true;
  syncOwnerCache(store);

  const name = normalizeShortcodeName(rawName);
  const shortcode = formatShortcode(name);
  const fail = (error: string): EmojiSubmissionMutationResult => ({
    ok: false,
    action: "submit",
    emojiId: "",
    name,
    shortcode,
    stateCode: "",
    approvedImmediately: false,
    message: "",
    error,
  });

  if (!activeAuthContext(store)) {
    return fail("ログインが必要です。");
  }
  if (!isValidShortcodeName(name)) {
    return fail(EMOJI_ERROR_MESSAGES_JA.NAME_INVALID ?? "ショートコードの形式が正しくありません。");
  }
  if (!mediaRef) {
    return fail("画像アセットID（mediaRef）を入力してください。");
  }
  if (isMinor && sensitive) {
    return fail("未成年保護モードが有効なため、センシティブな絵文字は申請できません。");
  }
  if (Array.from(license).length > EMOJI_LICENSE_MAX) {
    return fail(EMOJI_ERROR_MESSAGES_JA.LICENSE_TOO_LONG ?? "ライセンスが長すぎます。");
  }

  const aliases = parseAliasesList(aliasesRaw, EMOJI_MAX_ALIASES);

  try {
    const res = await callAuthedUnary(store, EmojiSubmissionService.method.submitEmoji, {
      name,
      assetId: mediaRef,
      category,
      aliases,
      license,
      sensitive,
    });
    const detail = res.emoji;
    const savedName = (detail?.emoji?.name ?? name).trim().toLowerCase();
    const savedShortcode = formatShortcode(savedName);
    const stateMeta = emojiStateMeta(detail?.state ?? EmojiState.PENDING);
    const approvedImmediately = detail?.state === EmojiState.APPROVED;

    return {
      ok: true,
      action: "submit",
      emojiId: detail?.emoji?.id ?? "",
      name: savedName,
      shortcode: savedShortcode,
      stateCode: stateMeta.code,
      approvedImmediately,
      message: approvedImmediately
        ? `${savedShortcode} をカタログに追加しました！`
        : `${savedShortcode} の審査申請を送信しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return fail(emojiErrorMessage(error));
  }
}

/** Updates a pending or rejected emoji submission via `EmojiSubmissionService.UpdateSubmission`. */
export async function emojiUpdateProposal(
  args: [string, string, string, string, string, string, boolean, boolean] | unknown[],
  store: Store,
): Promise<EmojiSubmissionMutationResult> {
  const emojiId = typeof args[0] === "string" ? args[0].trim() : "";
  const rawName = typeof args[1] === "string" ? args[1] : "";
  const mediaRef = typeof args[2] === "string" ? args[2].trim() : "";
  const category = typeof args[3] === "string" ? args[3].trim() : "";
  const aliasesRaw = typeof args[4] === "string" ? args[4] : "";
  const license = typeof args[5] === "string" ? args[5].trim() : "";
  const sensitive = args[6] === true;
  const isMinor = args[7] === true;
  syncOwnerCache(store);

  const name = normalizeShortcodeName(rawName);
  const shortcode = formatShortcode(name);
  const fail = (error: string): EmojiSubmissionMutationResult => ({
    ok: false,
    action: "update",
    emojiId,
    name,
    shortcode,
    stateCode: "",
    approvedImmediately: false,
    message: "",
    error,
  });

  if (!activeAuthContext(store)) {
    return fail("ログインが必要です。");
  }
  if (!emojiId) {
    return fail("編集対象の絵文字IDが指定されていません。");
  }
  if (!isValidShortcodeName(name)) {
    return fail(EMOJI_ERROR_MESSAGES_JA.NAME_INVALID ?? "ショートコードの形式が正しくありません。");
  }
  if (isMinor && sensitive) {
    return fail("未成年保護モードが有効なため、センシティブな絵文字には変更できません。");
  }
  if (Array.from(license).length > EMOJI_LICENSE_MAX) {
    return fail(EMOJI_ERROR_MESSAGES_JA.LICENSE_TOO_LONG ?? "ライセンスが長すぎます。");
  }

  const aliases = parseAliasesList(aliasesRaw, EMOJI_MAX_ALIASES);

  try {
    const res = await callAuthedUnary(store, EmojiSubmissionService.method.updateSubmission, {
      emojiId,
      name,
      assetId: mediaRef || undefined,
      category,
      aliases: { aliases },
      license,
      sensitive,
    });
    const detail = res.emoji;
    const savedName = (detail?.emoji?.name ?? name).trim().toLowerCase();
    const savedShortcode = formatShortcode(savedName);
    const stateMeta = emojiStateMeta(detail?.state ?? EmojiState.PENDING);

    return {
      ok: true,
      action: "update",
      emojiId: detail?.emoji?.id ?? emojiId,
      name: savedName,
      shortcode: savedShortcode,
      stateCode: stateMeta.code,
      approvedImmediately: detail?.state === EmojiState.APPROVED,
      message: `${savedShortcode} の申請内容を更新しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return fail(emojiErrorMessage(error));
  }
}

/** Withdraws a pending or rejected emoji submission via `EmojiSubmissionService.WithdrawSubmission`. */
export async function emojiWithdrawProposal(
  args: [string] | unknown[],
  store: Store,
): Promise<EmojiActionResult> {
  const emojiId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "withdraw",
      targetId: emojiId,
      active: false,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!emojiId) {
    return {
      ok: false,
      action: "withdraw",
      targetId: "",
      active: false,
      count: 0,
      message: "",
      error: "取り下げ対象の絵文字IDが指定されていません。",
    };
  }

  try {
    await callAuthedUnary(store, EmojiSubmissionService.method.withdrawSubmission, { emojiId });
    emojiCacheById.delete(emojiId);
    return {
      ok: true,
      action: "withdraw",
      targetId: emojiId,
      active: false,
      count: 0,
      message: "絵文字の申請を取り下げました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "withdraw",
      targetId: emojiId,
      active: false,
      count: 0,
      message: "",
      error: emojiErrorMessage(error),
    };
  }
}

/** Pins or unpins an emoji in the caller's favorite reaction deck (`EmojiService.GetDeck` + `SetDeck`). */
export async function emojiToggleFavoriteEmoji(
  args: [string, boolean] | unknown[],
  store: Store,
): Promise<EmojiActionResult> {
  const rawTarget = typeof args[0] === "string" ? args[0].trim() : "";
  const desired = args[1] === true;
  const action = desired ? "favorite" : "unfavorite";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action,
      targetId: rawTarget,
      active: !desired,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!rawTarget) {
    return {
      ok: false,
      action,
      targetId: "",
      active: !desired,
      count: 0,
      message: "",
      error: "対象の絵文字が指定されていません。",
    };
  }

  try {
    const code = await resolveEmojiShortcodeForDeck(store, rawTarget);
    if (!code) {
      return {
        ok: false,
        action,
        targetId: rawTarget,
        active: !desired,
        count: 0,
        message: "",
        error: "対象の絵文字を解決できませんでした。",
      };
    }

    const currentDeck = await callAuthedUnary(store, EmojiService.method.getDeck, {});
    const existing = (currentDeck.items ?? []).map((item) => item.emoji.trim()).filter(Boolean);

    let next: string[];
    if (desired) {
      if (existing.includes(code)) {
        return {
          ok: true,
          action,
          targetId: code,
          active: true,
          count: existing.length,
          message: `${code} はすでにお気に入り（デッキ）に登録済みです。`,
          error: "",
        };
      }
      if (existing.length >= EMOJI_DECK_MAX) {
        return {
          ok: false,
          action,
          targetId: code,
          active: false,
          count: existing.length,
          message: "",
          error:
            EMOJI_ERROR_MESSAGES_JA.DECK_TOO_LONG ??
            "お気に入り登録数の上限（100件）に達しています。",
        };
      }
      next = [code, ...existing];
    } else {
      next = existing.filter((item) => item !== code);
    }

    const updated = await callAuthedUnary(store, EmojiService.method.setDeck, { emojis: next });
    const count = (updated.items ?? []).length;

    return {
      ok: true,
      action,
      targetId: code,
      active: desired,
      count,
      message: desired
        ? `${code} をお気に入り（デッキ）に追加しました！`
        : `${code} をお気に入り（デッキ）から外しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action,
      targetId: rawTarget,
      active: !desired,
      count: 0,
      message: "",
      error: emojiErrorMessage(error),
    };
  }
}

/** Installs all emojis of a category pack into the caller's deck (`GetCatalog` + `GetDeck` + `SetDeck`). */
export async function emojiInstallPack(
  args: [string] | unknown[],
  store: Store,
): Promise<EmojiActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "install_pack",
      targetId: packId,
      active: false,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      action: "install_pack",
      targetId: "",
      active: false,
      count: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }

  try {
    const [catalogRes, deckRes] = await Promise.all([
      callAuthedUnary(store, EmojiService.method.getCatalog, {}),
      callAuthedUnary(store, EmojiService.method.getDeck, {}),
    ]);
    const targetCategory = packId === UNCATEGORIZED_PACK_ID ? "" : packId;
    const packCodes = (catalogRes.emojis ?? [])
      .filter((e) => (e.category ?? "") === targetCategory)
      .map((e) => formatShortcode(e.name))
      .filter(Boolean);

    if (packCodes.length === 0) {
      return {
        ok: false,
        action: "install_pack",
        targetId: packId,
        active: false,
        count: 0,
        message: "",
        error: "このパックに追加可能な絵文字がありません。",
      };
    }

    const existing = (deckRes.items ?? []).map((item) => item.emoji.trim()).filter(Boolean);
    const merged = [...existing];
    for (const code of packCodes) {
      if (!merged.includes(code) && merged.length < EMOJI_DECK_MAX) {
        merged.push(code);
      }
    }

    const updated = await callAuthedUnary(store, EmojiService.method.setDeck, { emojis: merged });
    const count = (updated.items ?? []).length;
    const label = packId === UNCATEGORIZED_PACK_ID ? "未分類コレクション" : packId;
    return {
      ok: true,
      action: "install_pack",
      targetId: packId,
      active: true,
      count,
      message: `「${label}」の絵文字をマイデッキに追加しました！`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "install_pack",
      targetId: packId,
      active: false,
      count: 0,
      message: "",
      error: emojiErrorMessage(error),
    };
  }
}

/** Removes a category pack's emojis from the caller's reaction deck via `EmojiService.SetDeck`. */
export async function emojiUninstallPack(
  args: [string] | unknown[],
  store: Store,
): Promise<EmojiActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "uninstall_pack",
      targetId: packId,
      active: true,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      action: "uninstall_pack",
      targetId: "",
      active: true,
      count: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }

  try {
    const [catalogRes, deckRes] = await Promise.all([
      callAuthedUnary(store, EmojiService.method.getCatalog, {}),
      callAuthedUnary(store, EmojiService.method.getDeck, {}),
    ]);
    const targetCategory = packId === UNCATEGORIZED_PACK_ID ? "" : packId;
    const packCodes = new Set(
      (catalogRes.emojis ?? [])
        .filter((e) => (e.category ?? "") === targetCategory)
        .map((e) => formatShortcode(e.name))
        .filter(Boolean),
    );
    const remaining = (deckRes.items ?? [])
      .map((item) => item.emoji.trim())
      .filter((code) => Boolean(code) && !packCodes.has(code));

    const updated = await callAuthedUnary(store, EmojiService.method.setDeck, {
      emojis: remaining,
    });
    const count = (updated.items ?? []).length;
    const label = packId === UNCATEGORIZED_PACK_ID ? "未分類コレクション" : packId;
    return {
      ok: true,
      action: "uninstall_pack",
      targetId: packId,
      active: false,
      count,
      message: `「${label}」の絵文字をマイデッキから外しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "uninstall_pack",
      targetId: packId,
      active: true,
      count: 0,
      message: "",
      error: emojiErrorMessage(error),
    };
  }
}

/** Toggles favorite status for an emoji category pack in the active session cache. */
export async function emojiToggleFavoritePack(
  args: [string, boolean] | unknown[],
  store: Store,
): Promise<EmojiActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const desired = args[1] === true;
  const action = desired ? "favorite_pack" : "unfavorite_pack";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action,
      targetId: packId,
      active: !desired,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      action,
      targetId: "",
      active: !desired,
      count: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }

  if (desired) favoritePackIds.add(packId);
  else favoritePackIds.delete(packId);

  const label = packId === UNCATEGORIZED_PACK_ID ? "未分類コレクション" : packId;
  return {
    ok: true,
    action,
    targetId: packId,
    active: desired,
    count: favoritePackIds.size,
    message: desired
      ? `「${label}」をお気に入りパックに追加しました。`
      : `「${label}」をお気に入りパックから外しました。`,
    error: "",
  };
}

/** Resets the caller's reaction deck back to the server default via `EmojiService.ResetDeck`. */
export async function emojiResetDeck(_args: unknown[], store: Store): Promise<EmojiActionResult> {
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "reset_deck",
      targetId: "",
      active: false,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }

  try {
    const res = await callAuthedUnary(store, EmojiService.method.resetDeck, {});
    return {
      ok: true,
      action: "reset_deck",
      targetId: "",
      active: true,
      count: (res.items ?? []).length,
      message: "お気に入り（デッキ）を初期設定に戻しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "reset_deck",
      targetId: "",
      active: false,
      count: 0,
      message: "",
      error: emojiErrorMessage(error),
    };
  }
}

/** Clears the caller's recently used emoji history via `EmojiService.ClearRecentEmoji`. */
export async function emojiClearRecents(
  _args: unknown[],
  store: Store,
): Promise<EmojiActionResult> {
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "clear_recents",
      targetId: "",
      active: false,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }

  try {
    await callAuthedUnary(store, EmojiService.method.clearRecentEmoji, {});
    return {
      ok: true,
      action: "clear_recents",
      targetId: "",
      active: false,
      count: 0,
      message: "最近使った絵文字の履歴をクリアしました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "clear_recents",
      targetId: "",
      active: false,
      count: 0,
      message: "",
      error: emojiErrorMessage(error),
    };
  }
}

/** Records usage of an emoji (`:name:` or Unicode) via `EmojiService.RecordUse`. */
export async function emojiRecordUse(
  args: [string] | unknown[],
  store: Store,
): Promise<EmojiActionResult> {
  const rawTarget = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "record_use",
      targetId: rawTarget,
      active: false,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!rawTarget) {
    return {
      ok: false,
      action: "record_use",
      targetId: "",
      active: false,
      count: 0,
      message: "",
      error: "記録する絵文字が指定されていません。",
    };
  }

  try {
    const code = await resolveEmojiShortcodeForDeck(store, rawTarget);
    await callAuthedUnary(store, EmojiService.method.recordUse, { emojis: [code] });
    return {
      ok: true,
      action: "record_use",
      targetId: code,
      active: true,
      count: 1,
      message: `${code} を使用履歴に記録しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "record_use",
      targetId: rawTarget,
      active: false,
      count: 0,
      message: "",
      error: emojiErrorMessage(error),
    };
  }
}

/** Submits a moderation report against a custom emoji (`SubjectType.CUSTOM_EMOJI`). */
export async function emojiReportEmoji(
  args: [string, string, string] | unknown[],
  store: Store,
): Promise<EmojiActionResult> {
  const emojiId = typeof args[0] === "string" ? args[0].trim() : "";
  const categoryRaw = typeof args[1] === "string" ? args[1] : "";
  const reasonText = typeof args[2] === "string" ? args[2].trim() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "report",
      targetId: emojiId,
      active: false,
      count: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!emojiId) {
    return {
      ok: false,
      action: "report",
      targetId: "",
      active: false,
      count: 0,
      message: "",
      error: "通報対象の絵文字IDが指定されていません。",
    };
  }

  const category = parseReportCategory(categoryRaw);
  if (category === ReportCategory.UNSPECIFIED) {
    return {
      ok: false,
      action: "report",
      targetId: emojiId,
      active: false,
      count: 0,
      message: "",
      error: "通報の理由を選択してください。",
    };
  }
  if (Array.from(reasonText).length > 1000) {
    return {
      ok: false,
      action: "report",
      targetId: emojiId,
      active: false,
      count: 0,
      message: "",
      error: "通報の詳細は1000文字以内で入力してください。",
    };
  }

  try {
    await callAuthedUnary(store, ReportService.method.createReport, {
      subject: { type: SubjectType.CUSTOM_EMOJI, id: emojiId },
      category,
      text: reasonText,
      forwardToRemote: false,
    });
    reportedEmojiIds.add(emojiId);
    return {
      ok: true,
      action: "report",
      targetId: emojiId,
      active: true,
      count: reportedEmojiIds.size,
      message: "通報を送信しました。運営チームが確認します。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "report",
      targetId: emojiId,
      active: false,
      count: 0,
      message: "",
      error: emojiErrorMessage(error),
    };
  }
}

export const emojiHandlers = {
  emojiLoadBrowse,
  emojiLoadPacks,
  emojiLoadDetail,
  emojiLoadSubmissions,
  emojiCheckName,
  emojiSubmitProposal,
  emojiUpdateProposal,
  emojiWithdrawProposal,
  emojiToggleFavoriteEmoji,
  emojiInstallPack,
  emojiUninstallPack,
  emojiToggleFavoritePack,
  emojiResetDeck,
  emojiClearRecents,
  emojiRecordUse,
  emojiReportEmoji,
} as const;
