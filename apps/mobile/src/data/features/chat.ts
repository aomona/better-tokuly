import type { NativeModule, Storage, Store } from "../../../app.contract.d.ts";
import {
  AssistService,
  type Call,
  CallEndReason,
  CallParticipantState,
  CallService,
  CallState,
  type Conversation,
  ConversationFilter,
  ConversationKind,
  ConversationService,
  type Member,
  MemberRole,
  type Message,
  MessageKind,
  MessageService,
  RequestState,
  type SharedMedia,
  SharedMediaFilter,
} from "../../../gen/tokuly/chat/v1/chat_pb.ts";
import type { UserSummary } from "../../../gen/tokuly/common/v1/common_pb.ts";
import { AssetKind } from "../../../gen/tokuly/media/v1/media_pb.ts";
import { FriendService } from "../../../gen/tokuly/social/v1/social_pb.ts";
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
import { cancelNativeCallDeadline, scheduleNativeCallDeadline } from "../native.ts";

export interface ChatConversationItem {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  lastMessageText: string;
  lastSenderName: string;
  lastActivityLabel: string;
  lastActivityMs: number;
  unreadCount: number;
  unreadMentionCount: number;
  pinned: boolean;
  muted: boolean;
  archived: boolean;
  readOnly: boolean;
  isRequestPending: boolean;
  activeCallId: string;
  memberCount: number;
  peerHandle: string;
  avatarUrl: string;
}

export interface ChatConversationsResult {
  conversations: ChatConversationItem[];
  unreadInbox: number;
  unreadRequests: number;
  unreadArchived: number;
  totalBadge: number;
  error: string;
}

export interface ChatFriendItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  nickname: string;
}

export interface ChatFriendsResult {
  friends: ChatFriendItem[];
  error: string;
}

export interface ChatCreateResult {
  ok: boolean;
  conversationId: string;
  title: string;
  error: string;
}

export interface ChatMessageItem {
  id: string;
  conversationId: string;
  seq: number;
  senderId: string;
  senderName: string;
  senderHandle: string;
  mine: boolean;
  kind: string;
  text: string;
  replyToText: string;
  replyToSender: string;
  attachmentCount: number;
  attachmentSummary: string;
  reactionSummary: string;
  pinned: boolean;
  edited: boolean;
  deleted: boolean;
  readCount: number;
  createdAtMs: number;
  timeLabel: string;
}

export interface ChatMessagesResult {
  messages: ChatMessageItem[];
  olderCursor: string;
  hasOlder: boolean;
  newerCursor: string;
  hasNewer: boolean;
  error: string;
}

export interface ChatSendResult {
  ok: boolean;
  messageId: string;
  error: string;
}

export interface ChatMarkReadResult {
  ok: boolean;
  readSeq: number;
  unreadCount: number;
  error: string;
}

export interface ChatMemberItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  role: string;
  isBot: boolean;
  verified: boolean;
  joinedLabel: string;
}

export interface ChatConversationInfo {
  id: string;
  kind: string;
  title: string;
  memberCount: number;
  readOnly: boolean;
  pinned: boolean;
  muted: boolean;
  archived: boolean;
  isRequestPending: boolean;
  requestMessagesLeft: number;
  activeCallId: string;
  peerHandle: string;
  lastSeq: number;
  readSeq: number;
  presentCount: number;
  members: ChatMemberItem[];
  error: string;
}

export interface ChatMediaItem {
  messageId: string;
  seq: number;
  senderId: string;
  assetId: string;
  kind: string;
  fileName: string;
  contentType: string;
  url: string;
  previewUrl: string;
  sizeLabel: string;
  createdAtLabel: string;
}

export interface ChatSharedMediaResult {
  items: ChatMediaItem[];
  error: string;
}

export interface ChatCallItem {
  id: string;
  conversationId: string;
  startedById: string;
  startedByName: string;
  startedByHandle: string;
  video: boolean;
  state: string;
  endReason: string;
  durationSeconds: number;
  durationLabel: string;
  startedAtLabel: string;
  startedAtMs: number;
  outgoing: boolean;
  missed: boolean;
  participantSummary: string;
}

export interface ChatCallsResult {
  calls: ChatCallItem[];
  error: string;
}

export interface ChatCallParticipantItem {
  userId: string;
  displayName: string;
  handle: string;
  state: string;
}

export interface ChatCallDetail {
  id: string;
  conversationId: string;
  startedByName: string;
  startedByHandle: string;
  video: boolean;
  state: string;
  endReason: string;
  durationSeconds: number;
  durationLabel: string;
  startedAtLabel: string;
  roomName: string;
  livekitUrl: string;
  participants: ChatCallParticipantItem[];
  error: string;
}

export interface ChatStartCallResult {
  ok: boolean;
  callId: string;
  conversationId: string;
  roomName: string;
  livekitUrl: string;
  video: boolean;
  error: string;
}

interface ActiveCallCacheEntry {
  callId: string;
  conversationId: string;
  roomName: string;
  livekitUrl: string;
  video: boolean;
}

const conversationCache = new Map<string, ChatConversationInfo>();
const activeCallCache = new Map<string, ActiveCallCacheEntry>();
let clientIdCounter = 0;

