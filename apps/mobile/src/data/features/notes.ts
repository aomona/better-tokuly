import type { Store } from "../../../app.contract.d.ts";
import { SubjectType, Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  BookmarkService,
  EngagementService,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  type Activity,
  type ActivityCard,
  ActivityCardType,
  ActivityService,
  HomeFeedService,
} from "../../../gen/tokuly/feed/v1/feed_pb.ts";
import { ProfileService } from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import {
  type Antenna,
  AntennaService,
  ChannelFilter,
  type Draft,
  type Note,
  type NoteChannel,
  NoteChannelService,
  NoteDraftService,
  type NoteList,
  NoteListService,
  NoteMuteService,
  NoteService,
  type RichText,
  type TextInline,
  type TimelineEntry,
} from "../../../gen/tokuly/notes/v1/notes_pb.ts";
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

export interface FeedCardItem {
  id: string;
  activityId: string;
  cardType: string;
  cardTypeLabel: string;
  actorId: string;
  actorHandle: string;
  actorDisplayName: string;
  actorAvatarUrl: string;
  kind: string;
  kindLabel: string;
  summary: string;
  path: string;
  routePath: string;
  imageUrl: string;
  count: number;
  subjectType: number;
  subjectId: string;
  occurredAtMs: number;
  occurredAtLabel: string;
}

export interface NotesFeedResult {
  items: FeedCardItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface NoteItem {
  id: string;
  authorId: string;
  authorHandle: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  authorVerified: boolean;
  authorBot: boolean;
  text: string;
  visibility: number;
  visibilityLabel: string;
  contentWarning: boolean;
  contentWarningText: string;
  replyToNoteId: string;
  replyToHandle: string;
  quoteNoteId: string;
  quoteText: string;
  quoteAuthorHandle: string;
  quoteAuthorName: string;
  hashtagsCsv: string;
  attachmentCount: number;
  attachmentSummary: string;
  firstImageUrl: string;
  placeName: string;
  channelId: string;
  channelName: string;
  linkUrl: string;
  linkTitle: string;
  hasPoll: boolean;
  pollVoterCount: number;
  pollClosed: boolean;
  pollSummary: string;
  replyCount: number;
  renoteCount: number;
  quoteCount: number;
  likeCount: number;
  viewCount: number;
  clipCount: number;
  remoteReplyCount: number;
  liked: boolean;
  renoted: boolean;
  canRenote: boolean;
  canQuote: boolean;
  canEdit: boolean;
  threadMuted: boolean;
  bookmarked: boolean;
  bookmarkCount: number;
  pinned: boolean;
  isMine: boolean;
  isRemote: boolean;
  remoteAddress: string;
  remoteUrl: string;
  renotedByHandle: string;
  renotedByName: string;
  createdAtMs: number;
  createdAtLabel: string;
  edited: boolean;
}

export interface NotesListResult {
  notes: NoteItem[];
  nextCursor: string;
  hasMore: boolean;
  tab: string;
  error: string;
}

export interface NoteDetailResult {
  found: boolean;
  note: NoteItem;
  ancestors: NoteItem[];
  replies: NoteItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface NoteCreateResult {
  ok: boolean;
  noteId: string;
  text: string;
  error: string;
}

export interface NoteRenoteResult {
  ok: boolean;
  renoted: boolean;
  renoteCount: number;
  error: string;
}

export interface NoteLikeResult {
  ok: boolean;
  liked: boolean;
  likeCount: number;
  error: string;
}

export interface NoteBookmarkResult {
  ok: boolean;
  bookmarked: boolean;
  bookmarkCount: number;
  error: string;
}

export type NoteActionResult = ReplyShape;

export interface NoteDraftItem {
  id: string;
  text: string;
  visibility: number;
  visibilityLabel: string;
  replyToId: string;
  quoteOfId: string;
  contentWarning: boolean;
  contentWarningText: string;
  attachmentCount: number;
  failureReason: string;
  scheduledAtMs: number;
  scheduledAtLabel: string;
  updatedAtMs: number;
  updatedAtLabel: string;
}

export interface NotesDraftsResult {
  drafts: NoteDraftItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface NoteSaveDraftResult {
  ok: boolean;
  draftId: string;
  text: string;
  updatedAtLabel: string;
  error: string;
}

export interface NoteRuleItem {
  title: string;
  body: string;
}

export interface NotesRulesResult {
  version: number;
  agreed: boolean;
  agreedVersion: number;
  rules: NoteRuleItem[];
  error: string;
}

export interface NotelistItem {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
  memberCount: number;
  followerCount: number;
  following: boolean;
  isMember: boolean;
  ownerId: string;
  ownerHandle: string;
  ownerDisplayName: string;
  isOwner: boolean;
  updatedAtMs: number;
  updatedAtLabel: string;
}

export interface NotelistsResult {
  lists: NotelistItem[];
  error: string;
}

export interface NotelistMemberItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  verified: boolean;
}

export interface NotelistDetailResult {
  found: boolean;
  list: NotelistItem;
  notes: NoteItem[];
  members: NotelistMemberItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface NotelistCreateResult {
  ok: boolean;
  listId: string;
  name: string;
  error: string;
}

export interface NotelistMemberActionResult {
  ok: boolean;
  memberCount: number;
  error: string;
}

export interface NoteAntennaItem {
  id: string;
  name: string;
  notify: boolean;
  mediaOnly: boolean;
}

export interface NoteChannelItem {
  id: string;
  name: string;
  description: string;
  followerCount: number;
  noteCount: number;
  following: boolean;
}

export interface NotesSourcesResult {
  antennas: NoteAntennaItem[];
  channels: NoteChannelItem[];
  error: string;
}

export interface NotesRuntimeSnapshot {
  accountId: string;
  cachedNotes: number;
  bookmarkedIds: string[];
  renotedIds: string[];
  likedIds: string[];
  deletedNoteIds: string[];
}

const MAX_NOTE_CHARS = 3000;

interface NotesRuntimeState {
  accountId: string;
  noteCache: Map<string, NoteItem>;
  bookmarkedIds: Set<string>;
  renotedIds: Set<string>;
  likedIds: Set<string>;
  deletedNoteIds: Set<string>;
  clientSeq: number;
}

const runtimeState: NotesRuntimeState = {
  accountId: "",
  noteCache: new Map<string, NoteItem>(),
  bookmarkedIds: new Set<string>(),
  renotedIds: new Set<string>(),
  likedIds: new Set<string>(),
  deletedNoteIds: new Set<string>(),
  clientSeq: 0,
};

function resetNotesRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.noteCache.clear();
  runtimeState.bookmarkedIds.clear();
  runtimeState.renotedIds.clear();
  runtimeState.likedIds.clear();
  runtimeState.deletedNoteIds.clear();
  runtimeState.clientSeq = 0;
}

function syncRuntimeAccount(store: Store): string {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetNotesRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
  return nextAccountId;
}

registerForget("notes", () => {
  resetNotesRuntimeState();
});

/** Exposed for unit tests to verify session switch / sign-out cleanup via `runForget()`. */
export function getNotesRuntimeSnapshotForTests(): NotesRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    cachedNotes: runtimeState.noteCache.size,
    bookmarkedIds: [...runtimeState.bookmarkedIds].sort(),
    renotedIds: [...runtimeState.renotedIds].sort(),
    likedIds: [...runtimeState.likedIds].sort(),
    deletedNoteIds: [...runtimeState.deletedNoteIds].sort(),
  };
}

