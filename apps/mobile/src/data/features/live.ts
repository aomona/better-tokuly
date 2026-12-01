import type { Store } from "../../../app.contract.d.ts";
import { Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  ArchiveStatus,
  type ChatMessage,
  ChatMessageKind,
  ChatNoticeKind,
  ChatRole,
  EndReason,
  type GiftTier,
  LinkPolicy,
  LiveChatService,
  LiveGiftService,
  LivePollService,
  LiveStreamService,
  type Poll,
  type Stream,
  StreamStatus,
  type StreamSummary,
  type Supporter,
} from "../../../gen/tokuly/live/v1/live_pb.ts";
import { VideoCategory } from "../../../gen/tokuly/video/v1/video_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface LiveStreamItem {
  id: string;
  shortId: string;
  title: string;
  thumbnailUrl: string;
  channelId: string;
  channelHandle: string;
  channelName: string;
  channelIconUrl: string;
  channelVerified: boolean;
  status: string;
  statusLabel: string;
  visibility: string;
  visibilityLabel: string;
  category: number;
  categoryLabel: string;
  game: string;
  viewerCount: number;
  peakViewerCount: number;
  likeCount: number;
  lowLatency: boolean;
  scheduledAtMs: number;
  scheduledAtLabel: string;
  startedAtMs: number;
  startedAtLabel: string;
  endedAtMs: number;
  endedAtLabel: string;
  isFriendStream: boolean;
}

export interface LiveListResult {
  tab: string;
  friendStreams: LiveStreamItem[];
  subscribedStreams: LiveStreamItem[];
  streams: LiveStreamItem[];
  totalCount: number;
  error: string;
}

export interface LiveChatMessageItem {
  id: string;
  kind: string;
  authorName: string;
  authorHandle: string;
  role: string;
  roleLabel: string;
  text: string;
  giftCoins: number;
  giftTier: number;
  stampName: string;
  noticeText: string;
  offsetMs: number;
  createdAtLabel: string;
  isOwner: boolean;
  isModerator: boolean;
  isGift: boolean;
  isNotice: boolean;
}

export interface LivePollOptionItem {
  index: number;
  text: string;
  voteCount: number;
  percent: number;
  selected: boolean;
}

export interface LiveGiftTierItem {
  level: number;
  minCoins: number;
  color: string;
  backgroundColor: string;
  textColor: string;
  maxMessageLength: number;
  highlightSeconds: number;
}

export interface LiveSupporterItem {
  userId: string;
  handle: string;
  displayName: string;
  coins: number;
  giftCount: number;
}

export interface LiveRoomDetail {
  found: boolean;
  id: string;
  shortId: string;
  title: string;
  description: string;
  tagsText: string;
  thumbnailUrl: string;
  channelId: string;
  channelHandle: string;
  channelName: string;
  channelIconUrl: string;
  channelVerified: boolean;
  subscriberCount: number;
  status: string;
  statusLabel: string;
  visibility: string;
  visibilityLabel: string;
  category: number;
  categoryLabel: string;
  game: string;
  viewerCount: number;
  peakViewerCount: number;
  likeCount: number;
  lowLatency: boolean;
  dvrEnabled: boolean;
  autoArchive: boolean;
  archiveStatus: string;
  archiveStatusLabel: string;
  archiveVideoId: string;
  raidTargetStreamId: string;
  scheduledAtLabel: string;
  startedAtLabel: string;
  endedAtLabel: string;
  realtimeTopic: string;
  reportIntervalSeconds: number;
  hasPlayback: boolean;
  hlsUrl: string;
  whepUrl: string;
  isOwner: boolean;
  isModerator: boolean;
  subscribed: boolean;
  reminderSet: boolean;
  canChat: boolean;
  chatBlockReason: string;
  chatBlockMessage: string;
  slowModeSeconds: number;
  chatEnabled: boolean;
  linksAllowed: boolean;
  stampsEnabled: boolean;
  encoderConnected: boolean;
  encoderProtocol: string;
  autoStart: boolean;
  giftCoinsTotal: number;
  giftCountTotal: number;
  endReasonLabel: string;
  whipUrl: string;
  rtmpServerUrl: string;
  giftsEnabled: boolean;
  giftsAgeRestricted: boolean;
  giftsMinorBlocked: boolean;
  giftsAllowed: boolean;
  giftsSafetyNotice: string;
  pinnedMessageId: string;
  pinnedAuthorName: string;
  pinnedText: string;
  hasActivePoll: boolean;
  pollId: string;
  pollQuestion: string;
  pollTotalVotes: number;
  pollViewerChoice: number;
  pollClosed: boolean;
  pollEndsAtLabel: string;
  pollOptions: LivePollOptionItem[];
  messages: LiveChatMessageItem[];
  highlightedGifts: LiveChatMessageItem[];
  giftTiers: LiveGiftTierItem[];
  topSupporters: LiveSupporterItem[];
  error: string;
}

export interface LiveStartStreamResult {
  ok: boolean;
  streamId: string;
  shortId: string;
  title: string;
  status: string;
  statusLabel: string;
  whipUrl: string;
  rtmpServerUrl: string;
  streamName: string;
  giftsEnabled: boolean;
  giftsAgeRestricted: boolean;
  error: string;
}

export interface LiveEndStreamResult {
  ok: boolean;
  streamId: string;
  status: string;
  statusLabel: string;
  endReasonLabel: string;
  error: string;
}

export interface LiveSendChatResult {
  ok: boolean;
  messageId: string;
  text: string;
  error: string;
}

export interface LiveVotePollResult {
  ok: boolean;
  pollId: string;
  viewerChoice: number;
  totalVotes: number;
  error: string;
}

export interface LiveSendGiftResult {
  ok: boolean;
  giftId: string;
  coins: number;
  balance: number;
  error: string;
}

export interface LiveRuntimeSnapshot {
  accountId: string;
  activeStreamId: string;
  knownStreamIds: string[];
  giftSeq: number;
  lastGiftId: string;
}

