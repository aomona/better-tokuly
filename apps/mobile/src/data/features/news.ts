import type { Store } from "../../../app.contract.d.ts";
import { SubjectType } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  BookmarkService,
  EngagementService,
  ReactionKind,
  ReactionService,
  ReportCategory,
  ReportService,
  ShareTarget,
  type SubjectEngagement,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  type NewsArticle,
  NewsFeedback,
  type NewsInterest,
  NewsOrder,
  NewsService,
  type NewsSource,
  type NewsTagCount,
} from "../../../gen/tokuly/feed/v1/feed_pb.ts";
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
import { registerForget, registerForgetUser } from "../lifecycle.ts";

export interface NewsSourceItem {
  id: string;
  name: string;
  siteUrl: string;
  siteUrlSafe: boolean;
  host: string;
  faviconUrl: string;
  language: string;
  followed: boolean;
  muted: boolean;
}

export interface NewsArticleItem {
  id: string;
  title: string;
  rawUrl: string;
  safeUrl: string;
  urlSafe: boolean;
  urlScheme: string;
  urlWarning: string;
  host: string;
  summary: string;
  imageUrl: string;
  sourceId: string;
  sourceName: string;
  sourceSiteUrl: string;
  sourceSiteUrlSafe: boolean;
  sourceHost: string;
  sourceFaviconUrl: string;
  sourceLanguage: string;
  sourceFollowed: boolean;
  sourceMuted: boolean;
  tags: string[];
  tagsCsv: string;
  category: string;
  categoryLabel: string;
  publishedAtMs: number;
  publishedAtLabel: string;
  randomPick: boolean;
  clicked: boolean;
  feedback: string;
  path: string;
  clickCount: number;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  bookmarkCount: number;
  shareCount: number;
  bookmarked: boolean;
  viewerLiked: boolean;
  viewerDisliked: boolean;
  matchesFollowedTopic: boolean;
  reportedInSession: boolean;
}

export interface NewsFeedResult {
  articles: NewsArticleItem[];
  nextCursor: string;
  hasMore: boolean;
  recommended: boolean;
  category: string;
  order: string;
  activeTag: string;
  activeSourceId: string;
  activeSourceName: string;
  activeLang: string;
  query: string;
  availableLanguages: string[];
  filteredMinorCount: number;
  filteredMutedCount: number;
  error: string;
}

export interface NewsInterestItem {
  tag: string;
  score: number;
  strengthPercent: number;
  followed: boolean;
  muted: boolean;
}

export interface NewsPopularTagItem {
  tag: string;
  articleCount: number;
  isInterest: boolean;
  followed: boolean;
  muted: boolean;
}

export interface NewsTopicsAndSourcesResult {
  interests: NewsInterestItem[];
  avoided: NewsInterestItem[];
  popular: NewsPopularTagItem[];
  followedTopics: string[];
  mutedTopics: string[];
  sources: NewsSourceItem[];
  trainingEnabled: boolean;
  trainingAvailable: boolean;
  error: string;
}

export interface NewsDetailResult {
  found: boolean;
  minorBlocked: boolean;
  article: NewsArticleItem;
  related: NewsArticleItem[];
  error: string;
}

export interface NewsFeedbackResult {
  ok: boolean;
  articleId: string;
  feedback: string;
  error: string;
}

export interface NewsBookmarkResult {
  ok: boolean;
  articleId: string;
  bookmarked: boolean;
  bookmarkCount: number;
  error: string;
}

export interface NewsReactionResult {
  ok: boolean;
  articleId: string;
  viewerLiked: boolean;
  viewerDisliked: boolean;
  likeCount: number;
  dislikeCount: number;
  error: string;
}

export interface NewsShareResult {
  ok: boolean;
  articleId: string;
  shareCount: number;
  url: string;
  error: string;
}

export interface NewsReportResult {
  ok: boolean;
  articleId: string;
  reportId: string;
  status: string;
  error: string;
}

export interface NewsPreferenceResult {
  ok: boolean;
  targetId: string;
  active: boolean;
  message: string;
  error: string;
}

export interface NewsTrainingConsentResult {
  ok: boolean;
  enabled: boolean;
  available: boolean;
  error: string;
}

export type NewsActionResult = ReplyShape;

export interface NewsRuntimeSnapshot {
  accountKey: string;
  cachedArticleCount: number;
  clickedIds: string[];
  bookmarkedIds: string[];
  likedIds: string[];
  dislikedIds: string[];
  reportedIds: string[];
  followedSourceIds: string[];
  mutedSourceIds: string[];
  followedTopics: string[];
  mutedTopics: string[];
}

interface PersistedNewsPrefs {
  followedSourceIds: string[];
  mutedSourceIds: string[];
  followedTopics: string[];
  mutedTopics: string[];
}

interface NewsRuntimeState {
  accountKey: string;
  articleCache: Map<string, NewsArticleItem>;
  knownSources: Map<string, NewsSourceItem>;
  clickedIds: Set<string>;
  feedbackById: Map<string, string>;
  bookmarkedIds: Set<string>;
  bookmarkCounts: Map<string, number>;
  likedIds: Set<string>;
  dislikedIds: Set<string>;
  reportedIds: Set<string>;
  followedSourceIds: Set<string>;
  mutedSourceIds: Set<string>;
  followedTopics: Set<string>;
  mutedTopics: Set<string>;
}

const PREFS_STORE_PREFIX = "tokuly_news_prefs_v1:";
const MAX_INTEREST_SCORE = 20;

const runtimeState: NewsRuntimeState = {
  accountKey: "",
  articleCache: new Map(),
  knownSources: new Map(),
  clickedIds: new Set(),
  feedbackById: new Map(),
  bookmarkedIds: new Set(),
  bookmarkCounts: new Map(),
  likedIds: new Set(),
  dislikedIds: new Set(),
  reportedIds: new Set(),
  followedSourceIds: new Set(),
  mutedSourceIds: new Set(),
  followedTopics: new Set(),
  mutedTopics: new Set(),
};

function resetNewsRuntimeState(): void {
  runtimeState.accountKey = "";
  runtimeState.articleCache.clear();
  runtimeState.knownSources.clear();
  runtimeState.clickedIds.clear();
  runtimeState.feedbackById.clear();
  runtimeState.bookmarkedIds.clear();
  runtimeState.bookmarkCounts.clear();
  runtimeState.likedIds.clear();
  runtimeState.dislikedIds.clear();
  runtimeState.reportedIds.clear();
  runtimeState.followedSourceIds.clear();
  runtimeState.mutedSourceIds.clear();
  runtimeState.followedTopics.clear();
  runtimeState.mutedTopics.clear();
}

function hydratePrefsFromStore(store: Store, key: string): void {
  runtimeState.followedSourceIds.clear();
  runtimeState.mutedSourceIds.clear();
  runtimeState.followedTopics.clear();
  runtimeState.mutedTopics.clear();
  if (!key) return;
  const raw = store.get(`${PREFS_STORE_PREFIX}${key}`);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedNewsPrefs> | null;
    if (!parsed || typeof parsed !== "object") return;
    if (Array.isArray(parsed.followedSourceIds)) {
      for (const id of parsed.followedSourceIds) {
        if (typeof id === "string" && id.trim()) runtimeState.followedSourceIds.add(id.trim());
      }
    }
    if (Array.isArray(parsed.mutedSourceIds)) {
      for (const id of parsed.mutedSourceIds) {
        if (typeof id === "string" && id.trim()) runtimeState.mutedSourceIds.add(id.trim());
      }
    }
    if (Array.isArray(parsed.followedTopics)) {
      for (const topic of parsed.followedTopics) {
        const norm = normalizeTag(typeof topic === "string" ? topic : "");
        if (norm) runtimeState.followedTopics.add(norm);
      }
    }
    if (Array.isArray(parsed.mutedTopics)) {
      for (const topic of parsed.mutedTopics) {
        const norm = normalizeTag(typeof topic === "string" ? topic : "");
        if (norm) runtimeState.mutedTopics.add(norm);
      }
    }
  } catch {
    // Ignore malformed persisted preferences.
  }
}