const NOTES_ERROR_MESSAGES_JA: Record<string, string> = {
  RULES_NOT_ACCEPTED: "ノート投稿ルールの確認と同意が必要です。",
  RULES_VERSION_MISMATCH: "投稿ルールが更新されました。もう一度確認してください。",
  NOTE_EMPTY: "ノートの本文または添付を入力してください。",
  NOTE_TOO_LONG: "ノートは3000文字以内で入力してください。",
  CW_TOO_LONG: "注意書きは100文字以内で入力してください。",
  NOTE_NOT_FOUND: "ノートが見つかりませんでした。",
  NOT_NOTE_AUTHOR: "この操作はノートの作成者のみ行えます。",
  NOTE_NOT_RENOTABLE: "この公開範囲のノートはリノートできません。",
  INVALID_VISIBILITY: "選択された公開範囲は無効です。",
  CIRCLE_NOT_FOUND: "指定されたサークルが見つかりませんでした。",
  CHANNEL_NOT_FOUND: "チャンネルが見つかりませんでした。",
  CHANNEL_ARCHIVED: "このチャンネルはアーカイブされています。",
  DRAFT_NOT_FOUND: "下書きが見つかりませんでした。",
  TOO_MANY_DRAFTS: "保存できる下書き数の上限に達しています。",
  LIST_NOT_FOUND: "ノートリストが見つかりませんでした。",
  INVALID_NAME: "名前は1〜50文字で入力してください。",
  DESCRIPTION_TOO_LONG: "説明は200文字以内で入力してください。",
  TOO_MANY_LISTS: "作成できるリスト数の上限に達しています。",
  USER_NOT_FOUND: "対象のユーザーが見つかりませんでした。",
  MEMBER_NOT_ALLOWED: "このユーザーはリストに追加できません。",
  TOO_MANY_MEMBERS: "リストに追加できるメンバー数の上限に達しています。",
  CANNOT_FOLLOW_OWN_LIST: "自分のリストはフォローできません。",
  TOO_MANY_FOLLOWED_LISTS: "フォローできるリスト数の上限に達しています。",
  TOO_MANY_MUTED_THREADS: "ミュート中のスレッド数の上限に達しています。",
  BOOKMARK_LIMIT: "ブックマークの保存上限に達しています。",
  SUBJECT_NOT_FOUND: "対象のコンテンツが見つかりませんでした。",
  REQUEST_IN_PROGRESS: "送信処理中です。少し待ってから再度お試しください。",
  INVALID_HASHTAG: "有効なハッシュタグを指定してください。",
  ANTENNA_NOT_FOUND: "アンテナが見つかりませんでした。",
};

function notesErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = NOTES_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function notesErrReply(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = NOTES_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return { ok: false, error: mapped };
  }
  return errReply(error);
}

function nextIdempotencyKey(authGen: number): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  runtimeState.clientSeq += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `exact-note-${authGen}-${runtimeState.clientSeq}-${rand}`;
}

function visibilityFromInput(raw: number | string | undefined): Visibility {
  if (typeof raw === "number") {
    switch (raw) {
      case Visibility.PUBLIC:
      case Visibility.NO_FEED:
      case Visibility.UNLISTED:
      case Visibility.FRIENDS:
      case Visibility.PRIVATE:
      case Visibility.FOLLOWERS:
      case Visibility.CLOSE_FRIENDS:
      case Visibility.CIRCLE:
        return raw;
      default:
        return Visibility.UNSPECIFIED;
    }
  }
  const normalized = (raw ?? "").trim().toUpperCase();
  switch (normalized) {
    case "1":
    case "PUBLIC":
      return Visibility.PUBLIC;
    case "4":
    case "FRIENDS":
      return Visibility.FRIENDS;
    case "5":
    case "PRIVATE":
      return Visibility.PRIVATE;
    case "6":
    case "FOLLOWERS":
      return Visibility.FOLLOWERS;
    case "7":
    case "CLOSE_FRIENDS":
      return Visibility.CLOSE_FRIENDS;
    case "8":
    case "CIRCLE":
      return Visibility.CIRCLE;
    default:
      return Visibility.UNSPECIFIED;
  }
}

function visibilityLabel(vis: number): string {
  switch (vis) {
    case Visibility.PUBLIC:
      return "公開";
    case Visibility.NO_FEED:
    case Visibility.UNLISTED:
      return "限定公開";
    case Visibility.FOLLOWERS:
      return "フォロワー";
    case Visibility.FRIENDS:
      return "ともだち";
    case Visibility.CLOSE_FRIENDS:
      return "親しいともだち";
    case Visibility.CIRCLE:
      return "サークル";
    case Visibility.PRIVATE:
      return "じぶんだけ";
    default:
      return "標準";
  }
}

function extractInlineText(inlines: readonly TextInline[] | undefined): string {
  if (!inlines || inlines.length === 0) return "";
  const parts: string[] = [];
  for (const item of inlines) {
    switch (item.inline.case) {
      case "text":
      case "code":
        parts.push(item.inline.value);
        break;
      case "span":
        parts.push(extractInlineText(item.inline.value.children));
        break;
      case "link": {
        const label = extractInlineText(item.inline.value.label);
        parts.push(label || item.inline.value.url);
        break;
      }
      case "mention":
        parts.push(`@${item.inline.value.handle}`);
        break;
      case "hashtag":
        parts.push(`#${item.inline.value.text || item.inline.value.tag}`);
        break;
      case "emoji":
        parts.push(`:${item.inline.value.name}:`);
        break;
      case "effect":
        parts.push(extractInlineText(item.inline.value.children));
        break;
      default:
        break;
    }
  }
  return parts.join("");
}

function extractRichTextPlain(body: RichText | undefined): string {
  if (!body || body.blocks.length === 0) return "";
  const lines: string[] = [];
  for (const block of body.blocks) {
    switch (block.block.case) {
      case "paragraph":
        lines.push(extractInlineText(block.block.value.inlines));
        break;
      case "quote":
      case "center":
        for (const p of block.block.value.paragraphs) {
          lines.push(extractInlineText(p.inlines));
        }
        break;
      case "code":
        lines.push(block.block.value.code);
        break;
      default:
        break;
    }
  }
  return lines.filter((l) => l.length > 0).join("\n");
}

function cardTypeInfo(cardType: ActivityCardType): { key: string; label: string } {
  switch (cardType) {
    case ActivityCardType.NOTE:
      return { key: "note", label: "ノート" };
    case ActivityCardType.STORY:
      return { key: "story", label: "ストーリー" };
    case ActivityCardType.VIDEO:
      return { key: "video", label: "動画" };
    case ActivityCardType.SHORT:
      return { key: "short", label: "ショート" };
    case ActivityCardType.LIVE:
      return { key: "live", label: "ライブ" };
    case ActivityCardType.CLIP:
      return { key: "clip", label: "クリップ" };
    case ActivityCardType.PLAYLIST:
      return { key: "playlist", label: "プレイリスト" };
    case ActivityCardType.BUMP:
      return { key: "bump", label: "バンプ" };
    case ActivityCardType.FRIENDSHIP:
      return { key: "friendship", label: "ともだち" };
    case ActivityCardType.PLACE:
      return { key: "place", label: "スポット" };
    case ActivityCardType.REGION:
      return { key: "region", label: "エリア" };
    case ActivityCardType.STAMP_PACK:
      return { key: "stamp_pack", label: "スタンプ" };
    case ActivityCardType.CHANNEL:
      return { key: "channel", label: "チャンネル" };
    case ActivityCardType.JOINED:
      return { key: "joined", label: "参加" };
    default:
      return { key: "note", label: "フィード" };
  }
}