const runtimeState: LiveRuntimeSnapshot = {
  accountId: "",
  activeStreamId: "",
  knownStreamIds: [],
  giftSeq: 0,
  lastGiftId: "",
};

function resetLiveRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.activeStreamId = "";
  runtimeState.knownStreamIds = [];
  runtimeState.giftSeq = 0;
  runtimeState.lastGiftId = "";
}

function syncRuntimeAccount(store: Store): void {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetLiveRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
}

function recordKnownStreamId(streamId: string): void {
  if (!streamId) return;
  if (!runtimeState.knownStreamIds.includes(streamId)) {
    runtimeState.knownStreamIds = [...runtimeState.knownStreamIds.slice(-19), streamId];
  }
}

registerForget("live", () => {
  resetLiveRuntimeState();
});

/** Exposes in-memory runtime state for unit tests verifying `runForget()` cleanup. */
export function getLiveRuntimeSnapshotForTests(): LiveRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    activeStreamId: runtimeState.activeStreamId,
    knownStreamIds: [...runtimeState.knownStreamIds],
    giftSeq: runtimeState.giftSeq,
    lastGiftId: runtimeState.lastGiftId,
  };
}

const LIVE_TOKULY_ERRORS_JA: Record<string, string> = {
  STREAM_NOT_FOUND: "この配信は見つかりませんでした。",
  STREAM_ENDED: "この配信はすでに終了しています。",
  STREAM_NOT_LIVE: "この操作は配信中のみ行えます。",
  STREAM_ALREADY_STARTED: "この配信はすでに開始されています。",
  STREAM_LIMIT_REACHED: "同時に作成できる配信数の上限に達しています。",
  CHANNEL_NOT_FOUND: "チャンネルが見つかりませんでした。",
  CHANNEL_REQUIRED: "配信するには、まずチャンネルを作成してください。",
  TITLE_INVALID: "タイトルは1〜100文字で入力してください。",
  DESCRIPTION_TOO_LONG: "説明が長すぎます。",
  TAGS_INVALID: "タグの数または長さが上限を超えています。",
  GAME_INVALID: "ゲームタイトルが長すぎます。",
  CATEGORY_INVALID: "ジャンルを選び直してください。",
  VISIBILITY_INVALID: "公開範囲の設定が正しくありません。",
  SCHEDULE_INVALID: "開始日時は現在より後で1年以内にしてください。",
  ENCODER_NOT_CONNECTED: "配信ソフトやカメラ映像がまだ接続されていません。",
  MEDIA_SERVER_NOT_CONFIGURED: "メディアサーバーが設定されていないため接続情報を取得できません。",
  CHAT_DISABLED: "いまチャットは閉じられています。",
  CHAT_NOT_ALLOWED: "このチャットには参加できません。",
  CHAT_BANNED: "このチャンネルのチャットには参加できません。",
  CHAT_TIMED_OUT: "タイムアウト中のためコメントできません。",
  MEMBERS_ONLY: "アカウント作成後しばらくするとコメントできます。",
  SUBSCRIBERS_ONLY: "チャンネル登録者のみコメントできます。",
  MESSAGE_INVALID: "コメントは1〜200文字で入力してください。",
  MESSAGE_BLOCKED: "禁止ワードが含まれているため送信できません。",
  LINKS_NOT_ALLOWED: "このチャットではリンクを送信できません。",
  STAMPS_DISABLED: "このチャットではスタンプが許可されていません。",
  SLOW_MODE: "低速モード中です。少し待ってから送信してください。",
  POLL_NOT_FOUND: "このアンケートは見つかりませんでした。",
  POLL_CLOSED: "このアンケートは締め切られました。",
  POLL_OPTION_INVALID: "有効な選択肢を選んでください。",
  ALREADY_VOTED: "すでに投票済みです。",
  GIFTS_DISABLED: "この配信ではギフトを利用できません。",
  GIFT_OWN_STREAM: "自分の配信にはギフトを贈れません。",
  GIFT_AMOUNT_INVALID: "ギフトのコイン数が範囲外です。",
  GIFT_MESSAGE_TOO_LONG: "ギフトのメッセージが長すぎます。",
  GIFT_MESSAGE_INVALID: "ギフトのメッセージを確認してください。",
  INSUFFICIENT_COINS: "コインが不足しています。",
  IDEMPOTENCY_KEY_INVALID: "うまく送信できませんでした。もう一度お試しください。",
  GIFT_RETURNED: "配信が削除されたためコインは返却されました。",
};

function liveErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = LIVE_TOKULY_ERRORS_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function streamStatusCode(status: StreamStatus | undefined): string {
  switch (status) {
    case StreamStatus.UPCOMING:
      return "upcoming";
    case StreamStatus.LIVE:
      return "live";
    case StreamStatus.ENDED:
      return "ended";
    default:
      return "unknown";
  }
}

function streamStatusLabel(status: StreamStatus | undefined): string {
  switch (status) {
    case StreamStatus.UPCOMING:
      return "配信予定";
    case StreamStatus.LIVE:
      return "配信中";
    case StreamStatus.ENDED:
      return "終了";
    default:
      return "";
  }
}

function visibilityCode(visibility: Visibility | undefined): string {
  switch (visibility) {
    case Visibility.PUBLIC:
      return "public";
    case Visibility.NO_FEED:
      return "no_feed";
    case Visibility.UNLISTED:
      return "unlisted";
    case Visibility.FRIENDS:
      return "friends";
    case Visibility.PRIVATE:
      return "private";
    case Visibility.FOLLOWERS:
      return "followers";
    case Visibility.CLOSE_FRIENDS:
      return "close_friends";
    case Visibility.CIRCLE:
      return "circle";
    default:
      return "public";
  }
}