function persistPrefsToStore(store: Store, key: string): void {
  if (!key) return;
  const payload: PersistedNewsPrefs = {
    followedSourceIds: [...runtimeState.followedSourceIds].sort(),
    mutedSourceIds: [...runtimeState.mutedSourceIds].sort(),
    followedTopics: [...runtimeState.followedTopics].sort(),
    mutedTopics: [...runtimeState.mutedTopics].sort(),
  };
  store.set(`${PREFS_STORE_PREFIX}${key}`, JSON.stringify(payload));
}

function syncRuntimeAccount(store: Store): { accountKey: string; serverUrl: string } {
  const ctx = activeAuthContext(store);
  const nextKey = ctx ? `${ctx.serverUrl}::${ctx.accountId}` : "";
  if (runtimeState.accountKey !== nextKey) {
    resetNewsRuntimeState();
    runtimeState.accountKey = nextKey;
    hydratePrefsFromStore(store, nextKey);
  }
  return { accountKey: nextKey, serverUrl: ctx?.serverUrl ?? "" };
}

registerForget("news", () => {
  resetNewsRuntimeState();
});

registerForgetUser("news", (serverUrl, accountId) => {
  const targetKey = `${serverUrl}::${accountId}`;
  if (runtimeState.accountKey === targetKey) {
    resetNewsRuntimeState();
  }
});

/** Exposed for unit tests to verify session switch / sign-out cleanup via `runForget()`. */
export function getNewsRuntimeSnapshotForTests(): NewsRuntimeSnapshot {
  return {
    accountKey: runtimeState.accountKey,
    cachedArticleCount: runtimeState.articleCache.size,
    clickedIds: [...runtimeState.clickedIds].sort(),
    bookmarkedIds: [...runtimeState.bookmarkedIds].sort(),
    likedIds: [...runtimeState.likedIds].sort(),
    dislikedIds: [...runtimeState.dislikedIds].sort(),
    reportedIds: [...runtimeState.reportedIds].sort(),
    followedSourceIds: [...runtimeState.followedSourceIds].sort(),
    mutedSourceIds: [...runtimeState.mutedSourceIds].sort(),
    followedTopics: [...runtimeState.followedTopics].sort(),
    mutedTopics: [...runtimeState.mutedTopics].sort(),
  };
}

const NEWS_ERROR_MESSAGES_JA: Record<string, string> = {
  SIGN_IN_REQUIRED: "ログインが必要です。",
  INVALID_ID: "指定された記事または提供元のIDが正しくありません。",
  INVALID_CURSOR: "ページの読み込み位置が無効です。更新してください。",
  INVALID_TAG: "指定されたタグは絞り込みに使用できません。",
  INVALID_LANGUAGE: "指定された言語は絞り込みに使用できません。",
  INVALID_FEEDBACK: "フィードバックの種類が正しくありません。",
  NEWS_ARTICLE_NOT_FOUND: "この記事は配信終了または削除されたため見つかりませんでした。",
  NEWS_TRAINING_CHOICE_REQUIRED: "協力設定のオン／オフを選択してください。",
  NEWS_TRAINING_MINORS: "18歳未満のアカウントではおすすめ学習への協力は利用できません。",
  RATE_LIMITED: "リクエストが多すぎます。しばらくしてからやり直してください。",
  SUBJECT_NOT_FOUND: "対象の記事が見つかりませんでした。",
  BOOKMARK_LIMIT: "保存できるブックマーク件数の上限に達しています。",
  REPORT_CATEGORY_INVALID: "通報の理由を選択してください。",
  REPORT_TEXT_TOO_LONG: "通報の詳細は1000文字以内で入力してください。",
  ALREADY_REPORTED: "この記事はすでに通報済みです。",
};

function newsErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = NEWS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function newsErrReply(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = NEWS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return { ok: false, error: mapped };
  }
  return errReply(error);
}

function normalizeTag(raw: string): string {
  return raw
    .normalize("NFKC")
    .trim()
    .replace(/^[#＃]+/, "")
    .toLowerCase();
}

export interface UrlValidationPreview {
  safe: boolean;
  normalizedUrl: string;
  host: string;
  scheme: string;
  warning: string;
}

/** Validates an external article or source URL, allowing only public http(s) without credentials. */
export function validateExternalUrl(rawUrl: string): UrlValidationPreview {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      safe: false,
      normalizedUrl: "",
      host: "",
      scheme: "",
      warning: "外部リンクが設定されていません。",
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      safe: false,
      normalizedUrl: "",
      host: "",
      scheme: "",
      warning: "URLの形式が正しくないため、外部遷移を制限しました。",
    };
  }
  const scheme = parsed.protocol.replace(/:$/, "").toLowerCase();
  if (scheme !== "http" && scheme !== "https") {
    return {
      safe: false,
      normalizedUrl: "",
      host: "",
      scheme,
      warning: `安全でないスキーム (${scheme}) のため外部リンクを開けません。`,
    };
  }
  if (parsed.username || parsed.password || !parsed.hostname) {
    return {
      safe: false,
      normalizedUrl: "",
      host: "",
      scheme,
      warning: "安全でないURL形式のため外部リンクを開けません。",
    };
  }
  const host = parsed.host.replace(/^www\./i, "");
  return {
    safe: true,
    normalizedUrl: parsed.href,
    host,
    scheme,
    warning: "",
  };
}

function resolveProxyMediaUrl(rawUrl: string, serverUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) {
    const base = serverUrl.replace(/\/+$/, "");
    return base ? `${base}${trimmed}` : "";
  }
  const validated = validateExternalUrl(trimmed);
  return validated.safe ? validated.normalizedUrl : "";
}

const MINOR_BLOCKED_TAGS = new Set([
  "nsfw",
  "r18",
  "r-18",
  "18+",
  "18禁",
  "adult",
  "erotic",
  "porn",
  "hentai",
  "gore",
  "mature",
  "age_restricted",
  "age-restricted",
  "sensitive",
  "gambling",
  "casino",
  "アダルト",
  "成人向け",
  "年齢制限",
  "官能",
  "ギャンブル",
]);

const MINOR_BLOCKED_TEXT_TERMS = [
  "nsfw",
  "r18",
  "r-18",
  "18+",
  "18禁",
  "adult",
  "erotic",
  "porn",
  "hentai",
  "gore",
  "アダルト",
  "成人向け",
  "年齢制限",
  "官能",
  "ギャンブル",
] as const;

function hasNonAscii(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    if (value.charCodeAt(i) > 0x7f) return true;
  }
  return false;
}

