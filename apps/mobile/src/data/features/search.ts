import type { Store } from "../../../app.contract.d.ts";
import { NoteService, type TrendingHashtag } from "../../../gen/tokuly/notes/v1/notes_pb.ts";
import {
  CompletionSource,
  type KindCount,
  type RecentSearch,
  type SearchHit,
  SearchKind,
  SearchService,
  SearchSort,
  type TextSegment,
  type TrendingQuery,
} from "../../../gen/tokuly/search/v1/search_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  errReply,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface SearchHitItem {
  key: string;
  id: string;
  kindCode: number;
  scope: string;
  kindLabel: string;
  title: string;
  snippet: string;
  subtitle: string;
  imageUrl: string;
  path: string;
  routePath: string;
  handle: string;
  authorHandle: string;
  authorName: string;
  tag: string;
  tagsCsv: string;
  verified: boolean;
  official: boolean;
  isHashtag: boolean;
  hasRoute: boolean;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface SearchScopeCountItem {
  scope: string;
  label: string;
  count: number;
}

export interface SearchResultsPayload {
  query: string;
  scope: string;
  sort: string;
  total: number;
  nextCursor: string;
  hasMore: boolean;
  safeSearchApplied: boolean;
  safeSearchBlocked: boolean;
  filteredCount: number;
  hits: SearchHitItem[];
  counts: SearchScopeCountItem[];
  error: string;
}

export interface SearchCompletionItem {
  key: string;
  query: string;
  source: string;
  sourceLabel: string;
  recentSearchId: string;
}

export interface SearchSuggestResult {
  query: string;
  scope: string;
  safeSearchApplied: boolean;
  completions: SearchCompletionItem[];
  hits: SearchHitItem[];
  error: string;
}

export interface SearchRecentItem {
  id: string;
  query: string;
  scope: string;
  scopeLabel: string;
  searchedAtMs: number;
  searchedAtLabel: string;
  isLocal: boolean;
}

export interface SearchHistoryResult {
  searches: SearchRecentItem[];
  historyPaused: boolean;
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface SearchTrendItem {
  id: string;
  query: string;
  label: string;
  category: string;
  categoryLabel: string;
  rank: number;
  postCount: number;
  recentCount: number;
  postCountLabel: string;
  trendIndicator: string;
  isRising: boolean;
  isHashtag: boolean;
  tag: string;
}

export interface SearchTrendsResult {
  category: string;
  updatedAtMs: number;
  updatedAtLabel: string;
  safeSearchApplied: boolean;
  totalCount: number;
  keywordCount: number;
  hashtagCount: number;
  risingCount: number;
  items: SearchTrendItem[];
  error: string;
}

export interface SearchHomeResult {
  recentSearches: SearchRecentItem[];
  trending: SearchTrendItem[];
  historyPaused: boolean;
  safeSearchApplied: boolean;
  queuedQuery: string;
  queuedScope: string;
  queuedSeq: number;
  error: string;
}

export interface SearchActionResult {
  ok: boolean;
  action: string;
  deletedCount: number;
  historyPaused: boolean;
  queuedQuery: string;
  queuedScope: string;
  message: string;
  error: string;
}

export interface SearchRuntimeSnapshot {
  accountId: string;
  historyPaused: boolean;
  localHistoryQueries: string[];
  deletedHistoryIds: string[];
  clearedHistory: boolean;
  pendingQuery: string;
  pendingScope: string;
  pendingSeq: number;
}

interface PendingSearchEntry {
  query: string;
  scope: string;
  seq: number;
}

interface SearchRuntimeState {
  accountId: string;
  historyPaused: boolean;
  localHistory: SearchRecentItem[];
  deletedHistoryIds: Set<string>;
  clearedHistory: boolean;
  localSeq: number;
  pendingSeq: number;
  pendingSearch: PendingSearchEntry | null;
}

const MAX_QUERY_CHARS = 100;
const MAX_LOCAL_HISTORY = 25;

const runtimeState: SearchRuntimeState = {
  accountId: "",
  historyPaused: false,
  localHistory: [],
  deletedHistoryIds: new Set<string>(),
  clearedHistory: false,
  localSeq: 0,
  pendingSeq: 0,
  pendingSearch: null,
};

function resetSearchRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.historyPaused = false;
  runtimeState.localHistory = [];
  runtimeState.deletedHistoryIds.clear();
  runtimeState.clearedHistory = false;
  runtimeState.localSeq = 0;
  runtimeState.pendingSeq = 0;
  runtimeState.pendingSearch = null;
}

function syncRuntimeAccount(store: Store): string {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetSearchRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
  return nextAccountId;
}

registerForget("search", () => {
  resetSearchRuntimeState();
});

/** Exposed for unit tests to verify session switch / sign-out cleanup via `runForget()`. */
export function getSearchRuntimeSnapshotForTests(): SearchRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    historyPaused: runtimeState.historyPaused,
    localHistoryQueries: runtimeState.localHistory.map((item) => item.query),
    deletedHistoryIds: [...runtimeState.deletedHistoryIds].sort(),
    clearedHistory: runtimeState.clearedHistory,
    pendingQuery: runtimeState.pendingSearch?.query ?? "",
    pendingScope: runtimeState.pendingSearch?.scope ?? "",
    pendingSeq: runtimeState.pendingSeq,
  };
}