registerForget("chat", () => {
  conversationCache.clear();
  activeCallCache.clear();
  clientIdCounter = 0;
});

/** Exposed for unit tests to inspect in-memory cache clearing behavior. */
export function getChatCacheStatsForTests(): {
  conversations: number;
  activeCalls: number;
} {
  return {
    conversations: conversationCache.size,
    activeCalls: activeCallCache.size,
  };
}

const CHAT_TOKULY_ERRORS_JA: Record<string, string> = {
  CONVERSATION_NOT_FOUND: "会話が見つかりませんでした。",
  CONVERSATION_READ_ONLY: "この会話ではメッセージを送信できません。",
  MESSAGE_NOT_FOUND: "メッセージが見つかりませんでした。",
  MESSAGE_NOT_DELETABLE: "このメッセージは削除できません。",
  MESSAGE_EMPTY: "メッセージを入力してください。",
  TEXT_TOO_LONG: "メッセージが長すぎます。",
  DM_NOT_ALLOWED: "相手のプライバシー設定によりチャットを開始できません。",
  CANNOT_MESSAGE_SELF: "自分自身とはチャットを作成できません。",
  NOT_FRIENDS: "ともだちのみ追加できます。",
  NO_MEMBERS: "メンバーを1人以上選択してください。",
  TOO_MANY_MEMBERS: "グループメンバーの上限を超えています。",
  GROUP_NAME_INVALID: "グループ名は1〜50文字で入力してください。",
  REQUEST_PENDING: "相手がリクエストを承認するまで操作が制限されています。",
  NO_PENDING_REQUEST: "保留中のリクエストはありません。",
  TOO_MANY_PINNED: "ピン留めの上限に達しています。",
  NOT_A_GROUP: "この操作はグループチャットでのみ利用できます。",
  CALLS_DISABLED: "このサーバーでは通話機能が無効になっています。",
  CALL_NOT_FOUND: "通話が見つかりませんでした。",
  CALL_ENDED: "この通話はすでに終了しています。",
  CALL_NOT_ALLOWED: "相手のプライバシー設定により発信できません。",
  CALL_IN_PROGRESS: "この会話ではすでに通話が進行中です。",
  CALL_UNAVAILABLE: "通話サーバーに接続できません。しばらくしてから試してください。",
  AI_DISABLED: "このサーバーではAIアシスタントが無効です。",
  BOT_TURNED_OFF: "Tokuly Bot の利用設定がオフになっています。",
};

function chatErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = CHAT_TOKULY_ERRORS_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function nextClientId(authGen: number): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  clientIdCounter += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `exact-chat-${authGen}-${clientIdCounter}-${rand}`;
}

function userDisplayName(user: UserSummary | undefined): string {
  if (!user) return "退会済みユーザー";
  if (user.deleted) return "退会済みユーザー";
  const name = user.displayName.trim();
  if (name) return name;
  return user.handle ? `@${user.handle}` : "ユーザー";
}

function peerMemberOf(conv: Conversation, myId: string): UserSummary | undefined {
  return conv.members.find((m) => m.id !== myId) ?? conv.members[0];
}

function conversationTitle(conv: Conversation, myId: string): string {
  if (conv.kind === ConversationKind.GROUP) {
    return conv.name.trim() || "名称未設定グループ";
  }
  return userDisplayName(peerMemberOf(conv, myId));
}

function conversationKindLabel(kind: ConversationKind): string {
  if (kind === ConversationKind.DIRECT) return "direct";
  if (kind === ConversationKind.GROUP) return "group";
  return "unspecified";
}

function messageKindLabel(kind: MessageKind): string {
  switch (kind) {
    case MessageKind.TEXT:
      return "text";
    case MessageKind.STAMP:
      return "stamp";
    case MessageKind.MEDIA:
      return "media";
    case MessageKind.LOCATION:
      return "location";
    case MessageKind.HELLO:
      return "hello";
    case MessageKind.SYSTEM:
      return "system";
    case MessageKind.CALL:
      return "call";
    case MessageKind.POV_REQUEST:
      return "pov_request";
    default:
      return "unspecified";
  }
}

function memberRoleLabel(role: MemberRole): string {
  switch (role) {
    case MemberRole.OWNER:
      return "owner";
    case MemberRole.ADMIN:
      return "admin";
    default:
      return "member";
  }
}

function callStateLabel(state: CallState): string {
  switch (state) {
    case CallState.RINGING:
      return "ringing";
    case CallState.ACTIVE:
      return "active";
    case CallState.ENDED:
      return "ended";
    default:
      return "unspecified";
  }
}

function callEndReasonLabel(reason: CallEndReason): string {
  switch (reason) {
    case CallEndReason.COMPLETED:
      return "completed";
    case CallEndReason.MISSED:
      return "missed";
    case CallEndReason.DECLINED:
      return "declined";
    case CallEndReason.CANCELLED:
      return "cancelled";
    case CallEndReason.FAILED:
      return "failed";
    default:
      return "unspecified";
  }
}

