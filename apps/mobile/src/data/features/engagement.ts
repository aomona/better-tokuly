import type { Store } from "../../../app.contract.d.ts";
import { type Author, SubjectType } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  BookmarkService,
  type Comment,
  CommentModerationService,
  CommentService,
  CommentSort,
  CommentStatus,
  type EmojiCount,
  EngagementService,
  HoldReason,
  type Reaction,
  ReactionKind,
  ReactionService,
  type ReactionSummary,
  ReportCategory,
  ReportService,
  ReportStatus,
  ShareTarget,
  type SubjectEngagement,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  errReply,
  formatRelativeDate,
  type ReplyShape,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface EngagementEmojiCountItem {
  emoji: string;
  count: number;
  customName: string;
  customImageUrl: string;
  customStaticUrl: string;
  customAnimated: boolean;
  customSensitive: boolean;
  customAvailable: boolean;
  viewerReacted: boolean;
}

export interface EngagementSummaryResult {
  found: boolean;
  subjectType: number;
  subjectKind: string;
  subjectKindLabel: string;
  subjectId: string;
  likeCount: number;
  dislikeCount: number;
  emojiTotal: number;
  distinctEmoji: number;
  commentCount: number;
  bookmarkCount: number;
  shareCount: number;
  bookmarked: boolean;
  interactionsEnabled: boolean;
  viewerLiked: boolean;
  viewerDisliked: boolean;
  viewerReactionKind: string;
  viewerReactionEmoji: string;
  viewerEmojisCsv: string;
  allowEmoji: boolean;
  allowMultiple: boolean;
  allowCustomEmoji: boolean;
  allowSensitiveEmoji: boolean;
  maxPerPerson: number;
  maxDistinctEmoji: number;
  emojiCounts: EngagementEmojiCountItem[];
  reportedInSession: boolean;
  error: string;
}

export interface EngagementCommentItem {
  id: string;
  parentId: string;
  authorId: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string;
  authorVerified: boolean;
  authorBot: boolean;
  authorDeleted: boolean;
  authorIsChannel: boolean;
  text: string;
  stampId: string;
  stampName: string;
  stampImageUrl: string;
  imageUrl: string;
  hasVideoTimestamp: boolean;
  videoTimestampSeconds: number;
  videoTimestampLabel: string;
  status: string;
  holdReasonLabel: string;
  likeCount: number;
  dislikeCount: number;
  replyCount: number;
  pinned: boolean;
  hearted: boolean;
  edited: boolean;
  createdAtMs: number;
  createdAtLabel: string;
  replyToName: string;
  viewerLiked: boolean;
  viewerDisliked: boolean;
  isAuthor: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canModerate: boolean;
}

export interface EngagementCommentsResult {
  subjectKind: string;
  subjectId: string;
  comments: EngagementCommentItem[];
  totalCount: number;
  commentsEnabled: boolean;
  viewerCanModerate: boolean;
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface EngagementRepliesResult {
  parentId: string;
  replies: EngagementCommentItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface EngagementPostCommentResult {
  ok: boolean;
  commentId: string;
  held: boolean;
  error: string;
}

export interface EngagementDeleteCommentResult {
  ok: boolean;
  removedCount: number;
  error: string;
}

export interface EngagementModerateCommentResult {
  ok: boolean;
  commentId: string;
  actionKind: string;
  status: string;
  pinned: boolean;
  hearted: boolean;
  error: string;
}

export interface EngagementToggleReactionResult {
  ok: boolean;
  likeCount: number;
  dislikeCount: number;
  emojiTotal: number;
  viewerLiked: boolean;
  viewerDisliked: boolean;
  viewerReactionKind: string;
  viewerReactionEmoji: string;
  error: string;
}

export interface EngagementToggleBookmarkResult {
  ok: boolean;
  bookmarked: boolean;
  bookmarkCount: number;
  error: string;
}

export interface EngagementReportResult {
  ok: boolean;
  reportId: string;
  status: string;
  error: string;
}

export interface EngagementShareResult {
  ok: boolean;
  shareCount: number;
  url: string;
  error: string;
}

export interface EngagementRuntimeSnapshot {
  accountId: string;
  knownSubjectKeys: string[];
  cachedSummaryKeys: string[];
  reportedKeys: string[];
}

const runtimeState: {
  accountId: string;
  subjectKindsById: Map<string, SubjectType>;
  lastSummaryByKey: Map<string, EngagementSummaryResult>;
  reportedKeys: Set<string>;
} = {
  accountId: "",
  subjectKindsById: new Map(),
  lastSummaryByKey: new Map(),
  reportedKeys: new Set(),
};

function resetEngagementRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.subjectKindsById.clear();
  runtimeState.lastSummaryByKey.clear();
  runtimeState.reportedKeys.clear();
}

function syncRuntimeAccount(store: Store): void {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetEngagementRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
}

registerForget("engagement", () => {
  resetEngagementRuntimeState();
});

export function getEngagementRuntimeSnapshotForTests(): EngagementRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    knownSubjectKeys: [...runtimeState.subjectKindsById.entries()].map(
      ([id, type]) => `${type}:${id}`,
    ),
    cachedSummaryKeys: [...runtimeState.lastSummaryByKey.keys()],
    reportedKeys: [...runtimeState.reportedKeys],
  };
}