function containsUnsafeMinorTerm(raw: string): boolean {
  const normalized = raw.normalize("NFKC").trim().toLowerCase();
  if (!normalized) return false;
  const cleanedTag = normalized.replace(/^[#＃@]+/, "");
  if (MINOR_BLOCKED_TAGS.has(cleanedTag)) return true;
  const tokens = normalized.split(/[\s　,./|・:;!?()[\]{}「」『』【】]+/);
  for (const term of MINOR_BLOCKED_TEXT_TERMS) {
    if (tokens.includes(term)) return true;
    if (hasNonAscii(term) && normalized.includes(term)) return true;
    if (normalized.includes(`#${term}`)) return true;
  }
  return false;
}

export function isArticleSafeForMinor(
  article: Pick<NewsArticleItem, "title" | "summary" | "tags" | "sourceName" | "rawUrl">,
  isMinor: boolean,
): boolean {
  if (!isMinor) return true;
  for (const tag of article.tags) {
    if (containsUnsafeMinorTerm(tag)) return false;
  }
  if (
    containsUnsafeMinorTerm(article.title) ||
    containsUnsafeMinorTerm(article.summary) ||
    containsUnsafeMinorTerm(article.sourceName) ||
    containsUnsafeMinorTerm(article.rawUrl)
  ) {
    return false;
  }
  return true;
}

const TECH_KEYWORDS = [
  "tech",
  "technology",
  "ai",
  "software",
  "programming",
  "dev",
  "web",
  "mobile",
  "gadget",
  "science",
  "it",
  "cyber",
  "cloud",
  "テクノロジー",
  "技術",
  "開発",
  "科学",
  "ガジェット",
  "プログラミング",
] as const;

const CULTURE_KEYWORDS = [
  "culture",
  "art",
  "music",
  "anime",
  "manga",
  "game",
  "games",
  "movie",
  "film",
  "book",
  "books",
  "fashion",
  "entertainment",
  "festival",
  "school",
  "カルチャー",
  "文化",
  "音楽",
  "映画",
  "本",
  "アート",
  "エンタメ",
  "ゲーム",
  "アニメ",
  "文化祭",
] as const;

const LOCAL_KEYWORDS = [
  "local",
  "regional",
  "city",
  "town",
  "community",
  "weather",
  "traffic",
  "japan",
  "tokyo",
  "osaka",
  "地域",
  "まち",
  "地元",
  "おでかけ",
  "防災",
  "天気",
  "交通",
] as const;

function matchesKeywordSet(
  keywords: readonly string[],
  tags: readonly string[],
  textFields: readonly string[],
): boolean {
  for (const rawTag of tags) {
    const tag = normalizeTag(rawTag);
    if (!tag) continue;
    for (const kw of keywords) {
      if (tag === kw || tag.includes(kw)) return true;
    }
  }
  const combined = textFields.join(" ").normalize("NFKC").toLowerCase();
  if (!combined) return false;
  const tokens = combined.split(/[\s　,./|・:;!?()[\]{}「」『』【】]+/);
  for (const kw of keywords) {
    if (tokens.includes(kw)) return true;
    if (hasNonAscii(kw) && combined.includes(kw)) return true;
  }
  return false;
}

function classifyArticleCategory(
  tags: readonly string[],
  title: string,
  summary: string,
): { key: string; label: string } {
  const fields = [title, summary];
  if (matchesKeywordSet(TECH_KEYWORDS, tags, fields)) {
    return { key: "tech", label: "テクノロジー" };
  }
  if (matchesKeywordSet(CULTURE_KEYWORDS, tags, fields)) {
    return { key: "culture", label: "カルチャー" };
  }
  if (matchesKeywordSet(LOCAL_KEYWORDS, tags, fields)) {
    return { key: "local", label: "地域" };
  }
  return { key: "all", label: "ニュース" };
}

function normalizeCategory(raw: string | undefined): string {
  const key = (raw ?? "").trim().toLowerCase();
  if (key === "tech" || key === "technology" || key === "テクノロジー") return "tech";
  if (key === "culture" || key === "カルチャー") return "culture";
  if (key === "local" || key === "regional" || key === "地域") return "local";
  if (key === "saved" || key === "bookmarked" || key === "保存済み") return "saved";
  return "all";
}

function matchesCategoryFilter(article: NewsArticleItem, category: string): boolean {
  if (category === "all" || category === "saved") return true;
  const fields = [article.title, article.summary];
  if (category === "tech") return matchesKeywordSet(TECH_KEYWORDS, article.tags, fields);
  if (category === "culture") return matchesKeywordSet(CULTURE_KEYWORDS, article.tags, fields);
  if (category === "local") return matchesKeywordSet(LOCAL_KEYWORDS, article.tags, fields);
  return true;
}

function matchesSearchQuery(article: NewsArticleItem, query: string): boolean {
  const needle = query.normalize("NFKC").trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    article.title,
    article.summary,
    article.sourceName,
    article.host,
    ...article.tags,
  ]
    .join("\n")
    .normalize("NFKC")
    .toLowerCase();
  return haystack.includes(needle);
}

function feedbackToString(fb: NewsFeedback): string {
  switch (fb) {
    case NewsFeedback.MORE:
      return "more";
    case NewsFeedback.LESS:
      return "less";
    default:
      return "";
  }
}

function parseFeedbackInput(raw: string): NewsFeedback | null {
  const key = raw.trim().toLowerCase();
  if (key === "more" || key === "1") return NewsFeedback.MORE;
  if (key === "less" || key === "2") return NewsFeedback.LESS;
  if (key === "" || key === "clear" || key === "none" || key === "unspecified" || key === "0") {
    return NewsFeedback.UNSPECIFIED;
  }
  return null;
}

function mapSourceItem(source: NewsSource, serverUrl: string): NewsSourceItem {
  const id = source.id ?? "";
  const urlCheck = validateExternalUrl(source.siteUrl ?? "");
  const item: NewsSourceItem = {
    id,
    name: source.name || urlCheck.host || "ニュースソース",
    siteUrl: urlCheck.safe ? urlCheck.normalizedUrl : (source.siteUrl ?? ""),
    siteUrlSafe: urlCheck.safe,
    host: urlCheck.host,
    faviconUrl: resolveProxyMediaUrl(source.faviconUrl ?? "", serverUrl),
    language: (source.language ?? "").trim().toLowerCase(),
    followed: runtimeState.followedSourceIds.has(id),
    muted: runtimeState.mutedSourceIds.has(id),
  };
  if (id) runtimeState.knownSources.set(id, item);
  return item;
}

function mapArticleItem(
  article: NewsArticle,
  serverUrl: string,
  engagement?: SubjectEngagement | null,
): NewsArticleItem {
  const id = article.id ?? "";
  const rawUrl = article.url ?? "";
  const urlCheck = validateExternalUrl(rawUrl);
  const src = article.source;
  const sourceItem = src ? mapSourceItem(src, serverUrl) : null;
  const sourceId = sourceItem?.id ?? "";
  const sourceName = sourceItem?.name ?? "";
  const tags = (article.tags ?? []).map((t) => normalizeTag(t)).filter(Boolean);
  const publishedAtMs = timestampToEpochMs(article.publishedAt);
  const categoryMeta = classifyArticleCategory(tags, article.title ?? "", article.summary ?? "");

  const serverFeedback = feedbackToString(article.feedback);
  const feedback = runtimeState.feedbackById.get(id) ?? serverFeedback;
  if (id && serverFeedback && !runtimeState.feedbackById.has(id)) {
    runtimeState.feedbackById.set(id, serverFeedback);
  }

  const clicked = Boolean(article.clicked) || runtimeState.clickedIds.has(id);
  if (article.clicked && id) {
    runtimeState.clickedIds.add(id);
  }

  const bookmarked = engagement
    ? Boolean(engagement.bookmarked)
    : runtimeState.bookmarkedIds.has(id);
  if (engagement && id) {
    if (engagement.bookmarked) runtimeState.bookmarkedIds.add(id);
    else runtimeState.bookmarkedIds.delete(id);
  }

  const bookmarkCount = engagement
    ? safeInt(engagement.bookmarkCount)
    : (runtimeState.bookmarkCounts.get(id) ?? 0);
  if (engagement && id) {
    runtimeState.bookmarkCounts.set(id, bookmarkCount);
  }

  const viewerReaction = engagement?.reactions?.viewerReaction;
  const viewerLiked = engagement
    ? viewerReaction?.kind === ReactionKind.LIKE
    : runtimeState.likedIds.has(id);
  const viewerDisliked = engagement
    ? viewerReaction?.kind === ReactionKind.DISLIKE
    : runtimeState.dislikedIds.has(id);
  if (engagement && id) {
    if (viewerLiked) runtimeState.likedIds.add(id);
    else runtimeState.likedIds.delete(id);
    if (viewerDisliked) runtimeState.dislikedIds.add(id);
    else runtimeState.dislikedIds.delete(id);
  }

  const likeCount = engagement?.reactions
    ? safeInt(engagement.reactions.likeCount)
    : safeInt(article.likeCount);
  const dislikeCount = engagement?.reactions ? safeInt(engagement.reactions.dislikeCount) : 0;
  const commentCount = engagement
    ? safeInt(engagement.commentCount)
    : safeInt(article.commentCount);
  const shareCount = engagement ? safeInt(engagement.shareCount) : 0;

  const matchesFollowedTopic = tags.some((tag) => runtimeState.followedTopics.has(tag));

  const mapped: NewsArticleItem = {
    id,
    title: article.title ?? "",
    rawUrl,
    safeUrl: urlCheck.normalizedUrl,
    urlSafe: urlCheck.safe,
    urlScheme: urlCheck.scheme,
    urlWarning: urlCheck.warning,
    host: urlCheck.host,
    summary: article.summary ?? "",
    imageUrl: resolveProxyMediaUrl(article.imageUrl ?? "", serverUrl),
    sourceId,
    sourceName,
    sourceSiteUrl: sourceItem?.siteUrl ?? "",
    sourceSiteUrlSafe: sourceItem?.siteUrlSafe ?? false,
    sourceHost: sourceItem?.host ?? "",
    sourceFaviconUrl: sourceItem?.faviconUrl ?? "",
    sourceLanguage: sourceItem?.language ?? "",
    sourceFollowed: sourceId ? runtimeState.followedSourceIds.has(sourceId) : false,
    sourceMuted: sourceId ? runtimeState.mutedSourceIds.has(sourceId) : false,
    tags,
    tagsCsv: tags.map((t) => `#${t}`).join(" "),
    category: categoryMeta.key,
    categoryLabel: categoryMeta.label,
    publishedAtMs,
    publishedAtLabel: formatRelativeDate(publishedAtMs),
    randomPick: Boolean(article.randomPick),
    clicked,
    feedback,
    path: article.path || (id ? `/news/${id}` : "/news"),
    clickCount: safeInt(article.clickCount),
    likeCount,
    dislikeCount,
    commentCount,
    bookmarkCount,
    shareCount,
    bookmarked,
    viewerLiked,
    viewerDisliked,
    matchesFollowedTopic,
    reportedInSession: runtimeState.reportedIds.has(id),
  };

  if (id) {
    runtimeState.articleCache.set(id, mapped);
  }
  return mapped;
}

export function emptyNewsArticleItem(id = ""): NewsArticleItem {
  return {
    id,
    title: "",
    rawUrl: "",
    safeUrl: "",
    urlSafe: false,
    urlScheme: "",
    urlWarning: "",
    host: "",
    summary: "",
    imageUrl: "",
    sourceId: "",
    sourceName: "",
    sourceSiteUrl: "",
    sourceSiteUrlSafe: false,
    sourceHost: "",
    sourceFaviconUrl: "",
    sourceLanguage: "",
    sourceFollowed: false,
    sourceMuted: false,
    tags: [],
    tagsCsv: "",
    category: "all",
    categoryLabel: "",
    publishedAtMs: 0,
    publishedAtLabel: "",
    randomPick: false,
    clicked: false,
    feedback: "",
    path: id ? `/news/${id}` : "",
    clickCount: 0,
    likeCount: 0,
    dislikeCount: 0,
    commentCount: 0,
    bookmarkCount: 0,
    shareCount: 0,
    bookmarked: false,
    viewerLiked: false,
    viewerDisliked: false,
    matchesFollowedTopic: false,
    reportedInSession: false,
  };
}

function applyRuntimePrefsToCachedArticle(item: NewsArticleItem): NewsArticleItem {
  const sourceFollowed = item.sourceId ? runtimeState.followedSourceIds.has(item.sourceId) : false;
  const sourceMuted = item.sourceId ? runtimeState.mutedSourceIds.has(item.sourceId) : false;
  const matchesFollowedTopic = item.tags.some((t) => runtimeState.followedTopics.has(t));
  return {
    ...item,
    clicked: item.clicked || runtimeState.clickedIds.has(item.id),
    feedback: runtimeState.feedbackById.get(item.id) ?? item.feedback,
    bookmarked: runtimeState.bookmarkedIds.has(item.id) || item.bookmarked,
    bookmarkCount: runtimeState.bookmarkCounts.get(item.id) ?? item.bookmarkCount,
    viewerLiked: runtimeState.likedIds.has(item.id) || item.viewerLiked,
    viewerDisliked: runtimeState.dislikedIds.has(item.id) || item.viewerDisliked,
    sourceFollowed,
    sourceMuted,
    matchesFollowedTopic,
    reportedInSession: runtimeState.reportedIds.has(item.id) || item.reportedInSession,
  };
}

function hasMutedTopic(tags: readonly string[]): boolean {
  return tags.some((tag) => runtimeState.mutedTopics.has(normalizeTag(tag)));
}

function collectAvailableLanguages(articles: readonly NewsArticleItem[]): string[] {
  const langs = new Set<string>();
  for (const src of runtimeState.knownSources.values()) {
    if (src.language) langs.add(src.language);
  }
  for (const article of articles) {
    if (article.sourceLanguage) langs.add(article.sourceLanguage);
  }
  return [...langs].sort();
}

async function fetchBatchEngagementBestEffort(
  store: Store,
  articleIds: readonly string[],
): Promise<Map<string, SubjectEngagement>> {
  const out = new Map<string, SubjectEngagement>();
  if (articleIds.length === 0) return out;
  const subjects = articleIds.slice(0, 100).map((id) => ({
    type: SubjectType.NEWS_ARTICLE,
    id,
  }));
  const res = await callAuthedUnary(store, EngagementService.method.batchGetEngagement, {
    subjects,
  }).catch((err: unknown) => {
    if (isBakeError(err)) throw err;
    return null;
  });
  if (!res) return out;
  for (const item of res.engagements ?? []) {
    const key = item.requestedId || item.subject?.id || "";
    if (key) out.set(key, item);
  }
  return out;
}

function buildBookmarkFallbackArticle(
  id: string,
  title: string,
  path: string,
  imageUrl: string,
  savedAtMs: number,
  available: boolean,
  serverUrl: string,
): NewsArticleItem {
  const item = emptyNewsArticleItem(id);
  return {
    ...item,
    title: available ? title || "保存済みニュース" : title || "閲覧できなくなったニュース",
    path: path || `/news/${id}`,
    imageUrl: resolveProxyMediaUrl(imageUrl, serverUrl),
    publishedAtMs: savedAtMs,
    publishedAtLabel: formatRelativeDate(savedAtMs),
    bookmarked: true,
    bookmarkCount: runtimeState.bookmarkCounts.get(id) ?? 1,
    clicked: runtimeState.clickedIds.has(id),
    feedback: runtimeState.feedbackById.get(id) ?? "",
    viewerLiked: runtimeState.likedIds.has(id),
    viewerDisliked: runtimeState.dislikedIds.has(id),
    reportedInSession: runtimeState.reportedIds.has(id),
  };
}

/** Loads the news feed or saved bookmarks with category, tag, source, language, query, and minor filtering. */
export async function newsLoadFeed(
  args: [number, string?, string?, string?, string?, string?, string?, string?, boolean?],
  store: Store,
): Promise<NewsFeedResult> {
  const category = normalizeCategory(args[1]);
  const rawOrder = (args[2] ?? "recommended").trim().toLowerCase();
  const order = rawOrder === "latest" ? "latest" : "recommended";
  const activeTag = normalizeTag(args[3] ?? "");
  const activeSourceId = (args[4] ?? "").trim();
  const activeLang = (args[5] ?? "").trim().toLowerCase();
  const query = (args[6] ?? "").trim();
  const cursor = (args[7] ?? "").trim();
  const isMinor = Boolean(args[8]);

  const emptyResult = (error: string): NewsFeedResult => ({
    articles: [],
    nextCursor: "",
    hasMore: false,
    recommended: false,
    category,
    order,
    activeTag,
    activeSourceId,
    activeSourceName: activeSourceId
      ? (runtimeState.knownSources.get(activeSourceId)?.name ?? activeSourceId)
      : "",
    activeLang,
    query,
    availableLanguages: collectAvailableLanguages([]),
    filteredMinorCount: 0,
    filteredMutedCount: 0,
    error,
  });

  try {
    const { serverUrl } = syncRuntimeAccount(store);

    if (category === "saved") {
      const bmRes = await callAuthedUnary(store, BookmarkService.method.listBookmarks, {
        collectionId: "",
        subjectType: SubjectType.NEWS_ARTICLE,
        page: { limit: 30, cursor },
      });
      const bookmarkRows = bmRes.bookmarks ?? [];
      const bookmarkIds = bookmarkRows.map((b) => b.subject?.subject?.id ?? "").filter(Boolean);

      const hydrateResults = await Promise.all(
        bookmarkIds.map(async (id) => {
          const cached = runtimeState.articleCache.get(id);
          if (cached) return { id, article: null as NewsArticle | null, cached };
          const res = await callAuthedUnary(store, NewsService.method.getNewsArticle, {
            articleId: id,
          }).catch((err: unknown) => {
            if (isBakeError(err)) throw err;
            return null;
          });
          return { id, article: res?.article ?? null, cached: null as NewsArticleItem | null };
        }),
      );

      const byId = new Map(hydrateResults.map((r) => [r.id, r]));
      const engMap = await fetchBatchEngagementBestEffort(store, bookmarkIds);

      let filteredMinorCount = 0;
      let filteredMutedCount = 0;
      const items: NewsArticleItem[] = [];

      for (const row of bookmarkRows) {
        const preview = row.subject;
        const id = preview?.subject?.id ?? "";
        if (!id) continue;
        runtimeState.bookmarkedIds.add(id);
        const hydrated = byId.get(id);
        let mapped: NewsArticleItem;
        if (hydrated?.article) {
          mapped = mapArticleItem(hydrated.article, serverUrl, engMap.get(id) ?? null);
          mapped = { ...mapped, bookmarked: true };
        } else if (hydrated?.cached) {
          mapped = applyRuntimePrefsToCachedArticle({ ...hydrated.cached, bookmarked: true });
        } else {
          mapped = buildBookmarkFallbackArticle(
            id,
            preview?.title ?? "",
            preview?.path ?? "",
            preview?.imageUrl ?? "",
            timestampToEpochMs(row.savedAt),
            preview?.available ?? true,
            serverUrl,
          );
        }

        if (!isArticleSafeForMinor(mapped, isMinor)) {
          filteredMinorCount += 1;
          continue;
        }
        if (
          (mapped.sourceId &&
            runtimeState.mutedSourceIds.has(mapped.sourceId) &&
            mapped.sourceId !== activeSourceId) ||
          hasMutedTopic(mapped.tags)
        ) {
          filteredMutedCount += 1;
          continue;
        }
        if (activeTag && !mapped.tags.includes(activeTag)) continue;
        if (activeSourceId && mapped.sourceId !== activeSourceId) continue;
        if (activeLang && mapped.sourceLanguage !== activeLang) continue;
        if (!matchesSearchQuery(mapped, query)) continue;
        items.push(mapped);
      }

      return {
        articles: items,
        nextCursor: bmRes.page?.nextCursor ?? "",
        hasMore: Boolean(bmRes.page?.hasMore),
        recommended: false,
        category,
        order: "latest",
        activeTag,
        activeSourceId,
        activeSourceName: activeSourceId
          ? (runtimeState.knownSources.get(activeSourceId)?.name ?? activeSourceId)
          : "",
        activeLang,
        query,
        availableLanguages: collectAvailableLanguages(items),
        filteredMinorCount,
        filteredMutedCount,
        error: "",
      };
    }

    const needsClientFilter = category !== "all" || Boolean(query);
    const listOrder = order === "latest" ? NewsOrder.LATEST : NewsOrder.RECOMMENDED;
    const listRes = await callAuthedUnary(store, NewsService.method.listNews, {
      page: { limit: needsClientFilter ? 50 : 20, cursor },
      order: activeTag || activeSourceId ? NewsOrder.LATEST : listOrder,
      tag: activeTag,
      sourceId: activeSourceId,
      language: activeLang,
    });

    const rawArticles = listRes.articles ?? [];
    const rawIds = rawArticles.map((a) => a.id).filter(Boolean);
    const engMap = await fetchBatchEngagementBestEffort(store, rawIds);

    let filteredMinorCount = 0;
    let filteredMutedCount = 0;
    const filtered: NewsArticleItem[] = [];

    for (const raw of rawArticles) {
      const mapped = mapArticleItem(raw, serverUrl, engMap.get(raw.id) ?? null);
      if (!isArticleSafeForMinor(mapped, isMinor)) {
        filteredMinorCount += 1;
        continue;
      }
      if (
        (mapped.sourceId &&
          runtimeState.mutedSourceIds.has(mapped.sourceId) &&
          mapped.sourceId !== activeSourceId) ||
        (hasMutedTopic(mapped.tags) && !activeTag)
      ) {
        filteredMutedCount += 1;
        continue;
      }
      if (!matchesCategoryFilter(mapped, category)) continue;
      if (!matchesSearchQuery(mapped, query)) continue;
      filtered.push(mapped);
    }

    const activeSourceName = activeSourceId
      ? (runtimeState.knownSources.get(activeSourceId)?.name ??
        filtered.find((a) => a.sourceId === activeSourceId)?.sourceName ??
        activeSourceId)
      : "";

    return {
      articles: filtered,
      nextCursor: listRes.page?.nextCursor ?? "",
      hasMore: Boolean(listRes.page?.hasMore),
      recommended: Boolean(listRes.recommended) && !activeTag && !activeSourceId,
      category,
      order: listRes.recommended && !activeTag && !activeSourceId ? "recommended" : "latest",
      activeTag,
      activeSourceId,
      activeSourceName,
      activeLang,
      query,
      availableLanguages: collectAvailableLanguages(filtered),
      filteredMinorCount,
      filteredMutedCount,
      error: "",
    };
  } catch (error) {
    return emptyResult(newsErrorMessage(error));
  }
}

function mapInterestItem(item: NewsInterest): NewsInterestItem {
  const tag = normalizeTag(item.tag ?? "");
  const score = Number.isFinite(item.score) ? item.score : 0;
  const strengthPercent = Math.min(
    100,
    Math.max(6, Math.round((Math.abs(score) / MAX_INTEREST_SCORE) * 100)),
  );
  return {
    tag,
    score,
    strengthPercent,
    followed: runtimeState.followedTopics.has(tag),
    muted: runtimeState.mutedTopics.has(tag),
  };
}

function mapPopularTagItem(
  item: NewsTagCount,
  interestTags: ReadonlySet<string>,
): NewsPopularTagItem {
  const tag = normalizeTag(item.tag ?? "");
  return {
    tag,
    articleCount: safeInt(item.articleCount),
    isInterest: interestTags.has(tag),
    followed: runtimeState.followedTopics.has(tag),
    muted: runtimeState.mutedTopics.has(tag),
  };
}

/** Loads user interests, popular tags, news sources, and recommendation training consent. */
export async function newsLoadTopicsAndSources(
  args: [number, boolean?],
  store: Store,
): Promise<NewsTopicsAndSourcesResult> {
  const isMinor = Boolean(args[1]);
  try {
    const { serverUrl } = syncRuntimeAccount(store);
    const [tagsRes, sourcesRes, consentRes] = await Promise.all([
      callAuthedUnary(store, NewsService.method.listNewsTags, { limit: 30 }),
      callAuthedUnary(store, NewsService.method.listNewsSources, {}),
      callAuthedUnary(store, NewsService.method.getNewsTrainingConsent, {}).catch(
        (err: unknown) => {
          if (isBakeError(err)) throw err;
          return null;
        },
      ),
    ]);

    const rawInterests = (tagsRes.interests ?? []).filter(
      (i) => !isMinor || !containsUnsafeMinorTerm(i.tag),
    );
    const rawAvoided = (tagsRes.avoided ?? []).filter(
      (i) => !isMinor || !containsUnsafeMinorTerm(i.tag),
    );
    const rawPopular = (tagsRes.popular ?? []).filter(
      (p) => !isMinor || !containsUnsafeMinorTerm(p.tag),
    );

    const interests = rawInterests.map(mapInterestItem).filter((i) => i.tag.length > 0);
    const avoided = rawAvoided.map(mapInterestItem).filter((i) => i.tag.length > 0);
    const interestSet = new Set(interests.map((i) => i.tag));
    const popular = rawPopular
      .map((p) => mapPopularTagItem(p, interestSet))
      .filter((p) => p.tag.length > 0);

    const sources = (sourcesRes.sources ?? []).map((s) => mapSourceItem(s, serverUrl));
    const trainingAvailable = isMinor ? false : Boolean(consentRes?.consent?.available);
    const trainingEnabled = trainingAvailable && Boolean(consentRes?.consent?.enabled);

    return {
      interests,
      avoided,
      popular,
      followedTopics: [...runtimeState.followedTopics].sort(),
      mutedTopics: [...runtimeState.mutedTopics].sort(),
      sources,
      trainingEnabled,
      trainingAvailable,
      error: "",
    };
  } catch (error) {
    return {
      interests: [],
      avoided: [],
      popular: [],
      followedTopics: [...runtimeState.followedTopics].sort(),
      mutedTopics: [...runtimeState.mutedTopics].sort(),
      sources: [...runtimeState.knownSources.values()],
      trainingEnabled: false,
      trainingAvailable: false,
      error: newsErrorMessage(error),
    };
  }
}

/** Loads article detail, engagement counts, related articles, and records the first read click. */
export async function newsLoadDetail(
  args: [number, string, boolean?],
  store: Store,
): Promise<NewsDetailResult> {
  const articleId = (args[1] ?? "").trim();
  const isMinor = Boolean(args[2]);

  if (!articleId) {
    return {
      found: false,
      minorBlocked: false,
      article: emptyNewsArticleItem(),
      related: [],
      error: "記事IDが指定されていません。",
    };
  }

  try {
    const { serverUrl } = syncRuntimeAccount(store);
    const [articleRes, engRes] = await Promise.all([
      callAuthedUnary(store, NewsService.method.getNewsArticle, { articleId }),
      callAuthedUnary(store, EngagementService.method.getEngagement, {
        subject: { type: SubjectType.NEWS_ARTICLE, id: articleId },
      }).catch((err: unknown) => {
        if (isBakeError(err)) throw err;
        return null;
      }),
    ]);

    const rawArticle = articleRes.article;
    if (!rawArticle) {
      return {
        found: false,
        minorBlocked: false,
        article: emptyNewsArticleItem(articleId),
        related: [],
        error: "この記事は見つかりませんでした。",
      };
    }

    const mapped = mapArticleItem(rawArticle, serverUrl, engRes?.engagement ?? null);
    if (!isArticleSafeForMinor(mapped, isMinor)) {
      return {
        found: false,
        minorBlocked: true,
        article: emptyNewsArticleItem(articleId),
        related: [],
        error: "未成年保護モードのため、この記事は表示できません。",
      };
    }

    if (!runtimeState.clickedIds.has(articleId)) {
      runtimeState.clickedIds.add(articleId);
      await callAuthedUnary(store, NewsService.method.recordNewsClick, { articleId }).catch(
        (err: unknown) => {
          if (isBakeError(err)) throw err;
          return null;
        },
      );
    }

    let related: NewsArticleItem[] = [];
    const firstTag = mapped.tags[0] ?? "";
    if (firstTag) {
      const relatedRes = await callAuthedUnary(store, NewsService.method.listNews, {
        page: { limit: 6, cursor: "" },
        order: NewsOrder.LATEST,
        tag: firstTag,
        sourceId: "",
        language: "",
      }).catch((err: unknown) => {
        if (isBakeError(err)) throw err;
        return null;
      });
      if (relatedRes) {
        related = (relatedRes.articles ?? [])
          .map((rel) => mapArticleItem(rel, serverUrl))
          .filter(
            (rel) =>
              rel.id !== mapped.id &&
              isArticleSafeForMinor(rel, isMinor) &&
              !(rel.sourceId && runtimeState.mutedSourceIds.has(rel.sourceId)) &&
              !hasMutedTopic(rel.tags),
          )
          .slice(0, 4);
      }
    }

    return {
      found: true,
      minorBlocked: false,
      article: { ...mapped, clicked: true },
      related,
      error: "",
    };
  } catch (error) {
    return {
      found: false,
      minorBlocked: false,
      article: emptyNewsArticleItem(articleId),
      related: [],
      error: newsErrorMessage(error),
    };
  }
}

/** Explicitly records that the reader opened an article. */
export async function newsRecordClick(args: [string], store: Store): Promise<NewsActionResult> {
  const articleId = (args[0] ?? "").trim();
  if (!articleId) {
    return { ok: false, error: "記事IDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, NewsService.method.recordNewsClick, { articleId });
    runtimeState.clickedIds.add(articleId);
    const cached = runtimeState.articleCache.get(articleId);
    if (cached) {
      runtimeState.articleCache.set(articleId, {
        ...cached,
        clicked: true,
        clickCount: cached.clicked ? cached.clickCount : cached.clickCount + 1,
      });
    }
    return okReply();
  } catch (error) {
    return newsErrReply(error);
  }
}

/** Sends explicit "more" / "less" / "clear" recommendation feedback on an article. */
export async function newsSendFeedback(
  args: [string, string],
  store: Store,
): Promise<NewsFeedbackResult> {
  const articleId = (args[0] ?? "").trim();
  const rawMode = args[1] ?? "";
  if (!articleId) {
    return { ok: false, articleId: "", feedback: "", error: "記事IDが指定されていません。" };
  }
  const parsed = parseFeedbackInput(rawMode);
  if (parsed === null) {
    return {
      ok: false,
      articleId,
      feedback: "",
      error: "フィードバックの種類が正しくありません。",
    };
  }
  const feedbackStr = feedbackToString(parsed);
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, NewsService.method.sendNewsFeedback, {
      articleId,
      feedback: parsed,
    });
    if (feedbackStr) runtimeState.feedbackById.set(articleId, feedbackStr);
    else runtimeState.feedbackById.delete(articleId);
    const cached = runtimeState.articleCache.get(articleId);
    if (cached) {
      runtimeState.articleCache.set(articleId, { ...cached, feedback: feedbackStr });
    }
    return { ok: true, articleId, feedback: feedbackStr, error: "" };
  } catch (error) {
    const reply = newsErrReply(error);
    return { ok: false, articleId, feedback: "", error: reply.error };
  }
}