function resolveCardRoute(
  cardType: ActivityCardType,
  subjectType: number,
  targetId: string,
  rawPath: string,
): string {
  const cleanPath = rawPath.trim();
  if (
    cleanPath.startsWith("/notes/") ||
    cleanPath.startsWith("/stories/") ||
    cleanPath.startsWith("/shorts/") ||
    cleanPath.startsWith("/video/") ||
    cleanPath.startsWith("/live/") ||
    cleanPath.startsWith("/places/") ||
    cleanPath.startsWith("/clips/") ||
    cleanPath.startsWith("/channels/") ||
    cleanPath.startsWith("/notelists/") ||
    cleanPath.startsWith("/news/") ||
    cleanPath.startsWith("/u/")
  ) {
    return cleanPath;
  }
  if (!targetId) return "/notes";
  if (cardType === ActivityCardType.STORY || subjectType === SubjectType.STORY) {
    return `/stories/${targetId}`;
  }
  if (cardType === ActivityCardType.VIDEO || subjectType === SubjectType.VIDEO) {
    return `/video/${targetId}`;
  }
  if (cardType === ActivityCardType.SHORT || subjectType === SubjectType.SHORT) {
    return `/shorts/${targetId}`;
  }
  if (cardType === ActivityCardType.LIVE || subjectType === SubjectType.LIVE_STREAM) {
    return `/live/${targetId}`;
  }
  if (cardType === ActivityCardType.PLACE || subjectType === SubjectType.PLACE) {
    return `/places/${targetId}`;
  }
  if (cardType === ActivityCardType.CHANNEL || subjectType === SubjectType.CHANNEL) {
    return `/channels/${targetId}`;
  }
  return `/notes/${targetId}`;
}