function visibilityLabel(visibility: Visibility | undefined): string {
  switch (visibility) {
    case Visibility.PUBLIC:
      return "公開";
    case Visibility.NO_FEED:
      return "フィード非表示";
    case Visibility.UNLISTED:
      return "リンク限定";
    case Visibility.FRIENDS:
      return "ともだち限定";
    case Visibility.PRIVATE:
      return "自分のみ";
    case Visibility.FOLLOWERS:
      return "フォロワー限定";
    case Visibility.CLOSE_FRIENDS:
      return "親しいともだち";
    case Visibility.CIRCLE:
      return "サークル限定";
    default:
      return "公開";
  }
}

function categoryLabel(category: VideoCategory | undefined): string {
  switch (category) {
    case VideoCategory.GAMING:
      return "ゲーム";
    case VideoCategory.TALK:
      return "雑談";
    case VideoCategory.MUSIC:
      return "音楽";
    case VideoCategory.ENTERTAINMENT:
      return "エンタメ";
    case VideoCategory.DAILY_LIFE:
      return "日常";
    case VideoCategory.TRAVEL:
      return "旅行";
    case VideoCategory.FOOD:
      return "グルメ";
    case VideoCategory.SPORTS:
      return "スポーツ";
    case VideoCategory.EDUCATION:
      return "勉強";
    case VideoCategory.TECH:
      return "テック";
    case VideoCategory.ART:
      return "アート";
    case VideoCategory.PETS:
      return "ペット";
    case VideoCategory.NEWS:
      return "ニュース";
    case VideoCategory.OTHER:
      return "その他";
    default:
      return "指定なし";
  }
}

function archiveStatusCode(status: ArchiveStatus | undefined): string {
  switch (status) {
    case ArchiveStatus.NONE:
      return "none";
    case ArchiveStatus.PENDING:
      return "pending";
    case ArchiveStatus.PROCESSING:
      return "processing";
    case ArchiveStatus.READY:
      return "ready";
    case ArchiveStatus.FAILED:
      return "failed";
    default:
      return "none";
  }
}

function archiveStatusLabel(status: ArchiveStatus | undefined): string {
  switch (status) {
    case ArchiveStatus.PENDING:
    case ArchiveStatus.PROCESSING:
      return "アーカイブを準備中";
    case ArchiveStatus.READY:
      return "アーカイブ公開済み";
    case ArchiveStatus.FAILED:
      return "アーカイブの作成に失敗";
    default:
      return "";
  }
}

function endReasonLabel(reason: EndReason | undefined): string {
  switch (reason) {
    case EndReason.STREAMER:
      return "配信者が終了しました";
    case EndReason.ENCODER_GONE:
      return "映像の受信が途切れたため終了しました";
    case EndReason.TOO_LONG:
      return "配信時間の上限に達したため終了しました";
    case EndReason.RAID:
      return "レイドにより終了しました";
    case EndReason.REMOVED:
      return "モデレーションにより終了しました";
    default:
      return "";
  }
}

function chatRoleCode(role: ChatRole | undefined): string {
  switch (role) {
    case ChatRole.OWNER:
      return "owner";
    case ChatRole.MODERATOR:
      return "moderator";
    case ChatRole.SUBSCRIBER:
      return "subscriber";
    case ChatRole.VIEWER:
      return "viewer";
    default:
      return "viewer";
  }
}

function chatRoleLabel(role: ChatRole | undefined): string {
  switch (role) {
    case ChatRole.OWNER:
      return "配信者";
    case ChatRole.MODERATOR:
      return "モデレーター";
    case ChatRole.SUBSCRIBER:
      return "登録者";
    default:
      return "";
  }
}

function chatBlockMessageJa(reason: string): string {
  switch (reason) {
    case "CHAT_BANNED":
      return "このチャンネルのチャットには参加できません。";
    case "CHAT_DISABLED":
      return "いまチャットは閉じられています。";
    case "CHAT_NOT_ALLOWED":
      return "このチャットには参加できません。";
    case "CHAT_TIMED_OUT":
      return "タイムアウト中のため、しばらくコメントできません。";
    case "MEMBERS_ONLY":
      return "アカウント作成後しばらくするとコメントできます。";
    case "STREAM_ENDED":
      return "配信が終了したためチャットは閉じられました。";
    case "SUBSCRIBERS_ONLY":
      return "現在はチャンネル登録者のみコメントできます。";
    default:
      return reason ? "現在はコメントできません。" : "";
  }
}

function mapStreamSummary(s: StreamSummary, isFriendStream = false): LiveStreamItem {
  const scheduledAtMs = timestampToEpochMs(s.scheduledAt);
  const startedAtMs = timestampToEpochMs(s.startedAt);
  const endedAtMs = timestampToEpochMs(s.endedAt);
  const ch = s.channel;
  const channelHandle = ch?.handle ?? "";
  const channelName = (ch?.name ?? "") || (channelHandle ? `@${channelHandle}` : "チャンネル");
  const resolvedId = (s.id ?? "") || (s.shortId ?? "");
  return {
    id: resolvedId,
    shortId: s.shortId ?? "",
    title: s.title ?? "",
    thumbnailUrl: s.thumbnail?.url ?? "",
    channelId: ch?.id ?? "",
    channelHandle,
    channelName,
    channelIconUrl: ch?.icon?.url ?? "",
    channelVerified: Boolean(ch?.verified),
    status: streamStatusCode(s.status),
    statusLabel: streamStatusLabel(s.status),
    visibility: visibilityCode(s.visibility),
    visibilityLabel: visibilityLabel(s.visibility),
    category: safeInt(s.category),
    categoryLabel: categoryLabel(s.category),
    game: s.game ?? "",
    viewerCount: safeInt(s.viewerCount),
    peakViewerCount: safeInt(s.peakViewerCount),
    likeCount: safeInt(s.likeCount),
    lowLatency: Boolean(s.lowLatency),
    scheduledAtMs,
    scheduledAtLabel: formatRelativeDate(scheduledAtMs),
    startedAtMs,
    startedAtLabel: formatRelativeDate(startedAtMs),
    endedAtMs,
    endedAtLabel: formatRelativeDate(endedAtMs),
    isFriendStream,
  };
}