const ENGAGEMENT_ERROR_MESSAGES_JA: Record<string, string> = {
  SUBJECT_NOT_FOUND: "対象のコンテンツが見つかりませんでした。",
  UNSUPPORTED_SUBJECT: "このコンテンツ種別には対応していません。",
  SIGN_IN_REQUIRED: "ログインが必要です。",
  INTERACTIONS_DISABLED: "このコンテンツでは現在リアクションできません。",
  REACTION_INVALID: "リアクションの種類を選んでください。",
  EMOJI_INVALID: "有効な絵文字またはカスタム絵文字を指定してください。",
  EMOJI_NOT_ALLOWED: "コメントには絵文字リアクションを使えません。",
  EMOJI_UNAVAILABLE: "このカスタム絵文字は現在使えません。",
  CUSTOM_EMOJI_NOT_ALLOWED: "このコンテンツではカスタム絵文字が許可されていません。",
  SENSITIVE_EMOJI_NOT_ALLOWED: "このコンテンツではセンシティブな絵文字は使えません。",
  REACTION_EMOJI_LIMIT: "このコンテンツに追加できる絵文字の上限に達しています。",
  REACTION_LIMIT: "このコンテンツにつけられるリアクションの上限に達しています。",
  COMMENT_NOT_FOUND: "コメントが見つかりませんでした。",
  COMMENT_NOT_PUBLISHED: "公開前のコメントにはこの操作を行えません。",
  COMMENTS_DISABLED: "このコンテンツではコメントがオフになっています。",
  COMMENT_EMPTY: "コメントを入力してください。",
  COMMENT_TOO_LONG: "コメントは1000文字以内で入力してください。",
  TOO_MANY_MENTIONS: "メンションは10人以内で指定してください。",
  DUPLICATE_COMMENT: "同じ内容のコメントが直前に送信されています。",
  NOT_COMMENT_AUTHOR: "自分のコメントのみ編集できます。",
  COMMENT_DELETE_FORBIDDEN: "このコメントを削除する権限がありません。",
  NOT_SUBJECT_OWNER: "この操作はコンテンツの投稿者のみ行えます。",
  COMMENT_NOT_PINNABLE: "このコメントはピン留めできません。",
  COLLECTION_NOT_FOUND: "ブックマークコレクションが見つかりませんでした。",
  BOOKMARK_LIMIT: "保存件数の上限に達しています。",
  REPORT_CATEGORY_INVALID: "通報の理由を選択してください。",
  REPORT_TEXT_TOO_LONG: "通報の詳細は1000文字以内で入力してください。",
  CANNOT_REPORT_OWN: "自分自身の投稿やコメントは通報できません。",
  ALREADY_REPORTED: "すでに通報済みです。運営チームの確認をお待ちください。",
  SHARE_TARGET_INVALID: "共有方法が正しくありません。",
  INVALID_CURSOR: "ページの読み込み位置が無効です。更新してください。",
  CANNOT_BLOCK_SELF: "自分自身をブロックすることはできません。",
  BLOCK_NOT_FOUND: "ブロック情報が見つかりませんでした。",
};

function engagementReadError(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = ENGAGEMENT_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function engagementActionError(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = ENGAGEMENT_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return { ok: false, error: mapped };
  }
  return errReply(error);
}

const SUBJECT_KIND_ENTRIES: ReadonlyArray<{
  type: SubjectType;
  kind: string;
  label: string;
  aliases: ReadonlyArray<string>;
}> = [
  { type: SubjectType.USER, kind: "user", label: "ユーザー", aliases: ["users", "u"] },
  { type: SubjectType.CHANNEL, kind: "channel", label: "チャンネル", aliases: ["channels", "c"] },
  { type: SubjectType.NOTE, kind: "note", label: "ノート", aliases: ["notes"] },
  { type: SubjectType.STORY, kind: "story", label: "ストーリー", aliases: ["stories"] },
  { type: SubjectType.VIDEO, kind: "video", label: "動画", aliases: ["videos", "watch"] },
  { type: SubjectType.SHORT, kind: "short", label: "ショート", aliases: ["shorts"] },
  {
    type: SubjectType.LIVE_STREAM,
    kind: "live_stream",
    label: "ライブ",
    aliases: ["live", "livestream"],
  },
  { type: SubjectType.CLIP, kind: "clip", label: "クリップ", aliases: ["clips"] },
  { type: SubjectType.PLAYLIST, kind: "playlist", label: "プレイリスト", aliases: ["playlists"] },
  { type: SubjectType.COMMENT, kind: "comment", label: "コメント", aliases: ["comments"] },
  {
    type: SubjectType.CHAT_MESSAGE,
    kind: "chat_message",
    label: "チャットメッセージ",
    aliases: ["message"],
  },
  {
    type: SubjectType.LIVE_CHAT_MESSAGE,
    kind: "live_chat_message",
    label: "ライブコメント",
    aliases: [],
  },
  {
    type: SubjectType.STAMP_PACK,
    kind: "stamp_pack",
    label: "スタンプパック",
    aliases: ["stamppack"],
  },
  { type: SubjectType.STAMP, kind: "stamp", label: "スタンプ", aliases: ["stamps"] },
  { type: SubjectType.PLACE, kind: "place", label: "スポット", aliases: ["places"] },
  {
    type: SubjectType.NEWS_ARTICLE,
    kind: "news_article",
    label: "ニュース",
    aliases: ["news", "article"],
  },
  {
    type: SubjectType.CUSTOM_EMOJI,
    kind: "custom_emoji",
    label: "カスタム絵文字",
    aliases: ["emoji"],
  },
  { type: SubjectType.QUESTION, kind: "question", label: "質問", aliases: ["ask"] },
  { type: SubjectType.PLAN, kind: "plan", label: "プラン", aliases: ["plans"] },
  { type: SubjectType.SPACE, kind: "space", label: "スペース", aliases: ["spaces"] },
  { type: SubjectType.COMMUNITY, kind: "community", label: "コミュニティ", aliases: [] },
  {
    type: SubjectType.COMMUNITY_THREAD,
    kind: "community_thread",
    label: "スレッド",
    aliases: ["thread"],
  },
  {
    type: SubjectType.COMMUNITY_REPLY,
    kind: "community_reply",
    label: "スレッド返信",
    aliases: ["reply"],
  },
  {
    type: SubjectType.COMMUNITY_EVENT,
    kind: "community_event",
    label: "イベント",
    aliases: ["event"],
  },
  { type: SubjectType.STUDY_ROOM, kind: "study_room", label: "自習室", aliases: [] },
  { type: SubjectType.APP, kind: "app", label: "ミニアプリ", aliases: ["miniapp"] },
  { type: SubjectType.MOMENT, kind: "moment", label: "モーメント", aliases: ["moments"] },
  {
    type: SubjectType.MOMENT_REACTION,
    kind: "moment_reaction",
    label: "モーメントリアクション",
    aliases: [],
  },
  {
    type: SubjectType.REMOTE_ACCOUNT,
    kind: "remote_account",
    label: "リモートアカウント",
    aliases: [],
  },
];