function extractNoteIdFromPath(path: string): string {
  const match = /^\/notes\/([^/?#]+)/.exec(path.trim());
  return match?.[1] ?? "";
}

function mapActivityToFeedCard(
  act: Activity | undefined,
  cardType: ActivityCardType,
  count: number,
  index: number,
): FeedCardItem {
  const info = cardTypeInfo(cardType);
  const subjectType = safeInt(act?.subject?.type);
  const subjectId = act?.subject?.id ?? "";
  const path = act?.path ?? "";
  const pathId = extractNoteIdFromPath(path);
  const id = subjectId || pathId || act?.id || `feed_${index}`;
  const handle = act?.actor?.handle ?? "";
  const displayName = act?.actor?.displayName || (handle ? `@${handle}` : "ともだち");
  const occurredAtMs = timestampToEpochMs(act?.occurredAt);
  return {
    id,
    activityId: act?.id || `${id}_${index}`,
    cardType: info.key,
    cardTypeLabel: info.label,
    actorId: act?.actor?.id ?? "",
    actorHandle: handle,
    actorDisplayName: displayName,
    actorAvatarUrl: act?.actor?.avatar?.url ?? "",
    kind: act?.kind ?? "",
    kindLabel: act?.kindLabel || info.label,
    summary: act?.summary ?? "",
    path,
    routePath: resolveCardRoute(cardType, subjectType, id, path),
    imageUrl: act?.imageUrl ?? "",
    count: safeInt(count) || 1,
    subjectType,
    subjectId,
    occurredAtMs,
    occurredAtLabel: formatRelativeDate(occurredAtMs),
  };
}

function mapActivityCard(card: ActivityCard, index: number): FeedCardItem {
  return mapActivityToFeedCard(card.activity, card.type, card.count, index);
}

export function emptyNoteItem(id = ""): NoteItem {
  return {
    id,
    authorId: "",
    authorHandle: "",
    authorDisplayName: "",
    authorAvatarUrl: "",
    authorVerified: false,
    authorBot: false,
    text: "",
    visibility: 0,
    visibilityLabel: "",
    contentWarning: false,
    contentWarningText: "",
    replyToNoteId: "",
    replyToHandle: "",
    quoteNoteId: "",
    quoteText: "",
    quoteAuthorHandle: "",
    quoteAuthorName: "",
    hashtagsCsv: "",
    attachmentCount: 0,
    attachmentSummary: "",
    firstImageUrl: "",
    placeName: "",
    channelId: "",
    channelName: "",
    linkUrl: "",
    linkTitle: "",
    hasPoll: false,
    pollVoterCount: 0,
    pollClosed: false,
    pollSummary: "",
    replyCount: 0,
    renoteCount: 0,
    quoteCount: 0,
    likeCount: 0,
    viewCount: 0,
    clipCount: 0,
    remoteReplyCount: 0,
    liked: false,
    renoted: false,
    canRenote: false,
    canQuote: false,
    canEdit: false,
    threadMuted: false,
    bookmarked: false,
    bookmarkCount: 0,
    pinned: false,
    isMine: false,
    isRemote: false,
    remoteAddress: "",
    remoteUrl: "",
    renotedByHandle: "",
    renotedByName: "",
    createdAtMs: 0,
    createdAtLabel: "",
    edited: false,
  };
}

function mapNoteItem(
  note: Note,
  myAccountId: string,
  renote?: TimelineEntry["renote"],
  engagementBookmark?: { bookmarked: boolean; bookmarkCount: number },
): NoteItem {
  const authorHandle = note.author?.handle ?? "";
  const authorDisplayName =
    note.author?.displayName || (authorHandle ? `@${authorHandle}` : "不明なユーザー");
  const plainText = note.text || extractRichTextPlain(note.body);
  const vis = safeInt(note.visibility);
  const attachments = note.attachments ?? [];
  const remoteImages = note.remote?.images ?? [];
  const firstImageUrl =
    attachments.find((a) => Boolean(a.image?.url || a.url))?.image?.url ??
    attachments.find((a) => Boolean(a.url))?.url ??
    remoteImages[0]?.image?.url ??
    "";
  const attachmentCount =
    attachments.length + remoteImages.length + (note.remote?.media?.length ?? 0);
  const attachmentSummary =
    attachmentCount > 0
      ? `添付 ${attachmentCount}件`
      : note.stamp?.name
        ? `スタンプ: ${note.stamp.name}`
        : "";
  const pollChoices = note.poll?.choices ?? [];
  const pollSummary = pollChoices
    .map((c) => c.text)
    .filter(Boolean)
    .join(" / ");
  const createdAtMs = timestampToEpochMs(note.createdAt);
  const liked = Boolean(note.viewer?.liked);
  const renoted = Boolean(note.viewer?.renoted);

  if (note.id) {
    if (liked) runtimeState.likedIds.add(note.id);
    else runtimeState.likedIds.delete(note.id);
    if (renoted) runtimeState.renotedIds.add(note.id);
    else runtimeState.renotedIds.delete(note.id);
  }

  const bookmarked = engagementBookmark
    ? engagementBookmark.bookmarked
    : runtimeState.bookmarkedIds.has(note.id);
  if (engagementBookmark && note.id) {
    if (engagementBookmark.bookmarked) runtimeState.bookmarkedIds.add(note.id);
    else runtimeState.bookmarkedIds.delete(note.id);
  }

  const item: NoteItem = {
    id: note.id ?? "",
    authorId: note.author?.id ?? "",
    authorHandle,
    authorDisplayName,
    authorAvatarUrl: note.author?.avatar?.url ?? "",
    authorVerified: Boolean(note.author?.verified),
    authorBot: Boolean(note.author?.bot),
    text: plainText,
    visibility: vis,
    visibilityLabel: visibilityLabel(vis),
    contentWarning: Boolean(note.contentWarning),
    contentWarningText: note.contentWarningText ?? "",
    replyToNoteId: note.replyTo?.noteId ?? "",
    replyToHandle: note.replyTo?.author?.handle ?? "",
    quoteNoteId: note.quote?.noteId ?? "",
    quoteText: note.quote?.note?.text || extractRichTextPlain(note.quote?.note?.body),
    quoteAuthorHandle: note.quote?.note?.author?.handle ?? "",
    quoteAuthorName: note.quote?.note?.author?.displayName ?? "",
    hashtagsCsv: (note.hashtags ?? []).join(", "),
    attachmentCount,
    attachmentSummary,
    firstImageUrl,
    placeName: note.place?.name ?? "",
    channelId: note.channel?.id ?? "",
    channelName: note.channel?.name ?? "",
    linkUrl: note.linkPreview?.url ?? "",
    linkTitle: note.linkPreview?.title ?? "",
    hasPoll: pollChoices.length > 0,
    pollVoterCount: safeInt(note.poll?.voterCount),
    pollClosed: Boolean(note.poll?.closed),
    pollSummary,
    replyCount: safeInt(note.counters?.replyCount),
    renoteCount: safeInt(note.counters?.renoteCount),
    quoteCount: safeInt(note.counters?.quoteCount),
    likeCount: safeInt(note.counters?.likeCount),
    viewCount: safeInt(note.counters?.viewCount),
    clipCount: safeInt(note.counters?.clipCount),
    remoteReplyCount: safeInt(note.counters?.remoteReplyCount),
    liked,
    renoted,
    canRenote: Boolean(note.viewer?.canRenote),
    canQuote: Boolean(note.viewer?.canQuote),
    canEdit: Boolean(note.viewer?.canEdit),
    threadMuted: Boolean(note.viewer?.threadMuted),
    bookmarked,
    bookmarkCount: engagementBookmark ? engagementBookmark.bookmarkCount : 0,
    pinned: Boolean(note.pinned),
    isMine: Boolean(myAccountId && note.author?.id === myAccountId),
    isRemote: Boolean(note.remote),
    remoteAddress: note.remote?.address ?? "",
    remoteUrl: note.remote?.url ?? "",
    renotedByHandle: renote?.user?.handle ?? "",
    renotedByName:
      renote?.user?.displayName || (renote?.user?.handle ? `@${renote.user.handle}` : ""),
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    edited: Boolean(note.editedAt) || safeInt(note.editCount) > 0,
  };

  if (item.id) {
    runtimeState.noteCache.set(item.id, item);
  }
  return item;
}

function mapTimelineEntries(
  entries: readonly TimelineEntry[] | undefined,
  myAccountId: string,
): NoteItem[] {
  const out: NoteItem[] = [];
  const seen = new Set<string>();
  for (const entry of entries ?? []) {
    const note = entry.note;
    if (!note?.id) continue;
    if (runtimeState.deletedNoteIds.has(note.id)) continue;
    if (seen.has(note.id)) continue;
    seen.add(note.id);
    out.push(mapNoteItem(note, myAccountId, entry.renote));
  }
  return out;
}

function mapDraftItem(draft: Draft): NoteDraftItem {
  const vis = safeInt(draft.content?.visibility);
  const scheduledAtMs = timestampToEpochMs(draft.scheduledAt);
  const updatedAtMs = timestampToEpochMs(draft.updatedAt);
  return {
    id: draft.id ?? "",
    text: draft.content?.text ?? "",
    visibility: vis,
    visibilityLabel: visibilityLabel(vis),
    replyToId: draft.content?.replyToId ?? "",
    quoteOfId: draft.content?.quoteOfId ?? "",
    contentWarning: Boolean(draft.content?.contentWarning),
    contentWarningText: draft.content?.contentWarningText ?? "",
    attachmentCount: (draft.attachments ?? []).length,
    failureReason: draft.failureReason ?? "",
    scheduledAtMs,
    scheduledAtLabel: formatRelativeDate(scheduledAtMs),
    updatedAtMs,
    updatedAtLabel: formatRelativeDate(updatedAtMs),
  };
}

export function emptyNotelistItem(id = ""): NotelistItem {
  return {
    id,
    name: "",
    description: "",
    isPublic: false,
    memberCount: 0,
    followerCount: 0,
    following: false,
    isMember: false,
    ownerId: "",
    ownerHandle: "",
    ownerDisplayName: "",
    isOwner: false,
    updatedAtMs: 0,
    updatedAtLabel: "",
  };
}

function mapNotelistItem(list: NoteList, myAccountId: string, assumeMine = false): NotelistItem {
  const updatedAtMs = timestampToEpochMs(list.updatedAt);
  const ownerId = list.owner?.id ?? "";
  const ownerHandle = list.owner?.handle ?? "";
  const ownerDisplayName = list.owner?.displayName || (ownerHandle ? `@${ownerHandle}` : "");
  const isOwner = ownerId ? ownerId === myAccountId : assumeMine;
  return {
    id: list.id ?? "",
    name: list.name ?? "",
    description: list.description ?? "",
    isPublic: Boolean(list.public),
    memberCount: safeInt(list.memberCount),
    followerCount: safeInt(list.followerCount),
    following: Boolean(list.following),
    isMember: Boolean(list.isMember),
    ownerId,
    ownerHandle,
    ownerDisplayName,
    isOwner,
    updatedAtMs,
    updatedAtLabel: formatRelativeDate(updatedAtMs),
  };
}

function parseLoadFeedArgs(args: unknown[]): { mode: string; cursor: string } {
  if (typeof args[0] === "number") {
    return {
      mode: typeof args[1] === "string" ? args[1].trim() : "home",
      cursor: typeof args[2] === "string" ? args[2].trim() : "",
    };
  }
  return {
    mode: typeof args[0] === "string" ? args[0].trim() : "home",
    cursor: typeof args[1] === "string" ? args[1].trim() : "",
  };
}

/** Loads the home feed (HomeFeedService) or friends/own activity stream (ActivityService). */
export async function notesLoadFeed(
  args: [number, string, string] | [number, string] | [number] | [string] | [],
  store: Store,
): Promise<NotesFeedResult> {
  const { mode, cursor } = parseLoadFeedArgs(args);
  try {
    syncRuntimeAccount(store);
    if (mode === "friends") {
      const res = await callAuthedUnary(store, ActivityService.method.listFriendsActivity, {
        kindPrefix: "",
        page: { limit: 30, cursor },
      });
      return {
        items: (res.cards ?? []).map((c, idx) => mapActivityCard(c, idx)),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        error: "",
      };
    }
    if (mode === "mine") {
      const res = await callAuthedUnary(store, ActivityService.method.listMyActivity, {
        kindPrefix: "",
        page: { limit: 30, cursor },
      });
      return {
        items: (res.activities ?? []).map((a, idx) =>
          mapActivityToFeedCard(a, ActivityCardType.UNSPECIFIED, 1, idx),
        ),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        error: "",
      };
    }
    const res = await callAuthedUnary(store, HomeFeedService.method.listHomeFeed, {
      page: { limit: 30, cursor },
    });
    return {
      items: (res.cards ?? []).map((c, idx) => mapActivityCard(c, idx)),
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      error: "",
    };
  } catch (error) {
    return {
      items: [],
      nextCursor: "",
      hasMore: false,
      error: notesErrorMessage(error),
    };
  }
}

function parseLoadListArgs(args: unknown[]): {
  tab: string;
  target: string;
  cursor: string;
} {
  if (typeof args[0] === "number") {
    return {
      tab: typeof args[1] === "string" && args[1].trim() ? args[1].trim() : "home",
      target: typeof args[2] === "string" ? args[2].trim() : "",
      cursor: typeof args[3] === "string" ? args[3].trim() : "",
    };
  }
  return {
    tab: typeof args[0] === "string" && args[0].trim() ? args[0].trim() : "home",
    target: typeof args[1] === "string" ? args[1].trim() : "",
    cursor: typeof args[2] === "string" ? args[2].trim() : "",
  };
}

/** Loads a note timeline (home, following, global, mentions, trending, hashtag, list, antenna, or channel). */
export async function notesLoadList(
  args:
    | [number, string, string, string]
    | [number, string, string]
    | [number, string]
    | [number]
    | [string]
    | [],
  store: Store,
): Promise<NotesListResult> {
  const { tab, target, cursor } = parseLoadListArgs(args);
  try {
    const myAccountId = syncRuntimeAccount(store);
    const page = { limit: 30, cursor };

    if (tab === "following") {
      const res = await callAuthedUnary(store, NoteService.method.getFollowingTimeline, { page });
      return {
        notes: mapTimelineEntries(res.entries, myAccountId),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        tab,
        error: "",
      };
    }
    if (tab === "global") {
      const res = await callAuthedUnary(store, NoteService.method.getGlobalTimeline, { page });
      return {
        notes: mapTimelineEntries(res.entries, myAccountId),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        tab,
        error: "",
      };
    }
    if (tab === "mentions") {
      const res = await callAuthedUnary(store, NoteService.method.getMentionsTimeline, { page });
      return {
        notes: mapTimelineEntries(res.entries, myAccountId),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        tab,
        error: "",
      };
    }
    if (tab === "trending") {
      const res = await callAuthedUnary(store, NoteService.method.listTrendingNotes, {
        limit: 30,
        language: "",
      });
      const notes = (res.notes ?? [])
        .filter((n) => Boolean(n.id) && !runtimeState.deletedNoteIds.has(n.id))
        .map((n) => mapNoteItem(n, myAccountId));
      return {
        notes,
        nextCursor: "",
        hasMore: false,
        tab,
        error: "",
      };
    }
    if (tab === "hashtag") {
      const cleanTag = target.replace(/^#+/, "").trim();
      if (!cleanTag) {
        return {
          notes: [],
          nextCursor: "",
          hasMore: false,
          tab,
          error: "ハッシュタグを入力してください。",
        };
      }
      const res = await callAuthedUnary(store, NoteService.method.getHashtagTimeline, {
        tag: cleanTag,
        page,
      });
      return {
        notes: mapTimelineEntries(res.entries, myAccountId),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        tab,
        error: "",
      };
    }
    if (tab === "list" && target) {
      const res = await callAuthedUnary(store, NoteListService.method.getListTimeline, {
        listId: target,
        page,
      });
      return {
        notes: mapTimelineEntries(res.entries, myAccountId),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        tab,
        error: "",
      };
    }
    if (tab === "antenna" && target) {
      const res = await callAuthedUnary(store, AntennaService.method.getAntennaTimeline, {
        antennaId: target,
        page,
      });
      return {
        notes: mapTimelineEntries(res.entries, myAccountId),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        tab,
        error: "",
      };
    }
    if (tab === "channel" && target) {
      const res = await callAuthedUnary(store, NoteChannelService.method.getChannelTimeline, {
        channelId: target,
        page,
      });
      return {
        notes: mapTimelineEntries(res.entries, myAccountId),
        nextCursor: res.page?.nextCursor ?? "",
        hasMore: Boolean(res.page?.hasMore),
        tab,
        error: "",
      };
    }

    const res = await callAuthedUnary(store, NoteService.method.getHomeTimeline, { page });
    return {
      notes: mapTimelineEntries(res.entries, myAccountId),
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      tab: "home",
      error: "",
    };
  } catch (error) {
    return {
      notes: [],
      nextCursor: "",
      hasMore: false,
      tab,
      error: notesErrorMessage(error),
    };
  }
}

/** Loads a note and its thread ancestors/replies, plus bookmark engagement state when available. */
export async function notesLoadDetail(
  args: [number, string] | [string],
  store: Store,
): Promise<NoteDetailResult> {
  const noteId =
    typeof args[0] === "number"
      ? typeof args[1] === "string"
        ? args[1].trim()
        : ""
      : typeof args[0] === "string"
        ? args[0].trim()
        : "";
  if (!noteId) {
    return {
      found: false,
      note: emptyNoteItem(""),
      ancestors: [],
      replies: [],
      nextCursor: "",
      hasMore: false,
      error: "ノートIDが指定されていません。",
    };
  }

  try {
    const myAccountId = syncRuntimeAccount(store);
    const [threadRes, engRes] = await Promise.all([
      callAuthedUnary(store, NoteService.method.getNoteThread, {
        noteId,
        page: { limit: 50, cursor: "" },
      }),
      callAuthedUnary(store, EngagementService.method.getEngagement, {
        subject: { type: SubjectType.NOTE, id: noteId },
      }).catch((err: unknown) => {
        if (isBakeError(err)) throw err;
        return null;
      }),
    ]);

    const rootNote = threadRes.note;
    if (!rootNote?.id || runtimeState.deletedNoteIds.has(rootNote.id)) {
      return {
        found: false,
        note: emptyNoteItem(noteId),
        ancestors: [],
        replies: [],
        nextCursor: "",
        hasMore: false,
        error: "",
      };
    }

    const bookmarkState = engRes?.engagement
      ? {
          bookmarked: Boolean(engRes.engagement.bookmarked),
          bookmarkCount: safeInt(engRes.engagement.bookmarkCount),
        }
      : undefined;

    const note = mapNoteItem(rootNote, myAccountId, undefined, bookmarkState);
    const ancestors = (threadRes.ancestors ?? [])
      .filter((n) => Boolean(n.id) && !runtimeState.deletedNoteIds.has(n.id))
      .map((n) => mapNoteItem(n, myAccountId));
    const replies = (threadRes.replies ?? [])
      .filter((n) => Boolean(n.id) && !runtimeState.deletedNoteIds.has(n.id))
      .map((n) => mapNoteItem(n, myAccountId));

    return {
      found: true,
      note,
      ancestors,
      replies,
      nextCursor: threadRes.page?.nextCursor ?? "",
      hasMore: Boolean(threadRes.page?.hasMore),
      error: "",
    };
  } catch (error) {
    return {
      found: false,
      note: emptyNoteItem(noteId),
      ancestors: [],
      replies: [],
      nextCursor: "",
      hasMore: false,
      error: notesErrorMessage(error),
    };
  }
}

/** Creates a new note (or reply/quote) via NoteService.CreateNote with an idempotency key. */
export async function notesCreateNote(
  args:
    | [string, number | string, string, string, boolean, string, number]
    | [string, number | string, string, string, boolean, string]
    | [string, number | string]
    | [string],
  store: Store,
): Promise<NoteCreateResult> {
  const text = (args[0] ?? "").trim();
  const visibility = visibilityFromInput(args[1]);
  const replyToId = typeof args[2] === "string" ? args[2].trim() : "";
  const quoteOfId = typeof args[3] === "string" ? args[3].trim() : "";
  const contentWarning = Boolean(args[4]);
  const contentWarningText = typeof args[5] === "string" ? args[5].trim() : "";

  if (!text && !quoteOfId) {
    return { ok: false, noteId: "", text: "", error: "ノートの本文を入力してください。" };
  }
  if (text.length > MAX_NOTE_CHARS) {
    return {
      ok: false,
      noteId: "",
      text: "",
      error: `本文は${MAX_NOTE_CHARS}文字以内で入力してください。`,
    };
  }

  try {
    const myAccountId = syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    const authGen = ctx?.authGen ?? (typeof args[6] === "number" ? args[6] : 1);
    const res = await callAuthedUnary(store, NoteService.method.createNote, {
      text,
      assetIds: [],
      stampId: "",
      visibility,
      replyToId,
      quoteOfId,
      contentWarning: contentWarning || contentWarningText.length > 0,
      contentWarningText,
      idempotencyKey: nextIdempotencyKey(authGen),
      circleId: "",
      directUserIds: [],
      attachmentDetails: [],
      channelId: "",
    });
    if (res.note) {
      mapNoteItem(res.note, myAccountId);
    }
    return {
      ok: true,
      noteId: res.note?.id ?? "",
      text: res.note?.text ?? text,
      error: "",
    };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, noteId: "", text: "", error: reply.error };
  }
}

/** Renotes or undoes a renote on a note via NoteService.RenoteNote / UndoRenote. */
export async function notesRenote(
  args: [string, boolean] | [string],
  store: Store,
): Promise<NoteRenoteResult> {
  const noteId = (args[0] ?? "").trim();
  if (!noteId) {
    return { ok: false, renoted: false, renoteCount: 0, error: "ノートIDが指定されていません。" };
  }
  const desired = typeof args[1] === "boolean" ? args[1] : !runtimeState.renotedIds.has(noteId);

  try {
    syncRuntimeAccount(store);
    const res = desired
      ? await callAuthedUnary(store, NoteService.method.renoteNote, { noteId })
      : await callAuthedUnary(store, NoteService.method.undoRenote, { noteId });
    if (desired) runtimeState.renotedIds.add(noteId);
    else runtimeState.renotedIds.delete(noteId);

    const renoteCount = safeInt(res.counters?.renoteCount);
    const cached = runtimeState.noteCache.get(noteId);
    if (cached) {
      runtimeState.noteCache.set(noteId, {
        ...cached,
        renoted: desired,
        renoteCount,
      });
    }
    return { ok: true, renoted: desired, renoteCount, error: "" };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, renoted: !desired, renoteCount: 0, error: reply.error };
  }
}

/** Likes or unlikes a note via NoteService.LikeNote / UnlikeNote. */
export async function notesLikeNote(
  args: [string, boolean] | [string],
  store: Store,
): Promise<NoteLikeResult> {
  const noteId = (args[0] ?? "").trim();
  if (!noteId) {
    return { ok: false, liked: false, likeCount: 0, error: "ノートIDが指定されていません。" };
  }
  const desired = typeof args[1] === "boolean" ? args[1] : !runtimeState.likedIds.has(noteId);

  try {
    syncRuntimeAccount(store);
    const res = desired
      ? await callAuthedUnary(store, NoteService.method.likeNote, { noteId })
      : await callAuthedUnary(store, NoteService.method.unlikeNote, { noteId });
    if (desired) runtimeState.likedIds.add(noteId);
    else runtimeState.likedIds.delete(noteId);

    const likeCount = safeInt(res.counters?.likeCount);
    const cached = runtimeState.noteCache.get(noteId);
    if (cached) {
      runtimeState.noteCache.set(noteId, {
        ...cached,
        liked: desired,
        likeCount,
      });
    }
    return { ok: true, liked: desired, likeCount, error: "" };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, liked: !desired, likeCount: 0, error: reply.error };
  }
}