const SEARCH_ERROR_MESSAGES_JA: Record<string, string> = {
  QUERY_REQUIRED: "検索キーワードを入力してください。",
  QUERY_TOO_LONG: "検索キーワードは100文字以内で入力してください。",
  KIND_UNKNOWN: "検索の種類が正しくありません。",
  SORT_UNKNOWN: "並び替えの種類が正しくありません。",
  INVALID_ID: "指定されたIDが正しくありません。",
  INVALID_CURSOR: "ページ情報が無効です。最初から読み込み直してください。",
  RECENT_SEARCH_NOT_FOUND: "その検索履歴はすでに見つかりませんでした。",
  SEARCH_UNAVAILABLE: "現在検索サービスを利用できません。しばらくしてからやり直してください。",
  RATE_LIMITED: "検索のリクエストが多すぎます。少し待ってからやり直してください。",
};

function searchErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = SEARCH_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function searchErrReply(action: string, error: unknown): SearchActionResult {
  if (isBakeError(error)) throw error;
  const msg =
    error instanceof RpcError && error.tokulyCode && SEARCH_ERROR_MESSAGES_JA[error.tokulyCode]
      ? SEARCH_ERROR_MESSAGES_JA[error.tokulyCode]!
      : errReply(error).error;
  return {
    ok: false,
    action,
    deletedCount: 0,
    historyPaused: runtimeState.historyPaused,
    queuedQuery: "",
    queuedScope: "",
    message: "",
    error: msg,
  };
}

interface ScopeMeta {
  kind: SearchKind;
  scope: string;
  label: string;
}

const SCOPE_TABLE: readonly ScopeMeta[] = [
  { kind: SearchKind.UNSPECIFIED, scope: "all", label: "すべて" },
  { kind: SearchKind.USER, scope: "users", label: "ユーザー" },
  { kind: SearchKind.NOTE, scope: "notes", label: "ノート" },
  { kind: SearchKind.PLACE, scope: "places", label: "場所" },
  { kind: SearchKind.COMMUNITY, scope: "communities", label: "コミュニティ" },
  { kind: SearchKind.VIDEO, scope: "videos", label: "動画" },
  { kind: SearchKind.HASHTAG, scope: "hashtags", label: "ハッシュタグ" },
  { kind: SearchKind.CHANNEL, scope: "channels", label: "チャンネル" },
  { kind: SearchKind.SHORT, scope: "shorts", label: "ショート" },
  { kind: SearchKind.LIVE, scope: "live", label: "ライブ" },
  { kind: SearchKind.CLIP, scope: "clips", label: "クリップ" },
  { kind: SearchKind.PLAYLIST, scope: "playlists", label: "再生リスト" },
  { kind: SearchKind.STAMP_PACK, scope: "stamps", label: "スタンプ" },
  { kind: SearchKind.NEWS, scope: "news", label: "ニュース" },
  { kind: SearchKind.ANSWER, scope: "answers", label: "質問箱" },
  { kind: SearchKind.EMOJI, scope: "emoji", label: "絵文字" },
  { kind: SearchKind.THREAD, scope: "threads", label: "スレッド" },
  { kind: SearchKind.SPACE, scope: "spaces", label: "スペース" },
];

const SCOPE_ALIASES: Record<string, string> = {
  all: "all",
  unspecified: "all",
  user: "users",
  users: "users",
  people: "users",
  note: "notes",
  notes: "notes",
  place: "places",
  places: "places",
  community: "communities",
  communities: "communities",
  video: "videos",
  videos: "videos",
  hashtag: "hashtags",
  hashtags: "hashtags",
  tag: "hashtags",
  tags: "hashtags",
  channel: "channels",
  channels: "channels",
  short: "shorts",
  shorts: "shorts",
  live: "live",
  clip: "clips",
  clips: "clips",
  playlist: "playlists",
  playlists: "playlists",
  stamp: "stamps",
  stamps: "stamps",
  stamp_pack: "stamps",
  news: "news",
  answer: "answers",
  answers: "answers",
  emoji: "emoji",
  thread: "threads",
  threads: "threads",
  space: "spaces",
  spaces: "spaces",
  room: "spaces",
  rooms: "spaces",
};

function normalizeScope(raw: string | undefined): string {
  const key = (raw ?? "").trim().toLowerCase();
  return SCOPE_ALIASES[key] ?? "all";
}

function scopeToSearchKind(scope: string): SearchKind {
  const norm = normalizeScope(scope);
  return SCOPE_TABLE.find((item) => item.scope === norm)?.kind ?? SearchKind.UNSPECIFIED;
}

function searchKindToScope(kind: SearchKind): string {
  return SCOPE_TABLE.find((item) => item.kind === kind)?.scope ?? "all";
}

function searchKindLabel(kind: SearchKind): string {
  return SCOPE_TABLE.find((item) => item.kind === kind)?.label ?? "その他";
}

function scopeToLabel(scope: string): string {
  const norm = normalizeScope(scope);
  return SCOPE_TABLE.find((item) => item.scope === norm)?.label ?? "すべて";
}

function normalizeSort(raw: string | undefined): { key: string; proto: SearchSort } {
  const key = (raw ?? "").trim().toLowerCase();
  if (key === "newest") return { key: "newest", proto: SearchSort.NEWEST };
  if (key === "popular") return { key: "popular", proto: SearchSort.POPULAR };
  return { key: "relevance", proto: SearchSort.RELEVANCE };
}

type ExtraMap = Record<string, unknown>;

function parseExtraJson(raw: string | undefined): ExtraMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as ExtraMap)
      : {};
  } catch {
    return {};
  }
}

function extraText(extra: ExtraMap, key: string): string {
  const val = extra[key];
  return typeof val === "string" ? val : "";
}

function extraNum(extra: ExtraMap, key: string): number {
  const val = extra[key];
  return typeof val === "number" && Number.isFinite(val) ? val : 0;
}

function extraFlag(extra: ExtraMap, key: string): boolean {
  return extra[key] === true;
}