const KIND_TO_SUBJECT_TYPE = new Map<string, SubjectType>();
const SUBJECT_TYPE_TO_ENTRY = new Map<SubjectType, { kind: string; label: string }>();

for (const entry of SUBJECT_KIND_ENTRIES) {
  SUBJECT_TYPE_TO_ENTRY.set(entry.type, { kind: entry.kind, label: entry.label });
  KIND_TO_SUBJECT_TYPE.set(String(entry.type), entry.type);
  KIND_TO_SUBJECT_TYPE.set(entry.kind, entry.type);
  for (const alias of entry.aliases) {
    KIND_TO_SUBJECT_TYPE.set(alias, entry.type);
  }
}

export function parseSubjectType(rawKind: string): SubjectType {
  const normalized = rawKind
    .trim()
    .toLowerCase()
    .replace(/^subject_type_/, "")
    .replace(/-/g, "_");
  if (!normalized) return SubjectType.UNSPECIFIED;
  return KIND_TO_SUBJECT_TYPE.get(normalized) ?? SubjectType.UNSPECIFIED;
}

function subjectTypeMeta(type: SubjectType): { kind: string; label: string } {
  return SUBJECT_TYPE_TO_ENTRY.get(type) ?? { kind: "note", label: "コンテンツ" };
}

interface ResolvedSubject {
  type: SubjectType;
  id: string;
  kind: string;
  label: string;
  cacheKey: string;
}

function resolveSubject(
  rawKind: string,
  rawItemId: string,
  allowDefaultToNote = true,
): ResolvedSubject | null {
  const cleanKind = rawKind.trim();
  const cleanId = rawItemId.trim();
  if (!cleanId) return null;

  if (cleanKind) {
    const parsed = parseSubjectType(cleanKind);
    if (parsed === SubjectType.UNSPECIFIED) return null;
    runtimeState.subjectKindsById.set(cleanId, parsed);
    const meta = subjectTypeMeta(parsed);
    return {
      type: parsed,
      id: cleanId,
      kind: meta.kind,
      label: meta.label,
      cacheKey: `${parsed}:${cleanId}`,
    };
  }

  const colonIdx = cleanId.indexOf(":");
  if (colonIdx > 0) {
    const prefix = cleanId.slice(0, colonIdx);
    const suffix = cleanId.slice(colonIdx + 1).trim();
    const parsedPrefix = parseSubjectType(prefix);
    if (parsedPrefix !== SubjectType.UNSPECIFIED && suffix) {
      runtimeState.subjectKindsById.set(suffix, parsedPrefix);
      const meta = subjectTypeMeta(parsedPrefix);
      return {
        type: parsedPrefix,
        id: suffix,
        kind: meta.kind,
        label: meta.label,
        cacheKey: `${parsedPrefix}:${suffix}`,
      };
    }
  }

  const remembered = runtimeState.subjectKindsById.get(cleanId);
  if (remembered) {
    const meta = subjectTypeMeta(remembered);
    return {
      type: remembered,
      id: cleanId,
      kind: meta.kind,
      label: meta.label,
      cacheKey: `${remembered}:${cleanId}`,
    };
  }

  if (!allowDefaultToNote) return null;
  const fallback = SubjectType.NOTE;
  const meta = subjectTypeMeta(fallback);
  return {
    type: fallback,
    id: cleanId,
    kind: meta.kind,
    label: meta.label,
    cacheKey: `${fallback}:${cleanId}`,
  };
}

function emptySummary(kind = "", itemId = "", error = ""): EngagementSummaryResult {
  const parsed = parseSubjectType(kind);
  const meta =
    parsed !== SubjectType.UNSPECIFIED
      ? subjectTypeMeta(parsed)
      : { kind: kind.trim() || "note", label: "コンテンツ" };
  return {
    found: false,
    subjectType: parsed,
    subjectKind: meta.kind,
    subjectKindLabel: meta.label,
    subjectId: itemId.trim(),
    likeCount: 0,
    dislikeCount: 0,
    emojiTotal: 0,
    distinctEmoji: 0,
    commentCount: 0,
    bookmarkCount: 0,
    shareCount: 0,
    bookmarked: false,
    interactionsEnabled: false,
    viewerLiked: false,
    viewerDisliked: false,
    viewerReactionKind: "",
    viewerReactionEmoji: "",
    viewerEmojisCsv: "",
    allowEmoji: true,
    allowMultiple: false,
    allowCustomEmoji: true,
    allowSensitiveEmoji: false,
    maxPerPerson: 1,
    maxDistinctEmoji: 50,
    emojiCounts: [],
    reportedInSession: false,
    error,
  };
}

function emptyComments(kind = "", itemId = "", error = ""): EngagementCommentsResult {
  return {
    subjectKind: kind.trim(),
    subjectId: itemId.trim(),
    comments: [],
    totalCount: 0,
    commentsEnabled: false,
    viewerCanModerate: false,
    nextCursor: "",
    hasMore: false,
    error,
  };
}