function callParticipantStateLabel(state: CallParticipantState): string {
  switch (state) {
    case CallParticipantState.RINGING:
      return "ringing";
    case CallParticipantState.JOINED:
      return "joined";
    case CallParticipantState.DECLINED:
      return "declined";
    case CallParticipantState.LEFT:
      return "left";
    case CallParticipantState.MISSED:
      return "missed";
    default:
      return "unspecified";
  }
}

function assetKindLabel(kind: AssetKind): string {
  switch (kind) {
    case AssetKind.IMAGE:
      return "image";
    case AssetKind.VIDEO:
      return "video";
    case AssetKind.AUDIO:
      return "audio";
    case AssetKind.FILE:
      return "file";
    case AssetKind.ANIMATION:
      return "animation";
    default:
      return "file";
  }
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0秒";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins > 0) {
    return `${mins}分${secs < 10 ? "0" : ""}${secs}秒`;
  }
  return `${secs}秒`;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function describeMessageText(msg: Message | undefined): string {
  if (!msg) return "";
  if (msg.deleted) return "送信を取り消しました";
  const trimmed = msg.text.trim();
  if (trimmed) return trimmed;
  switch (msg.kind) {
    case MessageKind.STAMP:
      return msg.stamp?.name ? `スタンプ: ${msg.stamp.name}` : "スタンプを送信しました";
    case MessageKind.MEDIA:
      return msg.attachments.length > 0
        ? `メディア (${msg.attachments.length}件)`
        : "メディアを送信しました";
    case MessageKind.LOCATION:
      return msg.location?.name ? `📍 ${msg.location.name}` : "📍 位置情報を共有しました";
    case MessageKind.HELLO:
      return "👋 ハロー！";
    case MessageKind.CALL:
      return msg.call?.video ? "📹 ビデオ通話" : "📞 音声通話";
    case MessageKind.POV_REQUEST:
      return msg.povRequest?.note ? `📸 POVリクエスト: ${msg.povRequest.note}` : "📸 POVリクエスト";
    case MessageKind.SYSTEM:
      return msg.system?.notice?.ja || msg.system?.text || "システム通知";
    default:
      return "";
  }
}

function mapConversationFilter(filter: string): ConversationFilter {
  switch (filter.trim().toLowerCase()) {
    case "requests":
      return ConversationFilter.REQUESTS;
    case "archived":
      return ConversationFilter.ARCHIVED;
    default:
      return ConversationFilter.INBOX;
  }
}

function mapSharedMediaFilter(filter: string): SharedMediaFilter {
  switch (filter.trim().toLowerCase()) {
    case "audio":
      return SharedMediaFilter.AUDIO;
    case "files":
      return SharedMediaFilter.FILES;
    default:
      return SharedMediaFilter.VISUAL;
  }
}

function mapConversationItem(conv: Conversation, myId: string): ChatConversationItem {
  const peer = peerMemberOf(conv, myId);
  const viewer = conv.viewer;
  const lastMsg = conv.lastMessage;
  const lastActivityMs = timestampToEpochMs(conv.lastActivityAt ?? conv.createdAt);
  const lastSenderName = lastMsg?.sender ? userDisplayName(lastMsg.sender) : "";
  const rawPreview = describeMessageText(lastMsg);
  const prefix =
    lastMsg && lastMsg.sender?.id === myId && rawPreview && !lastMsg.deleted ? "あなた: " : "";
  const title = conversationTitle(conv, myId);
  const subtitle =
    conv.kind === ConversationKind.GROUP
      ? `グループ ・ ${safeInt(conv.memberCount)}人`
      : peer?.handle
        ? `@${peer.handle}`
        : "ダイレクト";
  return {
    id: conv.id ?? "",
    kind: conversationKindLabel(conv.kind),
    title,
    subtitle,
    lastMessageText: conv.activeCallId ? "📞 通話中" : `${prefix}${rawPreview}`,
    lastSenderName,
    lastActivityLabel: formatRelativeDate(lastActivityMs),
    lastActivityMs,
    unreadCount: safeInt(viewer?.unreadCount),
    unreadMentionCount: safeInt(viewer?.unreadMentionCount),
    pinned: Boolean(viewer?.pinned),
    muted: Boolean(viewer?.muted),
    archived: Boolean(viewer?.archived),
    readOnly: Boolean(conv.readOnly),
    isRequestPending: viewer?.requestState === RequestState.PENDING,
    activeCallId: conv.activeCallId ?? "",
    memberCount: safeInt(conv.memberCount),
    peerHandle: conv.kind === ConversationKind.DIRECT ? (peer?.handle ?? "") : "",
    avatarUrl:
      conv.kind === ConversationKind.GROUP ? (conv.icon?.url ?? "") : (peer?.avatar?.url ?? ""),
  };
}

