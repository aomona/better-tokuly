import type { MessageInitShape } from "@bufbuild/protobuf";
import type { Store } from "../../../app.contract.d.ts";
import {
  StampFormat,
  SubjectType,
  type UserSummary,
} from "../../../gen/tokuly/common/v1/common_pb.ts";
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
import {
  type CreatorProfile,
  type Pack,
  type PackReview,
  PackStatus,
  type PackSummary,
  PriceFilter,
  RecentOrder,
  ReviewDecision,
  type ReviewItem,
  SaveOutcome,
  type Stamp,
  StampLibraryService,
  StampReviewService,
  StampStoreService,
  StampStudioService,
  StoreSection,
  type TagCount,
  type UpdatePackRequestSchema,
  type UpdatePersonalStampRequestSchema,
  UsageContext,
  type UsageEntry,
} from "../../../gen/tokuly/stamp/v1/stamp_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface StampPackSummaryItem {
  id: string;
  shortId: string;
  name: string;
  coverUrl: string;
  creatorId: string;
  creatorHandle: string;
  creatorName: string;
  creatorVerified: boolean;
  official: boolean;
  price: number;
  priceLabel: string;
  stampCount: number;
  animated: boolean;
  tags: string[];
  tagsText: string;
  status: number;
  statusCode: string;
  statusLabel: string;
  featured: boolean;
  installCount: number;
  sendCount: number;
  likeCount: number;
  commentCount: number;
  publishedAtMs: number;
  publishedAtLabel: string;
  previewImageUrl: string;
  installed: boolean;
  owned: boolean;
  canManage: boolean;
  usable: boolean;
  stateLabel: string;
}