/** Saves or removes a news article bookmark via BookmarkService. */
export async function newsToggleBookmark(
  args: [string, boolean?],
  store: Store,
): Promise<NewsBookmarkResult> {
  const articleId = (args[0] ?? "").trim();
  if (!articleId) {
    return {
      ok: false,
      articleId: "",
      bookmarked: false,
      bookmarkCount: 0,
      error: "記事IDが指定されていません。",
    };
  }
  const desired =
    typeof args[1] === "boolean" ? args[1] : !runtimeState.bookmarkedIds.has(articleId);

  try {
    syncRuntimeAccount(store);
    const subject = { type: SubjectType.NEWS_ARTICLE, id: articleId };
    if (desired) {
      const res = await callAuthedUnary(store, BookmarkService.method.addBookmark, {
        subject,
        collectionId: "",
      });
      const bookmarkCount = safeInt(res.bookmarkCount);
      runtimeState.bookmarkedIds.add(articleId);
      runtimeState.bookmarkCounts.set(articleId, bookmarkCount);
      const cached = runtimeState.articleCache.get(articleId);
      if (cached) {
        runtimeState.articleCache.set(articleId, {
          ...cached,
          bookmarked: true,
          bookmarkCount,
        });
      }
      return { ok: true, articleId, bookmarked: true, bookmarkCount, error: "" };
    }

    const res = await callAuthedUnary(store, BookmarkService.method.removeBookmark, {
      subject,
      collectionId: "",
    });
    const bookmarked = Boolean(res.bookmarked);
    const bookmarkCount = safeInt(res.bookmarkCount);
    if (bookmarked) runtimeState.bookmarkedIds.add(articleId);
    else runtimeState.bookmarkedIds.delete(articleId);
    runtimeState.bookmarkCounts.set(articleId, bookmarkCount);
    const cached = runtimeState.articleCache.get(articleId);
    if (cached) {
      runtimeState.articleCache.set(articleId, {
        ...cached,
        bookmarked,
        bookmarkCount,
      });
    }
    return { ok: true, articleId, bookmarked, bookmarkCount, error: "" };
  } catch (error) {
    const reply = newsErrReply(error);
    return {
      ok: false,
      articleId,
      bookmarked: !desired,
      bookmarkCount: runtimeState.bookmarkCounts.get(articleId) ?? 0,
      error: reply.error,
    };
  }
}