function mapChatMessage(msg: ChatMessage): LiveChatMessageItem {
  const authorUser = msg.author?.user;
  const authorChannel = msg.author?.channel;
  const authorHandle = authorChannel?.handle || authorUser?.handle || "";
  const authorName =
    authorChannel?.name ||
    authorUser?.displayName ||
    (authorHandle ? `@${authorHandle}` : "ゲスト");
  const createdAtMs = timestampToEpochMs(msg.createdAt);
  let kind = "text";
  if (msg.kind === ChatMessageKind.STAMP) kind = "stamp";
  else if (msg.kind === ChatMessageKind.GIFT) kind = "gift";
  else if (msg.kind === ChatMessageKind.NOTICE) kind = "notice";

  let noticeText = "";
  if (msg.notice) {
    const chName = msg.notice.channel?.name || "チャンネル";
    const count = safeInt(msg.notice.viewerCount);
    noticeText =
      msg.notice.kind === ChatNoticeKind.RAID
        ? `${chName} から ${count}人がレイドしました！`
        : chName;
  }

  return {
    id: msg.id ?? "",
    kind,
    authorName,
    authorHandle,
    role: chatRoleCode(msg.role),
    roleLabel: chatRoleLabel(msg.role),
    text: msg.text ?? "",
    giftCoins: safeInt(msg.gift?.coins),
    giftTier: safeInt(msg.gift?.tier),
    stampName: msg.stamp?.name ?? "",
    noticeText,
    offsetMs: safeInt(msg.offsetMs),
    createdAtLabel: formatRelativeDate(createdAtMs),
    isOwner: msg.role === ChatRole.OWNER,
    isModerator: msg.role === ChatRole.MODERATOR,
    isGift: msg.kind === ChatMessageKind.GIFT,
    isNotice: msg.kind === ChatMessageKind.NOTICE,
  };
}

function mapPollOptions(poll: Poll | undefined): LivePollOptionItem[] {
  if (!poll) return [];
  const total = safeInt(poll.totalVotes);
  const choice = safeInt(poll.viewerChoice);
  return (poll.options ?? []).map((opt, idx) => {
    const voteCount = safeInt(opt.voteCount);
    const percent = total > 0 ? Math.round((voteCount / total) * 100) : 0;
    const index = idx + 1;
    return {
      index,
      text: opt.text ?? "",
      voteCount,
      percent,
      selected: choice === index,
    };
  });
}

function mapGiftTier(tier: GiftTier): LiveGiftTierItem {
  return {
    level: safeInt(tier.level),
    minCoins: safeInt(tier.minCoins),
    color: tier.color ?? "",
    backgroundColor: tier.backgroundColor ?? "",
    textColor: tier.textColor ?? "",
    maxMessageLength: safeInt(tier.maxMessageLength),
    highlightSeconds: safeInt(tier.highlightSeconds),
  };
}

function mapSupporter(s: Supporter): LiveSupporterItem {
  const u = s.user;
  const handle = u?.handle ?? "";
  return {
    userId: u?.id ?? "",
    handle,
    displayName: (u?.displayName ?? "") || (handle ? `@${handle}` : "視聴者"),
    coins: safeInt(s.coins),
    giftCount: safeInt(s.giftCount),
  };
}

function emptyRoomDetail(id = "", isMinor = false, error = ""): LiveRoomDetail {
  return {
    found: false,
    id,
    shortId: "",
    title: "",
    description: "",
    tagsText: "",
    thumbnailUrl: "",
    channelId: "",
    channelHandle: "",
    channelName: "",
    channelIconUrl: "",
    channelVerified: false,
    subscriberCount: 0,
    status: "unknown",
    statusLabel: "",
    visibility: "public",
    visibilityLabel: "",
    category: 0,
    categoryLabel: "",
    game: "",
    viewerCount: 0,
    peakViewerCount: 0,
    likeCount: 0,
    lowLatency: false,
    dvrEnabled: false,
    autoArchive: false,
    archiveStatus: "none",
    archiveStatusLabel: "",
    archiveVideoId: "",
    raidTargetStreamId: "",
    scheduledAtLabel: "",
    startedAtLabel: "",
    endedAtLabel: "",
    realtimeTopic: "",
    reportIntervalSeconds: 15,
    hasPlayback: false,
    hlsUrl: "",
    whepUrl: "",
    isOwner: false,
    isModerator: false,
    subscribed: false,
    reminderSet: false,
    canChat: false,
    chatBlockReason: "",
    chatBlockMessage: "",
    slowModeSeconds: 0,
    chatEnabled: false,
    linksAllowed: false,
    stampsEnabled: false,
    encoderConnected: false,
    encoderProtocol: "",
    autoStart: false,
    giftCoinsTotal: 0,
    giftCountTotal: 0,
    endReasonLabel: "",
    whipUrl: "",
    rtmpServerUrl: "",
    giftsEnabled: false,
    giftsAgeRestricted: false,
    giftsMinorBlocked: isMinor,
    giftsAllowed: false,
    giftsSafetyNotice: isMinor
      ? "未成年保護モードのため、ギフト（投げ銭）の送信・受け取り機能は制限されています（18歳以上から利用できます）。"
      : "",
    pinnedMessageId: "",
    pinnedAuthorName: "",
    pinnedText: "",
    hasActivePoll: false,
    pollId: "",
    pollQuestion: "",
    pollTotalVotes: 0,
    pollViewerChoice: 0,
    pollClosed: false,
    pollEndsAtLabel: "",
    pollOptions: [],
    messages: [],
    highlightedGifts: [],
    giftTiers: [],
    topSupporters: [],
    error,
  };
}