function reactionKindToString(kind: ReactionKind): string {
  switch (kind) {
    case ReactionKind.LIKE:
      return "like";
    case ReactionKind.DISLIKE:
      return "dislike";
    case ReactionKind.EMOJI:
      return "emoji";
    default:
      return "";
  }
}

function mapEmojiCount(entry: EmojiCount, viewerEmojiSet: Set<string>): EngagementEmojiCountItem {
  const emoji = entry.emoji ?? "";
  const custom = entry.custom;
  return {
    emoji,
    count: safeInt(entry.count),
    customName: custom?.name ?? "",
    customImageUrl: custom?.image?.url ?? "",
    customStaticUrl: custom?.staticUrl ?? "",
    customAnimated: Boolean(custom?.animated),
    customSensitive: Boolean(custom?.sensitive),
    customAvailable: custom ? Boolean(custom.available) : true,
    viewerReacted: viewerEmojiSet.has(emoji),
  };
}

interface MappedReactionParts {
  likeCount: number;
  dislikeCount: number;
  emojiTotal: number;
  distinctEmoji: number;
  viewerLiked: boolean;
  viewerDisliked: boolean;
  viewerReactionKind: string;
  viewerReactionEmoji: string;
  viewerEmojisCsv: string;
  allowEmoji: boolean;
  allowMultiple: boolean;
  allowCustomEmoji: boolean;
  allowSensitiveEmoji: boolean;
  maxPerPerson: number;
  maxDistinctEmoji: number;
  emojiCounts: EngagementEmojiCountItem[];
}

function mapReactionSummary(summary: ReactionSummary | undefined): MappedReactionParts {
  const held: Reaction[] = (summary?.viewerReactions ?? []).filter(
    (r) => r.kind !== ReactionKind.UNSPECIFIED,
  );
  if (
    held.length === 0 &&
    summary?.viewerReaction &&
    summary.viewerReaction.kind !== ReactionKind.UNSPECIFIED
  ) {
    held.push(summary.viewerReaction);
  }

  const viewerLiked = held.some((r) => r.kind === ReactionKind.LIKE);
  const viewerDisliked = held.some((r) => r.kind === ReactionKind.DISLIKE);
  const viewerEmojis = held
    .filter((r) => r.kind === ReactionKind.EMOJI && (r.emoji ?? "") !== "")
    .map((r) => r.emoji);
  const viewerEmojiSet = new Set(viewerEmojis);

  const representative =
    held.find((r) => r.kind !== ReactionKind.EMOJI) ??
    (held.length > 0 ? held[held.length - 1] : undefined);
  const viewerReactionKind = representative ? reactionKindToString(representative.kind) : "";
  const viewerReactionEmoji =
    representative?.kind === ReactionKind.EMOJI ? (representative.emoji ?? "") : "";

  const rules = summary?.rules;
  return {
    likeCount: safeInt(summary?.likeCount),
    dislikeCount: safeInt(summary?.dislikeCount),
    emojiTotal: safeInt(summary?.emojiTotal),
    distinctEmoji: safeInt(summary?.distinctEmoji),
    viewerLiked,
    viewerDisliked,
    viewerReactionKind,
    viewerReactionEmoji,
    viewerEmojisCsv: viewerEmojis.join(","),
    allowEmoji: rules ? Boolean(rules.emoji) : true,
    allowMultiple: rules ? Boolean(rules.multiple) : false,
    allowCustomEmoji: rules ? Boolean(rules.customEmoji) : true,
    allowSensitiveEmoji: rules ? Boolean(rules.sensitiveEmoji) : false,
    maxPerPerson: rules ? safeInt(rules.maxPerPerson) : 1,
    maxDistinctEmoji: rules ? safeInt(rules.maxDistinctEmoji) : 50,
    emojiCounts: (summary?.emojiCounts ?? []).map((e) => mapEmojiCount(e, viewerEmojiSet)),
  };
}

function mapSubjectEngagement(
  eng: SubjectEngagement,
  resolved: ResolvedSubject,
): EngagementSummaryResult {
  const subjectType = eng.subject?.type ? eng.subject.type : resolved.type;
  const subjectId = eng.subject?.id || resolved.id;
  const meta = subjectTypeMeta(subjectType);
  const reactionParts = mapReactionSummary(eng.reactions);
  const cacheKey = `${subjectType}:${subjectId}`;
  return {
    found: true,
    subjectType,
    subjectKind: meta.kind,
    subjectKindLabel: meta.label,
    subjectId,
    ...reactionParts,
    commentCount: safeInt(eng.commentCount),
    bookmarkCount: safeInt(eng.bookmarkCount),
    shareCount: safeInt(eng.shareCount),
    bookmarked: Boolean(eng.bookmarked),
    interactionsEnabled: Boolean(eng.interactionsEnabled),
    reportedInSession:
      runtimeState.reportedKeys.has(cacheKey) || runtimeState.reportedKeys.has(resolved.cacheKey),
    error: "",
  };
}

function commentStatusToString(status: CommentStatus): string {
  switch (status) {
    case CommentStatus.PUBLISHED:
      return "published";
    case CommentStatus.HELD:
      return "held";
    case CommentStatus.HIDDEN:
      return "hidden";
    default:
      return "unspecified";
  }
}

function holdReasonLabelJa(reason: HoldReason): string {
  switch (reason) {
    case HoldReason.REVIEW_ALL:
      return "投稿者による承認待ち";
    case HoldReason.BLOCKED_WORD:
      return "NGワードが含まれているため保留中";
    case HoldReason.LINK:
      return "リンクを含むため保留中";
    case HoldReason.HIDDEN_BY_OWNER:
      return "投稿者により非表示";
    case HoldReason.BLOCKED_COMMENTER:
      return "ブロックされた投稿者";
    default:
      return "";
  }
}