/** Toggles a like or dislike reaction on a news article via ReactionService. */
export async function newsToggleReaction(
  args: [string, string, boolean?],
  store: Store,
): Promise<NewsReactionResult> {
  const articleId = (args[0] ?? "").trim();
  const kindKey = (args[1] ?? "like").trim().toLowerCase();
  const emptyReply = (error: string): NewsReactionResult => ({
    ok: false,
    articleId,
    viewerLiked: runtimeState.likedIds.has(articleId),
    viewerDisliked: runtimeState.dislikedIds.has(articleId),
    likeCount: 0,
    dislikeCount: 0,
    error,
  });

  if (!articleId) {
    return emptyReply("記事IDが指定されていません。");
  }
  const kind =
    kindKey === "like"
      ? ReactionKind.LIKE
      : kindKey === "dislike"
        ? ReactionKind.DISLIKE
        : ReactionKind.UNSPECIFIED;
  if (kind === ReactionKind.UNSPECIFIED) {
    return emptyReply("リアクションの種類が正しくありません。");
  }

  const currentlyActive =
    kind === ReactionKind.LIKE
      ? runtimeState.likedIds.has(articleId)
      : runtimeState.dislikedIds.has(articleId);
  const desired = typeof args[2] === "boolean" ? args[2] : !currentlyActive;

  try {
    syncRuntimeAccount(store);
    const subject = { type: SubjectType.NEWS_ARTICLE, id: articleId };
    const reaction = { kind, emoji: "" };
    const res = desired
      ? await callAuthedUnary(store, ReactionService.method.setReaction, { subject, reaction })
      : await callAuthedUnary(store, ReactionService.method.removeReaction, {
          subject,
          reaction,
        });

    const summary = res.reactions;
    const viewerKind = summary?.viewerReaction?.kind ?? ReactionKind.UNSPECIFIED;
    const viewerLiked = summary
      ? viewerKind === ReactionKind.LIKE
      : desired && kind === ReactionKind.LIKE;
    const viewerDisliked = summary
      ? viewerKind === ReactionKind.DISLIKE
      : desired && kind === ReactionKind.DISLIKE;
    const likeCount = safeInt(summary?.likeCount);
    const dislikeCount = safeInt(summary?.dislikeCount);

    if (viewerLiked) runtimeState.likedIds.add(articleId);
    else runtimeState.likedIds.delete(articleId);
    if (viewerDisliked) runtimeState.dislikedIds.add(articleId);
    else runtimeState.dislikedIds.delete(articleId);

    const cached = runtimeState.articleCache.get(articleId);
    if (cached) {
      runtimeState.articleCache.set(articleId, {
        ...cached,
        viewerLiked,
        viewerDisliked,
        likeCount,
        dislikeCount,
      });
    }

    return {
      ok: true,
      articleId,
      viewerLiked,
      viewerDisliked,
      likeCount,
      dislikeCount,
      error: "",
    };
  } catch (error) {
    const reply = newsErrReply(error);
    return emptyReply(reply.error);
  }
}