function mapMessageItem(msg: Message, myId: string): ChatMessageItem {
  const createdAtMs = timestampToEpochMs(msg.createdAt);
  const senderName = msg.sender ? userDisplayName(msg.sender) : "システム";
  const reactionSummary = msg.reactions
    .map((r) => `${r.emoji} ${safeInt(r.count)}`)
    .filter((s) => s.trim().length > 0)
    .join("  ");
  const attachmentSummary = msg.attachments
    .map((a) => a.fileName.trim() || assetKindLabel(a.kind))
    .join(", ");
  return {
    id: msg.id ?? "",
    conversationId: msg.conversationId ?? "",
    seq: safeInt(msg.seq),
    senderId: msg.sender?.id ?? "",
    senderName,
    senderHandle: msg.sender?.handle ?? "",
    mine: Boolean(myId && msg.sender?.id === myId),
    kind: messageKindLabel(msg.kind),
    text: describeMessageText(msg),
    replyToText: msg.replyTo
      ? msg.replyTo.unavailable
        ? "利用できないメッセージ"
        : msg.replyTo.text || "メッセージ"
      : "",
    replyToSender: msg.replyTo?.sender ? userDisplayName(msg.replyTo.sender) : "",
    attachmentCount: msg.attachments.length,
    attachmentSummary,
    reactionSummary,
    pinned: Boolean(msg.pinned),
    edited: Boolean(msg.editedAt),
    deleted: Boolean(msg.deleted),
    readCount: safeInt(msg.readCount),
    createdAtMs,
    timeLabel: formatRelativeDate(createdAtMs),
  };
}

function mapMemberItem(member: Member): ChatMemberItem {
  const user = member.user;
  return {
    userId: user?.id ?? "",
    handle: user?.handle ?? "",
    displayName: userDisplayName(user),
    avatarUrl: user?.avatar?.url ?? "",
    role: memberRoleLabel(member.role),
    isBot: Boolean(user?.bot),
    verified: Boolean(user?.verified),
    joinedLabel: formatRelativeDate(timestampToEpochMs(member.joinedAt)),
  };
}

function mapUserToMemberFallback(user: UserSummary): ChatMemberItem {
  return {
    userId: user.id ?? "",
    handle: user.handle ?? "",
    displayName: userDisplayName(user),
    avatarUrl: user.avatar?.url ?? "",
    role: "member",
    isBot: Boolean(user.bot),
    verified: Boolean(user.verified),
    joinedLabel: "",
  };
}

function mapSharedMediaItem(item: SharedMedia): ChatMediaItem {
  const att = item.attachment;
  const sizeBytes = safeInt(att?.sizeBytes);
  return {
    messageId: item.messageId ?? "",
    seq: safeInt(item.seq),
    senderId: item.senderId ?? "",
    assetId: att?.assetId ?? "",
    kind: att ? assetKindLabel(att.kind) : "file",
    fileName: att?.fileName ?? "ファイル",
    contentType: att?.contentType ?? "",
    url: att?.url ?? "",
    previewUrl: att?.image?.url || att?.video?.poster?.url || att?.url || "",
    sizeLabel: formatBytes(sizeBytes),
    createdAtLabel: formatRelativeDate(timestampToEpochMs(item.createdAt)),
  };
}

function mapCallItem(call: Call, myId: string): ChatCallItem {
  const startedAtMs = timestampToEpochMs(call.startedAt);
  const outgoing = Boolean(myId && call.startedBy?.id === myId);
  const myParticipant = myId ? call.participants.find((p) => p.user?.id === myId) : undefined;
  const missed =
    (!outgoing && call.endReason === CallEndReason.MISSED) ||
    myParticipant?.state === CallParticipantState.MISSED;
  const durationSeconds = safeInt(call.durationSeconds);
  const participantNames = call.participants
    .map((p) => userDisplayName(p.user))
    .filter((n) => n.length > 0);
  return {
    id: call.id ?? "",
    conversationId: call.conversationId ?? "",
    startedById: call.startedBy?.id ?? "",
    startedByName: userDisplayName(call.startedBy),
    startedByHandle: call.startedBy?.handle ?? "",
    video: Boolean(call.video),
    state: callStateLabel(call.state),
    endReason: callEndReasonLabel(call.endReason),
    durationSeconds,
    durationLabel: formatDuration(durationSeconds),
    startedAtLabel: formatRelativeDate(startedAtMs),
    startedAtMs,
    outgoing,
    missed,
    participantSummary: participantNames.join("、"),
  };
}

function parseMemberIds(raw: string): string[] {
  return raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter((s, idx, arr) => s.length > 0 && arr.indexOf(s) === idx);
}

/** Loads the active user's conversations and unread counters for the selected filter tab. */
export async function chatLoadConversations(
  args: [string],
  store: Store,
): Promise<ChatConversationsResult> {
  const [filter] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      conversations: [],
      unreadInbox: 0,
      unreadRequests: 0,
      unreadArchived: 0,
      totalBadge: 0,
      error: "ログインが必要です。",
    };
  }
  try {
    const res = await callAuthedUnary(store, ConversationService.method.listConversations, {
      filter: mapConversationFilter(filter),
      page: { limit: 30, cursor: "" },
    });
    const conversations = res.conversations.map((c) => mapConversationItem(c, ctx.accountId));
    return {
      conversations,
      unreadInbox: safeInt(res.unread?.unreadConversations),
      unreadRequests: safeInt(res.unread?.pendingRequests),
      unreadArchived: safeInt(res.unread?.archivedUnread),
      totalBadge: safeInt(res.unread?.badge),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      conversations: [],
      unreadInbox: 0,
      unreadRequests: 0,
      unreadArchived: 0,
      totalBadge: 0,
      error: chatErrorMessage(error),
    };
  }
}