function formatAuthorFields(author?: Author): {
  authorId: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl: string;
  authorVerified: boolean;
  authorBot: boolean;
  authorDeleted: boolean;
  authorIsChannel: boolean;
} {
  if (author?.channel) {
    const ch = author.channel;
    const handle = ch.handle ?? "";
    const name = (ch.name ?? "") || (handle ? `@${handle}` : "チャンネル");
    return {
      authorId: ch.id ?? "",
      authorHandle: handle,
      authorName: name,
      authorAvatarUrl: ch.icon?.url ?? "",
      authorVerified: Boolean(ch.verified),
      authorBot: false,
      authorDeleted: false,
      authorIsChannel: true,
    };
  }
  if (author?.user) {
    const u = author.user;
    const deleted = Boolean(u.deleted);
    const handle = u.handle ?? "";
    const name = deleted
      ? "削除済みユーザー"
      : (u.displayName ?? "") || (handle ? `@${handle}` : "不明なユーザー");
    return {
      authorId: u.id ?? "",
      authorHandle: handle,
      authorName: name,
      authorAvatarUrl: u.avatar?.url ?? "",
      authorVerified: Boolean(u.verified),
      authorBot: Boolean(u.bot),
      authorDeleted: deleted,
      authorIsChannel: false,
    };
  }
  return {
    authorId: "",
    authorHandle: "",
    authorName: "不明なユーザー",
    authorAvatarUrl: "",
    authorVerified: false,
    authorBot: false,
    authorDeleted: false,
    authorIsChannel: false,
  };
}

function formatVideoTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = mins < 10 ? `0${mins}` : String(mins);
  const ss = secs < 10 ? `0${secs}` : String(secs);
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

function mapCommentItem(comment: Comment): EngagementCommentItem {
  const authorFields = formatAuthorFields(comment.author);
  const replyToFields = comment.replyTo ? formatAuthorFields(comment.replyTo) : null;
  const hasVideoTimestamp =
    typeof comment.timestampSeconds === "number" && Number.isFinite(comment.timestampSeconds);
  const videoTimestampSeconds = hasVideoTimestamp ? safeInt(comment.timestampSeconds) : 0;
  const createdAtMs = timestampToEpochMs(comment.createdAt);
  const viewer = comment.viewer;
  const viewerReactionKind = viewer?.reaction?.kind ?? ReactionKind.UNSPECIFIED;

  return {
    id: comment.id ?? "",
    parentId: comment.parentId ?? "",
    ...authorFields,
    text: comment.text ?? "",
    stampId: comment.stamp?.id ?? "",
    stampName: comment.stamp?.name ?? "",
    stampImageUrl: comment.stamp?.imageUrl ?? "",
    imageUrl: comment.image?.url ?? "",
    hasVideoTimestamp,
    videoTimestampSeconds,
    videoTimestampLabel: hasVideoTimestamp ? formatVideoTimestamp(videoTimestampSeconds) : "",
    status: commentStatusToString(comment.status),
    holdReasonLabel: holdReasonLabelJa(comment.holdReason),
    likeCount: safeInt(comment.likeCount),
    dislikeCount: safeInt(comment.dislikeCount),
    replyCount: safeInt(comment.replyCount),
    pinned: Boolean(comment.pinned),
    hearted: Boolean(comment.hearted),
    edited: Boolean(comment.edited),
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    replyToName: replyToFields ? replyToFields.authorName : "",
    viewerLiked: viewerReactionKind === ReactionKind.LIKE,
    viewerDisliked: viewerReactionKind === ReactionKind.DISLIKE,
    isAuthor: Boolean(viewer?.isAuthor),
    canEdit: Boolean(viewer?.canEdit),
    canDelete: Boolean(viewer?.canDelete),
    canModerate: Boolean(viewer?.canModerate),
  };
}

function cleanCommentText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[^\P{Cc}\n]/gu, "")
    .trim();
}

function parseReactionKind(rawKind: string, emoji: string): ReactionKind {
  const clean = rawKind.trim().toLowerCase();
  switch (clean) {
    case "like":
    case "1":
      return ReactionKind.LIKE;
    case "dislike":
    case "2":
      return ReactionKind.DISLIKE;
    case "emoji":
    case "3":
      return ReactionKind.EMOJI;
    case "":
      return emoji ? ReactionKind.EMOJI : ReactionKind.UNSPECIFIED;
    default:
      return ReactionKind.UNSPECIFIED;
  }
}

function parseReportCategory(rawCategory: string): ReportCategory {
  const clean = rawCategory
    .trim()
    .toLowerCase()
    .replace(/^report_category_/, "")
    .replace(/-/g, "_");
  switch (clean) {
    case "spam":
    case "1":
      return ReportCategory.SPAM;
    case "harassment":
    case "2":
      return ReportCategory.HARASSMENT;
    case "hate":
    case "3":
      return ReportCategory.HATE;
    case "sexual":
    case "4":
      return ReportCategory.SEXUAL;
    case "violence":
    case "5":
      return ReportCategory.VIOLENCE;
    case "self_harm":
    case "selfharm":
    case "6":
      return ReportCategory.SELF_HARM;
    case "illegal":
    case "7":
      return ReportCategory.ILLEGAL;
    case "impersonation":
    case "8":
      return ReportCategory.IMPERSONATION;
    case "copyright":
    case "9":
      return ReportCategory.COPYRIGHT;
    case "other":
    case "10":
      return ReportCategory.OTHER;
    default:
      return ReportCategory.UNSPECIFIED;
  }
}

function reportStatusToString(status: ReportStatus): string {
  switch (status) {
    case ReportStatus.SUBMITTED:
      return "submitted";
    case ReportStatus.ACTION_TAKEN:
      return "action_taken";
    case ReportStatus.NO_ACTION:
      return "no_action";
    case ReportStatus.SUPERSEDED:
      return "superseded";
    default:
      return "unspecified";
  }
}