/** Bookmarks or unbookmarks a note via BookmarkService.AddBookmark / RemoveBookmark. */
export async function notesBookmarkNote(
  args: [string, boolean] | [string],
  store: Store,
): Promise<NoteBookmarkResult> {
  const noteId = (args[0] ?? "").trim();
  if (!noteId) {
    return {
      ok: false,
      bookmarked: false,
      bookmarkCount: 0,
      error: "ノートIDが指定されていません。",
    };
  }
  const desired = typeof args[1] === "boolean" ? args[1] : !runtimeState.bookmarkedIds.has(noteId);

  try {
    syncRuntimeAccount(store);
    const subject = { type: SubjectType.NOTE, id: noteId };
    if (desired) {
      const res = await callAuthedUnary(store, BookmarkService.method.addBookmark, {
        subject,
        collectionId: "",
      });
      runtimeState.bookmarkedIds.add(noteId);
      const bookmarkCount = safeInt(res.bookmarkCount);
      const cached = runtimeState.noteCache.get(noteId);
      if (cached) {
        runtimeState.noteCache.set(noteId, { ...cached, bookmarked: true, bookmarkCount });
      }
      return { ok: true, bookmarked: true, bookmarkCount, error: "" };
    }
    const res = await callAuthedUnary(store, BookmarkService.method.removeBookmark, {
      subject,
      collectionId: "",
    });
    const bookmarked = Boolean(res.bookmarked);
    if (bookmarked) runtimeState.bookmarkedIds.add(noteId);
    else runtimeState.bookmarkedIds.delete(noteId);
    const bookmarkCount = safeInt(res.bookmarkCount);
    const cached = runtimeState.noteCache.get(noteId);
    if (cached) {
      runtimeState.noteCache.set(noteId, { ...cached, bookmarked, bookmarkCount });
    }
    return { ok: true, bookmarked, bookmarkCount, error: "" };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, bookmarked: !desired, bookmarkCount: 0, error: reply.error };
  }
}