/** Loads the signed-in user's friends list for starting a new direct or group chat. */
export async function chatLoadFriends(args: [string], store: Store): Promise<ChatFriendsResult> {
  const [query] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { friends: [], error: "ログインが必要です。" };
  }
  try {
    const res = await callAuthedUnary(store, FriendService.method.listFriends, {
      userId: "",
      query: query.trim(),
      page: { limit: 30, cursor: "" },
    });
    const friends: ChatFriendItem[] = res.friends.map((f) => ({
      userId: f.user?.id ?? "",
      handle: f.user?.handle ?? "",
      displayName: userDisplayName(f.user),
      avatarUrl: f.user?.avatar?.url ?? "",
      nickname: f.nickname ?? "",
    }));
    return { friends, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { friends: [], error: chatErrorMessage(error) };
  }
}

/** Opens a direct chat, creates a group chat, or opens Tokuly Bot conversation. */
export async function chatCreateConversation(
  args: [string, string, string],
  store: Store,
): Promise<ChatCreateResult> {
  const [mode, groupName, memberIdsCsv] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, conversationId: "", title: "", error: "ログインが必要です。" };
  }
  const normalizedMode = mode.trim().toLowerCase();
  try {
    if (normalizedMode === "bot") {
      const res = await callAuthedUnary(store, AssistService.method.openBotConversation, {});
      const conv = res.conversation;
      return {
        ok: Boolean(conv?.id),
        conversationId: conv?.id ?? "",
        title: conv ? conversationTitle(conv, ctx.accountId) : "Tokuly Bot",
        error: conv?.id ? "" : "Botとの会話を開始できませんでした。",
      };
    }

    const memberIds = parseMemberIds(memberIdsCsv);
    if (memberIds.length === 0) {
      return {
        ok: false,
        conversationId: "",
        title: "",
        error: "相手を選択するかユーザーIDを入力してください。",
      };
    }

    if (normalizedMode === "group" || memberIds.length > 1) {
      const trimmedName = groupName.trim() || "新しいグループ";
      const res = await callAuthedUnary(store, ConversationService.method.createGroup, {
        name: trimmedName,
        memberIds,
        iconAssetId: "",
      });
      const conv = res.conversation;
      return {
        ok: Boolean(conv?.id),
        conversationId: conv?.id ?? "",
        title: conv ? conversationTitle(conv, ctx.accountId) : trimmedName,
        error: conv?.id ? "" : "グループを作成できませんでした。",
      };
    }

    const targetId = memberIds[0] ?? "";
    const res = await callAuthedUnary(store, ConversationService.method.openDirect, {
      userId: targetId,
    });
    const conv = res.conversation;
    return {
      ok: Boolean(conv?.id),
      conversationId: conv?.id ?? "",
      title: conv ? conversationTitle(conv, ctx.accountId) : "",
      error: conv?.id ? "" : "チャットを開始できませんでした。",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, conversationId: "", title: "", error: chatErrorMessage(error) };
  }
}

/** Loads a page of messages in a conversation (oldest first). */
export async function chatLoadMessages(
  args: [string, string],
  store: Store,
): Promise<ChatMessagesResult> {
  const [conversationId, beforeCursor] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      messages: [],
      olderCursor: "",
      hasOlder: false,
      newerCursor: "",
      hasNewer: false,
      error: "ログインが必要です。",
    };
  }
  const id = conversationId.trim();
  if (!id) {
    return {
      messages: [],
      olderCursor: "",
      hasOlder: false,
      newerCursor: "",
      hasNewer: false,
      error: "会話IDが指定されていません。",
    };
  }
  try {
    const res = await callAuthedUnary(store, MessageService.method.listMessages, {
      conversationId: id,
      limit: 40,
      position: beforeCursor.trim()
        ? { case: "before", value: beforeCursor.trim() }
        : { case: undefined, value: undefined },
    });
    return {
      messages: res.messages.map((m) => mapMessageItem(m, ctx.accountId)),
      olderCursor: res.olderCursor ?? "",
      hasOlder: Boolean(res.hasOlder),
      newerCursor: res.newerCursor ?? "",
      hasNewer: Boolean(res.hasNewer),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      messages: [],
      olderCursor: "",
      hasOlder: false,
      newerCursor: "",
      hasNewer: false,
      error: chatErrorMessage(error),
    };
  }
}

/** Sends a text message (optionally replying to a message) with an idempotent client_id. */
export async function chatSendMessage(
  args: [string, string, string],
  store: Store,
): Promise<ChatSendResult> {
  const [conversationId, text, replyToMessageId] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, messageId: "", error: "ログインが必要です。" };
  }
  const id = conversationId.trim();
  const body = text.trim();
  if (!id) {
    return { ok: false, messageId: "", error: "会話が見つかりません。" };
  }
  if (!body) {
    return { ok: false, messageId: "", error: "メッセージを入力してください。" };
  }
  try {
    const res = await callAuthedUnary(store, MessageService.method.sendMessage, {
      conversationId: id,
      clientId: nextClientId(ctx.authGen),
      text: body,
      stampId: "",
      attachmentAssetIds: [],
      replyToMessageId: replyToMessageId.trim(),
    });
    return {
      ok: true,
      messageId: res.message?.id ?? "",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, messageId: "", error: chatErrorMessage(error) };
  }
}