function parseShareTarget(rawTarget: string): ShareTarget {
  switch (rawTarget.trim().toLowerCase()) {
    case "chat":
      return ShareTarget.CHAT;
    case "external":
      return ShareTarget.EXTERNAL;
    default:
      return ShareTarget.LINK_COPY;
  }
}

/** Loads unified engagement counts and viewer reaction/bookmark state for a subject. */
export async function engagementLoadSummary(
  args: [string, string, number] | [string, string, number?],
  store: Store,
): Promise<EngagementSummaryResult> {
  const kind = args[0] ?? "";
  const itemId = args[1] ?? "";
  if (!itemId.trim()) {
    return emptySummary(kind, "", "対象のIDが指定されていません。");
  }
  const resolved = resolveSubject(kind, itemId, true);
  if (!resolved) {
    return emptySummary(kind, itemId, "このコンテンツ種別には対応していません。");
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, EngagementService.method.getEngagement, {
      subject: { type: resolved.type, id: resolved.id },
    });
    if (!res.engagement) {
      return emptySummary(
        resolved.kind,
        resolved.id,
        "エンゲージメント情報が見つかりませんでした。",
      );
    }
    const mapped = mapSubjectEngagement(res.engagement, resolved);
    runtimeState.subjectKindsById.set(mapped.subjectId, mapped.subjectType as SubjectType);
    runtimeState.lastSummaryByKey.set(resolved.cacheKey, mapped);
    runtimeState.lastSummaryByKey.set(`${mapped.subjectType}:${mapped.subjectId}`, mapped);
    return mapped;
  } catch (error) {
    return emptySummary(resolved.kind, resolved.id, engagementReadError(error));
  }
}

/** Loads top-level comments for a subject sorted by popularity or recency. */
export async function engagementLoadComments(
  args: [string, string, string, string, number] | [string, string, string?, string?, number?],
  store: Store,
): Promise<EngagementCommentsResult> {
  const kind = args[0] ?? "";
  const itemId = args[1] ?? "";
  const sortMode = (args[2] ?? "top").trim().toLowerCase();
  const cursor = (args[3] ?? "").trim();

  if (!itemId.trim()) {
    return emptyComments(kind, "", "対象のIDが指定されていません。");
  }
  const resolved = resolveSubject(kind, itemId, true);
  if (!resolved) {
    return emptyComments(kind, itemId, "このコンテンツ種別には対応していません。");
  }

  try {
    syncRuntimeAccount(store);
    const sort = sortMode === "newest" ? CommentSort.NEWEST : CommentSort.TOP;
    const res = await callAuthedUnary(store, CommentService.method.listComments, {
      subject: { type: resolved.type, id: resolved.id },
      sort,
      page: { limit: 30, cursor },
    });
    const comments = (res.comments ?? []).map(mapCommentItem);
    return {
      subjectKind: resolved.kind,
      subjectId: resolved.id,
      comments,
      totalCount: safeInt(res.totalCount),
      commentsEnabled: Boolean(res.commentsEnabled),
      viewerCanModerate: Boolean(res.viewerCanModerate),
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      error: "",
    };
  } catch (error) {
    return emptyComments(resolved.kind, resolved.id, engagementReadError(error));
  }
}

/** Loads replies for a top-level comment. */
export async function engagementLoadReplies(
  args: [string, string, number] | [string, string?, number?],
  store: Store,
): Promise<EngagementRepliesResult> {
  const commentId = (args[0] ?? "").trim();
  const cursor = (args[1] ?? "").trim();
  if (!commentId) {
    return {
      parentId: "",
      replies: [],
      nextCursor: "",
      hasMore: false,
      error: "コメントIDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, CommentService.method.listReplies, {
      commentId,
      page: { limit: 20, cursor },
    });
    return {
      parentId: commentId,
      replies: (res.replies ?? []).map(mapCommentItem),
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      error: "",
    };
  } catch (error) {
    return {
      parentId: commentId,
      replies: [],
      nextCursor: "",
      hasMore: false,
      error: engagementReadError(error),
    };
  }
}

/** Posts a new top-level comment or reply onto a subject. */
export async function engagementPostComment(
  args: [string, string, string, string, string?] | [string, string, string, string],
  store: Store,
): Promise<EngagementPostCommentResult> {
  const kind = args[0] ?? "";
  const itemId = args[1] ?? "";
  const parentId = (args[2] ?? "").trim();
  const rawText = args[3] ?? "";
  const channelId = (args[4] ?? "").trim();

  const cleaned = cleanCommentText(rawText);
  if (!cleaned) {
    return { ok: false, commentId: "", held: false, error: "コメントを入力してください。" };
  }
  if (Array.from(cleaned).length > 1000) {
    return {
      ok: false,
      commentId: "",
      held: false,
      error: "コメントは1000文字以内で入力してください。",
    };
  }

  const resolved = resolveSubject(kind, itemId, true);
  if (!resolved && !parentId) {
    return {
      ok: false,
      commentId: "",
      held: false,
      error: itemId.trim()
        ? "このコンテンツ種別には対応していません。"
        : "対象のIDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, CommentService.method.createComment, {
      subject: resolved ? { type: resolved.type, id: resolved.id } : undefined,
      parentId,
      text: cleaned,
      stampId: "",
      imageAssetId: "",
      channelId,
    });
    return {
      ok: true,
      commentId: res.comment?.id ?? "",
      held: res.comment?.status === CommentStatus.HELD,
      error: "",
    };
  } catch (error) {
    const reply = engagementActionError(error);
    return { ok: false, commentId: "", held: false, error: reply.error };
  }
}