function mapRoomDetail(
  stream: Stream,
  isMinor: boolean,
  messages: ChatMessage[],
  giftTiers: GiftTier[],
  topSupporters: Supporter[],
  fallbackPoll: Poll | undefined,
  whipUrl: string,
  rtmpServerUrl: string,
): LiveRoomDetail {
  const s = stream.summary;
  const resolvedId = s?.id || s?.shortId || "";
  const status = streamStatusCode(s?.status);
  const ch = s?.channel;
  const channelHandle = ch?.handle ?? "";
  const channelName = (ch?.name ?? "") || (channelHandle ? `@${channelHandle}` : "チャンネル");
  const viewer = stream.viewer;
  const studio = stream.studio;
  const poll = stream.activePoll ?? fallbackPoll;
  const chatBlockReason = viewer?.chatBlockReason ?? "";
  const giftsEnabled = Boolean(stream.giftsEnabled);
  const giftsAgeRestricted = Boolean(studio?.giftsAgeRestricted);

  let giftsAllowed = false;
  let giftsSafetyNotice = "";
  if (isMinor) {
    giftsAllowed = false;
    giftsSafetyNotice =
      "未成年保護モードのため、ギフト（投げ銭）の送信・受け取り機能は制限されています（18歳以上から利用できます）。";
  } else if (giftsAgeRestricted) {
    giftsAllowed = false;
    giftsSafetyNotice = "投げ銭・ギフトは18歳から受け取れるよ！";
  } else if (!giftsEnabled) {
    giftsAllowed = false;
    giftsSafetyNotice = "この配信ではギフトがオフになっています。";
  } else if (status !== "live") {
    giftsAllowed = false;
    giftsSafetyNotice = "ギフトは配信中のみ贈ることができます。";
  } else {
    giftsAllowed = true;
  }

  const pinned = stream.pinnedMessage;
  const pinnedAuthorName = pinned
    ? pinned.author?.channel?.name || pinned.author?.user?.displayName || ""
    : "";

  return {
    found: true,
    id: resolvedId,
    shortId: s?.shortId ?? "",
    title: s?.title ?? "",
    description: stream.description ?? "",
    tagsText: (stream.tags ?? []).map((t) => (t.startsWith("#") ? t : `#${t}`)).join(" "),
    thumbnailUrl: s?.thumbnail?.url ?? "",
    channelId: ch?.id ?? "",
    channelHandle,
    channelName,
    channelIconUrl: ch?.icon?.url ?? "",
    channelVerified: Boolean(ch?.verified),
    subscriberCount: safeInt(ch?.subscriberCount),
    status,
    statusLabel: streamStatusLabel(s?.status),
    visibility: visibilityCode(s?.visibility),
    visibilityLabel: visibilityLabel(s?.visibility),
    category: safeInt(s?.category),
    categoryLabel: categoryLabel(s?.category),
    game: s?.game ?? "",
    viewerCount: safeInt(s?.viewerCount),
    peakViewerCount: safeInt(s?.peakViewerCount),
    likeCount: safeInt(s?.likeCount),
    lowLatency: Boolean(s?.lowLatency),
    dvrEnabled: Boolean(stream.dvrEnabled),
    autoArchive: Boolean(stream.autoArchive),
    archiveStatus: archiveStatusCode(stream.archiveStatus),
    archiveStatusLabel: archiveStatusLabel(stream.archiveStatus),
    archiveVideoId: stream.archiveVideoId ?? "",
    raidTargetStreamId: stream.raidTargetStreamId ?? "",
    scheduledAtLabel: formatRelativeDate(timestampToEpochMs(s?.scheduledAt)),
    startedAtLabel: formatRelativeDate(timestampToEpochMs(s?.startedAt)),
    endedAtLabel: formatRelativeDate(timestampToEpochMs(s?.endedAt)),
    realtimeTopic: stream.realtimeTopic ?? "",
    reportIntervalSeconds: safeInt(stream.reportIntervalSeconds) || 15,
    hasPlayback: Boolean(stream.playback?.hlsUrl || stream.playback?.whepUrl),
    hlsUrl: stream.playback?.hlsUrl ?? "",
    whepUrl: stream.playback?.whepUrl ?? "",
    isOwner: Boolean(viewer?.isOwner),
    isModerator: Boolean(viewer?.isModerator),
    subscribed: Boolean(viewer?.subscribed),
    reminderSet: Boolean(viewer?.reminderSet),
    canChat: viewer ? Boolean(viewer.canChat) : status !== "ended",
    chatBlockReason,
    chatBlockMessage: chatBlockMessageJa(chatBlockReason),
    slowModeSeconds: safeInt(stream.chat?.slowModeSeconds),
    chatEnabled: stream.chat ? Boolean(stream.chat.enabled) : true,
    linksAllowed: stream.chat ? stream.chat.linkPolicy !== LinkPolicy.BLOCK : true,
    stampsEnabled: stream.chat ? Boolean(stream.chat.stampsEnabled) : true,
    encoderConnected: Boolean(studio?.encoderConnected),
    encoderProtocol: studio?.encoderProtocol ?? "",
    autoStart: Boolean(studio?.autoStart),
    giftCoinsTotal: safeInt(studio?.giftCoins),
    giftCountTotal: safeInt(studio?.giftCount),
    endReasonLabel: endReasonLabel(studio?.endReason),
    whipUrl,
    rtmpServerUrl,
    giftsEnabled,
    giftsAgeRestricted,
    giftsMinorBlocked: isMinor,
    giftsAllowed,
    giftsSafetyNotice,
    pinnedMessageId: pinned?.id ?? "",
    pinnedAuthorName,
    pinnedText: pinned?.text ?? "",
    hasActivePoll: Boolean(poll?.id),
    pollId: poll?.id ?? "",
    pollQuestion: poll?.question ?? "",
    pollTotalVotes: safeInt(poll?.totalVotes),
    pollViewerChoice: safeInt(poll?.viewerChoice),
    pollClosed: Boolean(poll?.endedAt),
    pollEndsAtLabel: formatRelativeDate(timestampToEpochMs(poll?.endsAt)),
    pollOptions: mapPollOptions(poll),
    messages: messages.map(mapChatMessage),
    highlightedGifts: isMinor ? [] : (stream.highlightedGifts ?? []).map(mapChatMessage),
    giftTiers: isMinor ? [] : giftTiers.map(mapGiftTier),
    topSupporters: topSupporters.map(mapSupporter),
    error: "",
  };
}