function segmentsToText(segments: readonly TextSegment[] | undefined): string {
  if (!segments || segments.length === 0) return "";
  return segments.map((seg) => seg.text ?? "").join("");
}

function extractHandleFromPath(path: string): string {
  const m = /^\/(?:u|@)\/?([^/?#]+)/.exec(path.trim());
  if (m?.[1]) return decodeURIComponentSafe(m[1]);
  const atMatch = /^\/@([^/?#]+)/.exec(path.trim());
  return atMatch?.[1] ? decodeURIComponentSafe(atMatch[1]) : "";
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const MINOR_BLOCKED_TERMS = ["nsfw", "r18", "r-18", "18+", "18禁", "adult", "アダルト"] as const;

function containsUnsafeMinorTerm(raw: string): boolean {
  const normalized = raw.normalize("NFKC").trim().toLowerCase();
  if (!normalized) return false;
  const cleaned = normalized.replace(/^[#＃@]+/, "");
  return MINOR_BLOCKED_TERMS.some(
    (term) =>
      cleaned === term ||
      normalized.includes(`#${term}`) ||
      normalized.split(/[\s　,./|・]+/).includes(term),
  );
}

function isHitSafeForViewer(hit: SearchHit, myAccountId: string, isMinor: boolean): boolean {
  if (hit.owner?.deleted) return false;
  if (!isMinor) return true;
  if (hit.owner?.bot && hit.owner.id !== myAccountId) return false;

  const extra = parseExtraJson(hit.extraJson);
  if (
    extraFlag(extra, "age_restricted") ||
    extraFlag(extra, "ageRestricted") ||
    extraFlag(extra, "nsfw") ||
    extraFlag(extra, "adult") ||
    extraFlag(extra, "r18") ||
    extraFlag(extra, "sensitive") ||
    extraFlag(extra, "content_warning") ||
    extraFlag(extra, "contentWarning")
  ) {
    return false;
  }

  for (const tag of hit.tags ?? []) {
    if (containsUnsafeMinorTerm(tag)) return false;
  }
  if (containsUnsafeMinorTerm(hit.title) || containsUnsafeMinorTerm(segmentsToText(hit.snippet))) {
    return false;
  }
  return true;
}

const SAFE_EXACT_ROUTE_PREFIXES = [
  "/u/",
  "/notes/",
  "/places/",
  "/community/",
  "/video/",
  "/shorts/",
  "/live/",
  "/clips/",
  "/channels/",
  "/stamps/",
  "/news/",
  "/emoji/",
  "/ask/",
  "/spaces/",
  "/stories/",
] as const;

function resolveExactHitRoute(
  hit: SearchHit,
  extra: ExtraMap,
  handle: string,
): { routePath: string; isHashtag: boolean; tag: string } {
  const id = (hit.id ?? "").trim();
  const enc = encodeURIComponent;

  switch (hit.kind) {
    case SearchKind.USER:
      return {
        routePath: handle ? `/u/${enc(handle)}` : id ? `/u/${enc(id)}` : "",
        isHashtag: false,
        tag: "",
      };
    case SearchKind.NOTE:
      return { routePath: id ? `/notes/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.PLACE:
      return { routePath: id ? `/places/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.COMMUNITY:
      return {
        routePath: id ? `/community/${enc(id)}` : handle ? `/community/${enc(handle)}` : "",
        isHashtag: false,
        tag: "",
      };
    case SearchKind.THREAD: {
      const communityId = extraText(extra, "community_id") || extraText(extra, "community_handle");
      return {
        routePath: communityId
          ? `/community/${enc(communityId)}`
          : id
            ? `/community/${enc(id)}`
            : "",
        isHashtag: false,
        tag: "",
      };
    }
    case SearchKind.VIDEO:
      return { routePath: id ? `/video/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.SHORT:
      return { routePath: id ? `/shorts/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.LIVE:
      return { routePath: id ? `/live/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.CLIP:
      return { routePath: id ? `/clips/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.CHANNEL:
      return { routePath: id ? `/channels/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.STAMP_PACK:
      return { routePath: id ? `/stamps/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.NEWS:
      return { routePath: id ? `/news/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.EMOJI:
      return { routePath: id ? `/emoji/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.ANSWER:
      return { routePath: id ? `/ask/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.SPACE:
      return { routePath: id ? `/spaces/${enc(id)}` : "", isHashtag: false, tag: "" };
    case SearchKind.HASHTAG: {
      const tag = (extraText(extra, "tag") || hit.title.replace(/^[#＃]+/, "") || id).trim();
      return { routePath: "", isHashtag: true, tag };
    }
    case SearchKind.PLAYLIST:
      return { routePath: "/video", isHashtag: false, tag: "" };
    default: {
      const cleanPath = (hit.path ?? "").trim();
      const valid = SAFE_EXACT_ROUTE_PREFIXES.some((prefix) => cleanPath.startsWith(prefix));
      return { routePath: valid ? cleanPath : "", isHashtag: false, tag: "" };
    }
  }
}

function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? `0${secs}` : String(secs)}`;
}

function buildHitSubtitle(
  hit: SearchHit,
  extra: ExtraMap,
  handle: string,
  authorName: string,
  authorHandle: string,
  createdAtLabel: string,
): string {
  switch (hit.kind) {
    case SearchKind.USER:
      return handle ? `@${handle}` : authorHandle ? `@${authorHandle}` : "";
    case SearchKind.PLACE: {
      const address = extraText(extra, "address");
      const category = extraText(extra, "category");
      return [address, category].filter(Boolean).join(" · ");
    }
    case SearchKind.COMMUNITY: {
      const members = extraNum(extra, "member_count");
      const school = extraText(extra, "school_name");
      return [handle ? `@${handle}` : "", members > 0 ? `メンバー ${members}人` : "", school]
        .filter(Boolean)
        .join(" · ");
    }
    case SearchKind.VIDEO:
    case SearchKind.SHORT:
    case SearchKind.LIVE:
    case SearchKind.CLIP: {
      const channelName = extraText(extra, "channel_name") || authorName;
      const duration = formatDurationSeconds(extraNum(extra, "duration_seconds"));
      return [channelName, duration, createdAtLabel].filter(Boolean).join(" · ");
    }
    case SearchKind.HASHTAG: {
      const noteCount = extraNum(extra, "note_count");
      return noteCount > 0 ? `投稿 ${noteCount}件` : "ハッシュタグ";
    }
    case SearchKind.STAMP_PACK: {
      const price = extraNum(extra, "price");
      const count = extraNum(extra, "stamp_count");
      const priceLabel = price > 0 ? `${price}コイン` : "無料";
      return [authorName, count > 0 ? `${count}個` : "", priceLabel].filter(Boolean).join(" · ");
    }
    default: {
      const ownerLabel = authorName || (authorHandle ? `@${authorHandle}` : "");
      return [ownerLabel, createdAtLabel].filter(Boolean).join(" · ");
    }
  }
}

function mapSearchHit(hit: SearchHit, index: number): SearchHitItem {
  const extra = parseExtraJson(hit.extraJson);
  const scope = searchKindToScope(hit.kind);
  const kindLabel = searchKindLabel(hit.kind);
  const id = (hit.id ?? "").trim() || `hit_${index}`;
  const authorHandle = hit.owner?.handle ?? "";
  const authorName = hit.owner?.displayName || (authorHandle ? `@${authorHandle}` : "");
  const handle =
    extraText(extra, "handle") ||
    authorHandle ||
    (hit.kind === SearchKind.USER ? extractHandleFromPath(hit.path ?? "") : "");
  const createdAtMs = timestampToEpochMs(hit.createdAt);
  const createdAtLabel = formatRelativeDate(createdAtMs);
  const title = segmentsToText(hit.titleSegments) || hit.title || (handle ? `@${handle}` : id);
  const snippet = segmentsToText(hit.snippet);
  const resolved = resolveExactHitRoute(hit, extra, handle);
  const tags = (hit.tags ?? []).map((t) => t.trim()).filter(Boolean);

  return {
    key: `${scope}:${id}:${index}`,
    id,
    kindCode: safeInt(hit.kind),
    scope,
    kindLabel,
    title,
    snippet,
    subtitle: buildHitSubtitle(hit, extra, handle, authorName, authorHandle, createdAtLabel),
    imageUrl: hit.imageUrl ?? "",
    path: hit.path ?? "",
    routePath: resolved.routePath,
    handle,
    authorHandle,
    authorName,
    tag: resolved.tag,
    tagsCsv: tags.map((t) => `#${t.replace(/^#+/, "")}`).join(" "),
    verified: Boolean(hit.owner?.verified) || extraFlag(extra, "verified"),
    official: extraFlag(extra, "official"),
    isHashtag: resolved.isHashtag,
    hasRoute: resolved.routePath !== "",
    createdAtMs,
    createdAtLabel,
  };
}

function mapKindCounts(counts: readonly KindCount[] | undefined): SearchScopeCountItem[] {
  const out: SearchScopeCountItem[] = [];
  for (const item of counts ?? []) {
    const count = safeInt(item.count);
    if (count <= 0) continue;
    out.push({
      scope: searchKindToScope(item.kind),
      label: searchKindLabel(item.kind),
      count,
    });
  }
  return out;
}

function mapRecentSearch(item: RecentSearch, index: number): SearchRecentItem {
  const scope = searchKindToScope(item.kind);
  const searchedAtMs = timestampToEpochMs(item.searchedAt);
  return {
    id: item.id || `recent_${index}`,
    query: item.query ?? "",
    scope,
    scopeLabel: scopeToLabel(scope),
    searchedAtMs,
    searchedAtLabel: formatRelativeDate(searchedAtMs),
    isLocal: false,
  };
}

function recordLocalHistory(query: string, scope: string, searchedAtMs = 0): void {
  const clean = query.trim();
  if (!clean || runtimeState.historyPaused) return;
  const normScope = normalizeScope(scope);
  const lower = clean.toLowerCase();
  runtimeState.clearedHistory = false;
  runtimeState.localHistory = runtimeState.localHistory.filter(
    (item) => !(item.query.toLowerCase() === lower && item.scope === normScope),
  );
  runtimeState.localSeq += 1;
  runtimeState.localHistory.unshift({
    id: `local_${runtimeState.localSeq}`,
    query: clean,
    scope: normScope,
    scopeLabel: scopeToLabel(normScope),
    searchedAtMs,
    searchedAtLabel: formatRelativeDate(searchedAtMs),
    isLocal: true,
  });
  if (runtimeState.localHistory.length > MAX_LOCAL_HISTORY) {
    runtimeState.localHistory.length = MAX_LOCAL_HISTORY;
  }
}

function mergeRecentHistory(serverSearches: readonly RecentSearch[]): SearchRecentItem[] {
  const mappedServer = runtimeState.clearedHistory
    ? []
    : serverSearches
        .map((item, idx) => mapRecentSearch(item, idx))
        .filter((item) => item.query !== "" && !runtimeState.deletedHistoryIds.has(item.id));

  const seen = new Set<string>();
  const combined: SearchRecentItem[] = [];

  for (const local of runtimeState.localHistory) {
    if (runtimeState.deletedHistoryIds.has(local.id)) continue;
    const dedupeKey = `${local.scope}:${local.query.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    combined.push(local);
  }
  for (const srv of mappedServer) {
    const dedupeKey = `${srv.scope}:${srv.query.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    combined.push(srv);
  }
  return combined;
}

function mapTrendingQueryItem(q: TrendingQuery, index: number): SearchTrendItem {
  const rawQuery = (q.query ?? "").trim();
  const rank = safeInt(q.rank) || index + 1;
  const isHashtag = /^[#＃]/.test(rawQuery);
  const cleanTag = isHashtag ? rawQuery.replace(/^[#＃]+/, "").trim() : "";
  const isRising = rank <= 5;
  const trendIndicator = rank <= 3 ? "急上昇" : rank <= 8 ? "上昇中" : "注目";
  return {
    id: `kw:${rank}:${rawQuery}`,
    query: rawQuery,
    label: rawQuery,
    category: isHashtag ? "hashtags" : "keywords",
    categoryLabel: isHashtag ? "ハッシュタグ" : "検索ワード",
    rank,
    postCount: 0,
    recentCount: 0,
    postCountLabel: `人気ランク #${rank}`,
    trendIndicator,
    isRising,
    isHashtag,
    tag: cleanTag,
  };
}

function mapTrendingHashtagItem(entry: TrendingHashtag, index: number): SearchTrendItem {
  const tag = (entry.hashtag?.tag ?? "").replace(/^[#＃]+/, "").trim();
  const rank = safeInt(entry.rank) || index + 1;
  const postCount = safeInt(entry.hashtag?.noteCount);
  const recentCount = safeInt(entry.recentNoteCount);
  const isRising = rank <= 5 || recentCount > 0;
  const trendIndicator =
    recentCount >= 10 || rank <= 3 ? "急上昇" : recentCount > 0 || rank <= 8 ? "上昇中" : "話題";
  const postCountLabel =
    recentCount > 0 && postCount > 0
      ? `投稿 ${postCount}件 · 今日 +${recentCount}件`
      : postCount > 0
        ? `投稿 ${postCount}件`
        : recentCount > 0
          ? `今日 +${recentCount}件`
          : `注目タグ #${rank}`;
  return {
    id: `tag:${rank}:${tag}`,
    query: `#${tag}`,
    label: `#${tag}`,
    category: "hashtags",
    categoryLabel: "ハッシュタグ",
    rank,
    postCount,
    recentCount,
    postCountLabel,
    trendIndicator,
    isRising,
    isHashtag: true,
    tag,
  };
}

function filterTrendsForViewer(
  items: readonly SearchTrendItem[],
  isMinor: boolean,
): SearchTrendItem[] {
  if (!isMinor) return [...items];
  return items.filter((item) => !containsUnsafeMinorTerm(item.query));
}

/** Loads recent search history, trending preview, and any queued search query for the search home screen. */
export async function searchLoadHome(
  args: [number?, boolean?] | [] = [],
  store: Store,
): Promise<SearchHomeResult> {
  const isMinor = args[1] === true;
  syncRuntimeAccount(store);

  const pending = runtimeState.pendingSearch;
  runtimeState.pendingSearch = null;

  try {
    const [recentRes, trendingRes] = await Promise.allSettled([
      callAuthedUnary(store, SearchService.method.listRecentSearches, {
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, SearchService.method.getTrending, { limit: 10 }),
    ]);

    if (recentRes.status === "rejected" && isBakeError(recentRes.reason)) {
      throw recentRes.reason;
    }
    if (trendingRes.status === "rejected" && isBakeError(trendingRes.reason)) {
      throw trendingRes.reason;
    }

    if (recentRes.status === "fulfilled") {
      runtimeState.historyPaused = Boolean(recentRes.value.historyPaused);
    }

    const recentSearches = mergeRecentHistory(
      recentRes.status === "fulfilled" ? (recentRes.value.searches ?? []) : [],
    ).filter((item) => !(isMinor && containsUnsafeMinorTerm(item.query)));

    const rawTrends =
      trendingRes.status === "fulfilled"
        ? (trendingRes.value.queries ?? [])
            .filter((q) => Boolean(q.query?.trim()))
            .map(mapTrendingQueryItem)
        : [];
    const trending = filterTrendsForViewer(rawTrends, isMinor);

    let error = "";
    if (recentRes.status === "rejected" && trendingRes.status === "rejected") {
      error = searchErrorMessage(recentRes.reason);
    } else if (recentRes.status === "rejected") {
      error = searchErrorMessage(recentRes.reason);
    } else if (trendingRes.status === "rejected") {
      error = searchErrorMessage(trendingRes.reason);
    }

    return {
      recentSearches,
      trending,
      historyPaused: runtimeState.historyPaused,
      safeSearchApplied: isMinor,
      queuedQuery: pending?.query ?? "",
      queuedScope: pending?.scope ?? "all",
      queuedSeq: pending?.seq ?? 0,
      error,
    };
  } catch (error) {
    return {
      recentSearches: [],
      trending: [],
      historyPaused: runtimeState.historyPaused,
      safeSearchApplied: isMinor,
      queuedQuery: pending?.query ?? "",
      queuedScope: pending?.scope ?? "all",
      queuedSeq: pending?.seq ?? 0,
      error: searchErrorMessage(error),
    };
  }
}

/** Executes unified search across scopes (`all`, `users`, `notes`, `places`, `communities`, `videos`, `hashtags`, etc.). */
export async function searchRun(
  args:
    | [number?, string?, string?, string?, string?, boolean?, boolean?]
    | [string, string?, boolean?],
  store: Store,
): Promise<SearchResultsPayload> {
  const fromAuthGen = typeof args[0] === "number";
  const rawQuery = fromAuthGen ? args[1] : args[0];
  const rawScope = fromAuthGen ? args[2] : args[1];
  const rawSort = fromAuthGen ? args[3] : "relevance";
  const cursor = fromAuthGen && typeof args[4] === "string" ? args[4].trim() : "";
  const skipHistory = fromAuthGen ? args[5] === true : false;
  const isMinor = fromAuthGen ? args[6] === true : args[2] === true;

  const query = typeof rawQuery === "string" ? rawQuery.trim() : "";
  const scope = normalizeScope(typeof rawScope === "string" ? rawScope : "all");
  const sort = normalizeSort(typeof rawSort === "string" ? rawSort : "relevance");

  if (!query) {
    return {
      query: "",
      scope,
      sort: sort.key,
      total: 0,
      nextCursor: "",
      hasMore: false,
      safeSearchApplied: isMinor,
      safeSearchBlocked: false,
      filteredCount: 0,
      hits: [],
      counts: [],
      error: "",
    };
  }

  if (query.length > MAX_QUERY_CHARS) {
    return {
      query,
      scope,
      sort: sort.key,
      total: 0,
      nextCursor: "",
      hasMore: false,
      safeSearchApplied: isMinor,
      safeSearchBlocked: false,
      filteredCount: 0,
      hits: [],
      counts: [],
      error: SEARCH_ERROR_MESSAGES_JA.QUERY_TOO_LONG!,
    };
  }

  if (isMinor && containsUnsafeMinorTerm(query)) {
    return {
      query,
      scope,
      sort: sort.key,
      total: 0,
      nextCursor: "",
      hasMore: false,
      safeSearchApplied: true,
      safeSearchBlocked: true,
      filteredCount: 0,
      hits: [],
      counts: [],
      error: "未成年保護モードが有効なため、このキーワードの検索結果は表示できません。",
    };
  }

  try {
    const myAccountId = syncRuntimeAccount(store);
    const kind = scopeToSearchKind(scope);
    const res = await callAuthedUnary(store, SearchService.method.search, {
      query,
      kind,
      sort: sort.proto,
      page: { limit: 20, cursor },
      ownerId: "",
      skipHistory,
    });

    const rawHits = res.hits ?? [];
    const safeHits = rawHits.filter((hit) => isHitSafeForViewer(hit, myAccountId, isMinor));
    const filteredCount = Math.max(0, rawHits.length - safeHits.length);
    const mappedHits = safeHits.map(mapSearchHit);
    const rawTotal = safeInt(res.total) || rawHits.length;
    const adjustedTotal = Math.max(mappedHits.length, rawTotal - filteredCount);

    if (!skipHistory && cursor === "" && !runtimeState.historyPaused) {
      recordLocalHistory(res.query?.trim() || query, scope, 0);
    }

    return {
      query: res.query?.trim() || query,
      scope,
      sort: sort.key,
      total: adjustedTotal,
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      safeSearchApplied: isMinor,
      safeSearchBlocked: false,
      filteredCount,
      hits: mappedHits,
      counts: mapKindCounts(res.counts),
      error: "",
    };
  } catch (error) {
    return {
      query,
      scope,
      sort: sort.key,
      total: 0,
      nextCursor: "",
      hasMore: false,
      safeSearchApplied: isMinor,
      safeSearchBlocked: false,
      filteredCount: 0,
      hits: [],
      counts: [],
      error: searchErrorMessage(error),
    };
  }
}

/** Loads typeahead completions and top hits via `SearchService.Suggest`. */
export async function searchSuggest(
  args: [number?, string?, string?, boolean?] | [string, string?, boolean?],
  store: Store,
): Promise<SearchSuggestResult> {
  const fromAuthGen = typeof args[0] === "number";
  const rawQuery = fromAuthGen ? args[1] : args[0];
  const rawScope = fromAuthGen ? args[2] : args[1];
  const query = typeof rawQuery === "string" ? rawQuery.trim() : "";
  const scope = normalizeScope(typeof rawScope === "string" ? rawScope : "all");
  const isMinor = fromAuthGen ? args[3] === true : args[2] === true;

  if (!query || query.length > MAX_QUERY_CHARS) {
    return {
      query,
      scope,
      safeSearchApplied: isMinor,
      completions: [],
      hits: [],
      error: "",
    };
  }

  if (isMinor && containsUnsafeMinorTerm(query)) {
    return {
      query,
      scope,
      safeSearchApplied: true,
      completions: [],
      hits: [],
      error: "",
    };
  }

  try {
    const myAccountId = syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, SearchService.method.suggest, {
      query,
      kind: scopeToSearchKind(scope),
      hitLimit: 6,
      completionLimit: 8,
    });

    const completions: SearchCompletionItem[] = (res.completions ?? [])
      .filter((c) => Boolean(c.query?.trim()))
      .filter((c) => !(isMinor && containsUnsafeMinorTerm(c.query)))
      .filter((c) => !runtimeState.deletedHistoryIds.has(c.recentSearchId ?? ""))
      .map((c, idx) => {
        const isRecent = c.source === CompletionSource.RECENT;
        return {
          key: `cmp:${idx}:${c.query}`,
          query: c.query,
          source: isRecent ? "recent" : "popular",
          sourceLabel: isRecent ? "最近の検索" : "人気の検索",
          recentSearchId: c.recentSearchId ?? "",
        };
      });

    const hits = (res.hits ?? [])
      .filter((hit) => isHitSafeForViewer(hit, myAccountId, isMinor))
      .map(mapSearchHit);

    return {
      query,
      scope,
      safeSearchApplied: isMinor,
      completions,
      hits,
      error: "",
    };
  } catch (error) {
    return {
      query,
      scope,
      safeSearchApplied: isMinor,
      completions: [],
      hits: [],
      error: searchErrorMessage(error),
    };
  }
}

/** Loads paginated recent search queries via `SearchService.ListRecentSearches`. */
export async function searchLoadHistory(
  args: [number?, string?, number?] | [] = [],
  store: Store,
): Promise<SearchHistoryResult> {
  const cursor = typeof args[1] === "string" ? args[1].trim() : "";
  const limit = typeof args[2] === "number" && args[2] > 0 ? Math.min(50, Math.floor(args[2])) : 30;

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, SearchService.method.listRecentSearches, {
      page: { limit, cursor },
    });
    runtimeState.historyPaused = Boolean(res.historyPaused);
    const searches =
      cursor === ""
        ? mergeRecentHistory(res.searches ?? [])
        : (res.searches ?? [])
            .map((item, idx) => mapRecentSearch(item, idx))
            .filter((item) => item.query !== "" && !runtimeState.deletedHistoryIds.has(item.id));
    return {
      searches,
      historyPaused: runtimeState.historyPaused,
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      error: "",
    };
  } catch (error) {
    return {
      searches: [],
      historyPaused: runtimeState.historyPaused,
      nextCursor: "",
      hasMore: false,
      error: searchErrorMessage(error),
    };
  }
}

/** Saves a search query to recent search history on the server and local runtime cache. */
export async function searchSaveQuery(
  args: [string, string?, number?, boolean?],
  store: Store,
): Promise<SearchActionResult> {
  const query = (args[0] ?? "").trim();
  const scope = normalizeScope(args[1]);
  const nowMs = safeInt(args[2]);
  const isMinor = args[3] === true;

  if (!query) {
    return {
      ok: false,
      action: "save",
      deletedCount: 0,
      historyPaused: runtimeState.historyPaused,
      queuedQuery: "",
      queuedScope: "",
      message: "",
      error: SEARCH_ERROR_MESSAGES_JA.QUERY_REQUIRED!,
    };
  }
  if (query.length > MAX_QUERY_CHARS) {
    return {
      ok: false,
      action: "save",
      deletedCount: 0,
      historyPaused: runtimeState.historyPaused,
      queuedQuery: "",
      queuedScope: "",
      message: "",
      error: SEARCH_ERROR_MESSAGES_JA.QUERY_TOO_LONG!,
    };
  }
  if (isMinor && containsUnsafeMinorTerm(query)) {
    return {
      ok: false,
      action: "save",
      deletedCount: 0,
      historyPaused: runtimeState.historyPaused,
      queuedQuery: "",
      queuedScope: "",
      message: "",
      error: "未成年保護モードではこの検索語を履歴に保存できません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    if (runtimeState.historyPaused) {
      return {
        ok: false,
        action: "save",
        deletedCount: 0,
        historyPaused: true,
        queuedQuery: "",
        queuedScope: "",
        message: "",
        error: "検索履歴が一時停止中のため保存できません。",
      };
    }

    await callAuthedUnary(store, SearchService.method.search, {
      query,
      kind: scopeToSearchKind(scope),
      sort: SearchSort.RELEVANCE,
      page: { limit: 1, cursor: "" },
      ownerId: "",
      skipHistory: false,
    });
    recordLocalHistory(query, scope, nowMs);

    return {
      ok: true,
      action: "save",
      deletedCount: 0,
      historyPaused: runtimeState.historyPaused,
      queuedQuery: "",
      queuedScope: "",
      message: `「${query}」を検索履歴に保存しました。`,
      error: "",
    };
  } catch (error) {
    return searchErrReply("save", error);
  }
}

/** Deletes a single recent search entry via `SearchService.DeleteRecentSearch`. */
export async function searchDeleteHistory(
  args: [string],
  store: Store,
): Promise<SearchActionResult> {
  const id = (args[0] ?? "").trim();
  if (!id) {
    return {
      ok: false,
      action: "delete",
      deletedCount: 0,
      historyPaused: runtimeState.historyPaused,
      queuedQuery: "",
      queuedScope: "",
      message: "",
      error: "削除対象の検索履歴IDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    if (!id.startsWith("local_")) {
      await callAuthedUnary(store, SearchService.method.deleteRecentSearch, { id });
    }
    runtimeState.deletedHistoryIds.add(id);
    runtimeState.localHistory = runtimeState.localHistory.filter((item) => item.id !== id);
    return {
      ok: true,
      action: "delete",
      deletedCount: 1,
      historyPaused: runtimeState.historyPaused,
      queuedQuery: "",
      queuedScope: "",
      message: "検索履歴を削除しました。",
      error: "",
    };
  } catch (error) {
    return searchErrReply("delete", error);
  }
}

/** Clears all recent search history via `SearchService.ClearRecentSearches`. */
export async function searchClearHistory(
  _args: [] | [number],
  store: Store,
): Promise<SearchActionResult> {
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, SearchService.method.clearRecentSearches, {});
    runtimeState.localHistory = [];
    runtimeState.deletedHistoryIds.clear();
    runtimeState.clearedHistory = true;
    const deletedCount = safeInt(res.deletedCount);
    return {
      ok: true,
      action: "clear",
      deletedCount,
      historyPaused: runtimeState.historyPaused,
      queuedQuery: "",
      queuedScope: "",
      message: "検索履歴をすべて削除しました。",
      error: "",
    };
  } catch (error) {
    return searchErrReply("clear", error);
  }
}

/** Pauses or resumes saving search history via `SearchService.SetHistoryPaused`. */
export async function searchSetHistoryPaused(
  args: [boolean],
  store: Store,
): Promise<SearchActionResult> {
  const paused = Boolean(args[0]);
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, SearchService.method.setHistoryPaused, { paused });
    const nextPaused = Boolean(res.paused);
    runtimeState.historyPaused = nextPaused;
    return {
      ok: true,
      action: "pause",
      deletedCount: 0,
      historyPaused: nextPaused,
      queuedQuery: "",
      queuedScope: "",
      message: nextPaused ? "検索履歴の記録を一時停止しました。" : "検索履歴の記録を再開しました。",
      error: "",
    };
  } catch (error) {
    return searchErrReply("pause", error);
  }
}

/** Loads trending searches, hashtags, and rising topics with optional category filtering. */
export async function searchLoadTrends(
  args: [number?, string?, boolean?] | [] = [],
  store: Store,
): Promise<SearchTrendsResult> {
  const categoryRaw = typeof args[1] === "string" ? args[1].trim().toLowerCase() : "all";
  const category =
    categoryRaw === "keywords" || categoryRaw === "hashtags" || categoryRaw === "rising"
      ? categoryRaw
      : "all";
  const isMinor = args[2] === true;

  try {
    syncRuntimeAccount(store);
    const [trendingRes, hashtagsRes] = await Promise.all([
      callAuthedUnary(store, SearchService.method.getTrending, { limit: 20 }),
      callAuthedUnary(store, NoteService.method.listTrendingHashtags, {
        limit: 20,
        language: "",
      }).catch((err: unknown) => {
        if (isBakeError(err)) throw err;
        return null;
      }),
    ]);

    const keywordItems = filterTrendsForViewer(
      (trendingRes.queries ?? []).filter((q) => Boolean(q.query?.trim())).map(mapTrendingQueryItem),
      isMinor,
    );

    const hashtagItemsFromNotes = filterTrendsForViewer(
      (hashtagsRes?.hashtags ?? [])
        .filter((h) => Boolean(h.hashtag?.tag?.trim()))
        .map(mapTrendingHashtagItem),
      isMinor,
    );

    // Merge `#tag` entries from SearchService.getTrending without duplicating NoteService hashtags.
    const hashtagByLower = new Map<string, SearchTrendItem>();
    for (const item of hashtagItemsFromNotes) {
      hashtagByLower.set(item.tag.toLowerCase(), item);
    }
    for (const item of keywordItems) {
      if (item.isHashtag && item.tag) {
        const key = item.tag.toLowerCase();
        if (!hashtagByLower.has(key)) {
          hashtagByLower.set(key, item);
        }
      }
    }

    const hashtagsList = [...hashtagByLower.values()];
    const keywordsOnlyList = keywordItems.filter((item) => !item.isHashtag);

    // Combined deduplicated list (`all`), preferring rich hashtag entries when tags overlap.
    const mergedMap = new Map<string, SearchTrendItem>();
    for (const h of hashtagsList) {
      mergedMap.set(h.query.toLowerCase(), h);
    }
    for (const k of keywordsOnlyList) {
      const key = k.query.toLowerCase();
      if (!mergedMap.has(key)) {
        mergedMap.set(key, k);
      }
    }
    const allItems = [...mergedMap.values()].sort((a, b) => a.rank - b.rank);
    const risingItems = allItems
      .filter((item) => item.isRising)
      .map((item) => ({
        ...item,
        categoryLabel: item.isHashtag ? "急上昇タグ" : "急上昇ワード",
      }));

    let visibleItems: SearchTrendItem[];
    if (category === "keywords") {
      visibleItems = keywordsOnlyList;
    } else if (category === "hashtags") {
      visibleItems = hashtagsList;
    } else if (category === "rising") {
      visibleItems = risingItems;
    } else {
      visibleItems = allItems;
    }

    const updatedAtMs =
      timestampToEpochMs(trendingRes.updatedAt) || timestampToEpochMs(hashtagsRes?.computedAt);

    return {
      category,
      updatedAtMs,
      updatedAtLabel: formatRelativeDate(updatedAtMs),
      safeSearchApplied: isMinor,
      totalCount: allItems.length,
      keywordCount: keywordsOnlyList.length,
      hashtagCount: hashtagsList.length,
      risingCount: risingItems.length,
      items: visibleItems,
      error: "",
    };
  } catch (error) {
    return {
      category,
      updatedAtMs: 0,
      updatedAtLabel: "",
      safeSearchApplied: isMinor,
      totalCount: 0,
      keywordCount: 0,
      hashtagCount: 0,
      risingCount: 0,
      items: [],
      error: searchErrorMessage(error),
    };
  }
}

/** Queues a query and scope in runtime state so `/search/trends` can hand off to `/search`. */
export async function searchQueueQuery(
  args: [string, string?],
  store: Store,
): Promise<SearchActionResult> {
  const query = (args[0] ?? "").trim();
  const scope = normalizeScope(args[1]);
  if (!query) {
    return {
      ok: false,
      action: "queue",
      deletedCount: 0,
      historyPaused: runtimeState.historyPaused,
      queuedQuery: "",
      queuedScope: scope,
      message: "",
      error: SEARCH_ERROR_MESSAGES_JA.QUERY_REQUIRED!,
    };
  }
  syncRuntimeAccount(store);
  runtimeState.pendingSeq += 1;
  runtimeState.pendingSearch = {
    query,
    scope,
    seq: runtimeState.pendingSeq,
  };
  return {
    ok: true,
    action: "queue",
    deletedCount: 0,
    historyPaused: runtimeState.historyPaused,
    queuedQuery: query,
    queuedScope: scope,
    message: "",
    error: "",
  };
}

export const searchHandlers = {
  searchLoadHome,
  searchRun,
  searchSuggest,
  searchLoadHistory,
  searchSaveQuery,
  searchDeleteHistory,
  searchClearHistory,
  searchSetHistoryPaused,
  searchLoadTrends,
  searchQueueQuery,
} as const;