/** Deletes a comment authored by the caller or on the caller's subject. */
export async function engagementDeleteComment(
  args: [string],
  store: Store,
): Promise<EngagementDeleteCommentResult> {
  const commentId = (args[0] ?? "").trim();
  if (!commentId) {
    return { ok: false, removedCount: 0, error: "コメントIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, CommentService.method.deleteComment, { commentId });
    return {
      ok: true,
      removedCount: safeInt(res.removedCount),
      error: "",
    };
  } catch (error) {
    const reply = engagementActionError(error);
    return { ok: false, removedCount: 0, error: reply.error };
  }
}

/** Executes owner moderation or creator-highlight actions on a comment. */
export async function engagementModerateComment(
  args: [string, string],
  store: Store,
): Promise<EngagementModerateCommentResult> {
  const actionKind = (args[0] ?? "").trim().toLowerCase();
  const commentId = (args[1] ?? "").trim();
  if (!commentId) {
    return {
      ok: false,
      commentId: "",
      actionKind,
      status: "",
      pinned: false,
      hearted: false,
      error: "コメントIDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    let updated: Comment | undefined;
    switch (actionKind) {
      case "pin": {
        const res = await callAuthedUnary(store, CommentService.method.pinComment, { commentId });
        updated = res.comment;
        break;
      }
      case "unpin": {
        const res = await callAuthedUnary(store, CommentService.method.unpinComment, { commentId });
        updated = res.comment;
        break;
      }
      case "heart": {
        const res = await callAuthedUnary(store, CommentService.method.setCommentHeart, {
          commentId,
          hearted: true,
        });
        updated = res.comment;
        break;
      }
      case "unheart": {
        const res = await callAuthedUnary(store, CommentService.method.setCommentHeart, {
          commentId,
          hearted: false,
        });
        updated = res.comment;
        break;
      }
      case "approve": {
        const res = await callAuthedUnary(store, CommentModerationService.method.approveComment, {
          commentId,
        });
        updated = res.comment;
        break;
      }
      case "hide": {
        const res = await callAuthedUnary(store, CommentModerationService.method.hideComment, {
          commentId,
        });
        updated = res.comment;
        break;
      }
      case "block": {
        await callAuthedUnary(store, CommentModerationService.method.blockCommenter, {
          target: { case: "commentId", value: commentId },
        });
        return {
          ok: true,
          commentId,
          actionKind,
          status: "hidden",
          pinned: false,
          hearted: false,
          error: "",
        };
      }
      default:
        return {
          ok: false,
          commentId,
          actionKind,
          status: "",
          pinned: false,
          hearted: false,
          error: "不明な管理操作です。",
        };
    }

    return {
      ok: true,
      commentId: updated?.id ?? commentId,
      actionKind,
      status: updated ? commentStatusToString(updated.status) : "",
      pinned: Boolean(updated?.pinned),
      hearted: Boolean(updated?.hearted),
      error: "",
    };
  } catch (error) {
    const reply = engagementActionError(error);
    return {
      ok: false,
      commentId,
      actionKind,
      status: "",
      pinned: false,
      hearted: false,
      error: reply.error,
    };
  }
}

/** Toggles a like, dislike, or emoji reaction on any subject (including comments). */
export async function engagementToggleReaction(
  args: [string, string, string, string, boolean] | [string, string, string, string?, boolean?],
  store: Store,
): Promise<EngagementToggleReactionResult> {
  const targetKind = args[0] ?? "";
  const targetId = args[1] ?? "";
  const rawReactionKind = args[2] ?? "";
  const emoji = (args[3] ?? "").trim();

  const emptyResult = (error: string): EngagementToggleReactionResult => ({
    ok: false,
    likeCount: 0,
    dislikeCount: 0,
    emojiTotal: 0,
    viewerLiked: false,
    viewerDisliked: false,
    viewerReactionKind: "",
    viewerReactionEmoji: "",
    error,
  });

  const resolved = resolveSubject(targetKind, targetId, true);
  if (!resolved) {
    return emptyResult(
      targetId.trim()
        ? "このコンテンツ種別には対応していません。"
        : "対象のIDが指定されていません。",
    );
  }

  const reactionKind = parseReactionKind(rawReactionKind, emoji);
  if (reactionKind === ReactionKind.UNSPECIFIED) {
    return emptyResult("リアクションの種類を選んでください。");
  }
  if (reactionKind === ReactionKind.EMOJI && !emoji) {
    return emptyResult("リアクション用の絵文字を指定してください。");
  }

  const cached = runtimeState.lastSummaryByKey.get(resolved.cacheKey);
  let shouldRemove = false;
  if (typeof args[4] === "boolean") {
    shouldRemove = args[4];
  } else if (cached) {
    if (reactionKind === ReactionKind.LIKE) shouldRemove = cached.viewerLiked;
    else if (reactionKind === ReactionKind.DISLIKE) shouldRemove = cached.viewerDisliked;
    else {
      shouldRemove = cached.emojiCounts.some((e) => e.emoji === emoji && e.viewerReacted);
    }
  }

  try {
    syncRuntimeAccount(store);
    const reactionPayload = {
      kind: reactionKind,
      emoji: reactionKind === ReactionKind.EMOJI ? emoji : "",
    };
    const res = shouldRemove
      ? await callAuthedUnary(store, ReactionService.method.removeReaction, {
          subject: { type: resolved.type, id: resolved.id },
          reaction: reactionPayload,
        })
      : await callAuthedUnary(store, ReactionService.method.setReaction, {
          subject: { type: resolved.type, id: resolved.id },
          reaction: reactionPayload,
        });

    const mapped = mapReactionSummary(res.reactions);
    if (cached) {
      runtimeState.lastSummaryByKey.set(resolved.cacheKey, {
        ...cached,
        ...mapped,
      });
    }

    return {
      ok: true,
      likeCount: mapped.likeCount,
      dislikeCount: mapped.dislikeCount,
      emojiTotal: mapped.emojiTotal,
      viewerLiked: mapped.viewerLiked,
      viewerDisliked: mapped.viewerDisliked,
      viewerReactionKind: mapped.viewerReactionKind,
      viewerReactionEmoji: mapped.viewerReactionEmoji,
      error: "",
    };
  } catch (error) {
    const reply = engagementActionError(error);
    return emptyResult(reply.error);
  }
}

/** Toggles bookmark state on a subject in the default or named collection. */
export async function engagementToggleBookmark(
  args: [string, string, boolean, string?] | [string, string, boolean?, string?],
  store: Store,
): Promise<EngagementToggleBookmarkResult> {
  const kind = args[0] ?? "";
  const itemId = args[1] ?? "";
  const collectionId = (args[3] ?? "").trim();

  const resolved = resolveSubject(kind, itemId, true);
  if (!resolved) {
    return {
      ok: false,
      bookmarked: false,
      bookmarkCount: 0,
      error: itemId.trim()
        ? "このコンテンツ種別には対応していません。"
        : "対象のIDが指定されていません。",
    };
  }

  const cached = runtimeState.lastSummaryByKey.get(resolved.cacheKey);
  const currentlyBookmarked =
    typeof args[2] === "boolean" ? args[2] : (cached?.bookmarked ?? false);

  try {
    syncRuntimeAccount(store);
    if (currentlyBookmarked) {
      const res = await callAuthedUnary(store, BookmarkService.method.removeBookmark, {
        subject: { type: resolved.type, id: resolved.id },
        collectionId,
      });
      const bookmarked = Boolean(res.bookmarked);
      const bookmarkCount = safeInt(res.bookmarkCount);
      if (cached) {
        runtimeState.lastSummaryByKey.set(resolved.cacheKey, {
          ...cached,
          bookmarked,
          bookmarkCount,
        });
      }
      return { ok: true, bookmarked, bookmarkCount, error: "" };
    }

    const res = await callAuthedUnary(store, BookmarkService.method.addBookmark, {
      subject: { type: resolved.type, id: resolved.id },
      collectionId,
    });
    const bookmarkCount = safeInt(res.bookmarkCount);
    if (cached) {
      runtimeState.lastSummaryByKey.set(resolved.cacheKey, {
        ...cached,
        bookmarked: true,
        bookmarkCount,
      });
    }
    return { ok: true, bookmarked: true, bookmarkCount, error: "" };
  } catch (error) {
    const reply = engagementActionError(error);
    return {
      ok: false,
      bookmarked: currentlyBookmarked,
      bookmarkCount: cached?.bookmarkCount ?? 0,
      error: reply.error,
    };
  }
}

/** Submits a moderation report against a content subject, comment, or user. */
export async function engagementSubmitReport(
  args: [string, string, string, string],
  store: Store,
): Promise<EngagementReportResult> {
  const targetKind = args[0] ?? "";
  const targetId = args[1] ?? "";
  const categoryKey = args[2] ?? "";
  const reasonText = cleanCommentText(args[3] ?? "");

  const resolved = resolveSubject(targetKind, targetId, true);
  if (!resolved) {
    return {
      ok: false,
      reportId: "",
      status: "",
      error: targetId.trim()
        ? "このコンテンツ種別には対応していません。"
        : "通報対象のIDが指定されていません。",
    };
  }

  const category = parseReportCategory(categoryKey);
  if (category === ReportCategory.UNSPECIFIED) {
    return { ok: false, reportId: "", status: "", error: "通報の理由を選択してください。" };
  }
  if (Array.from(reasonText).length > 1000) {
    return {
      ok: false,
      reportId: "",
      status: "",
      error: "通報の詳細は1000文字以内で入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ReportService.method.createReport, {
      subject: { type: resolved.type, id: resolved.id },
      category,
      text: reasonText,
      forwardToRemote: false,
    });
    runtimeState.reportedKeys.add(resolved.cacheKey);
    const cached = runtimeState.lastSummaryByKey.get(resolved.cacheKey);
    if (cached) {
      runtimeState.lastSummaryByKey.set(resolved.cacheKey, {
        ...cached,
        reportedInSession: true,
      });
    }
    return {
      ok: true,
      reportId: res.report?.id ?? "",
      status: res.report ? reportStatusToString(res.report.status) : "submitted",
      error: "",
    };
  } catch (error) {
    const reply = engagementActionError(error);
    return { ok: false, reportId: "", status: "", error: reply.error };
  }
}

/** Records a share action and returns the updated share count and share URL. */
export async function engagementRecordShare(
  args: [string, string, string],
  store: Store,
): Promise<EngagementShareResult> {
  const kind = args[0] ?? "";
  const itemId = args[1] ?? "";
  const targetKey = args[2] ?? "link_copy";

  const resolved = resolveSubject(kind, itemId, true);
  if (!resolved) {
    return {
      ok: false,
      shareCount: 0,
      url: "",
      error: itemId.trim()
        ? "このコンテンツ種別には対応していません。"
        : "対象のIDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, EngagementService.method.recordShare, {
      subject: { type: resolved.type, id: resolved.id },
      target: parseShareTarget(targetKey),
    });
    const shareCount = safeInt(res.shareCount);
    const cached = runtimeState.lastSummaryByKey.get(resolved.cacheKey);
    if (cached) {
      runtimeState.lastSummaryByKey.set(resolved.cacheKey, {
        ...cached,
        shareCount,
      });
    }
    return {
      ok: true,
      shareCount,
      url: res.url ?? "",
      error: "",
    };
  } catch (error) {
    const reply = engagementActionError(error);
    return { ok: false, shareCount: 0, url: "", error: reply.error };
  }
}

export const engagementHandlers = {
  engagementLoadSummary,
  engagementLoadComments,
  engagementLoadReplies,
  engagementPostComment,
  engagementDeleteComment,
  engagementModerateComment,
  engagementToggleReaction,
  engagementToggleBookmark,
  engagementSubmitReport,
  engagementRecordShare,
} as const;