function parseStreamTags(raw: string): string[] {
  return raw
    .split(/[,、\s]+/)
    .map((t) => t.replace(/^[#＃]/, "").trim())
    .filter((t) => t.length > 0)
    .slice(0, 10);
}

function makeGiftIdempotencyKey(accountId: string, streamId: string, coins: number): string {
  runtimeState.giftSeq += 1;
  const cleanAccount = accountId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 12) || "user";
  const cleanStream = streamId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 12) || "stream";
  const rand = Math.floor(Math.random() * 1_000_000_000).toString(36);
  const raw = `g_${cleanAccount}_${cleanStream}_${coins}_${runtimeState.giftSeq}_${rand}`;
  return raw.slice(0, 64);
}

async function settleOptional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (isBakeError(error)) throw error;
    return null;
  }
}

/** Loads live or upcoming stream lists including friend and subscribed stream shelves. */
export async function liveLoadList(
  args: [string, number, string, number] | [string, string, number] | unknown[],
  store: Store,
): Promise<LiveListResult> {
  const tab = typeof args[0] === "string" && args[0] === "upcoming" ? "upcoming" : "now";
  const category = typeof args[1] === "number" ? safeInt(args[1]) : 0;
  const game =
    typeof args[2] === "string"
      ? args[2].trim()
      : typeof args[1] === "string"
        ? args[1].trim()
        : "";

  try {
    syncRuntimeAccount(store);
    const primaryPromise =
      tab === "upcoming"
        ? callAuthedUnary(store, LiveStreamService.method.listUpcomingStreams, {
            category: category as VideoCategory,
            page: { limit: 30, cursor: "" },
          })
        : callAuthedUnary(store, LiveStreamService.method.listLiveStreams, {
            category: category as VideoCategory,
            game,
            page: { limit: 30, cursor: "" },
          });

    const [primaryRes, friendRes, subRes] = await Promise.all([
      primaryPromise,
      settleOptional(
        callAuthedUnary(store, LiveStreamService.method.listFriendStreams, {
          page: { limit: 20, cursor: "" },
        }),
      ),
      settleOptional(
        callAuthedUnary(store, LiveStreamService.method.listSubscribedStreams, {
          page: { limit: 20, cursor: "" },
        }),
      ),
    ]);

    const wantStatus = tab === "upcoming" ? StreamStatus.UPCOMING : StreamStatus.LIVE;
    const friendStreams = (friendRes?.streams ?? [])
      .filter((s) => s.status === wantStatus)
      .map((s) => mapStreamSummary(s, true));
    const friendIds = new Set(friendStreams.map((s) => s.id));

    const subscribedStreams = (subRes?.streams ?? [])
      .filter((s) => s.status === wantStatus && !friendIds.has(s.id || s.shortId))
      .map((s) => mapStreamSummary(s, false));

    const gameLower = game.toLowerCase();
    const rawPrimary = primaryRes.streams ?? [];
    const streams = rawPrimary
      .filter(
        (s) => !gameLower || tab !== "upcoming" || (s.game ?? "").toLowerCase().includes(gameLower),
      )
      .map((s) => mapStreamSummary(s, friendIds.has(s.id || s.shortId)));

    for (const s of [...friendStreams, ...subscribedStreams, ...streams]) {
      recordKnownStreamId(s.id);
    }

    return {
      tab,
      friendStreams,
      subscribedStreams,
      streams,
      totalCount: streams.length,
      error: "",
    };
  } catch (error) {
    return {
      tab,
      friendStreams: [],
      subscribedStreams: [],
      streams: [],
      totalCount: 0,
      error: liveErrorMessage(error),
    };
  }
}