function parseShareTarget(raw: string): ShareTarget {
  switch (raw.trim().toLowerCase()) {
    case "chat":
      return ShareTarget.CHAT;
    case "external":
      return ShareTarget.EXTERNAL;
    default:
      return ShareTarget.LINK_COPY;
  }
}

/** Records a share event for a news article via EngagementService.RecordShare. */
export async function newsShareArticle(
  args: [string, string?],
  store: Store,
): Promise<NewsShareResult> {
  const articleId = (args[0] ?? "").trim();
  const targetKey = args[1] ?? "link_copy";
  if (!articleId) {
    return {
      ok: false,
      articleId: "",
      shareCount: 0,
      url: "",
      error: "記事IDが指定されていません。",
    };
  }
  try {
    const { serverUrl } = syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, EngagementService.method.recordShare, {
      subject: { type: SubjectType.NEWS_ARTICLE, id: articleId },
      target: parseShareTarget(targetKey),
    });
    const shareCount = safeInt(res.shareCount);
    const fallbackUrl = serverUrl
      ? `${serverUrl.replace(/\/+$/, "")}/news/${articleId}`
      : `/news/${articleId}`;
    const url = (res.url ?? "").trim() || fallbackUrl;
    const cached = runtimeState.articleCache.get(articleId);
    if (cached) {
      runtimeState.articleCache.set(articleId, { ...cached, shareCount });
    }
    return { ok: true, articleId, shareCount, url, error: "" };
  } catch (error) {
    const reply = newsErrReply(error);
    return { ok: false, articleId, shareCount: 0, url: "", error: reply.error };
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

function reportStatusLabel(status: number): string {
  switch (status) {
    case 1:
      return "submitted";
    case 2:
      return "action_taken";
    case 3:
      return "no_action";
    case 4:
      return "superseded";
    default:
      return "submitted";
  }
}

/** Reports a news article to moderation via ReportService.CreateReport. */
export async function newsReportArticle(
  args: [string, string, string],
  store: Store,
): Promise<NewsReportResult> {
  const articleId = (args[0] ?? "").trim();
  const categoryKey = args[1] ?? "";
  const reasonText = (args[2] ?? "").trim();

  if (!articleId) {
    return {
      ok: false,
      articleId: "",
      reportId: "",
      status: "",
      error: "通報対象の記事IDが指定されていません。",
    };
  }
  const category = parseReportCategory(categoryKey);
  if (category === ReportCategory.UNSPECIFIED) {
    return {
      ok: false,
      articleId,
      reportId: "",
      status: "",
      error: "通報の理由を選択してください。",
    };
  }
  if (Array.from(reasonText).length > 1000) {
    return {
      ok: false,
      articleId,
      reportId: "",
      status: "",
      error: "通報の詳細は1000文字以内で入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ReportService.method.createReport, {
      subject: { type: SubjectType.NEWS_ARTICLE, id: articleId },
      category,
      text: reasonText,
      forwardToRemote: false,
    });
    runtimeState.reportedIds.add(articleId);
    const cached = runtimeState.articleCache.get(articleId);
    if (cached) {
      runtimeState.articleCache.set(articleId, { ...cached, reportedInSession: true });
    }
    return {
      ok: true,
      articleId,
      reportId: res.report?.id ?? "",
      status: reportStatusLabel(safeInt(res.report?.status)),
      error: "",
    };
  } catch (error) {
    const reply = newsErrReply(error);
    return { ok: false, articleId, reportId: "", status: "", error: reply.error };
  }
}