/** Deletes one of the caller's notes via NoteService.DeleteNote. */
export async function notesDeleteNote(args: [string], store: Store): Promise<NoteActionResult> {
  const noteId = (args[0] ?? "").trim();
  if (!noteId) {
    return { ok: false, error: "ノートIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, NoteService.method.deleteNote, { noteId });
    runtimeState.deletedNoteIds.add(noteId);
    runtimeState.noteCache.delete(noteId);
    runtimeState.bookmarkedIds.delete(noteId);
    runtimeState.renotedIds.delete(noteId);
    runtimeState.likedIds.delete(noteId);
    return okReply();
  } catch (error) {
    return notesErrReply(error);
  }
}

/** Mutes or unmutes a note conversation thread via NoteMuteService. */
export async function notesMuteThread(
  args: [string, boolean] | [string],
  store: Store,
): Promise<NoteActionResult> {
  const noteId = (args[0] ?? "").trim();
  if (!noteId) {
    return { ok: false, error: "ノートIDが指定されていません。" };
  }
  const mute = typeof args[1] === "boolean" ? args[1] : true;
  try {
    syncRuntimeAccount(store);
    if (mute) {
      await callAuthedUnary(store, NoteMuteService.method.muteThread, { noteId });
    } else {
      await callAuthedUnary(store, NoteMuteService.method.unmuteThread, { noteId });
    }
    return okReply();
  } catch (error) {
    return notesErrReply(error);
  }
}

/** Loads posting rules and agreement status via NoteService.GetNoteRules. */
export async function notesLoadRules(
  _args: [number] | [],
  store: Store,
): Promise<NotesRulesResult> {
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, NoteService.method.getNoteRules, {});
    return {
      version: safeInt(res.version),
      agreed: Boolean(res.agreed),
      agreedVersion: safeInt(res.agreedVersion),
      rules: (res.rules ?? []).map((r) => ({
        title: r.title ?? "",
        body: r.body ?? "",
      })),
      error: "",
    };
  } catch (error) {
    return {
      version: 0,
      agreed: true,
      agreedVersion: 0,
      rules: [],
      error: notesErrorMessage(error),
    };
  }
}