export interface StampItemData {
  id: string;
  packId: string;
  name: string;
  imageUrl: string;
  animationUrl: string;
  formatCode: string;
  animated: boolean;
  emoji: string;
  keywords: string[];
  keywordsText: string;
  personal: boolean;
  favorited: boolean;
  usable: boolean;
  pendingReview: boolean;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface StampTagItem {
  tag: string;
  packCount: number;
}

export interface StampStoreHomeResult {
  mode: string;
  query: string;
  activeTag: string;
  priceFilter: string;
  featured: StampPackSummaryItem[];
  popular: StampPackSummaryItem[];
  newest: StampPackSummaryItem[];
  results: StampPackSummaryItem[];
  tags: StampTagItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface StampCollectionResult {
  section: string;
  tag: string;
  priceFilter: string;
  packs: StampPackSummaryItem[];
  popularTags: StampTagItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface StampUsageLogItem {
  id: string;
  stampId: string;
  stampName: string;
  stampImageUrl: string;
  packId: string;
  contextCode: string;
  contextLabel: string;
  sentAtMs: number;
  sentAtLabel: string;
}

export interface StampLibraryResult {
  tab: string;
  query: string;
  recentOrder: string;
  installed: StampPackSummaryItem[];
  purchased: StampPackSummaryItem[];
  favorites: StampItemData[];
  recents: StampItemData[];
  personal: StampItemData[];
  searchResults: StampItemData[];
  usageLog: StampUsageLogItem[];
  moreInstalled: boolean;
  moreFavorites: boolean;
  morePersonal: boolean;
  error: string;
}

export interface StampCreatorProfileData {
  trusted: boolean;
  packCount: number;
  publishedPackCount: number;
  installCount: number;
  sendCount: number;
  saleCount: number;
  earnings: number;
  feePercent: number;
  maxPacks: number;
  maxStampsPerPack: number;
  minPrice: number;
  maxPrice: number;
}

export interface StampReviewQueueItem {
  pack: StampPackSummaryItem;
  description: string;
  submittedAtLabel: string;
  pendingStampCount: number;
  reviewNote: string;
  stampCount: number;
  historyCount: number;
  lastDecisionLabel: string;
  lastModeratorName: string;
}

export interface StampStudioResult {
  profile: StampCreatorProfileData;
  statusFilter: string;
  packs: StampPackSummaryItem[];
  reviewQueue: StampReviewQueueItem[];
  reviewPendingCount: number;
  canModerate: boolean;
  reviewAccessNote: string;
  error: string;
}

export interface StampPackReviewMeta {
  hasReview: boolean;
  submittedAtLabel: string;
  reviewedAtLabel: string;
  note: string;
  pendingStampCount: number;
  needsReview: boolean;
}

export interface StampPackDetailResult {
  found: boolean;
  pack: StampPackSummaryItem;
  description: string;
  coverStampId: string;
  createdAtLabel: string;
  updatedAtLabel: string;
  review: StampPackReviewMeta;
  stamps: StampItemData[];
  creatorPacks: StampPackSummaryItem[];
  minorPurchaseBlocked: boolean;
  minorNotice: string;
  reportedInSession: boolean;
  error: string;
}

export interface StampPackCommentItem {
  id: string;
  authorHandle: string;
  authorName: string;
  text: string;
  likeCount: number;
  createdAtLabel: string;
  isAuthor: boolean;
}

export interface StampPackCommunityResult {
  likeCount: number;
  commentCount: number;
  viewerLiked: boolean;
  interactionsEnabled: boolean;
  commentsEnabled: boolean;
  comments: StampPackCommentItem[];
  error: string;
}

export interface StampActionResult {
  ok: boolean;
  action: string;
  packId: string;
  stampId: string;
  message: string;
  error: string;
}

export interface StampPackMutationResult {
  ok: boolean;
  pack: StampPackSummaryItem;
  charged: number;
  message: string;
  error: string;
}

export interface StampPackStatsResult {
  ok: boolean;
  packId: string;
  installCount: number;
  sendCount: number;
  saleCount: number;
  earnings: number;
  likeCount: number;
  topStampNames: string[];
  error: string;
}

export interface StampsRuntimeSnapshot {
  ownerKey: string;
  cachedPackIds: string[];
  reportedPackIds: string[];
}

let cachedOwnerKey = "";
const packCache = new Map<string, StampPackSummaryItem>();
const reportedPackIds = new Set<string>();

function resetStampsState(): void {
  cachedOwnerKey = "";
  packCache.clear();
  reportedPackIds.clear();
}

registerForget("stamps", resetStampsState);

function ownerKeyFromStore(store: Store): string {
  const ctx = activeAuthContext(store);
  return ctx ? `${ctx.serverUrl}::${ctx.accountId}::${ctx.authGen}` : "";
}

function syncOwnerCache(store: Store): void {
  const key = ownerKeyFromStore(store);
  if (key !== cachedOwnerKey) {
    resetStampsState();
    cachedOwnerKey = key;
  }
}

/** Exposes in-memory cache state for unit tests verifying `registerForget("stamps", ...)`. */
export function getStampsRuntimeSnapshotForTests(): StampsRuntimeSnapshot {
  return {
    ownerKey: cachedOwnerKey,
    cachedPackIds: [...packCache.keys()],
    reportedPackIds: [...reportedPackIds],
  };
}

const STAMP_ERROR_MESSAGES_JA: Record<string, string> = {
  PACK_NOT_FOUND: "このパックは見つかりませんでした。",
  STAMP_NOT_FOUND: "スタンプが見つかりませんでした。",
  STAMP_NOT_USABLE: "このスタンプはまだ使えません。",
  STAMP_NOT_SAVABLE: "このスタンプは保存できません。",
  PURCHASE_REQUIRED: "このパックは有料です。購入してから追加してください。",
  PURCHASE_IN_PROGRESS: "購入処理が進行中です。少し待ってからもう一度お試しください。",
  PACK_NOT_FOR_SALE: "このパックは購入できません（無料または自分のパックです）。",
  PRICE_CHANGED: "パックの価格が変更されました。画面を更新してからもう一度お試しください。",
  INSUFFICIENT_COINS: "コインが足りません。",
  INSTALL_LIMIT_REACHED: "追加できるパック数の上限に達しています。",
  FAVORITE_LIMIT_REACHED: "お気に入りに登録できるスタンプ数の上限に達しています。",
  PERSONAL_STAMP_LIMIT_REACHED: "じぶんのスタンプの登録上限に達しています。",
  PACK_LIMIT_REACHED: "作成できるパック数の上限に達しています。",
  PACK_LOCKED: "審査中または公開中のため変更できません。先に取り下げてください。",
  PACK_HAS_BUYERS: "購入者がいるため、このパックやスタンプは削除できません。",
  PACK_EMPTY: "スタンプが1つも入っていないため公開・審査提出できません。",
  PACK_NOT_SUBMITTABLE: "すでに審査中または公開中です。",
  PACK_NOT_PUBLISHED: "このパックは現在公開中・審査中ではありません。",
  PACK_NAME_INVALID: "パック名は1〜40文字で入力してください。",
  PACK_DESCRIPTION_INVALID: "説明は500文字以内で入力してください。",
  TAGS_INVALID: "タグは10個まで、1つ24文字以内で入力してください。",
  PRICE_INVALID: "価格が許可された範囲外です。",
  COVER_INVALID: "カバーに指定できるのはこのパック内のスタンプのみです。",
  ORDER_MISMATCH: "並び順が変わっていました。更新してからもう一度お試しください。",
  QUERY_TOO_LONG: "検索ワードは64文字以内で入力してください。",
  STAMPS_REQUIRED: "追加するスタンプを指定してください。",
  TOO_MANY_STAMPS: "一度に追加できるスタンプ数の上限を超えています。",
  PACK_FULL: "1つのパックに入れられるスタンプは最大120個です。",
  STAMP_NAME_INVALID: "スタンプ名は40文字以内で入力してください。",
  STAMP_EMOJI_INVALID: "絵文字は1文字以内で指定してください。",
  KEYWORDS_INVALID: "キーワードは10個まで、1つ24文字以内で入力してください。",
  ASSET_NOT_FOUND: "アップロードした画像が見つかりません。",
  ASSET_WRONG_PURPOSE: "スタンプ用の画像アセットを指定してください。",
  ASSET_NOT_READY: "画像の準備がまだ完了していません。",
  ASSET_FAILED: "このファイルはスタンプにできませんでした。",
  STAMP_ASSET_INVALID: "スタンプ画像の形式が正しくありません。",
  PACK_NOT_IN_REVIEW: "このパックは現在審査待ちではありません。",
  REASON_REQUIRED: "却下の理由を入力してください（1〜500文字）。",
  USER_NOT_FOUND: "対象のユーザーが見つかりませんでした。",
  FORBIDDEN: "この操作を行う権限がありません。",
  CANNOT_REPORT_OWN: "自分のパックは通報できません。",
  ALREADY_REPORTED: "すでに通報済みです。運営チームの確認をお待ちください。",
  REPORT_CATEGORY_INVALID: "通報の理由を選択してください。",
  REPORT_TEXT_TOO_LONG: "通報の詳細は1000文字以内で入力してください。",
  COMMENT_EMPTY: "レビュー・コメントを入力してください。",
  COMMENT_TOO_LONG: "レビュー・コメントは1000文字以内で入力してください。",
  COMMENTS_DISABLED: "このパックではコメントがオフになっています。",
};

function stampErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = STAMP_ERROR_MESSAGES_JA[error.tokulyCode];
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

export function emptyPackSummary(): StampPackSummaryItem {
  return {
    id: "",
    shortId: "",
    name: "",
    coverUrl: "",
    creatorId: "",
    creatorHandle: "",
    creatorName: "",
    creatorVerified: false,
    official: false,
    price: 0,
    priceLabel: "無料",
    stampCount: 0,
    animated: false,
    tags: [],
    tagsText: "",
    status: PackStatus.UNSPECIFIED,
    statusCode: "unspecified",
    statusLabel: "",
    featured: false,
    installCount: 0,
    sendCount: 0,
    likeCount: 0,
    commentCount: 0,
    publishedAtMs: 0,
    publishedAtLabel: "",
    previewImageUrl: "",
    installed: false,
    owned: false,
    canManage: false,
    usable: false,
    stateLabel: "無料",
  };
}

export function emptyCreatorProfile(): StampCreatorProfileData {
  return {
    trusted: false,
    packCount: 0,
    publishedPackCount: 0,
    installCount: 0,
    sendCount: 0,
    saleCount: 0,
    earnings: 0,
    feePercent: 30,
    maxPacks: 0,
    maxStampsPerPack: 120,
    minPrice: 50,
    maxPrice: 1000,
  };
}

function emptyReviewMeta(): StampPackReviewMeta {
  return {
    hasReview: false,
    submittedAtLabel: "",
    reviewedAtLabel: "",
    note: "",
    pendingStampCount: 0,
    needsReview: false,
  };
}

function packStatusCode(status: PackStatus): string {
  switch (status) {
    case PackStatus.DRAFT:
      return "draft";
    case PackStatus.IN_REVIEW:
      return "in_review";
    case PackStatus.PUBLISHED:
      return "published";
    case PackStatus.REJECTED:
      return "rejected";
    case PackStatus.REMOVED:
      return "removed";
    default:
      return "unspecified";
  }
}

function packStatusLabelJa(status: PackStatus): string {
  switch (status) {
    case PackStatus.DRAFT:
      return "下書き";
    case PackStatus.IN_REVIEW:
      return "審査中";
    case PackStatus.PUBLISHED:
      return "公開中";
    case PackStatus.REJECTED:
      return "却下";
    case PackStatus.REMOVED:
      return "公開停止";
    default:
      return "";
  }
}

function formatUserName(user: UserSummary | undefined, official: boolean): string {
  if (official) return "Tokuly公式";
  if (!user || user.deleted) return "退会したユーザー";
  const display = (user.displayName ?? "").trim();
  if (display) return display;
  return user.handle ? `@${user.handle}` : "クリエイター";
}

function formatPackPriceLabel(price: number): string {
  return price <= 0 ? "無料" : `${price}コイン`;
}

function formatPackStateLabel(
  price: number,
  installed: boolean,
  owned: boolean,
  canManage: boolean,
): string {
  if (installed) return "追加済み";
  if (owned) return "購入済み";
  if (canManage) return "制作パック";
  return formatPackPriceLabel(price);
}

function mapPackSummary(pack: PackSummary): StampPackSummaryItem {
  const price = safeInt(pack.price);
  const installed = Boolean(pack.viewer?.installed);
  const owned = Boolean(pack.viewer?.owned);
  const canManage = Boolean(pack.viewer?.canManage);
  const usable = Boolean(pack.viewer?.usable);
  const tags = Array.isArray(pack.tags) ? pack.tags.map((t) => String(t)) : [];
  const publishedAtMs = timestampToEpochMs(pack.publishedAt);
  const firstPreview = pack.previews?.[0];
  const coverUrl = pack.cover?.url || firstPreview?.imageUrl || "";
  const creator = pack.creator;
  const item: StampPackSummaryItem = {
    id: pack.id ?? "",
    shortId: pack.shortId ?? "",
    name: pack.name ?? "",
    coverUrl,
    creatorId: creator?.id ?? "",
    creatorHandle: pack.official ? "tokuly" : (creator?.handle ?? ""),
    creatorName: formatUserName(creator, Boolean(pack.official)),
    creatorVerified: Boolean(pack.official || creator?.verified),
    official: Boolean(pack.official),
    price,
    priceLabel: formatPackPriceLabel(price),
    stampCount: safeInt(pack.stampCount),
    animated: Boolean(pack.animated),
    tags,
    tagsText: tags.map((t) => `#${t}`).join(" "),
    status: safeInt(pack.status),
    statusCode: packStatusCode(pack.status),
    statusLabel: packStatusLabelJa(pack.status),
    featured: Boolean(pack.featured),
    installCount: safeInt(pack.installCount),
    sendCount: safeInt(pack.sendCount),
    likeCount: safeInt(pack.likeCount),
    commentCount: safeInt(pack.commentCount),
    publishedAtMs,
    publishedAtLabel: formatRelativeDate(publishedAtMs),
    previewImageUrl: firstPreview?.imageUrl || coverUrl,
    installed,
    owned,
    canManage,
    usable,
    stateLabel: formatPackStateLabel(price, installed, owned, canManage),
  };
  if (item.id) packCache.set(item.id, item);
  if (item.shortId) packCache.set(item.shortId, item);
  return item;
}

function stampFormatCode(fmt: StampFormat): string {
  switch (fmt) {
    case StampFormat.STATIC:
      return "static";
    case StampFormat.ANIMATED:
      return "animated";
    case StampFormat.LOTTIE:
      return "lottie";
    default:
      return "unspecified";
  }
}

function mapStampItem(stamp: Stamp): StampItemData {
  const ref = stamp.stampRef;
  const format = ref?.format ?? StampFormat.UNSPECIFIED;
  const keywords = Array.isArray(stamp.keywords) ? stamp.keywords.map((k) => String(k)) : [];
  const createdAtMs = timestampToEpochMs(stamp.createdAt);
  const imageUrl = ref?.imageUrl || stamp.image?.url || "";
  const animationUrl = ref?.animationUrl ?? "";
  return {
    id: ref?.id ?? "",
    packId: ref?.packId ?? "",
    name: (ref?.name ?? "").trim() || "スタンプ",
    imageUrl,
    animationUrl,
    formatCode: stampFormatCode(format),
    animated:
      format === StampFormat.ANIMATED || format === StampFormat.LOTTIE || animationUrl.length > 0,
    emoji: stamp.emoji ?? "",
    keywords,
    keywordsText: keywords.join(" "),
    personal: Boolean(stamp.personal),
    favorited: Boolean(stamp.favorited),
    usable: Boolean(stamp.usable),
    pendingReview: Boolean(stamp.pendingReview),
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
  };
}

function mapTagCount(tc: TagCount): StampTagItem {
  return {
    tag: tc.tag ?? "",
    packCount: safeInt(tc.packCount),
  };
}

function usageContextMeta(ctx: UsageContext): { code: string; label: string } {
  switch (ctx) {
    case UsageContext.CHAT:
      return { code: "chat", label: "チャット" };
    case UsageContext.LIVE_CHAT:
      return { code: "live_chat", label: "ライブチャット" };
    case UsageContext.COMMENT:
      return { code: "comment", label: "コメント" };
    case UsageContext.NOTE:
      return { code: "note", label: "ノート" };
    case UsageContext.MAP:
      return { code: "map", label: "マップ" };
    default:
      return { code: "unspecified", label: "トーク" };
  }
}

function mapUsageEntry(entry: UsageEntry): StampUsageLogItem {
  const mappedStamp = entry.stamp ? mapStampItem(entry.stamp) : null;
  const ctxMeta = usageContextMeta(entry.context);
  const sentAtMs = timestampToEpochMs(entry.sentAt);
  return {
    id: entry.id ?? "",
    stampId: mappedStamp?.id ?? "",
    stampName: mappedStamp?.name ?? "スタンプ",
    stampImageUrl: mappedStamp?.imageUrl ?? "",
    packId: mappedStamp?.packId ?? "",
    contextCode: ctxMeta.code,
    contextLabel: ctxMeta.label,
    sentAtMs,
    sentAtLabel: formatRelativeDate(sentAtMs),
  };
}

function mapCreatorProfile(profile: CreatorProfile | undefined): StampCreatorProfileData {
  if (!profile) return emptyCreatorProfile();
  return {
    trusted: Boolean(profile.trusted),
    packCount: safeInt(profile.packCount),
    publishedPackCount: safeInt(profile.publishedPackCount),
    installCount: safeInt(profile.installCount),
    sendCount: safeInt(profile.sendCount),
    saleCount: safeInt(profile.saleCount),
    earnings: safeInt(profile.earnings),
    feePercent: safeInt(profile.feePercent),
    maxPacks: safeInt(profile.maxPacks),
    maxStampsPerPack: safeInt(profile.maxStampsPerPack),
    minPrice: safeInt(profile.minPrice),
    maxPrice: safeInt(profile.maxPrice),
  };
}

function mapReviewMeta(review: PackReview | undefined): StampPackReviewMeta {
  if (!review) return emptyReviewMeta();
  return {
    hasReview: true,
    submittedAtLabel: formatRelativeDate(timestampToEpochMs(review.submittedAt)),
    reviewedAtLabel: formatRelativeDate(timestampToEpochMs(review.reviewedAt)),
    note: review.note ?? "",
    pendingStampCount: safeInt(review.pendingStampCount),
    needsReview: Boolean(review.needsReview),
  };
}

function reviewDecisionLabelJa(decision: ReviewDecision): string {
  switch (decision) {
    case ReviewDecision.APPROVED:
      return "承認";
    case ReviewDecision.REJECTED:
      return "却下";
    case ReviewDecision.REMOVED:
      return "公開停止";
    default:
      return "";
  }
}

function mapReviewQueueItem(item: ReviewItem): StampReviewQueueItem {
  const pack = item.pack;
  const summary = pack?.summary ? mapPackSummary(pack.summary) : emptyPackSummary();
  const latest = item.history?.[0];
  return {
    pack: summary,
    description: pack?.description ?? "",
    submittedAtLabel: formatRelativeDate(timestampToEpochMs(pack?.review?.submittedAt)),
    pendingStampCount: safeInt(pack?.review?.pendingStampCount),
    reviewNote: pack?.review?.note ?? "",
    stampCount: pack?.stamps?.length ?? summary.stampCount,
    historyCount: item.history?.length ?? 0,
    lastDecisionLabel: latest ? reviewDecisionLabelJa(latest.decision) : "",
    lastModeratorName: latest?.moderator ? formatUserName(latest.moderator, false) : "",
  };
}

function parsePriceFilter(raw: unknown): { code: string; value: PriceFilter } {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (v === "free") return { code: "free", value: PriceFilter.FREE };
  if (v === "paid") return { code: "paid", value: PriceFilter.PAID };
  return { code: "all", value: PriceFilter.UNSPECIFIED };
}

function parseStoreSection(raw: unknown): { code: string; value: StoreSection } {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  switch (v) {
    case "featured":
      return { code: "featured", value: StoreSection.FEATURED };
    case "new":
      return { code: "new", value: StoreSection.NEW };
    case "official":
      return { code: "official", value: StoreSection.OFFICIAL };
    default:
      return { code: "popular", value: StoreSection.POPULAR };
  }
}

function parsePackStatusFilter(raw: unknown): { code: string; value: PackStatus } {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  switch (v) {
    case "draft":
      return { code: "draft", value: PackStatus.DRAFT };
    case "in_review":
      return { code: "in_review", value: PackStatus.IN_REVIEW };
    case "published":
      return { code: "published", value: PackStatus.PUBLISHED };
    case "rejected":
      return { code: "rejected", value: PackStatus.REJECTED };
    case "removed":
      return { code: "removed", value: PackStatus.REMOVED };
    default:
      return { code: "all", value: PackStatus.UNSPECIFIED };
  }
}

function parseTagList(raw: string): string[] {
  return raw
    .split(/[\s,、]+/)
    .map((s) => s.trim().replace(/^#+/, "").toLowerCase())
    .filter((s, idx, arr) => s.length > 0 && arr.indexOf(s) === idx)
    .slice(0, 10);
}

function parseKeywordList(raw: string): string[] {
  return raw
    .split(/[\s,、]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s, idx, arr) => s.length > 0 && arr.indexOf(s) === idx)
    .slice(0, 10);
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

function mapPackComment(comment: Comment, myAccountId: string): StampPackCommentItem {
  const authorUser = comment.author?.user;
  const authorChannel = comment.author?.channel;
  const handle = authorChannel?.handle || authorUser?.handle || "";
  const name =
    authorChannel?.name ||
    (authorUser?.deleted ? "退会したユーザー" : authorUser?.displayName) ||
    (handle ? `@${handle}` : "ユーザー");
  const isAuthor = Boolean(myAccountId && authorUser?.id === myAccountId);
  return {
    id: comment.id ?? "",
    authorHandle: handle,
    authorName: name,
    text: comment.text ?? "",
    likeCount: safeInt(comment.likeCount),
    createdAtLabel: formatRelativeDate(timestampToEpochMs(comment.createdAt)),
    isAuthor,
  };
}

/** Loads the Stamp Store home shelves or filtered/searched store packs. */
export async function stampsLoadStoreHome(
  args: [string, string, string, number] | unknown[],
  store: Store,
): Promise<StampStoreHomeResult> {
  const query = typeof args[0] === "string" ? args[0].trim().slice(0, 64) : "";
  const activeTag =
    typeof args[1] === "string" ? args[1].trim().replace(/^#+/, "").toLowerCase().slice(0, 24) : "";
  const priceMeta = parsePriceFilter(args[2]);
  syncOwnerCache(store);

  const emptyResult = (error: string): StampStoreHomeResult => ({
    mode: query ? "search" : activeTag || priceMeta.code !== "all" ? "tag" : "home",
    query,
    activeTag,
    priceFilter: priceMeta.code,
    featured: [],
    popular: [],
    newest: [],
    results: [],
    tags: [],
    nextCursor: "",
    hasMore: false,
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    if (query) {
      const [searchRes, tagsRes] = await Promise.all([
        callAuthedUnary(store, StampStoreService.method.searchPacks, {
          query,
          price: priceMeta.value,
          page: { limit: 24, cursor: "" },
        }),
        settleOptional(
          callAuthedUnary(store, StampStoreService.method.listPopularTags, { limit: 16 }),
        ),
      ]);
      return {
        mode: "search",
        query,
        activeTag: "",
        priceFilter: priceMeta.code,
        featured: [],
        popular: [],
        newest: [],
        results: (searchRes.packs ?? []).map(mapPackSummary),
        tags: (tagsRes?.tags ?? []).map(mapTagCount),
        nextCursor: searchRes.page?.nextCursor ?? "",
        hasMore: Boolean(searchRes.page?.hasMore),
        error: "",
      };
    }

    if (activeTag || priceMeta.code !== "all") {
      const [listRes, tagsRes] = await Promise.all([
        callAuthedUnary(store, StampStoreService.method.listStorePacks, {
          section: StoreSection.POPULAR,
          tag: activeTag,
          price: priceMeta.value,
          page: { limit: 24, cursor: "" },
        }),
        settleOptional(
          callAuthedUnary(store, StampStoreService.method.listPopularTags, { limit: 16 }),
        ),
      ]);
      return {
        mode: "tag",
        query: "",
        activeTag,
        priceFilter: priceMeta.code,
        featured: [],
        popular: [],
        newest: [],
        results: (listRes.packs ?? []).map(mapPackSummary),
        tags: (tagsRes?.tags ?? []).map(mapTagCount),
        nextCursor: listRes.page?.nextCursor ?? "",
        hasMore: Boolean(listRes.page?.hasMore),
        error: "",
      };
    }

    const res = await callAuthedUnary(store, StampStoreService.method.getStoreHome, {});
    return {
      mode: "home",
      query: "",
      activeTag: "",
      priceFilter: "all",
      featured: (res.featured ?? []).map(mapPackSummary),
      popular: (res.popular ?? []).map(mapPackSummary),
      newest: (res.newest ?? []).map(mapPackSummary),
      results: [],
      tags: (res.tags ?? []).map(mapTagCount),
      nextCursor: "",
      hasMore: false,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(stampErrorMessage(error));
  }
}

/** Loads curated stamp pack collections, categories, and ranking shelves (`ListStorePacks`). */
export async function stampsLoadCollections(
  args: [string, string, string, string, number] | unknown[],
  store: Store,
): Promise<StampCollectionResult> {
  const sec = parseStoreSection(args[0]);
  const tag =
    typeof args[1] === "string" ? args[1].trim().replace(/^#+/, "").toLowerCase().slice(0, 24) : "";
  const priceMeta = parsePriceFilter(args[2]);
  const cursor = typeof args[3] === "string" ? args[3].trim() : "";
  syncOwnerCache(store);

  const emptyResult = (error: string): StampCollectionResult => ({
    section: sec.code,
    tag,
    priceFilter: priceMeta.code,
    packs: [],
    popularTags: [],
    nextCursor: "",
    hasMore: false,
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    const [listRes, tagsRes] = await Promise.all([
      callAuthedUnary(store, StampStoreService.method.listStorePacks, {
        section: sec.value,
        tag,
        price: priceMeta.value,
        page: { limit: 24, cursor },
      }),
      settleOptional(
        callAuthedUnary(store, StampStoreService.method.listPopularTags, { limit: 20 }),
      ),
    ]);
    return {
      section: sec.code,
      tag,
      priceFilter: priceMeta.code,
      packs: (listRes.packs ?? []).map(mapPackSummary),
      popularTags: (tagsRes?.tags ?? []).map(mapTagCount),
      nextCursor: listRes.page?.nextCursor ?? "",
      hasMore: Boolean(listRes.page?.hasMore),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(stampErrorMessage(error));
  }
}

/** Loads the signed-in user's Stamp Library (installed packs, favorites, recents, purchased, personal, usage log, search). */
export async function stampsLoadLibrary(
  args: [string, string, string, number] | unknown[],
  store: Store,
): Promise<StampLibraryResult> {
  const rawTab = typeof args[0] === "string" ? args[0].trim().toLowerCase() : "packs";
  const query = typeof args[1] === "string" ? args[1].trim().slice(0, 64) : "";
  const recentOrderCode =
    typeof args[2] === "string" && args[2].trim().toLowerCase() === "most_used"
      ? "most_used"
      : "last_used";
  const tab = query
    ? "search"
    : rawTab === "favorites" ||
        rawTab === "recents" ||
        rawTab === "purchased" ||
        rawTab === "personal" ||
        rawTab === "log"
      ? rawTab
      : "packs";
  syncOwnerCache(store);

  const emptyResult = (error: string): StampLibraryResult => ({
    tab,
    query,
    recentOrder: recentOrderCode,
    installed: [],
    purchased: [],
    favorites: [],
    recents: [],
    personal: [],
    searchResults: [],
    usageLog: [],
    moreInstalled: false,
    moreFavorites: false,
    morePersonal: false,
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    if (query) {
      const res = await callAuthedUnary(store, StampLibraryService.method.searchLibraryStamps, {
        query,
        limit: 40,
      });
      return {
        ...emptyResult(""),
        tab: "search",
        searchResults: (res.stamps ?? []).map(mapStampItem),
      };
    }

    if (tab === "purchased") {
      const res = await callAuthedUnary(store, StampLibraryService.method.listPurchasedPacks, {
        page: { limit: 50, cursor: "" },
      });
      return {
        ...emptyResult(""),
        purchased: (res.packs ?? []).map(mapPackSummary),
      };
    }

    if (tab === "favorites") {
      const res = await callAuthedUnary(store, StampLibraryService.method.listFavoriteStamps, {
        page: { limit: 60, cursor: "" },
      });
      return {
        ...emptyResult(""),
        favorites: (res.stamps ?? []).map(mapStampItem),
        moreFavorites: Boolean(res.page?.hasMore),
      };
    }

    if (tab === "recents") {
      const res = await callAuthedUnary(store, StampLibraryService.method.listRecentStamps, {
        order: recentOrderCode === "most_used" ? RecentOrder.MOST_USED : RecentOrder.LAST_USED,
        limit: 40,
      });
      return {
        ...emptyResult(""),
        recents: (res.stamps ?? []).map(mapStampItem),
      };
    }

    if (tab === "personal") {
      const res = await callAuthedUnary(store, StampLibraryService.method.listPersonalStamps, {
        page: { limit: 60, cursor: "" },
      });
      return {
        ...emptyResult(""),
        personal: (res.stamps ?? []).map(mapStampItem),
        morePersonal: Boolean(res.page?.hasMore),
      };
    }

    if (tab === "log") {
      const res = await callAuthedUnary(store, StampLibraryService.method.listUsageLog, {
        page: { limit: 40, cursor: "" },
      });
      return {
        ...emptyResult(""),
        usageLog: (res.entries ?? []).map(mapUsageEntry),
      };
    }

    const res = await callAuthedUnary(store, StampLibraryService.method.getLibrary, {});
    return {
      tab: "packs",
      query: "",
      recentOrder: recentOrderCode,
      installed: (res.installed ?? []).map(mapPackSummary),
      purchased: [],
      favorites: (res.favorites ?? []).map(mapStampItem),
      recents: (res.recents ?? []).map(mapStampItem),
      personal: (res.personal ?? []).map(mapStampItem),
      searchResults: [],
      usageLog: [],
      moreInstalled: Boolean(res.moreInstalled),
      moreFavorites: Boolean(res.moreFavorites),
      morePersonal: Boolean(res.morePersonal),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(stampErrorMessage(error));
  }
}

/** Loads a stamp pack's full details, stamps, creator siblings, and minor purchase guard flags. */
export async function stampsLoadPackDetail(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<StampPackDetailResult> {
  const itemId = typeof args[0] === "string" ? args[0].trim() : "";
  const isMinor = args[1] === true;
  syncOwnerCache(store);

  const emptyResult = (error: string): StampPackDetailResult => ({
    found: false,
    pack: emptyPackSummary(),
    description: "",
    coverStampId: "",
    createdAtLabel: "",
    updatedAtLabel: "",
    review: emptyReviewMeta(),
    stamps: [],
    creatorPacks: [],
    minorPurchaseBlocked: false,
    minorNotice: "",
    reportedInSession: false,
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }
  if (!itemId) {
    return emptyResult("スタンプパックIDが指定されていません。");
  }

  try {
    const res = await callAuthedUnary(store, StampStoreService.method.getPack, {
      packId: itemId,
    });
    const pack: Pack | undefined = res.pack;
    if (!pack?.summary) {
      return emptyResult("このスタンプパックは見つかりませんでした。");
    }

    const summary = mapPackSummary(pack.summary);
    let creatorPacks: StampPackSummaryItem[] = [];
    if (!summary.official && summary.creatorId) {
      const siblingRes = await settleOptional(
        callAuthedUnary(store, StampStoreService.method.listCreatorPacks, {
          userId: summary.creatorId,
          page: { limit: 6, cursor: "" },
        }),
      );
      if (siblingRes?.packs) {
        creatorPacks = siblingRes.packs
          .map(mapPackSummary)
          .filter((p) => p.id !== summary.id && p.shortId !== summary.shortId)
          .slice(0, 4);
      }
    }

    const isPaidUnowned =
      summary.price > 0 && !summary.owned && !summary.installed && !summary.canManage;
    const minorPurchaseBlocked = isMinor && isPaidUnowned;
    const minorNotice =
      isMinor && summary.price > 0
        ? "未成年保護モードが有効なため、有料スタンプパックの購入は保護者の同意が必要であり、アプリからの直接購入は制限されています。"
        : "";

    return {
      found: true,
      pack: summary,
      description: pack.description ?? "",
      coverStampId: pack.coverStampId ?? "",
      createdAtLabel: formatRelativeDate(timestampToEpochMs(pack.createdAt)),
      updatedAtLabel: formatRelativeDate(timestampToEpochMs(pack.updatedAt)),
      review: mapReviewMeta(pack.review),
      stamps: (pack.stamps ?? []).map(mapStampItem),
      creatorPacks,
      minorPurchaseBlocked,
      minorNotice,
      reportedInSession: reportedPackIds.has(summary.id) || reportedPackIds.has(itemId),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(stampErrorMessage(error));
  }
}

/** Loads likes and user review comments on a stamp pack via `EngagementService` & `CommentService`. */
export async function stampsLoadPackCommunity(
  args: [string, number] | unknown[],
  store: Store,
): Promise<StampPackCommunityResult> {
  const itemId = typeof args[0] === "string" ? args[0].trim() : "";
  const ctx = activeAuthContext(store);
  syncOwnerCache(store);

  const emptyResult = (error = ""): StampPackCommunityResult => ({
    likeCount: 0,
    commentCount: 0,
    viewerLiked: false,
    interactionsEnabled: true,
    commentsEnabled: true,
    comments: [],
    error,
  });

  if (!ctx) {
    return emptyResult("ログインが必要です。");
  }
  if (!itemId) {
    return emptyResult("");
  }

  const subject = { type: SubjectType.STAMP_PACK, id: itemId };
  const [engRes, commentsRes] = await Promise.all([
    settleOptional(callAuthedUnary(store, EngagementService.method.getEngagement, { subject })),
    settleOptional(
      callAuthedUnary(store, CommentService.method.listComments, {
        subject,
        sort: CommentSort.NEWEST,
        page: { limit: 20, cursor: "" },
      }),
    ),
  ]);

  const reactions = engRes?.engagement?.reactions;
  const viewerLiked = Boolean(
    reactions?.viewerReaction?.kind === ReactionKind.LIKE ||
      (reactions?.viewerReactions ?? []).some((r) => r.kind === ReactionKind.LIKE),
  );
  const likeCount = safeInt(reactions?.likeCount);
  const commentCount = safeInt(commentsRes?.totalCount ?? engRes?.engagement?.commentCount);

  return {
    likeCount,
    commentCount,
    viewerLiked,
    interactionsEnabled: engRes?.engagement ? Boolean(engRes.engagement.interactionsEnabled) : true,
    commentsEnabled: commentsRes ? Boolean(commentsRes.commentsEnabled) : true,
    comments: (commentsRes?.comments ?? []).map((c) => mapPackComment(c, ctx.accountId)),
    error: "",
  };
}

/** Loads Creator Studio profile, the creator's packs, and (for moderators) the review queue. */
export async function stampsLoadStudio(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<StampStudioResult> {
  const statusMeta = parsePackStatusFilter(args[0]);
  syncOwnerCache(store);

  const emptyResult = (error: string): StampStudioResult => ({
    profile: emptyCreatorProfile(),
    statusFilter: statusMeta.code,
    packs: [],
    reviewQueue: [],
    reviewPendingCount: 0,
    canModerate: false,
    reviewAccessNote: "",
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyResult("ログインが必要です。");
  }

  try {
    const [profileRes, myPacksRes] = await Promise.all([
      callAuthedUnary(store, StampStudioService.method.getCreatorProfile, {}),
      callAuthedUnary(store, StampStudioService.method.listMyPacks, {
        status: statusMeta.value,
        page: { limit: 50, cursor: "" },
        official: false,
      }),
    ]);

    let reviewQueue: StampReviewQueueItem[] = [];
    let reviewPendingCount = 0;
    let canModerate = false;
    let reviewAccessNote = "";

    try {
      const queueRes = await callAuthedUnary(store, StampReviewService.method.listReviewQueue, {
        page: { limit: 20, cursor: "" },
      });
      canModerate = true;
      reviewPendingCount = safeInt(queueRes.pendingCount);
      reviewQueue = (queueRes.items ?? []).map(mapReviewQueueItem);
    } catch (queueErr) {
      if (isBakeError(queueErr)) throw queueErr;
      if (isForbiddenError(queueErr)) {
        canModerate = false;
        reviewAccessNote =
          "審査キューの承認・却下はモデレーター権限のあるアカウント専用です。ご自身のパックの審査状況は「制作パック一覧」で確認できます。";
      } else {
        canModerate = false;
        reviewAccessNote = stampErrorMessage(queueErr);
      }
    }

    return {
      profile: mapCreatorProfile(profileRes.profile),
      statusFilter: statusMeta.code,
      packs: (myPacksRes.packs ?? []).map(mapPackSummary),
      reviewQueue,
      reviewPendingCount,
      canModerate,
      reviewAccessNote,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyResult(stampErrorMessage(error));
  }
}

/** Installs a free or already-owned stamp pack into the user's library. */
export async function stampsInstallPack(
  args: [string] | unknown[],
  store: Store,
): Promise<StampPackMutationResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  try {
    const res = await callAuthedUnary(store, StampLibraryService.method.installPack, { packId });
    const mapped = res.pack ? mapPackSummary(res.pack) : emptyPackSummary();
    return {
      ok: true,
      pack: mapped,
      charged: 0,
      message: "スタンプパックを追加しました！チャットで使えます。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Removes a stamp pack from the user's library (purchased packs remain owned). */
export async function stampsUninstallPack(
  args: [string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "uninstall",
      packId,
      stampId: "",
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      action: "uninstall",
      packId: "",
      stampId: "",
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  try {
    await callAuthedUnary(store, StampLibraryService.method.uninstallPack, { packId });
    packCache.delete(packId);
    return {
      ok: true,
      action: "uninstall",
      packId,
      stampId: "",
      message: "ライブラリから外しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "uninstall",
      packId,
      stampId: "",
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Purchases a paid stamp pack with coins, enforcing the minor purchase safety guard. */
export async function stampsPurchasePack(
  args: [string, number, boolean] | unknown[],
  store: Store,
): Promise<StampPackMutationResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const expectedPrice =
    typeof args[1] === "number" && Number.isFinite(args[1]) ? Math.trunc(args[1]) : 0;
  const isMinor = args[2] === true;
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (isMinor) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error:
        "未成年保護モードが有効なため、有料スタンプパックの購入はできません。保護者の方と確認してください。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  if (expectedPrice <= 0) {
    return stampsInstallPack([packId], store);
  }

  try {
    const res = await callAuthedUnary(store, StampLibraryService.method.purchasePack, {
      packId,
      expectedPrice,
    });
    const mapped = res.pack ? mapPackSummary(res.pack) : emptyPackSummary();
    const charged = safeInt(res.charged);
    return {
      ok: true,
      pack: mapped,
      charged,
      message:
        charged > 0
          ? `${charged}コインで購入し、マイスタンプに追加しました！`
          : "購入済みパックをマイスタンプに追加しました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Reorders installed packs by moving a pack up/down or applying a comma-separated UUID list. */
export async function stampsReorderInstalledPacks(
  args: [string, string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const targetOrCsv = typeof args[0] === "string" ? args[0].trim() : "";
  const direction = typeof args[1] === "string" ? args[1].trim().toLowerCase() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "reorder",
      packId: targetOrCsv,
      stampId: "",
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!targetOrCsv) {
    return {
      ok: false,
      action: "reorder",
      packId: "",
      stampId: "",
      message: "",
      error: "並び替えるパックを指定してください。",
    };
  }

  try {
    let nextIds: string[];
    if (direction === "up" || direction === "down") {
      const listRes = await callAuthedUnary(store, StampLibraryService.method.listInstalledPacks, {
        page: { limit: 200, cursor: "" },
      });
      const currentIds = (listRes.packs ?? []).map((p) => p.id).filter((id) => id.length > 0);
      const idx = currentIds.indexOf(targetOrCsv);
      if (idx < 0) {
        return {
          ok: false,
          action: "reorder",
          packId: targetOrCsv,
          stampId: "",
          message: "",
          error: "対象のパックがインストール済み一覧に見つかりません。",
        };
      }
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= currentIds.length) {
        return {
          ok: true,
          action: "reorder",
          packId: targetOrCsv,
          stampId: "",
          message: "並び順はすでに端にあります。",
          error: "",
        };
      }
      nextIds = [...currentIds];
      const currentItem = nextIds[idx] ?? "";
      const swapItem = nextIds[swapIdx] ?? "";
      nextIds[idx] = swapItem;
      nextIds[swapIdx] = currentItem;
    } else {
      nextIds = targetOrCsv
        .split(",")
        .map((s) => s.trim())
        .filter((s, i, arr) => s.length > 0 && arr.indexOf(s) === i);
    }

    if (nextIds.length === 0) {
      return {
        ok: false,
        action: "reorder",
        packId: "",
        stampId: "",
        message: "",
        error: "並び替えるパックIDが空です。",
      };
    }

    await callAuthedUnary(store, StampLibraryService.method.reorderInstalledPacks, {
      packIds: nextIds,
    });
    return {
      ok: true,
      action: "reorder",
      packId: targetOrCsv,
      stampId: "",
      message: "ピッカーの表示順を変更しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "reorder",
      packId: targetOrCsv,
      stampId: "",
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Favorites or unfavorites a single stamp in the user's library. */
export async function stampsToggleFavoriteStamp(
  args: [string, boolean] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const stampId = typeof args[0] === "string" ? args[0].trim() : "";
  const currentlyFavorited = args[1] === true;
  const action = currentlyFavorited ? "unfavorite" : "favorite";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return { ok: false, action, packId: "", stampId, message: "", error: "ログインが必要です。" };
  }
  if (!stampId) {
    return {
      ok: false,
      action,
      packId: "",
      stampId: "",
      message: "",
      error: "スタンプIDが指定されていません。",
    };
  }

  try {
    if (currentlyFavorited) {
      await callAuthedUnary(store, StampLibraryService.method.unfavoriteStamp, { stampId });
      return {
        ok: true,
        action,
        packId: "",
        stampId,
        message: "お気に入りから外しました。",
        error: "",
      };
    }
    await callAuthedUnary(store, StampLibraryService.method.favoriteStamp, { stampId });
    return {
      ok: true,
      action,
      packId: "",
      stampId,
      message: "お気に入りに登録しました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action,
      packId: "",
      stampId,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Saves a stamp to the caller's library or personal stamps (`SaveStamp`), respecting minor purchase restrictions. */
export async function stampsSaveStamp(
  args: [string, boolean] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const stampId = typeof args[0] === "string" ? args[0].trim() : "";
  const isMinor = args[1] === true;
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "save",
      packId: "",
      stampId,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!stampId) {
    return {
      ok: false,
      action: "save",
      packId: "",
      stampId: "",
      message: "",
      error: "スタンプIDが指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, StampLibraryService.method.saveStamp, { stampId });
    const packId = res.pack?.id ?? "";
    switch (res.outcome) {
      case SaveOutcome.PACK_INSTALLED:
        return {
          ok: true,
          action: "save",
          packId,
          stampId,
          message: res.pack?.name
            ? `「${res.pack.name}」を追加しました！`
            : "スタンプパックを追加しました！",
          error: "",
        };
      case SaveOutcome.SAVED_AS_PERSONAL:
        return {
          ok: true,
          action: "save",
          packId: "",
          stampId: res.stamp?.stampRef?.id ?? stampId,
          message: "じぶんのスタンプに保存しました！",
          error: "",
        };
      case SaveOutcome.ALREADY_IN_LIBRARY:
        return {
          ok: true,
          action: "save",
          packId,
          stampId,
          message: "すでにライブラリに追加済みです。",
          error: "",
        };
      case SaveOutcome.PURCHASE_REQUIRED:
        return {
          ok: false,
          action: "save",
          packId,
          stampId,
          message: "",
          error: isMinor
            ? "未成年保護モードが有効なため、有料スタンプパックの購入はできません。"
            : `このスタンプを使うにはパックの購入（${safeInt(res.pack?.price)}コイン）が必要です。`,
        };
      default:
        return {
          ok: true,
          action: "save",
          packId,
          stampId,
          message: "保存しました。",
          error: "",
        };
    }
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "save",
      packId: "",
      stampId,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Clears one or all entries from the recently used stamps history. */
export async function stampsClearRecents(
  args: [string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const stampId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "clear_recents",
      packId: "",
      stampId,
      message: "",
      error: "ログインが必要です。",
    };
  }
  try {
    await callAuthedUnary(store, StampLibraryService.method.clearRecentStamps, { stampId });
    return {
      ok: true,
      action: "clear_recents",
      packId: "",
      stampId,
      message: stampId ? "履歴から外しました。" : "最近使った履歴をすべて消去しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "clear_recents",
      packId: "",
      stampId,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Updates a personal stamp's display name, emoji, and search keywords. */
export async function stampsUpdatePersonalStamp(
  args: [string, string, string, string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const stampId = typeof args[0] === "string" ? args[0].trim() : "";
  const name = typeof args[1] === "string" ? args[1].trim() : "";
  const emoji = typeof args[2] === "string" ? args[2].trim() : "";
  const keywordsRaw = typeof args[3] === "string" ? args[3] : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "update_personal",
      packId: "",
      stampId,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!stampId) {
    return {
      ok: false,
      action: "update_personal",
      packId: "",
      stampId: "",
      message: "",
      error: "スタンプIDが指定されていません。",
    };
  }

  try {
    const req: MessageInitShape<typeof UpdatePersonalStampRequestSchema> = {
      stampId,
      name,
      emoji,
      keywords: { keywords: parseKeywordList(keywordsRaw) },
    };
    await callAuthedUnary(store, StampLibraryService.method.updatePersonalStamp, req);
    return {
      ok: true,
      action: "update_personal",
      packId: "",
      stampId,
      message: "スタンプ情報を更新しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "update_personal",
      packId: "",
      stampId,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Deletes one of the user's personal stamps. */
export async function stampsDeletePersonalStamp(
  args: [string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const stampId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "delete_personal",
      packId: "",
      stampId,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!stampId) {
    return {
      ok: false,
      action: "delete_personal",
      packId: "",
      stampId: "",
      message: "",
      error: "スタンプIDが指定されていません。",
    };
  }
  try {
    await callAuthedUnary(store, StampLibraryService.method.deletePersonalStamp, { stampId });
    return {
      ok: true,
      action: "delete_personal",
      packId: "",
      stampId,
      message: "じぶんのスタンプを削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "delete_personal",
      packId: "",
      stampId,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Creates a new draft stamp pack in Creator Studio. */
export async function stampsCreatePack(
  args: [string, string, string, number, boolean] | unknown[],
  store: Store,
): Promise<StampPackMutationResult> {
  const name = typeof args[0] === "string" ? args[0].trim() : "";
  const description = typeof args[1] === "string" ? args[1].trim() : "";
  const tagsRaw = typeof args[2] === "string" ? args[2] : "";
  const price = typeof args[3] === "number" && Number.isFinite(args[3]) ? Math.trunc(args[3]) : 0;
  const isMinor = args[4] === true;
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!name) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "パック名を入力してください（1〜40文字）。",
    };
  }
  if (Array.from(name).length > 40) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "パック名は40文字以内で入力してください。",
    };
  }
  if (Array.from(description).length > 500) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "説明は500文字以内で入力してください。",
    };
  }
  if (price < 0) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "価格は0以上の整数で入力してください。",
    };
  }
  if (isMinor && price > 0) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "未成年保護モードでは無料パック（0コイン）のみ作成できます。",
    };
  }

  try {
    const res = await callAuthedUnary(store, StampStudioService.method.createPack, {
      name,
      description,
      tags: parseTagList(tagsRaw),
      price,
      official: false,
    });
    const mapped = res.pack?.summary ? mapPackSummary(res.pack.summary) : emptyPackSummary();
    return {
      ok: true,
      pack: mapped,
      charged: 0,
      message: "下書きパックを作成しました！スタンプを追加して審査に出せます。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Updates a draft/rejected/published pack's listing fields in Creator Studio. */
export async function stampsUpdatePack(
  args: [string, string, string, string, number, string, boolean] | unknown[],
  store: Store,
): Promise<StampPackMutationResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const name = typeof args[1] === "string" ? args[1].trim() : "";
  const description = typeof args[2] === "string" ? args[2].trim() : "";
  const tagsRaw = typeof args[3] === "string" ? args[3] : "";
  const price = typeof args[4] === "number" && Number.isFinite(args[4]) ? Math.trunc(args[4]) : 0;
  const coverStampId = typeof args[5] === "string" ? args[5].trim() : "";
  const isMinor = args[6] === true;
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  if (price < 0) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "価格は0以上で指定してください。",
    };
  }
  if (isMinor && price > 0) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "未成年保護モードでは無料パック（0コイン）のみ設定できます。",
    };
  }

  try {
    const req: MessageInitShape<typeof UpdatePackRequestSchema> = {
      packId,
      price,
      tags: { tags: parseTagList(tagsRaw) },
    };
    if (name) req.name = name;
    if (description) req.description = description;
    if (coverStampId !== "__KEEP__") req.coverStampId = coverStampId;

    const res = await callAuthedUnary(store, StampStudioService.method.updatePack, req);
    const mapped = res.pack?.summary ? mapPackSummary(res.pack.summary) : emptyPackSummary();
    return {
      ok: true,
      pack: mapped,
      charged: 0,
      message: "パック情報を更新しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Adds one uploaded stamp asset (`ASSET_PURPOSE_STAMP`) to a Creator Studio pack. */
export async function stampsAddStamps(
  args: [string, string, string, string, string] | unknown[],
  store: Store,
): Promise<StampPackMutationResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const assetId = typeof args[1] === "string" ? args[1].trim() : "";
  const name = typeof args[2] === "string" ? args[2].trim() : "";
  const emoji = typeof args[3] === "string" ? args[3].trim() : "";
  const keywordsRaw = typeof args[4] === "string" ? args[4] : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  if (!assetId) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "アップロード済みのスタンプ画像アセットIDを入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, StampStudioService.method.addStamps, {
      packId,
      stamps: [
        {
          assetId,
          name,
          emoji,
          keywords: parseKeywordList(keywordsRaw),
        },
      ],
    });
    const mapped = res.pack?.summary ? mapPackSummary(res.pack.summary) : emptyPackSummary();
    return {
      ok: true,
      pack: mapped,
      charged: 0,
      message: "スタンプをパックに追加しました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Removes a stamp from a Creator Studio pack. */
export async function stampsRemoveStamp(
  args: [string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const stampId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "remove_stamp",
      packId: "",
      stampId,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!stampId) {
    return {
      ok: false,
      action: "remove_stamp",
      packId: "",
      stampId: "",
      message: "",
      error: "スタンプIDが指定されていません。",
    };
  }
  try {
    const res = await callAuthedUnary(store, StampStudioService.method.removeStamp, { stampId });
    const packId = res.pack?.summary?.id ?? "";
    return {
      ok: true,
      action: "remove_stamp",
      packId,
      stampId,
      message: "パックからスタンプを削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "remove_stamp",
      packId: "",
      stampId,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Submits a draft/rejected/removed pack for moderation review (or publishes immediately if trusted). */
export async function stampsSubmitPack(
  args: [string] | unknown[],
  store: Store,
): Promise<StampPackMutationResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  try {
    const res = await callAuthedUnary(store, StampStudioService.method.submitPack, { packId });
    const mapped = res.pack?.summary ? mapPackSummary(res.pack.summary) : emptyPackSummary();
    const publishedNow = mapped.status === PackStatus.PUBLISHED;
    return {
      ok: true,
      pack: mapped,
      charged: 0,
      message: publishedNow
        ? "スタンプパックをストアに公開しました！"
        : "審査に提出しました！結果はお知らせで届きます。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Withdraws an in-review pack or unpublishes a live pack back to DRAFT. */
export async function stampsUnpublishPack(
  args: [string] | unknown[],
  store: Store,
): Promise<StampPackMutationResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  try {
    const res = await callAuthedUnary(store, StampStudioService.method.unpublishPack, { packId });
    const mapped = res.pack?.summary ? mapPackSummary(res.pack.summary) : emptyPackSummary();
    return {
      ok: true,
      pack: mapped,
      charged: 0,
      message: "パックを下書きに戻しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      pack: emptyPackSummary(),
      charged: 0,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Deletes a Creator Studio pack (fails if buyers exist). */
export async function stampsDeletePack(
  args: [string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "delete_pack",
      packId,
      stampId: "",
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      action: "delete_pack",
      packId: "",
      stampId: "",
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  try {
    await callAuthedUnary(store, StampStudioService.method.deletePack, { packId });
    packCache.delete(packId);
    return {
      ok: true,
      action: "delete_pack",
      packId,
      stampId: "",
      message: "スタンプパックを削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "delete_pack",
      packId,
      stampId: "",
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Loads creator analytics for a specific pack (`GetPackStats`). */
export async function stampsLoadPackStats(
  args: [string, number] | unknown[],
  store: Store,
): Promise<StampPackStatsResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const days =
    typeof args[1] === "number" && Number.isFinite(args[1]) && args[1] > 0
      ? Math.trunc(args[1])
      : 30;
  syncOwnerCache(store);

  const emptyStats = (error: string): StampPackStatsResult => ({
    ok: false,
    packId,
    installCount: 0,
    sendCount: 0,
    saleCount: 0,
    earnings: 0,
    likeCount: 0,
    topStampNames: [],
    error,
  });

  if (!activeAuthContext(store)) {
    return emptyStats("ログインが必要です。");
  }
  if (!packId) {
    return emptyStats("パックIDが指定されていません。");
  }

  try {
    const res = await callAuthedUnary(store, StampStudioService.method.getPackStats, {
      packId,
      days,
    });
    return {
      ok: true,
      packId,
      installCount: safeInt(res.installCount),
      sendCount: safeInt(res.sendCount),
      saleCount: safeInt(res.saleCount),
      earnings: safeInt(res.earnings),
      likeCount: safeInt(res.likeCount),
      topStampNames: (res.topStamps ?? [])
        .map((ts) => {
          const name = (ts.stamp?.stampRef?.name ?? "").trim() || "スタンプ";
          return `${name} (${safeInt(ts.sends)}回)`;
        })
        .slice(0, 5),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyStats(stampErrorMessage(error));
  }
}

/** Performs a moderator review decision (`approve`, `reject`, `feature`, `unfeature`) via `StampReviewService`. */
export async function stampsReviewPackDecision(
  args: [string, string, string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const decision = typeof args[1] === "string" ? args[1].trim().toLowerCase() : "";
  const reason = typeof args[2] === "string" ? args[2].trim() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: decision,
      packId,
      stampId: "",
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      action: decision,
      packId: "",
      stampId: "",
      message: "",
      error: "パックIDが指定されていません。",
    };
  }

  try {
    if (decision === "approve") {
      await callAuthedUnary(store, StampReviewService.method.approvePack, { packId });
      return {
        ok: true,
        action: decision,
        packId,
        stampId: "",
        message: "パックを承認して公開しました。",
        error: "",
      };
    }
    if (decision === "reject") {
      if (!reason) {
        return {
          ok: false,
          action: decision,
          packId,
          stampId: "",
          message: "",
          error: "却下の理由を入力してください。",
        };
      }
      await callAuthedUnary(store, StampReviewService.method.rejectPack, { packId, reason });
      return {
        ok: true,
        action: decision,
        packId,
        stampId: "",
        message: "パックを却下しました。",
        error: "",
      };
    }
    if (decision === "feature" || decision === "unfeature") {
      const featured = decision === "feature";
      await callAuthedUnary(store, StampReviewService.method.setPackFeatured, {
        packId,
        featured,
      });
      return {
        ok: true,
        action: decision,
        packId,
        stampId: "",
        message: featured ? "おすすめに掲載しました。" : "おすすめから外しました。",
        error: "",
      };
    }
    return {
      ok: false,
      action: decision,
      packId,
      stampId: "",
      message: "",
      error: "不明な審査操作です。",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: decision,
      packId,
      stampId: "",
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Toggles a like reaction on a stamp pack (`SubjectType.STAMP_PACK`). */
export async function stampsTogglePackLike(
  args: [string, boolean] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const currentlyLiked = args[1] === true;
  const action = currentlyLiked ? "unlike" : "like";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return { ok: false, action, packId, stampId: "", message: "", error: "ログインが必要です。" };
  }
  if (!packId) {
    return {
      ok: false,
      action,
      packId: "",
      stampId: "",
      message: "",
      error: "パックIDが指定されていません。",
    };
  }

  try {
    const subject = { type: SubjectType.STAMP_PACK, id: packId };
    const reaction = { kind: ReactionKind.LIKE, emoji: "" };
    if (currentlyLiked) {
      await callAuthedUnary(store, ReactionService.method.removeReaction, { subject, reaction });
      return {
        ok: true,
        action,
        packId,
        stampId: "",
        message: "いいねを取り消しました。",
        error: "",
      };
    }
    await callAuthedUnary(store, ReactionService.method.setReaction, { subject, reaction });
    return {
      ok: true,
      action,
      packId,
      stampId: "",
      message: "パックにいいねしました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, action, packId, stampId: "", message: "", error: stampErrorMessage(error) };
  }
}

/** Posts a rating/review comment on a stamp pack (`CommentService.createComment` on `SubjectType.STAMP_PACK`). */
export async function stampsPostPackReview(
  args: [string, number, string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const rating = typeof args[1] === "number" && Number.isFinite(args[1]) ? Math.trunc(args[1]) : 0;
  const rawText = typeof args[2] === "string" ? args[2].trim() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "review",
      packId,
      stampId: "",
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      action: "review",
      packId: "",
      stampId: "",
      message: "",
      error: "パックIDが指定されていません。",
    };
  }
  if (!rawText) {
    return {
      ok: false,
      action: "review",
      packId,
      stampId: "",
      message: "",
      error: "レビューコメントを入力してください。",
    };
  }

  const stars = rating >= 1 && rating <= 5 ? `${"★".repeat(rating)}${"☆".repeat(5 - rating)} ` : "";
  const text = `${stars}${rawText}`.trim();
  if (Array.from(text).length > 1000) {
    return {
      ok: false,
      action: "review",
      packId,
      stampId: "",
      message: "",
      error: "レビューコメントは1000文字以内で入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, CommentService.method.createComment, {
      subject: { type: SubjectType.STAMP_PACK, id: packId },
      parentId: "",
      text,
      stampId: "",
      imageAssetId: "",
    });
    return {
      ok: true,
      action: "review",
      packId,
      stampId: res.comment?.id ?? "",
      message: "レビューを投稿しました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "review",
      packId,
      stampId: "",
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Deletes the caller's own review comment on a stamp pack. */
export async function stampsDeletePackReview(
  args: [string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const commentId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);
  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "delete_review",
      packId: "",
      stampId: commentId,
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!commentId) {
    return {
      ok: false,
      action: "delete_review",
      packId: "",
      stampId: "",
      message: "",
      error: "コメントIDが指定されていません。",
    };
  }
  try {
    await callAuthedUnary(store, CommentService.method.deleteComment, { commentId });
    return {
      ok: true,
      action: "delete_review",
      packId: "",
      stampId: commentId,
      message: "レビューを削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "delete_review",
      packId: "",
      stampId: commentId,
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

/** Submits a moderation report against a stamp pack (`SubjectType.STAMP_PACK`). */
export async function stampsReportPack(
  args: [string, string, string] | unknown[],
  store: Store,
): Promise<StampActionResult> {
  const packId = typeof args[0] === "string" ? args[0].trim() : "";
  const categoryRaw = typeof args[1] === "string" ? args[1] : "";
  const reasonText = typeof args[2] === "string" ? args[2].trim() : "";
  syncOwnerCache(store);

  if (!activeAuthContext(store)) {
    return {
      ok: false,
      action: "report",
      packId,
      stampId: "",
      message: "",
      error: "ログインが必要です。",
    };
  }
  if (!packId) {
    return {
      ok: false,
      action: "report",
      packId: "",
      stampId: "",
      message: "",
      error: "通報対象のパックIDが指定されていません。",
    };
  }
  const category = parseReportCategory(categoryRaw);
  if (category === ReportCategory.UNSPECIFIED) {
    return {
      ok: false,
      action: "report",
      packId,
      stampId: "",
      message: "",
      error: "通報の理由を選択してください。",
    };
  }
  if (Array.from(reasonText).length > 1000) {
    return {
      ok: false,
      action: "report",
      packId,
      stampId: "",
      message: "",
      error: "通報の詳細は1000文字以内で入力してください。",
    };
  }

  try {
    await callAuthedUnary(store, ReportService.method.createReport, {
      subject: { type: SubjectType.STAMP_PACK, id: packId },
      category,
      text: reasonText,
      forwardToRemote: false,
    });
    reportedPackIds.add(packId);
    return {
      ok: true,
      action: "report",
      packId,
      stampId: "",
      message: "通報を送信しました。運営チームが確認します。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      action: "report",
      packId,
      stampId: "",
      message: "",
      error: stampErrorMessage(error),
    };
  }
}

export const stampsHandlers = {
  stampsLoadStoreHome,
  stampsLoadCollections,
  stampsLoadLibrary,
  stampsLoadPackDetail,
  stampsLoadPackCommunity,
  stampsLoadStudio,
  stampsLoadPackStats,
  stampsInstallPack,
  stampsUninstallPack,
  stampsPurchasePack,
  stampsReorderInstalledPacks,
  stampsToggleFavoriteStamp,
  stampsSaveStamp,
  stampsClearRecents,
  stampsUpdatePersonalStamp,
  stampsDeletePersonalStamp,
  stampsCreatePack,
  stampsUpdatePack,
  stampsAddStamps,
  stampsRemoveStamp,
  stampsSubmitPack,
  stampsUnpublishPack,
  stampsDeletePack,
  stampsReviewPackDecision,
  stampsTogglePackLike,
  stampsPostPackReview,
  stampsDeletePackReview,
  stampsReportPack,
} as const;