/** Deletes (unsends) a message for everyone in the conversation. */
export async function chatDeleteMessage(args: [string], store: Store): Promise<ReplyShape> {
  const [messageId] = args;
  const id = messageId.trim();
  if (!id) {
    return { ok: false, error: "対象のメッセージが見つかりません。" };
  }
  try {
    await callAuthedUnary(store, MessageService.method.deleteMessage, {
      messageId: id,
    });
    return okReply();
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: chatErrorMessage(error) };
  }
}

/** Marks messages in a conversation as read up to `messageId` (or latest when empty). */
export async function chatMarkRead(
  args: [string, string],
  store: Store,
): Promise<ChatMarkReadResult> {
  const [conversationId, messageId] = args;
  const id = conversationId.trim();
  if (!id) {
    return { ok: false, readSeq: 0, unreadCount: 0, error: "会話IDが指定されていません。" };
  }
  try {
    const res = await callAuthedUnary(store, ConversationService.method.markRead, {
      conversationId: id,
      messageId: messageId.trim(),
    });
    return {
      ok: true,
      readSeq: safeInt(res.readSeq),
      unreadCount: safeInt(res.unreadCount),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, readSeq: 0, unreadCount: 0, error: chatErrorMessage(error) };
  }
}

function emptyConversationInfo(id: string, error: string): ChatConversationInfo {
  return {
    id,
    kind: "unspecified",
    title: "",
    memberCount: 0,
    readOnly: false,
    pinned: false,
    muted: false,
    archived: false,
    isRequestPending: false,
    requestMessagesLeft: -1,
    activeCallId: "",
    peerHandle: "",
    lastSeq: 0,
    readSeq: 0,
    presentCount: 0,
    members: [],
    error,
  };
}

/** Loads conversation metadata, viewer state, active call, and member roster. */
export async function chatLoadConversationInfo(
  args: [string],
  store: Store,
): Promise<ChatConversationInfo> {
  const [conversationId] = args;
  const id = conversationId.trim();
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyConversationInfo(id, "ログインが必要です。");
  }
  if (!id) {
    return emptyConversationInfo("", "会話IDが指定されていません。");
  }
  try {
    const res = await callAuthedUnary(store, ConversationService.method.getConversation, {
      conversationId: id,
    });
    const conv = res.conversation;
    if (!conv) {
      return emptyConversationInfo(id, "会話が見つかりませんでした。");
    }

    let members: ChatMemberItem[] = conv.members.map(mapUserToMemberFallback);
    try {
      const membersRes = await callAuthedUnary(store, ConversationService.method.listMembers, {
        conversationId: id,
        page: { limit: 50, cursor: "" },
      });
      if (membersRes.members.length > 0) {
        members = membersRes.members.map(mapMemberItem);
      }
    } catch (memberErr) {
      if (isBakeError(memberErr)) throw memberErr;
      // Fallback to conversation.members summary when ListMembers is unavailable.
    }

    const peer = peerMemberOf(conv, ctx.accountId);
    const info: ChatConversationInfo = {
      id: conv.id ?? id,
      kind: conversationKindLabel(conv.kind),
      title: conversationTitle(conv, ctx.accountId),
      memberCount: safeInt(conv.memberCount) || members.length,
      readOnly: Boolean(conv.readOnly),
      pinned: Boolean(conv.viewer?.pinned),
      muted: Boolean(conv.viewer?.muted),
      archived: Boolean(conv.viewer?.archived),
      isRequestPending: conv.viewer?.requestState === RequestState.PENDING,
      requestMessagesLeft: conv.viewer ? safeInt(conv.viewer.requestMessagesLeft) : -1,
      activeCallId: res.activeCall?.id || conv.activeCallId || "",
      peerHandle: conv.kind === ConversationKind.DIRECT ? (peer?.handle ?? "") : "",
      lastSeq: safeInt(conv.lastSeq),
      readSeq: safeInt(conv.viewer?.readSeq),
      presentCount: res.presentUserIds.length,
      members,
      error: "",
    };
    conversationCache.set(info.id, info);
    return info;
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyConversationInfo(id, chatErrorMessage(error));
  }
}

/** Updates pinned, muted, and archived flags for a conversation. */
export async function chatUpdatePreferences(
  args: [string, boolean, boolean, boolean],
  store: Store,
): Promise<ReplyShape> {
  const [conversationId, pinned, muted, archived] = args;
  const id = conversationId.trim();
  if (!id) {
    return { ok: false, error: "会話IDが指定されていません。" };
  }
  try {
    await callAuthedUnary(store, ConversationService.method.updatePreferences, {
      conversationId: id,
      pinned: Boolean(pinned),
      muted: Boolean(muted),
      archived: Boolean(archived),
    });
    return okReply();
  } catch (error) {
    if (isBakeError(error)) throw error;
    return errReply(new RpcError("unknown", chatErrorMessage(error)));
  }
}