/** Loads stream detail, chat history, active poll, gift tiers (respecting minor safety), and supporters. */
export async function liveLoadDetail(
  args: [string, boolean, number] | [string, number] | unknown[],
  store: Store,
): Promise<LiveRoomDetail> {
  const streamId = typeof args[0] === "string" ? args[0].trim() : "";
  const isMinor = typeof args[1] === "boolean" ? args[1] : false;

  if (!streamId) {
    return emptyRoomDetail("", isMinor, "配信IDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);
    const streamRes = await callAuthedUnary(store, LiveStreamService.method.getStream, {
      streamId,
    });
    const stream = streamRes.stream;
    if (!stream?.summary) {
      return emptyRoomDetail(streamId, isMinor, "この配信は見つかりませんでした。");
    }

    const resolvedId = stream.summary.id || stream.summary.shortId || streamId;
    recordKnownStreamId(resolvedId);

    const [chatRes, tiersRes, supportersRes, pollsRes, ingestRes] = await Promise.all([
      settleOptional(
        callAuthedUnary(store, LiveChatService.method.listChatMessages, {
          streamId: resolvedId,
          page: { limit: 50, cursor: "" },
        }),
      ),
      isMinor
        ? Promise.resolve(null)
        : settleOptional(callAuthedUnary(store, LiveGiftService.method.getGiftTiers, {})),
      settleOptional(
        callAuthedUnary(store, LiveGiftService.method.listTopSupporters, {
          streamId: resolvedId,
          limit: 5,
        }),
      ),
      stream.activePoll
        ? Promise.resolve(null)
        : settleOptional(
            callAuthedUnary(store, LivePollService.method.listPolls, {
              streamId: resolvedId,
              page: { limit: 1, cursor: "" },
            }),
          ),
      stream.viewer?.isOwner && stream.summary.status !== StreamStatus.ENDED
        ? settleOptional(
            callAuthedUnary(store, LiveStreamService.method.getIngestInfo, {
              streamId: resolvedId,
            }),
          )
        : Promise.resolve(null),
    ]);

    const messages = chatRes?.messages ?? [];
    const tiers = tiersRes?.tiers ?? [];
    const supporters = supportersRes?.supporters ?? [];
    const fallbackPoll = pollsRes?.polls?.[0];
    const whipUrl = ingestRes?.ingest?.whipUrl ?? "";
    const rtmpServerUrl = ingestRes?.ingest?.rtmpServerUrl ?? "";

    return mapRoomDetail(
      stream,
      isMinor,
      messages,
      tiers,
      supporters,
      fallbackPoll,
      whipUrl,
      rtmpServerUrl,
    );
  } catch (error) {
    return emptyRoomDetail(streamId, isMinor, liveErrorMessage(error));
  }
}

/** Creates a broadcast stream or transitions an existing stream on air via LiveStreamService. */
export async function liveStartStream(
  args:
    | [
        string,
        string,
        string,
        string,
        number,
        number,
        string,
        string,
        boolean,
        boolean,
        boolean,
        boolean,
        boolean,
        boolean,
      ]
    | [string, string]
    | [string]
    | unknown[],
  store: Store,
): Promise<LiveStartStreamResult> {
  const emptyFailure = (error: string): LiveStartStreamResult => ({
    ok: false,
    streamId: "",
    shortId: "",
    title: "",
    status: "",
    statusLabel: "",
    whipUrl: "",
    rtmpServerUrl: "",
    streamName: "",
    giftsEnabled: false,
    giftsAgeRestricted: false,
    error,
  });

  // Determine calling mode:
  // - Single arg [streamId] or ["start", streamId, ...]: calls StartStream on existing stream.
  // - ["create", "", title, description, category, visibility, game, tags, giftsEnabled, lowLatency, dvr, autoArchive, autoStart, isMinor]: creates stream + fetches ingest.
  // - Fallback [title, description, ...]: creates stream.
  const isStartMode =
    args[0] === "start" ||
    (args.length === 1 && typeof args[0] === "string" && args[0] !== "create");

  try {
    syncRuntimeAccount(store);
    if (isStartMode) {
      const streamId =
        args[0] === "start" ? String(args[1] ?? "").trim() : String(args[0] ?? "").trim();
      if (!streamId) {
        return emptyFailure("開始する配信IDを指定してください。");
      }
      const started = await callAuthedUnary(store, LiveStreamService.method.startStream, {
        streamId,
      });
      const stream = started.stream;
      const resolvedId = stream?.summary?.id || stream?.summary?.shortId || streamId;
      const ingestRes = await settleOptional(
        callAuthedUnary(store, LiveStreamService.method.getIngestInfo, {
          streamId: resolvedId,
        }),
      );
      runtimeState.activeStreamId = resolvedId;
      recordKnownStreamId(resolvedId);
      return {
        ok: true,
        streamId: resolvedId,
        shortId: stream?.summary?.shortId ?? "",
        title: stream?.summary?.title ?? "",
        status: streamStatusCode(stream?.summary?.status),
        statusLabel: streamStatusLabel(stream?.summary?.status),
        whipUrl: ingestRes?.ingest?.whipUrl ?? "",
        rtmpServerUrl: ingestRes?.ingest?.rtmpServerUrl ?? "",
        streamName: ingestRes?.ingest?.streamName ?? "",
        giftsEnabled: Boolean(stream?.giftsEnabled),
        giftsAgeRestricted: Boolean(stream?.studio?.giftsAgeRestricted),
        error: "",
      };
    }

    const list: readonly unknown[] = args;
    const strAt = (idx: number): string => {
      const val = list[idx];
      return typeof val === "string" ? val : "";
    };
    const numAt = (idx: number, fallback: number): number => {
      const val = list[idx];
      return typeof val === "number" ? safeInt(val) : fallback;
    };
    const boolAt = (idx: number, fallback: boolean): boolean => {
      const val = list[idx];
      return typeof val === "boolean" ? val : fallback;
    };

    const offset = list[0] === "create" ? 2 : 0;
    const title = strAt(offset).trim();
    const description = strAt(offset + 1).trim();
    const category = numAt(offset + 2, VideoCategory.UNSPECIFIED);
    const visibility = numAt(offset + 3, Visibility.PUBLIC);
    const game = strAt(offset + 4).trim();
    const tagsRaw = strAt(offset + 5);
    const requestedGifts = boolAt(offset + 6, true);
    const lowLatency = boolAt(offset + 7, true);
    const dvrEnabled = boolAt(offset + 8, true);
    const autoArchive = boolAt(offset + 9, true);
    const autoStart = boolAt(offset + 10, true);
    const isMinor = list[offset + 11] === true;

    if (!title || title.length > 100) {
      return emptyFailure("タイトルは1〜100文字で入力してください。");
    }

    // Minors cannot receive gifts; disable gifts at creation when isMinor is active.
    const giftsEnabled = isMinor ? false : requestedGifts;

    const created = await callAuthedUnary(store, LiveStreamService.method.createStream, {
      channelId: "",
      title,
      description,
      tags: parseStreamTags(tagsRaw),
      category: category as VideoCategory,
      game,
      thumbnailAssetId: "",
      visibility: (visibility || Visibility.PUBLIC) as Visibility,
      lowLatency,
      dvrEnabled,
      autoArchive,
      autoStart,
      giftsEnabled,
      circleId: "",
    });

    const stream = created.stream;
    const resolvedId = stream?.summary?.id || stream?.summary?.shortId || "";
    if (!resolvedId) {
      return emptyFailure("配信の作成に失敗しました。");
    }

    const ingestRes = await settleOptional(
      callAuthedUnary(store, LiveStreamService.method.getIngestInfo, {
        streamId: resolvedId,
      }),
    );

    runtimeState.activeStreamId = resolvedId;
    recordKnownStreamId(resolvedId);

    return {
      ok: true,
      streamId: resolvedId,
      shortId: stream?.summary?.shortId ?? "",
      title: stream?.summary?.title ?? title,
      status: streamStatusCode(stream?.summary?.status),
      statusLabel: streamStatusLabel(stream?.summary?.status),
      whipUrl: ingestRes?.ingest?.whipUrl ?? "",
      rtmpServerUrl: ingestRes?.ingest?.rtmpServerUrl ?? "",
      streamName: ingestRes?.ingest?.streamName ?? "",
      giftsEnabled: Boolean(stream?.giftsEnabled),
      giftsAgeRestricted: Boolean(stream?.studio?.giftsAgeRestricted) || isMinor,
      error: "",
    };
  } catch (error) {
    return emptyFailure(liveErrorMessage(error));
  }
}

/** Ends an active stream owned by the signed-in streamer. */
export async function liveEndStream(
  args: [string] | unknown[],
  store: Store,
): Promise<LiveEndStreamResult> {
  const streamId = typeof args[0] === "string" ? args[0].trim() : "";
  if (!streamId) {
    return {
      ok: false,
      streamId: "",
      status: "",
      statusLabel: "",
      endReasonLabel: "",
      error: "配信IDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, LiveStreamService.method.endStream, { streamId });
    const endedId = res.stream?.summary?.id || streamId;
    if (runtimeState.activeStreamId === endedId || runtimeState.activeStreamId === streamId) {
      runtimeState.activeStreamId = "";
    }
    return {
      ok: true,
      streamId: endedId,
      status: streamStatusCode(res.stream?.summary?.status),
      statusLabel: streamStatusLabel(res.stream?.summary?.status) || "終了",
      endReasonLabel: endReasonLabel(res.stream?.studio?.endReason),
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      streamId,
      status: "",
      statusLabel: "",
      endReasonLabel: "",
      error: liveErrorMessage(error),
    };
  }
}

/** Sends a live chat message or stamp to a stream room. */
export async function liveSendChat(
  args: [string, string, string] | [string, string] | unknown[],
  store: Store,
): Promise<LiveSendChatResult> {
  const streamId = typeof args[0] === "string" ? args[0].trim() : "";
  const text = typeof args[1] === "string" ? args[1].trim() : "";
  const stampId = typeof args[2] === "string" ? args[2].trim() : "";

  if (!streamId) {
    return { ok: false, messageId: "", text: "", error: "配信IDが指定されていません。" };
  }
  if (!text && !stampId) {
    return { ok: false, messageId: "", text: "", error: "コメントを入力してください。" };
  }
  if (text.length > 200) {
    return {
      ok: false,
      messageId: "",
      text: "",
      error: "コメントは200文字以内で入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, LiveChatService.method.sendChatMessage, {
      streamId,
      text,
      stampId,
    });
    return {
      ok: true,
      messageId: res.message?.id ?? "",
      text: res.message?.text ?? text,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      messageId: "",
      text: "",
      error: liveErrorMessage(error),
    };
  }
}

/** Casts the caller's vote in an active live poll (1-based option index). */
export async function liveVotePoll(
  args: [string, number] | unknown[],
  store: Store,
): Promise<LiveVotePollResult> {
  const pollId = typeof args[0] === "string" ? args[0].trim() : "";
  const option = safeInt(typeof args[1] === "number" ? args[1] : Number(args[1]));

  if (!pollId || option < 1) {
    return {
      ok: false,
      pollId,
      viewerChoice: 0,
      totalVotes: 0,
      error: "アンケートの選択肢を選んでください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, LivePollService.method.votePoll, {
      pollId,
      option,
    });
    return {
      ok: true,
      pollId: res.poll?.id ?? pollId,
      viewerChoice: safeInt(res.poll?.viewerChoice) || option,
      totalVotes: safeInt(res.poll?.totalVotes),
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      pollId,
      viewerChoice: 0,
      totalVotes: 0,
      error: liveErrorMessage(error),
    };
  }
}