/** Records agreement to the current posting rules version via NoteService.AgreeToNoteRules. */
export async function notesAgreeRules(args: [number], store: Store): Promise<NoteActionResult> {
  const version = safeInt(args[0]);
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, NoteService.method.agreeToNoteRules, { version });
    return okReply();
  } catch (error) {
    return notesErrReply(error);
  }
}

/** Loads saved drafts via NoteDraftService.ListDrafts. */
export async function notesLoadDrafts(
  args: [number, boolean, string] | [number, boolean] | [number] | [],
  store: Store,
): Promise<NotesDraftsResult> {
  const scheduledOnly = typeof args[1] === "boolean" ? args[1] : false;
  const cursor = typeof args[2] === "string" ? args[2].trim() : "";
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, NoteDraftService.method.listDrafts, {
      scheduledOnly,
      page: { limit: 30, cursor },
    });
    return {
      drafts: (res.drafts ?? []).map(mapDraftItem),
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      error: "",
    };
  } catch (error) {
    return {
      drafts: [],
      nextCursor: "",
      hasMore: false,
      error: notesErrorMessage(error),
    };
  }
}

/** Saves a new or existing draft via NoteDraftService.SaveDraft. */
export async function notesSaveDraft(
  args:
    | [string, string, number | string, string, string, boolean, string]
    | [string, string]
    | [string],
  store: Store,
): Promise<NoteSaveDraftResult> {
  const singleArg = args.length === 1;
  const draftId = singleArg ? "" : (args[0] ?? "").trim();
  const text = (singleArg ? args[0] : (args[1] ?? "")).trim();
  const visibility = singleArg ? Visibility.UNSPECIFIED : visibilityFromInput(args[2]);
  const replyToId = typeof args[3] === "string" ? args[3].trim() : "";
  const quoteOfId = typeof args[4] === "string" ? args[4].trim() : "";
  const contentWarning = Boolean(args[5]);
  const contentWarningText = typeof args[6] === "string" ? args[6].trim() : "";

  if (!text) {
    return {
      ok: false,
      draftId: "",
      text: "",
      updatedAtLabel: "",
      error: "下書きの内容を入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, NoteDraftService.method.saveDraft, {
      draftId,
      content: {
        text,
        assetIds: [],
        stampId: "",
        visibility,
        replyToId,
        quoteOfId,
        contentWarning: contentWarning || contentWarningText.length > 0,
        contentWarningText,
        circleId: "",
        directUserIds: [],
        attachmentDetails: [],
        channelId: "",
      },
    });
    const saved = res.draft;
    return {
      ok: true,
      draftId: saved?.id ?? draftId,
      text: saved?.content?.text ?? text,
      updatedAtLabel: formatRelativeDate(timestampToEpochMs(saved?.updatedAt)),
      error: "",
    };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, draftId: "", text: "", updatedAtLabel: "", error: reply.error };
  }
}

/** Publishes a saved draft immediately via NoteDraftService.PublishDraft. */
export async function notesPublishDraft(args: [string], store: Store): Promise<NoteCreateResult> {
  const draftId = (args[0] ?? "").trim();
  if (!draftId) {
    return { ok: false, noteId: "", text: "", error: "下書きIDが指定されていません。" };
  }
  try {
    const myAccountId = syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, NoteDraftService.method.publishDraft, { draftId });
    if (res.note) {
      mapNoteItem(res.note, myAccountId);
    }
    return {
      ok: true,
      noteId: res.note?.id ?? "",
      text: res.note?.text ?? "",
      error: "",
    };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, noteId: "", text: "", error: reply.error };
  }
}

/** Deletes a saved draft via NoteDraftService.DeleteDraft. */
export async function notesDeleteDraft(args: [string], store: Store): Promise<NoteActionResult> {
  const draftId = (args[0] ?? "").trim();
  if (!draftId) {
    return { ok: false, error: "下書きIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, NoteDraftService.method.deleteDraft, { draftId });
    return okReply();
  } catch (error) {
    return notesErrReply(error);
  }
}

/** Loads the user's note lists, followed lists, or lists containing the user. */
export async function notesLoadNotelists(
  args: [number, string] | [number] | [string] | [],
  store: Store,
): Promise<NotelistsResult> {
  const tab =
    typeof args[0] === "number"
      ? typeof args[1] === "string" && args[1].trim()
        ? args[1].trim()
        : "mine"
      : typeof args[0] === "string" && args[0].trim()
        ? args[0].trim()
        : "mine";
  try {
    const myAccountId = syncRuntimeAccount(store);
    if (tab === "followed") {
      const res = await callAuthedUnary(store, NoteListService.method.listFollowedLists, {
        page: { limit: 50, cursor: "" },
      });
      return {
        lists: (res.lists ?? []).map((l) => mapNotelistItem(l, myAccountId)),
        error: "",
      };
    }
    if (tab === "containing") {
      const res = await callAuthedUnary(store, NoteListService.method.listListsContainingMe, {
        page: { limit: 50, cursor: "" },
      });
      return {
        lists: (res.lists ?? []).map((l) => mapNotelistItem(l, myAccountId)),
        error: "",
      };
    }
    if (tab === "all") {
      const [mineRes, followedRes] = await Promise.all([
        callAuthedUnary(store, NoteListService.method.listLists, { userId: "" }),
        callAuthedUnary(store, NoteListService.method.listFollowedLists, {
          page: { limit: 50, cursor: "" },
        }).catch((err: unknown) => {
          if (isBakeError(err)) throw err;
          return null;
        }),
      ]);
      const seen = new Set<string>();
      const lists: NotelistItem[] = [];
      for (const l of mineRes.lists ?? []) {
        if (l.id && !seen.has(l.id)) {
          seen.add(l.id);
          lists.push(mapNotelistItem(l, myAccountId, true));
        }
      }
      for (const l of followedRes?.lists ?? []) {
        if (l.id && !seen.has(l.id)) {
          seen.add(l.id);
          lists.push(mapNotelistItem(l, myAccountId));
        }
      }
      return { lists, error: "" };
    }

    const res = await callAuthedUnary(store, NoteListService.method.listLists, { userId: "" });
    return {
      lists: (res.lists ?? []).map((l) => mapNotelistItem(l, myAccountId, true)),
      error: "",
    };
  } catch (error) {
    return {
      lists: [],
      error: notesErrorMessage(error),
    };
  }
}

/** Loads a note list's metadata, timeline notes, and members. */
export async function notesLoadNotelistDetail(
  args: [number, string] | [string],
  store: Store,
): Promise<NotelistDetailResult> {
  const listId =
    typeof args[0] === "number"
      ? typeof args[1] === "string"
        ? args[1].trim()
        : ""
      : typeof args[0] === "string"
        ? args[0].trim()
        : "";
  if (!listId) {
    return {
      found: false,
      list: emptyNotelistItem(""),
      notes: [],
      members: [],
      nextCursor: "",
      hasMore: false,
      error: "リストIDが指定されていません。",
    };
  }

  try {
    const myAccountId = syncRuntimeAccount(store);
    const listRes = await callAuthedUnary(store, NoteListService.method.getList, { listId });
    const rawList = listRes.list;
    if (!rawList?.id) {
      return {
        found: false,
        list: emptyNotelistItem(listId),
        notes: [],
        members: [],
        nextCursor: "",
        hasMore: false,
        error: "",
      };
    }

    const [tlRes, memRes] = await Promise.all([
      callAuthedUnary(store, NoteListService.method.getListTimeline, {
        listId,
        page: { limit: 30, cursor: "" },
      }).catch((err: unknown) => {
        if (isBakeError(err)) throw err;
        return null;
      }),
      callAuthedUnary(store, NoteListService.method.listListMembers, {
        listId,
        page: { limit: 50, cursor: "" },
      }).catch((err: unknown) => {
        if (isBakeError(err)) throw err;
        return null;
      }),
    ]);

    const list = mapNotelistItem(rawList, myAccountId);
    const notes = tlRes ? mapTimelineEntries(tlRes.entries, myAccountId) : [];
    const members: NotelistMemberItem[] = (memRes?.members ?? []).map((u) => {
      const handle = u.handle ?? "";
      return {
        userId: u.id ?? "",
        handle,
        displayName: u.displayName || (handle ? `@${handle}` : "不明なユーザー"),
        avatarUrl: u.avatar?.url ?? "",
        verified: Boolean(u.verified),
      };
    });

    return {
      found: true,
      list,
      notes,
      members,
      nextCursor: tlRes?.page?.nextCursor ?? "",
      hasMore: Boolean(tlRes?.page?.hasMore),
      error: "",
    };
  } catch (error) {
    return {
      found: false,
      list: emptyNotelistItem(listId),
      notes: [],
      members: [],
      nextCursor: "",
      hasMore: false,
      error: notesErrorMessage(error),
    };
  }
}

/** Creates a new note list via NoteListService.CreateList. */
export async function notesCreateNotelist(
  args: [string, string, boolean] | [string, string] | [string],
  store: Store,
): Promise<NotelistCreateResult> {
  const name = (args[0] ?? "").trim();
  const description = typeof args[1] === "string" ? args[1].trim() : "";
  const isPublic = Boolean(args[2]);

  if (!name) {
    return { ok: false, listId: "", name: "", error: "リスト名を入力してください。" };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, NoteListService.method.createList, {
      name,
      description,
      public: isPublic,
    });
    return {
      ok: true,
      listId: res.list?.id ?? "",
      name: res.list?.name ?? name,
      error: "",
    };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, listId: "", name: "", error: reply.error };
  }
}