/** Accepts or declines an incoming message request. */
export async function chatRespondRequest(
  args: [string, boolean],
  store: Store,
): Promise<ReplyShape> {
  const [conversationId, accept] = args;
  const id = conversationId.trim();
  if (!id) {
    return { ok: false, error: "会話IDが指定されていません。" };
  }
  try {
    await callAuthedUnary(store, ConversationService.method.respondToRequest, {
      conversationId: id,
      accept: Boolean(accept),
    });
    return okReply();
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: chatErrorMessage(error) };
  }
}

/** Leaves a group conversation or hides a direct conversation. */
export async function chatLeaveConversation(
  args: [string, string],
  store: Store,
): Promise<ReplyShape> {
  const [conversationId, kind] = args;
  const id = conversationId.trim();
  if (!id) {
    return { ok: false, error: "会話IDが指定されていません。" };
  }
  try {
    if (kind === "group") {
      await callAuthedUnary(store, ConversationService.method.leaveConversation, {
        conversationId: id,
      });
    } else {
      await callAuthedUnary(store, ConversationService.method.hideConversation, {
        conversationId: id,
        clearHistory: false,
      });
    }
    conversationCache.delete(id);
    return okReply();
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: chatErrorMessage(error) };
  }
}

/** Loads shared photos/videos, audio, or files in a conversation. */
export async function chatLoadSharedMedia(
  args: [string, string],
  store: Store,
): Promise<ChatSharedMediaResult> {
  const [conversationId, filter] = args;
  const id = conversationId.trim();
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { items: [], error: "ログインが必要です。" };
  }
  if (!id) {
    return { items: [], error: "会話IDが指定されていません。" };
  }
  try {
    const res = await callAuthedUnary(store, MessageService.method.listSharedMedia, {
      conversationId: id,
      filter: mapSharedMediaFilter(filter),
      page: { limit: 40, cursor: "" },
    });
    return {
      items: res.items.map(mapSharedMediaItem),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { items: [], error: chatErrorMessage(error) };
  }
}

/** Loads call history across all conversations (`all` or `missed`). */
export async function chatLoadCalls(args: [string], store: Store): Promise<ChatCallsResult> {
  const [filter] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { calls: [], error: "ログインが必要です。" };
  }
  try {
    const res = await callAuthedUnary(store, CallService.method.listCalls, {
      missedOnly: filter.trim().toLowerCase() === "missed",
      page: { limit: 30, cursor: "" },
    });
    return {
      calls: res.calls.map((c) => mapCallItem(c, ctx.accountId)),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { calls: [], error: chatErrorMessage(error) };
  }
}

/** Loads details and LiveKit room metadata for a single call. */
export async function chatLoadCallDetail(args: [string], store: Store): Promise<ChatCallDetail> {
  const [callId] = args;
  const id = callId.trim();
  const cached = activeCallCache.get(id);
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      id,
      conversationId: cached?.conversationId ?? "",
      startedByName: "",
      startedByHandle: "",
      video: cached?.video ?? false,
      state: "unspecified",
      endReason: "unspecified",
      durationSeconds: 0,
      durationLabel: "0秒",
      startedAtLabel: "",
      roomName: cached?.roomName ?? "",
      livekitUrl: cached?.livekitUrl ?? "",
      participants: [],
      error: "ログインが必要です。",
    };
  }
  if (!id) {
    return {
      id: "",
      conversationId: "",
      startedByName: "",
      startedByHandle: "",
      video: false,
      state: "unspecified",
      endReason: "unspecified",
      durationSeconds: 0,
      durationLabel: "0秒",
      startedAtLabel: "",
      roomName: "",
      livekitUrl: "",
      participants: [],
      error: "通話IDが指定されていません。",
    };
  }
  try {
    const res = await callAuthedUnary(store, CallService.method.getCall, { callId: id });
    const call = res.call;
    if (!call) {
      return {
        id,
        conversationId: cached?.conversationId ?? "",
        startedByName: "",
        startedByHandle: "",
        video: cached?.video ?? false,
        state: "unspecified",
        endReason: "unspecified",
        durationSeconds: 0,
        durationLabel: "0秒",
        startedAtLabel: "",
        roomName: cached?.roomName ?? "",
        livekitUrl: cached?.livekitUrl ?? "",
        participants: [],
        error: "通話が見つかりませんでした。",
      };
    }
    const durationSeconds = safeInt(call.durationSeconds);
    return {
      id: call.id ?? id,
      conversationId: call.conversationId ?? "",
      startedByName: userDisplayName(call.startedBy),
      startedByHandle: call.startedBy?.handle ?? "",
      video: Boolean(call.video),
      state: callStateLabel(call.state),
      endReason: callEndReasonLabel(call.endReason),
      durationSeconds,
      durationLabel: formatDuration(durationSeconds),
      startedAtLabel: formatRelativeDate(timestampToEpochMs(call.startedAt)),
      roomName: cached?.roomName ?? "",
      livekitUrl: cached?.livekitUrl ?? "",
      participants: call.participants.map((p) => ({
        userId: p.user?.id ?? "",
        displayName: userDisplayName(p.user),
        handle: p.user?.handle ?? "",
        state: callParticipantStateLabel(p.state),
      })),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      id,
      conversationId: cached?.conversationId ?? "",
      startedByName: "",
      startedByHandle: "",
      video: cached?.video ?? false,
      state: "unspecified",
      endReason: "unspecified",
      durationSeconds: 0,
      durationLabel: "0秒",
      startedAtLabel: "",
      roomName: cached?.roomName ?? "",
      livekitUrl: cached?.livekitUrl ?? "",
      participants: [],
      error: chatErrorMessage(error),
    };
  }
}