/** Sends a gift (super chat) on a live stream, blocking minors safely before making any RPC. */
export async function liveSendGift(
  args: [string, number, string, boolean] | [string, number, string] | unknown[],
  store: Store,
): Promise<LiveSendGiftResult> {
  const streamId = typeof args[0] === "string" ? args[0].trim() : "";
  const rawCoins = typeof args[1] === "number" ? args[1] : Number(args[1]);
  const coins = Number.isFinite(rawCoins) ? Math.floor(rawCoins) : 0;
  const message = typeof args[2] === "string" ? args[2].trim() : "";
  const isMinor = args[3] === true;

  if (isMinor) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balance: 0,
      error: "未成年保護モードが有効なため、ギフト（投げ銭）は送信できません。",
    };
  }
  if (!streamId) {
    return { ok: false, giftId: "", coins: 0, balance: 0, error: "配信IDが指定されていません。" };
  }
  if (coins <= 0) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balance: 0,
      error: "贈るコイン数を1以上で入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    if (!ctx) {
      return { ok: false, giftId: "", coins: 0, balance: 0, error: "ログインが必要です。" };
    }
    const idempotencyKey = makeGiftIdempotencyKey(ctx.accountId, streamId, coins);
    const res = await callAuthedUnary(store, LiveGiftService.method.sendGift, {
      streamId,
      coins: BigInt(coins),
      message,
      idempotencyKey,
    });
    const giftId = res.gift?.id ?? "";
    runtimeState.lastGiftId = giftId;
    return {
      ok: true,
      giftId,
      coins: safeInt(res.gift?.coins) || coins,
      balance: safeInt(res.balance),
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balance: 0,
      error: liveErrorMessage(error),
    };
  }
}

export const liveHandlers = {
  liveLoadList,
  liveLoadDetail,
  liveStartStream,
  liveEndStream,
  liveSendChat,
  liveVotePoll,
  liveSendGift,
} as const;