/** Adds one or more users (by user ID or `@handle`) to a note list via NoteListService.AddListMembers. */
export async function notesAddToNotelist(
  args: [string, string] | [string, string[]],
  store: Store,
): Promise<NotelistMemberActionResult> {
  const listId = (args[0] ?? "").trim();
  const rawTargets = Array.isArray(args[1])
    ? args[1].map((s) => s.trim()).filter(Boolean)
    : (args[1] ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  if (!listId) {
    return { ok: false, memberCount: 0, error: "リストIDが指定されていません。" };
  }
  if (rawTargets.length === 0) {
    return {
      ok: false,
      memberCount: 0,
      error: "追加するユーザーIDまたは@ハンドルを入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const userIds: string[] = [];
    for (const target of rawTargets) {
      if (target.startsWith("@")) {
        const handle = target.replace(/^@+/, "").trim();
        if (!handle) continue;
        const prof = await callAuthedUnary(store, ProfileService.method.getProfile, {
          by: { case: "handle", value: handle },
        });
        if (prof.profile?.user?.id) {
          userIds.push(prof.profile.user.id);
        } else {
          return {
            ok: false,
            memberCount: 0,
            error: `@${handle} が見つかりませんでした。`,
          };
        }
      } else {
        userIds.push(target);
      }
    }

    if (userIds.length === 0) {
      return { ok: false, memberCount: 0, error: "有効なユーザーが指定されていません。" };
    }

    const res = await callAuthedUnary(store, NoteListService.method.addListMembers, {
      listId,
      userIds,
    });
    return {
      ok: true,
      memberCount: safeInt(res.list?.memberCount),
      error: "",
    };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, memberCount: 0, error: reply.error };
  }
}

/** Removes a member from a note list via NoteListService.RemoveListMembers. */
export async function notesRemoveFromNotelist(
  args: [string, string],
  store: Store,
): Promise<NotelistMemberActionResult> {
  const listId = (args[0] ?? "").trim();
  const userId = (args[1] ?? "").trim();
  if (!listId || !userId) {
    return { ok: false, memberCount: 0, error: "リストまたはユーザーが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, NoteListService.method.removeListMembers, {
      listId,
      userIds: [userId],
    });
    return {
      ok: true,
      memberCount: safeInt(res.list?.memberCount),
      error: "",
    };
  } catch (error) {
    const reply = notesErrReply(error);
    return { ok: false, memberCount: 0, error: reply.error };
  }
}

/** Follows or unfollows another user's public note list. */
export async function notesFollowNotelist(
  args: [string, boolean],
  store: Store,
): Promise<NoteActionResult> {
  const listId = (args[0] ?? "").trim();
  const follow = Boolean(args[1]);
  if (!listId) {
    return { ok: false, error: "リストIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    if (follow) {
      await callAuthedUnary(store, NoteListService.method.followList, { listId });
    } else {
      await callAuthedUnary(store, NoteListService.method.unfollowList, { listId });
    }
    return okReply();
  } catch (error) {
    return notesErrReply(error);
  }
}

/** Deletes a note list owned by the caller via NoteListService.DeleteList. */
export async function notesDeleteNotelist(args: [string], store: Store): Promise<NoteActionResult> {
  const listId = (args[0] ?? "").trim();
  if (!listId) {
    return { ok: false, error: "リストIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, NoteListService.method.deleteList, { listId });
    return okReply();
  } catch (error) {
    return notesErrReply(error);
  }
}

function mapAntennaItem(a: Antenna): NoteAntennaItem {
  return {
    id: a.id ?? "",
    name: a.name ?? "",
    notify: Boolean(a.notify),
    mediaOnly: Boolean(a.mediaOnly),
  };
}

function mapChannelItem(c: NoteChannel): NoteChannelItem {
  return {
    id: c.id ?? "",
    name: c.name ?? "",
    description: c.description ?? "",
    followerCount: safeInt(c.followerCount),
    noteCount: safeInt(c.noteCount),
    following: Boolean(c.following),
  };
}

/** Loads the caller's antennas and followed channels via AntennaService and NoteChannelService. */
export async function notesLoadSources(
  _args: [number] | [],
  store: Store,
): Promise<NotesSourcesResult> {
  try {
    syncRuntimeAccount(store);
    const [antRes, chRes] = await Promise.all([
      callAuthedUnary(store, AntennaService.method.listAntennas, {}),
      callAuthedUnary(store, NoteChannelService.method.listChannels, {
        filter: ChannelFilter.FOLLOWED,
        query: "",
        page: { limit: 30, cursor: "" },
      }),
    ]);
    return {
      antennas: (antRes.antennas ?? []).map(mapAntennaItem),
      channels: (chRes.channels ?? []).map(mapChannelItem),
      error: "",
    };
  } catch (error) {
    return {
      antennas: [],
      channels: [],
      error: notesErrorMessage(error),
    };
  }
}

export const notesHandlers = {
  notesLoadFeed,
  notesLoadList,
  notesLoadDetail,
  notesCreateNote,
  notesRenote,
  notesLikeNote,
  notesBookmarkNote,
  notesDeleteNote,
  notesMuteThread,
  notesLoadRules,
  notesAgreeRules,
  notesLoadDrafts,
  notesSaveDraft,
  notesPublishDraft,
  notesDeleteDraft,
  notesLoadNotelists,
  notesLoadNotelistDetail,
  notesCreateNotelist,
  notesAddToNotelist,
  notesRemoveFromNotelist,
  notesFollowNotelist,
  notesDeleteNotelist,
  notesLoadSources,
} as const;