/** Starts a voice or video call in a conversation and stores its LiveKit session metadata. */
export async function chatStartCall(
  args: [string, boolean],
  store: Store,
  _storage?: Storage,
  native?: NativeModule | null,
): Promise<ChatStartCallResult> {
  const [conversationId, video] = args;
  const id = conversationId.trim();
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      callId: "",
      conversationId: id,
      roomName: "",
      livekitUrl: "",
      video: Boolean(video),
      error: "ログインが必要です。",
    };
  }
  if (!id) {
    return {
      ok: false,
      callId: "",
      conversationId: "",
      roomName: "",
      livekitUrl: "",
      video: Boolean(video),
      error: "会話IDが指定されていません。",
    };
  }
  try {
    const res = await callAuthedUnary(store, CallService.method.startCall, {
      conversationId: id,
      video: Boolean(video),
    });
    const callId = res.call?.id ?? "";
    const roomName = res.credentials?.room ?? "";
    const livekitUrl = res.credentials?.url ?? "";
    const isVideo = Boolean(res.call?.video ?? video);
    if (callId) {
      activeCallCache.set(callId, {
        callId,
        conversationId: id,
        roomName,
        livekitUrl,
        video: isVideo,
      });
      if (native?.available) {
        const startedMs = timestampToEpochMs(res.call?.startedAt);
        await scheduleNativeCallDeadline(
          native,
          callId,
          startedMs > 0 ? startedMs + 45_000 : 45_000,
        );
      }
    }
    return {
      ok: Boolean(callId),
      callId,
      conversationId: id,
      roomName,
      livekitUrl,
      video: isVideo,
      error: callId ? "" : "通話を開始できませんでした。",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      callId: "",
      conversationId: id,
      roomName: "",
      livekitUrl: "",
      video: Boolean(video),
      error: chatErrorMessage(error),
    };
  }
}

/** Joins an ongoing or ringing call and caches its LiveKit session metadata. */
export async function chatJoinCall(
  args: [string],
  store: Store,
  _storage?: Storage,
  native?: NativeModule | null,
): Promise<ChatStartCallResult> {
  const [callId] = args;
  const id = callId.trim();
  if (!id) {
    return {
      ok: false,
      callId: "",
      conversationId: "",
      roomName: "",
      livekitUrl: "",
      video: false,
      error: "通話IDが指定されていません。",
    };
  }
  try {
    const res = await callAuthedUnary(store, CallService.method.joinCall, { callId: id });
    const resolvedId = res.call?.id || id;
    const convId = res.call?.conversationId ?? "";
    const roomName = res.credentials?.room ?? "";
    const livekitUrl = res.credentials?.url ?? "";
    const isVideo = Boolean(res.call?.video);
    activeCallCache.set(resolvedId, {
      callId: resolvedId,
      conversationId: convId,
      roomName,
      livekitUrl,
      video: isVideo,
    });
    if (native?.available) {
      await cancelNativeCallDeadline(native, resolvedId);
    }
    return {
      ok: true,
      callId: resolvedId,
      conversationId: convId,
      roomName,
      livekitUrl,
      video: isVideo,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      callId: id,
      conversationId: "",
      roomName: "",
      livekitUrl: "",
      video: false,
      error: chatErrorMessage(error),
    };
  }
}

/** Leaves/ends an active call via CallService.LeaveCall and clears its cached state. */
export async function chatEndCall(
  args: [string],
  store: Store,
  _storage?: Storage,
  native?: NativeModule | null,
): Promise<ReplyShape> {
  const [callId] = args;
  const id = callId.trim();
  if (!id) {
    return { ok: false, error: "通話IDが指定されていません。" };
  }
  try {
    await callAuthedUnary(store, CallService.method.leaveCall, { callId: id });
    activeCallCache.delete(id);
    if (native?.available) {
      await cancelNativeCallDeadline(native, id);
    }
    return okReply();
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: chatErrorMessage(error) };
  }
}

export const chatHandlers = {
  chatLoadConversations,
  chatLoadFriends,
  chatCreateConversation,
  chatLoadMessages,
  chatSendMessage,
  chatDeleteMessage,
  chatMarkRead,
  chatLoadConversationInfo,
  chatUpdatePreferences,
  chatRespondRequest,
  chatLeaveConversation,
  chatLoadSharedMedia,
  chatLoadCalls,
  chatLoadCallDetail,
  chatStartCall,
  chatJoinCall,
  chatEndCall,
} as const;