function updateKnownSourceFlags(sourceId: string): void {
  const known = runtimeState.knownSources.get(sourceId);
  if (known) {
    runtimeState.knownSources.set(sourceId, {
      ...known,
      followed: runtimeState.followedSourceIds.has(sourceId),
      muted: runtimeState.mutedSourceIds.has(sourceId),
    });
  }
  for (const [id, article] of runtimeState.articleCache.entries()) {
    if (article.sourceId === sourceId) {
      runtimeState.articleCache.set(id, applyRuntimePrefsToCachedArticle(article));
    }
  }
}

/** Follows or unfollows a news source for the active account. */
export async function newsToggleSourceFollow(
  args: [string, boolean?],
  store: Store,
): Promise<NewsPreferenceResult> {
  const sourceId = (args[0] ?? "").trim();
  if (!sourceId) {
    return {
      ok: false,
      targetId: "",
      active: false,
      message: "",
      error: "提供元IDが指定されていません。",
    };
  }
  const { accountKey } = syncRuntimeAccount(store);
  if (!accountKey) {
    return {
      ok: false,
      targetId: sourceId,
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  const desired =
    typeof args[1] === "boolean" ? args[1] : !runtimeState.followedSourceIds.has(sourceId);
  if (desired) {
    runtimeState.followedSourceIds.add(sourceId);
    runtimeState.mutedSourceIds.delete(sourceId);
  } else {
    runtimeState.followedSourceIds.delete(sourceId);
  }
  updateKnownSourceFlags(sourceId);
  persistPrefsToStore(store, accountKey);
  const name = runtimeState.knownSources.get(sourceId)?.name ?? sourceId;
  return {
    ok: true,
    targetId: sourceId,
    active: desired,
    message: desired ? `「${name}」をフォローしました。` : `「${name}」のフォローを解除しました。`,
    error: "",
  };
}

/** Mutes or unmutes a news source for the active account. */
export async function newsToggleSourceMute(
  args: [string, boolean?],
  store: Store,
): Promise<NewsPreferenceResult> {
  const sourceId = (args[0] ?? "").trim();
  if (!sourceId) {
    return {
      ok: false,
      targetId: "",
      active: false,
      message: "",
      error: "提供元IDが指定されていません。",
    };
  }
  const { accountKey } = syncRuntimeAccount(store);
  if (!accountKey) {
    return {
      ok: false,
      targetId: sourceId,
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  const desired =
    typeof args[1] === "boolean" ? args[1] : !runtimeState.mutedSourceIds.has(sourceId);
  if (desired) {
    runtimeState.mutedSourceIds.add(sourceId);
    runtimeState.followedSourceIds.delete(sourceId);
  } else {
    runtimeState.mutedSourceIds.delete(sourceId);
  }
  updateKnownSourceFlags(sourceId);
  persistPrefsToStore(store, accountKey);
  const name = runtimeState.knownSources.get(sourceId)?.name ?? sourceId;
  return {
    ok: true,
    targetId: sourceId,
    active: desired,
    message: desired
      ? `「${name}」をミュートしました。記事は一覧に表示されなくなります。`
      : `「${name}」のミュートを解除しました。`,
    error: "",
  };
}

/** Follows or unfollows a topic/tag for the active account. */
export async function newsToggleTopicFollow(
  args: [string, boolean?],
  store: Store,
): Promise<NewsPreferenceResult> {
  const topic = normalizeTag(args[0] ?? "");
  if (!topic) {
    return {
      ok: false,
      targetId: "",
      active: false,
      message: "",
      error: "トピック名を入力してください。",
    };
  }
  const { accountKey } = syncRuntimeAccount(store);
  if (!accountKey) {
    return {
      ok: false,
      targetId: topic,
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  const desired = typeof args[1] === "boolean" ? args[1] : !runtimeState.followedTopics.has(topic);
  if (desired) {
    runtimeState.followedTopics.add(topic);
    runtimeState.mutedTopics.delete(topic);
  } else {
    runtimeState.followedTopics.delete(topic);
  }
  persistPrefsToStore(store, accountKey);
  return {
    ok: true,
    targetId: topic,
    active: desired,
    message: desired ? `#${topic} をフォローしました。` : `#${topic} のフォローを解除しました。`,
    error: "",
  };
}

/** Mutes or unmutes a topic/tag for the active account. */
export async function newsToggleTopicMute(
  args: [string, boolean?],
  store: Store,
): Promise<NewsPreferenceResult> {
  const topic = normalizeTag(args[0] ?? "");
  if (!topic) {
    return {
      ok: false,
      targetId: "",
      active: false,
      message: "",
      error: "トピック名を入力してください。",
    };
  }
  const { accountKey } = syncRuntimeAccount(store);
  if (!accountKey) {
    return {
      ok: false,
      targetId: topic,
      active: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  const desired = typeof args[1] === "boolean" ? args[1] : !runtimeState.mutedTopics.has(topic);
  if (desired) {
    runtimeState.mutedTopics.add(topic);
    runtimeState.followedTopics.delete(topic);
  } else {
    runtimeState.mutedTopics.delete(topic);
  }
  persistPrefsToStore(store, accountKey);
  return {
    ok: true,
    targetId: topic,
    active: desired,
    message: desired ? `#${topic} をミュートしました。` : `#${topic} のミュートを解除しました。`,
    error: "",
  };
}

/** Updates recommendation training consent (blocked for minors). */
export async function newsSetTrainingConsent(
  args: [boolean, boolean?],
  store: Store,
): Promise<NewsTrainingConsentResult> {
  const enabled = Boolean(args[0]);
  const isMinor = Boolean(args[1]);
  if (isMinor) {
    return {
      ok: false,
      enabled: false,
      available: false,
      error: "18歳未満のアカウントではおすすめ学習への協力は設定できません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, NewsService.method.setNewsTrainingConsent, {
      enabled,
    });
    return {
      ok: true,
      enabled: Boolean(res.consent?.enabled),
      available: Boolean(res.consent?.available ?? true),
      error: "",
    };
  } catch (error) {
    const reply = newsErrReply(error);
    return { ok: false, enabled: false, available: true, error: reply.error };
  }
}

/** Resets recommendation interests and optionally clears read history. */
export async function newsResetInterests(args: [boolean], store: Store): Promise<NewsActionResult> {
  const clearHistory = Boolean(args[0]);
  try {
    const { accountKey } = syncRuntimeAccount(store);
    await callAuthedUnary(store, NewsService.method.resetNewsInterests, { clearHistory });
    runtimeState.feedbackById.clear();
    if (clearHistory) {
      runtimeState.clickedIds.clear();
    }
    for (const [id, item] of runtimeState.articleCache.entries()) {
      runtimeState.articleCache.set(id, {
        ...item,
        feedback: "",
        clicked: clearHistory ? false : item.clicked,
      });
    }
    if (accountKey) {
      persistPrefsToStore(store, accountKey);
    }
    return okReply();
  } catch (error) {
    return newsErrReply(error);
  }
}

export const newsHandlers = {
  newsLoadFeed,
  newsLoadTopicsAndSources,
  newsLoadDetail,
  newsRecordClick,
  newsSendFeedback,
  newsToggleBookmark,
  newsToggleReaction,
  newsShareArticle,
  newsReportArticle,
  newsToggleSourceFollow,
  newsToggleSourceMute,
  newsToggleTopicFollow,
  newsToggleTopicMute,
  newsSetTrainingConsent,
  newsResetInterests,
} as const;
