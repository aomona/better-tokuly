import type { Store } from "../../../app.contract.d.ts";
import { type ChannelSummary, Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import { type Clip, ClipService, ClipStatus } from "../../../gen/tokuly/live/v1/live_pb.ts";
import type { Rendition, VideoInfo } from "../../../gen/tokuly/media/v1/media_pb.ts";
import {
  type Channel,
  ChannelSectionKind,
  ChannelService,
  ChannelVideoSort,
  NotificationLevel,
  type PartyMember,
  type PartyMessage,
  PartyRole,
  type PartySession,
  PlaybackBlock,
  PlaylistKind,
  PlaylistService,
  ProcessingState,
  Rating,
  SubtitleFormat,
  type SubtitleTrack,
  type Video,
  VideoCategory,
  VideoFeedService,
  VideoOrigin,
  VideoService,
  VideoStatus,
  type VideoSummary,
  WatchPartyService,
} from "../../../gen/tokuly/video/v1/video_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  okReply,
  type ReplyShape,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface VideoCardItem {
  id: string;
  shortId: string;
  title: string;
  thumbnailUrl: string;
  previewUrl: string;
  durationSeconds: number;
  durationLabel: string;
  channelId: string;
  channelHandle: string;
  channelName: string;
  channelIconUrl: string;
  channelVerified: boolean;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  publishedAtLabel: string;
  category: number;
  categoryLabel: string;
  visibility: number;
  status: number;
  processing: number;
  origin: number;
  ageRestricted: boolean;
  watched: boolean;
  resumePositionSeconds: number;
}

export interface VideoFeedResult {
  feedKind: string;
  category: number;
  videos: VideoCardItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface VideoRenditionItem {
  name: string;
  width: number;
  height: number;
  bitrateKbps: number;
  codec: string;
  url: string;
  label: string;
}

export interface VideoSubtitleItem {
  id: string;
  language: string;
  label: string;
  url: string;
  isDefault: boolean;
  formatLabel: string;
  cueCount: number;
}

export interface VideoChapterItem {
  startSeconds: number;
  timeLabel: string;
  title: string;
}

export interface VideoDetailResult {
  found: boolean;
  id: string;
  shortId: string;
  title: string;
  description: string;
  tagsLabel: string;
  game: string;
  durationSeconds: number;
  durationLabel: string;
  viewCount: number;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  publishedAtLabel: string;
  category: number;
  categoryLabel: string;
  visibility: number;
  audienceLabel: string;
  ageRestricted: boolean;
  commentsEnabled: boolean;
  allowLink: boolean;
  statusLabel: string;
  processingLabel: string;
  channelId: string;
  channelHandle: string;
  channelName: string;
  channelIconUrl: string;
  channelVerified: boolean;
  channelSubscriberCount: number;
  isOwner: boolean;
  rating: number;
  inWatchLater: boolean;
  subscribed: boolean;
  notificationLevel: number;
  resumePositionSeconds: number;
  playbackBlocked: boolean;
  playbackBlockReason: string;
  playbackUrl: string;
  hlsUrl: string;
  mp4Url: string;
  posterUrl: string;
  videoWidth: number;
  videoHeight: number;
  frameRate: number;
  hasAudio: boolean;
  loudnessLufs: number;
  resolutionLabel: string;
  renditions: VideoRenditionItem[];
  subtitles: VideoSubtitleItem[];
  chapters: VideoChapterItem[];
  related: VideoCardItem[];
  error: string;
}

export interface VideoCreateResult {
  ok: boolean;
  videoId: string;
  shortId: string;
  title: string;
  statusLabel: string;
  error: string;
}

export interface VideoRateResult {
  ok: boolean;
  rating: number;
  likeCount: number;
  error: string;
}

export interface VideoPartyMemberItem {
  id: string;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  role: number;
  roleLabel: string;
  isGuest: boolean;
  isSelf: boolean;
  joinedAtLabel: string;
}

export interface VideoPartyMessageItem {
  id: string;
  senderName: string;
  senderRoleLabel: string;
  isGuest: boolean;
  text: string;
  stampName: string;
  sentAtLabel: string;
}

export interface VideoPartyResult {
  found: boolean;
  joined: boolean;
  partyId: string;
  code: string;
  inviteUrl: string;
  videoId: string;
  videoShortId: string;
  videoTitle: string;
  playbackUrl: string;
  playing: boolean;
  positionSeconds: number;
  positionLabel: string;
  rate: number;
  sequence: number;
  updatedAtMs: number;
  updatedAtLabel: string;
  serverTimeMs: number;
  allowGuests: boolean;
  memberCount: number;
  maxMembers: number;
  ended: boolean;
  endedAtLabel: string;
  selfMemberId: string;
  selfRole: number;
  selfRoleLabel: string;
  canControlPlayback: boolean;
  realtimeTopic: string;
  members: VideoPartyMemberItem[];
  messages: VideoPartyMessageItem[];
  error: string;
}

export interface VideoPartyJoinResult {
  ok: boolean;
  partyId: string;
  code: string;
  videoId: string;
  memberCount: number;
  realtimeTopic: string;
  error: string;
}

export interface VideoClipItem {
  id: string;
  shortId: string;
  title: string;
  creatorId: string;
  creatorHandle: string;
  creatorName: string;
  channelId: string;
  channelHandle: string;
  channelName: string;
  streamId: string;
  videoId: string;
  sourceTitle: string;
  startSeconds: number;
  startLabel: string;
  durationSeconds: number;
  durationLabel: string;
  status: number;
  statusLabel: string;
  thumbnailUrl: string;
  playbackUrl: string;
  hlsUrl: string;
  mp4Url: string;
  visibility: number;
  likeCount: number;
  canDelete: boolean;
  createdAtLabel: string;
}

export interface VideoClipsResult {
  filterKind: string;
  filterValue: string;
  clips: VideoClipItem[];
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface VideoClipDetailResult {
  found: boolean;
  id: string;
  shortId: string;
  title: string;
  creatorId: string;
  creatorHandle: string;
  creatorName: string;
  channelId: string;
  channelHandle: string;
  channelName: string;
  streamId: string;
  videoId: string;
  sourceTitle: string;
  startSeconds: number;
  startLabel: string;
  durationSeconds: number;
  durationLabel: string;
  status: number;
  statusLabel: string;
  thumbnailUrl: string;
  playbackUrl: string;
  hlsUrl: string;
  mp4Url: string;
  resolutionLabel: string;
  likeCount: number;
  canDelete: boolean;
  createdAtLabel: string;
  renditions: VideoRenditionItem[];
  error: string;
}

export interface VideoChannelItem {
  id: string;
  handle: string;
  name: string;
  iconUrl: string;
  verified: boolean;
  subscriberCount: number;
  subscriberLabel: string;
  videoCount: number;
  viewCount: number;
  description: string;
  subscribed: boolean;
  notificationLevel: number;
  isOwner: boolean;
  isDefault: boolean;
}

export interface VideoChannelsResult {
  tabKind: string;
  channels: VideoChannelItem[];
  maxChannels: number;
  error: string;
}

export interface VideoChannelLinkItem {
  title: string;
  url: string;
}

export interface VideoPlaylistItem {
  id: string;
  shortId: string;
  title: string;
  description: string;
  itemCount: number;
  visibilityLabel: string;
  thumbnailUrl: string;
}

export interface VideoChannelDetailResult {
  found: boolean;
  id: string;
  handle: string;
  name: string;
  iconUrl: string;
  bannerUrl: string;
  verified: boolean;
  description: string;
  subscriberCount: number;
  subscriberLabel: string;
  videoCount: number;
  viewCount: number;
  createdAtLabel: string;
  trailerVideoId: string;
  isOwner: boolean;
  isDefault: boolean;
  subscribed: boolean;
  notificationLevel: number;
  links: VideoChannelLinkItem[];
  videos: VideoCardItem[];
  playlists: VideoPlaylistItem[];
  error: string;
}

export interface VideoSubscribeResult {
  ok: boolean;
  subscribed: boolean;
  notificationLevel: number;
  subscriberCount: number;
  error: string;
}

export interface VideoCreateChannelResult {
  ok: boolean;
  channelId: string;
  handle: string;
  name: string;
  error: string;
}

export interface VideoRuntimeSnapshot {
  accountId: string;
  guestPartyIds: string[];
  activeVideoPartyPairs: Array<[string, string]>;
  subscribedChannelIds: string[];
}

const runtimeState = {
  accountId: "",
  guestTokensByPartyId: new Map<string, string>(),
  activePartyByVideoId: new Map<string, string>(),
  subscribedChannelIds: new Set<string>(),
};

function resetVideoRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.guestTokensByPartyId.clear();
  runtimeState.activePartyByVideoId.clear();
  runtimeState.subscribedChannelIds.clear();
}

function syncRuntimeAccount(store: Store): void {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetVideoRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
}

registerForget("video", () => {
  resetVideoRuntimeState();
});

export function getVideoRuntimeSnapshotForTests(): VideoRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    guestPartyIds: [...runtimeState.guestTokensByPartyId.keys()],
    activeVideoPartyPairs: [...runtimeState.activePartyByVideoId.entries()],
    subscribedChannelIds: [...runtimeState.subscribedChannelIds],
  };
}

const VIDEO_ERROR_MESSAGES_JA: Record<string, string> = {
  VIDEO_NOT_FOUND: "動画が見つかりませんでした。",
  CHANNEL_NOT_FOUND: "チャンネルが見つかりませんでした。",
  CHANNEL_REQUIRED: "動画を投稿するには先にチャンネルを作成してください。",
  CANNOT_SUBSCRIBE_TO_OWN_CHANNEL: "自分のチャンネルには登録できません。",
  PARTY_NOT_FOUND: "ウォッチパーティーが見つかりませんでした。",
  NOT_A_PARTY_MEMBER: "このウォッチパーティーに参加していません。",
  NOT_PARTY_HOST: "再生操作はホストまたは共同ホストのみ行えます。",
  PARTY_FULL: "ウォッチパーティーの定員に達しています。",
  PARTY_GUESTS_NOT_ALLOWED: "このパーティーはゲスト参加を受け付けていません。",
  PARTY_BANNED: "このパーティーへの参加が制限されています。",
  PARTY_LIMIT_REACHED: "作成できるパーティーの上限に達しています。",
  PLAYBACK_BLOCKED: "この動画は現在再生できません。",
  PLAYBACK_INVALID: "再生位置または再生速度の指定が正しくありません。",
  CLIP_NOT_FOUND: "クリップが見つかりませんでした。",
  CLIP_FILTER_REQUIRED: "クリップの絞り込み条件を指定してください。",
  TITLE_INVALID: "タイトルの形式または長さが正しくありません。",
  DESCRIPTION_TOO_LONG: "説明文が長すぎます。",
  TAGS_INVALID: "タグの形式が正しくありません。",
  CATEGORY_INVALID: "カテゴリの指定が正しくありません。",
  VISIBILITY_INVALID: "公開範囲の指定が正しくありません。",
  ASSET_NOT_FOUND: "メディアアセットが見つかりませんでした。",
  ASSET_WRONG_PURPOSE: "動画用ではないアセットが指定されています。",
  ASSET_NOT_READY: "アセットのアップロードまたは処理が完了していません。",
  ASSET_FAILED: "動画の処理に失敗しました。",
  ASSET_ALREADY_USED: "このアセットはすでに別の動画で使用されています。",
  CHANNEL_LIMIT_REACHED: "作成できるチャンネルの上限（5件）に達しています。",
  HANDLE_INVALID: "ハンドルの形式が正しくありません。",
  HANDLE_TAKEN: "このチャンネルハンドルはすでに使われています。",
  HANDLE_RESERVED: "このハンドルは使用できません。",
  CHANNEL_NAME_INVALID: "チャンネル名の形式が正しくありません。",
  PLAYLIST_NOT_FOUND: "プレイリストが見つかりませんでした。",
  PLAYLIST_READ_ONLY: "このプレイリストは直接編集できません。",
};

function videoErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = VIDEO_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function videoErrReply(error: unknown): ReplyShape {
  return { ok: false, error: videoErrorMessage(error) };
}

function resolveMediaUrl(serverUrl: string, raw?: string | null): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const base = serverUrl.replace(/\/+$/, "");
  if (!base) return value;
  return value.startsWith("/") ? `${base}${value}` : `${base}/${value}`;
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const mm = h > 0 && m < 10 ? `0${m}` : String(m);
  const ss = s < 10 ? `0${s}` : String(s);
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatCountJa(count: number): string {
  if (!Number.isFinite(count) || count <= 0) return "0";
  if (count >= 10000) {
    const man = Math.round((count / 10000) * 10) / 10;
    return `${man}万`;
  }
  return String(Math.floor(count));
}

function categoryLabel(category: VideoCategory): string {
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
      return "教育";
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
      return "すべて";
  }
}

function audienceLabel(visibility: Visibility, allowLink: boolean): string {
  switch (visibility) {
    case Visibility.PUBLIC:
      return "公開";
    case Visibility.NO_FEED:
      return "フィード非表示";
    case Visibility.UNLISTED:
      return "リンク限定";
    case Visibility.FRIENDS:
      return allowLink ? "ともだち / リンク限定" : "ともだち限定";
    case Visibility.FOLLOWERS:
      return "フォロワー限定";
    case Visibility.CLOSE_FRIENDS:
      return "親しいともだち限定";
    case Visibility.CIRCLE:
      return "サークル限定";
    case Visibility.PRIVATE:
      return "非公開";
    default:
      return "非公開";
  }
}

function statusLabel(status: VideoStatus): string {
  switch (status) {
    case VideoStatus.PUBLISHED:
      return "公開中";
    case VideoStatus.SCHEDULED:
      return "予約公開";
    case VideoStatus.DRAFT:
      return "下書き";
    default:
      return "";
  }
}

function processingLabel(state: ProcessingState): string {
  switch (state) {
    case ProcessingState.PROCESSING:
      return "処理中";
    case ProcessingState.READY:
      return "再生可能";
    case ProcessingState.FAILED:
      return "処理失敗";
    default:
      return "";
  }
}

function playbackBlockReason(block: PlaybackBlock): string {
  switch (block) {
    case PlaybackBlock.SIGN_IN_REQUIRED:
      return "視聴するにはログインが必要です。";
    case PlaybackBlock.AGE_RESTRICTED:
      return "年齢制限のため視聴できません（18歳以上限定）。";
    case PlaybackBlock.NOT_READY:
      return "動画の変換処理中です。しばらくしてからお試しください。";
    default:
      return "";
  }
}

function subtitleFormatLabel(fmt: SubtitleFormat): string {
  switch (fmt) {
    case SubtitleFormat.VTT:
      return "WebVTT";
    case SubtitleFormat.SRT:
      return "SRT";
    default:
      return "字幕";
  }
}

function partyRoleLabel(role: PartyRole): string {
  switch (role) {
    case PartyRole.HOST:
      return "ホスト";
    case PartyRole.COHOST:
      return "共同ホスト";
    case PartyRole.MEMBER:
      return "メンバー";
    default:
      return "メンバー";
  }
}

function clipStatusLabel(status: ClipStatus): string {
  switch (status) {
    case ClipStatus.PROCESSING:
      return "生成中";
    case ClipStatus.READY:
      return "再生可能";
    case ClipStatus.FAILED:
      return "生成失敗";
    default:
      return "";
  }
}

function toVideoCardItem(summary: VideoSummary, serverUrl: string): VideoCardItem {
  const durationSeconds = Number.isFinite(summary.durationSeconds) ? summary.durationSeconds : 0;
  const ch = summary.channel;
  return {
    id: summary.id ?? "",
    shortId: summary.shortId ?? "",
    title: summary.title ?? "",
    thumbnailUrl: resolveMediaUrl(serverUrl, summary.thumbnail?.url),
    previewUrl: resolveMediaUrl(serverUrl, summary.previewUrl),
    durationSeconds,
    durationLabel: formatDuration(durationSeconds),
    channelId: ch?.id ?? "",
    channelHandle: ch?.handle ?? "",
    channelName: ch?.name ?? "",
    channelIconUrl: resolveMediaUrl(serverUrl, ch?.icon?.url),
    channelVerified: Boolean(ch?.verified),
    viewCount: safeInt(summary.viewCount),
    likeCount: safeInt(summary.likeCount),
    commentCount: safeInt(summary.commentCount),
    publishedAtLabel: formatRelativeDate(timestampToEpochMs(summary.publishedAt)),
    category: Number(summary.category ?? 0),
    categoryLabel: categoryLabel(summary.category),
    visibility: Number(summary.visibility ?? 0),
    status: Number(summary.status ?? 0),
    processing: Number(summary.processing ?? 0),
    origin: Number(summary.origin ?? 0),
    ageRestricted: Boolean(summary.ageRestricted),
    watched: Boolean(summary.watched),
    resumePositionSeconds: Number.isFinite(summary.resumePositionSeconds)
      ? summary.resumePositionSeconds
      : 0,
  };
}

function toRenditions(info: VideoInfo | undefined, serverUrl: string): VideoRenditionItem[] {
  return (info?.renditions ?? []).map((r: Rendition) => {
    const w = safeInt(r.width);
    const h = safeInt(r.height);
    const kbps = safeInt(r.bitrateKbps);
    const name = r.name || (h > 0 ? `${h}p` : "stream");
    const codec = r.codec ?? "";
    const parts = [name];
    if (w > 0 && h > 0) parts.push(`${w}x${h}`);
    if (kbps > 0) parts.push(`${kbps}kbps`);
    if (codec) parts.push(codec);
    return {
      name,
      width: w,
      height: h,
      bitrateKbps: kbps,
      codec,
      url: resolveMediaUrl(serverUrl, r.url),
      label: parts.join(" · "),
    };
  });
}

function formatResolutionLabel(info: VideoInfo | undefined): string {
  if (!info) return "未確定";
  const w = safeInt(info.width);
  const h = safeInt(info.height);
  const fps = Number.isFinite(info.frameRate) ? Math.round(info.frameRate) : 0;
  const parts: string[] = [];
  if (w > 0 && h > 0) parts.push(`${w}x${h}`);
  if (fps > 0) parts.push(`${fps}fps`);
  return parts.length > 0 ? parts.join(" · ") : "アダプティブ";
}

function toSubtitleItems(tracks: readonly SubtitleTrack[], serverUrl: string): VideoSubtitleItem[] {
  return tracks.map((t) => ({
    id: t.id ?? "",
    language: t.language ?? "",
    label: t.label || t.language || "字幕",
    url: resolveMediaUrl(serverUrl, t.url),
    isDefault: Boolean(t.isDefault),
    formatLabel: subtitleFormatLabel(t.originalFormat),
    cueCount: safeInt(t.cueCount),
  }));
}

function emptyDetail(id = "", error = ""): VideoDetailResult {
  return {
    found: false,
    id,
    shortId: "",
    title: "",
    description: "",
    tagsLabel: "",
    game: "",
    durationSeconds: 0,
    durationLabel: "0:00",
    viewCount: 0,
    likeCount: 0,
    dislikeCount: 0,
    commentCount: 0,
    publishedAtLabel: "",
    category: 0,
    categoryLabel: "",
    visibility: 0,
    audienceLabel: "",
    ageRestricted: false,
    commentsEnabled: false,
    allowLink: false,
    statusLabel: "",
    processingLabel: "",
    channelId: "",
    channelHandle: "",
    channelName: "",
    channelIconUrl: "",
    channelVerified: false,
    channelSubscriberCount: 0,
    isOwner: false,
    rating: Rating.NONE,
    inWatchLater: false,
    subscribed: false,
    notificationLevel: NotificationLevel.UNSPECIFIED,
    resumePositionSeconds: 0,
    playbackBlocked: false,
    playbackBlockReason: "",
    playbackUrl: "",
    hlsUrl: "",
    mp4Url: "",
    posterUrl: "",
    videoWidth: 0,
    videoHeight: 0,
    frameRate: 0,
    hasAudio: false,
    loudnessLufs: 0,
    resolutionLabel: "未確定",
    renditions: [],
    subtitles: [],
    chapters: [],
    related: [],
    error,
  };
}

function emptyParty(error = ""): VideoPartyResult {
  return {
    found: false,
    joined: false,
    partyId: "",
    code: "",
    inviteUrl: "",
    videoId: "",
    videoShortId: "",
    videoTitle: "",
    playbackUrl: "",
    playing: false,
    positionSeconds: 0,
    positionLabel: "0:00",
    rate: 1,
    sequence: 0,
    updatedAtMs: 0,
    updatedAtLabel: "",
    serverTimeMs: 0,
    allowGuests: false,
    memberCount: 0,
    maxMembers: 0,
    ended: false,
    endedAtLabel: "",
    selfMemberId: "",
    selfRole: PartyRole.UNSPECIFIED,
    selfRoleLabel: "",
    canControlPlayback: false,
    realtimeTopic: "",
    members: [],
    messages: [],
    error,
  };
}

function mapPartySession(session: PartySession, serverUrl: string): VideoPartyResult {
  const party = session.party;
  if (!party) return emptyParty();
  const pb = party.playback;
  const self = session.self;
  const selfId = self?.id ?? "";
  const selfRole = self?.role ?? PartyRole.UNSPECIFIED;
  const positionSeconds =
    Number.isFinite(pb?.positionSeconds) && (pb?.positionSeconds ?? 0) >= 0
      ? (pb?.positionSeconds ?? 0)
      : 0;
  const rawRate = Number.isFinite(pb?.rate) && (pb?.rate ?? 0) > 0 ? (pb?.rate ?? 1) : 1;
  const rate = Math.min(4, Math.max(0.25, rawRate));
  const updatedAtMs = timestampToEpochMs(pb?.updatedAt);
  const endedAtMs = timestampToEpochMs(party.endedAt);

  const members: VideoPartyMemberItem[] = (session.members ?? []).map((m: PartyMember) => {
    const u = m.user;
    const handle = u?.handle ?? "";
    const displayName = m.name || u?.displayName || (handle ? `@${handle}` : "参加者");
    return {
      id: m.id ?? "",
      userId: u?.id ?? "",
      handle,
      displayName,
      avatarUrl: resolveMediaUrl(serverUrl, u?.avatar?.url),
      role: Number(m.role ?? PartyRole.MEMBER),
      roleLabel: partyRoleLabel(m.role),
      isGuest: Boolean(m.isGuest),
      isSelf: Boolean(selfId && m.id === selfId),
      joinedAtLabel: formatRelativeDate(timestampToEpochMs(m.joinedAt)),
    };
  });

  const messages: VideoPartyMessageItem[] = (session.recentMessages ?? []).map(
    (msg: PartyMessage) => {
      const sender = msg.sender;
      const senderName =
        sender?.name || sender?.user?.displayName || sender?.user?.handle || "参加者";
      return {
        id: msg.id ?? "",
        senderName,
        senderRoleLabel: sender ? partyRoleLabel(sender.role) : "",
        isGuest: Boolean(sender?.isGuest),
        text: msg.text ?? "",
        stampName: msg.stamp?.name ?? "",
        sentAtLabel: formatRelativeDate(timestampToEpochMs(msg.sentAt)),
      };
    },
  );

  return {
    found: true,
    joined: true,
    partyId: party.id ?? "",
    code: party.code ?? "",
    inviteUrl: party.inviteUrl ?? "",
    videoId: party.video?.id ?? "",
    videoShortId: party.video?.shortId ?? "",
    videoTitle: party.video?.title ?? "",
    playbackUrl: "",
    playing: Boolean(pb?.playing),
    positionSeconds,
    positionLabel: formatDuration(positionSeconds),
    rate,
    sequence: safeInt(pb?.sequence),
    updatedAtMs,
    updatedAtLabel: formatRelativeDate(updatedAtMs),
    serverTimeMs: timestampToEpochMs(session.serverTime),
    allowGuests: Boolean(party.allowGuests),
    memberCount: safeInt(party.memberCount) || members.length,
    maxMembers: safeInt(party.maxMembers),
    ended: endedAtMs > 0,
    endedAtLabel: formatRelativeDate(endedAtMs),
    selfMemberId: selfId,
    selfRole: Number(selfRole),
    selfRoleLabel: partyRoleLabel(selfRole),
    canControlPlayback:
      endedAtMs <= 0 && (selfRole === PartyRole.HOST || selfRole === PartyRole.COHOST),
    realtimeTopic: session.realtimeTopic ?? "",
    members,
    messages,
    error: "",
  };
}

function toClipItem(clip: Clip, serverUrl: string): VideoClipItem {
  const pb = clip.playback;
  const hlsUrl = resolveMediaUrl(serverUrl, pb?.hlsUrl);
  const mp4Url = resolveMediaUrl(serverUrl, pb?.mp4Url);
  const playbackUrl =
    clip.status === ClipStatus.FAILED
      ? ""
      : hlsUrl || mp4Url || resolveMediaUrl(serverUrl, pb?.renditions?.[0]?.url);
  const startSeconds = Number.isFinite(clip.startSeconds) ? clip.startSeconds : 0;
  const durationSeconds = Number.isFinite(clip.durationSeconds) ? clip.durationSeconds : 0;
  return {
    id: clip.id ?? "",
    shortId: clip.shortId ?? "",
    title: clip.title ?? "",
    creatorId: clip.creator?.id ?? "",
    creatorHandle: clip.creator?.handle ?? "",
    creatorName:
      clip.creator?.displayName ||
      (clip.creator?.handle ? `@${clip.creator.handle}` : "クリエイター"),
    channelId: clip.channel?.id ?? "",
    channelHandle: clip.channel?.handle ?? "",
    channelName: clip.channel?.name ?? "",
    streamId: clip.streamId ?? "",
    videoId: clip.videoId ?? "",
    sourceTitle: clip.sourceTitle ?? "",
    startSeconds,
    startLabel: formatDuration(startSeconds),
    durationSeconds,
    durationLabel: formatDuration(durationSeconds),
    status: Number(clip.status ?? 0),
    statusLabel: clipStatusLabel(clip.status),
    thumbnailUrl: resolveMediaUrl(serverUrl, clip.thumbnail?.url || pb?.poster?.url),
    playbackUrl,
    hlsUrl,
    mp4Url,
    visibility: Number(clip.visibility ?? 0),
    likeCount: safeInt(clip.likeCount),
    canDelete: Boolean(clip.canDelete),
    createdAtLabel: formatRelativeDate(timestampToEpochMs(clip.createdAt)),
  };
}

function emptyClipDetail(error = ""): VideoClipDetailResult {
  return {
    found: false,
    id: "",
    shortId: "",
    title: "",
    creatorId: "",
    creatorHandle: "",
    creatorName: "",
    channelId: "",
    channelHandle: "",
    channelName: "",
    streamId: "",
    videoId: "",
    sourceTitle: "",
    startSeconds: 0,
    startLabel: "0:00",
    durationSeconds: 0,
    durationLabel: "0:00",
    status: 0,
    statusLabel: "",
    thumbnailUrl: "",
    playbackUrl: "",
    hlsUrl: "",
    mp4Url: "",
    resolutionLabel: "未確定",
    likeCount: 0,
    canDelete: false,
    createdAtLabel: "",
    renditions: [],
    error,
  };
}

function summaryToChannelItem(
  summary: ChannelSummary,
  serverUrl: string,
  subscribed: boolean,
  notificationLevel: NotificationLevel,
  isOwner = false,
  isDefault = false,
  description = "",
  videoCount = 0,
  viewCount = 0,
): VideoChannelItem {
  const subscriberCount = safeInt(summary.subscriberCount);
  return {
    id: summary.id ?? "",
    handle: summary.handle ?? "",
    name: summary.name ?? "",
    iconUrl: resolveMediaUrl(serverUrl, summary.icon?.url),
    verified: Boolean(summary.verified),
    subscriberCount,
    subscriberLabel: `${formatCountJa(subscriberCount)}人登録`,
    videoCount,
    viewCount,
    description,
    subscribed,
    notificationLevel: Number(notificationLevel),
    isOwner,
    isDefault,
  };
}

function channelToChannelItem(ch: Channel, serverUrl: string): VideoChannelItem | null {
  if (!ch.summary) return null;
  const subscribed = Boolean(ch.viewer?.subscribed);
  if (ch.summary.id) {
    if (subscribed) runtimeState.subscribedChannelIds.add(ch.summary.id);
    else runtimeState.subscribedChannelIds.delete(ch.summary.id);
  }
  return summaryToChannelItem(
    ch.summary,
    serverUrl,
    subscribed,
    ch.viewer?.notificationLevel ?? NotificationLevel.UNSPECIFIED,
    Boolean(ch.viewer?.isOwner),
    Boolean(ch.viewer?.isDefault),
    ch.description ?? "",
    safeInt(ch.videoCount),
    safeInt(ch.viewCount),
  );
}

function emptyChannelDetail(error = ""): VideoChannelDetailResult {
  return {
    found: false,
    id: "",
    handle: "",
    name: "",
    iconUrl: "",
    bannerUrl: "",
    verified: false,
    description: "",
    subscriberCount: 0,
    subscriberLabel: "0人登録",
    videoCount: 0,
    viewCount: 0,
    createdAtLabel: "",
    trailerVideoId: "",
    isOwner: false,
    isDefault: false,
    subscribed: false,
    notificationLevel: NotificationLevel.UNSPECIFIED,
    links: [],
    videos: [],
    playlists: [],
    error,
  };
}

function parseCategory(raw: unknown): VideoCategory {
  const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : 0;
  if (!Number.isInteger(n) || n < 0 || n > 14) return VideoCategory.UNSPECIFIED;
  return n as VideoCategory;
}

function parseVisibility(raw: unknown): Visibility {
  const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : 1;
  if (!Number.isInteger(n) || n < 1 || n > 8) return Visibility.PUBLIC;
  return n as Visibility;
}

function parseChannelSort(raw: string): ChannelVideoSort {
  switch (raw) {
    case "popular":
      return ChannelVideoSort.POPULAR;
    case "oldest":
      return ChannelVideoSort.OLDEST;
    default:
      return ChannelVideoSort.NEWEST;
  }
}

export async function videoLoadFeed(
  args: [string, number, boolean, number] | [string, number] | [string] | [],
  store: Store,
): Promise<VideoFeedResult> {
  const feedKind = typeof args[0] === "string" && args[0].trim() ? args[0].trim() : "home";
  const category = parseCategory(args[1]);
  const isMinor = args[2] === true;

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    const serverUrl = ctx?.serverUrl ?? "";
    const page = { limit: 30, cursor: "" };

    let rawVideos: VideoSummary[] = [];
    let nextCursor = "";
    let hasMore = false;

    if (feedKind === "subscriptions") {
      const res = await callAuthedUnary(store, VideoFeedService.method.getSubscriptionsFeed, {
        page,
      });
      rawVideos = res.videos ?? [];
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    } else if (feedKind === "trending") {
      const res = await callAuthedUnary(store, VideoFeedService.method.listTrending, {
        category,
        page,
      });
      rawVideos = res.videos ?? [];
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    } else {
      const res = await callAuthedUnary(store, VideoFeedService.method.getHomeFeed, { page });
      rawVideos = res.videos ?? [];
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    }

    const filtered = rawVideos.filter((v) => {
      if (isMinor && v.ageRestricted) return false;
      if (feedKind !== "trending" && category !== VideoCategory.UNSPECIFIED) {
        return v.category === category;
      }
      return true;
    });

    return {
      feedKind,
      category: Number(category),
      videos: filtered.map((v) => toVideoCardItem(v, serverUrl)),
      nextCursor,
      hasMore,
      error: "",
    };
  } catch (error) {
    return {
      feedKind,
      category: Number(category),
      videos: [],
      nextCursor: "",
      hasMore: false,
      error: videoErrorMessage(error),
    };
  }
}

export async function videoLoadDetail(
  args: [string, boolean, number] | [string, boolean] | [string],
  store: Store,
): Promise<VideoDetailResult> {
  const videoId = (args[0] ?? "").trim();
  const isMinor = args[1] === true;
  if (!videoId) {
    return emptyDetail("", "動画IDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    const serverUrl = ctx?.serverUrl ?? "";

    const [videoRes, relatedRes] = await Promise.allSettled([
      callAuthedUnary(store, VideoService.method.getVideo, { videoId }),
      callAuthedUnary(store, VideoFeedService.method.listRelatedVideos, {
        videoId,
        limit: 12,
      }),
    ]);

    if (videoRes.status === "rejected") {
      return emptyDetail(videoId, videoErrorMessage(videoRes.reason));
    }

    const v: Video | undefined = videoRes.value.video;
    if (!v?.summary) {
      return emptyDetail(videoId, "");
    }

    const s = v.summary;
    const minorBlocked = isMinor && Boolean(s.ageRestricted);
    const rawBlock = v.playbackBlock ?? PlaybackBlock.UNSPECIFIED;
    const playbackBlocked = minorBlocked || rawBlock !== PlaybackBlock.UNSPECIFIED;
    const blockReason = minorBlocked
      ? "未成年保護モードのため年齢制限動画は再生できません。"
      : playbackBlockReason(rawBlock);

    const pb = playbackBlocked ? undefined : v.playback;
    const hlsUrl = resolveMediaUrl(serverUrl, pb?.hlsUrl);
    const mp4Url = resolveMediaUrl(serverUrl, pb?.mp4Url);
    const renditions = toRenditions(pb, serverUrl);
    const playbackUrl = hlsUrl || mp4Url || renditions[0]?.url || "";
    const posterUrl = resolveMediaUrl(serverUrl, pb?.poster?.url || s.thumbnail?.url);

    const ch = s.channel;
    const subscribed = Boolean(v.viewer?.subscribed);
    if (ch?.id) {
      if (subscribed) runtimeState.subscribedChannelIds.add(ch.id);
      else runtimeState.subscribedChannelIds.delete(ch.id);
    }

    const relatedRaw = relatedRes.status === "fulfilled" ? (relatedRes.value.videos ?? []) : [];
    const related = relatedRaw
      .filter((rv) => !(isMinor && rv.ageRestricted))
      .map((rv) => toVideoCardItem(rv, serverUrl));

    const durationSeconds = Number.isFinite(s.durationSeconds) ? s.durationSeconds : 0;

    return {
      found: true,
      id: s.id ?? videoId,
      shortId: s.shortId ?? "",
      title: s.title ?? "",
      description: v.description ?? "",
      tagsLabel: (v.tags ?? []).map((tag) => `#${tag}`).join(" "),
      game: v.game ?? "",
      durationSeconds,
      durationLabel: formatDuration(durationSeconds),
      viewCount: safeInt(s.viewCount),
      likeCount: safeInt(s.likeCount),
      dislikeCount: safeInt(v.studio?.dislikeCount),
      commentCount: safeInt(s.commentCount),
      publishedAtLabel: formatRelativeDate(timestampToEpochMs(s.publishedAt)),
      category: Number(s.category ?? 0),
      categoryLabel: categoryLabel(s.category),
      visibility: Number(s.visibility ?? 0),
      audienceLabel: audienceLabel(s.visibility, Boolean(v.allowLink)),
      ageRestricted: Boolean(s.ageRestricted),
      commentsEnabled: Boolean(v.commentsEnabled),
      allowLink: Boolean(v.allowLink),
      statusLabel: statusLabel(s.status),
      processingLabel: processingLabel(s.processing),
      channelId: ch?.id ?? "",
      channelHandle: ch?.handle ?? "",
      channelName: ch?.name ?? "",
      channelIconUrl: resolveMediaUrl(serverUrl, ch?.icon?.url),
      channelVerified: Boolean(ch?.verified),
      channelSubscriberCount: safeInt(ch?.subscriberCount),
      isOwner: Boolean(v.viewer?.isOwner),
      rating: Number(v.viewer?.rating ?? Rating.NONE),
      inWatchLater: Boolean(v.viewer?.inWatchLater),
      subscribed,
      notificationLevel: Number(v.viewer?.notificationLevel ?? NotificationLevel.UNSPECIFIED),
      resumePositionSeconds: Number.isFinite(s.resumePositionSeconds) ? s.resumePositionSeconds : 0,
      playbackBlocked,
      playbackBlockReason: blockReason,
      playbackUrl,
      hlsUrl,
      mp4Url,
      posterUrl,
      videoWidth: safeInt(pb?.width),
      videoHeight: safeInt(pb?.height),
      frameRate: Number.isFinite(pb?.frameRate) ? (pb?.frameRate ?? 0) : 0,
      hasAudio: Boolean(pb?.hasAudio),
      loudnessLufs: Number.isFinite(pb?.loudnessLufs) ? (pb?.loudnessLufs ?? 0) : 0,
      resolutionLabel: formatResolutionLabel(pb),
      renditions,
      subtitles: toSubtitleItems(v.subtitles ?? [], serverUrl),
      chapters: (v.chapters ?? []).map((c) => ({
        startSeconds: Number.isFinite(c.startSeconds) ? c.startSeconds : 0,
        timeLabel: formatDuration(c.startSeconds),
        title: c.title ?? "",
      })),
      related,
      error: "",
    };
  } catch (error) {
    return emptyDetail(videoId, videoErrorMessage(error));
  }
}

export async function videoCreate(
  args:
    | [string, string, string, string, number, number, string, string, boolean, boolean, boolean]
    | [string, string, string, string]
    | [string, string, string],
  store: Store,
): Promise<VideoCreateResult> {
  const channelId = (args[0] ?? "").trim();
  const assetId = (args[1] ?? "").trim();
  const title = (args[2] ?? "").trim();
  const description = (args[3] ?? "").trim();
  const category = parseCategory(args[4]);
  const visibility = parseVisibility(args[5]);
  const tagsRaw = typeof args[6] === "string" ? args[6] : "";
  const game = typeof args[7] === "string" ? args[7].trim() : "";
  const ageRestricted = Boolean(args[8]);
  const commentsEnabled = typeof args[9] === "boolean" ? args[9] : true;
  const publishNow = Boolean(args[10]);

  if (!title) {
    return {
      ok: false,
      videoId: "",
      shortId: "",
      title: "",
      statusLabel: "",
      error: "タイトルを入力してください。",
    };
  }
  if (!assetId) {
    return {
      ok: false,
      videoId: "",
      shortId: "",
      title: "",
      statusLabel: "",
      error: "動画アセットIDを入力してください。",
    };
  }

  const tags = tagsRaw
    .split(/[,\s、#]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 20);

  try {
    syncRuntimeAccount(store);
    const createRes = await callAuthedUnary(store, VideoService.method.createVideo, {
      channelId,
      assetId,
      title,
      description,
      tags,
      category,
      game,
      visibility,
      ageRestricted,
      commentsEnabled,
      notifySubscribers: true,
      thumbnailAssetId: "",
      chapters: [],
      allowLink: false,
      circleId: "",
    });

    let created = createRes.video;
    const createdId = created?.summary?.id ?? "";

    if (publishNow && createdId) {
      const pubRes = await callAuthedUnary(store, VideoService.method.publishVideo, {
        videoId: createdId,
        visibility,
        circleId: "",
      });
      if (pubRes.video) {
        created = pubRes.video;
      }
    }

    return {
      ok: true,
      videoId: created?.summary?.id ?? createdId,
      shortId: created?.summary?.shortId ?? "",
      title: created?.summary?.title ?? title,
      statusLabel: statusLabel(created?.summary?.status ?? VideoStatus.DRAFT),
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      videoId: "",
      shortId: "",
      title: "",
      statusLabel: "",
      error: videoErrorMessage(error),
    };
  }
}

export async function videoRate(args: [string, number], store: Store): Promise<VideoRateResult> {
  const videoId = (args[0] ?? "").trim();
  const ratingVal = Number(args[1] ?? Rating.NONE);
  const rating =
    ratingVal === Rating.LIKE || ratingVal === Rating.DISLIKE ? ratingVal : Rating.NONE;

  if (!videoId) {
    return { ok: false, rating: Rating.NONE, likeCount: 0, error: "動画IDが指定されていません。" };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, VideoService.method.rateVideo, {
      videoId,
      rating,
    });
    return {
      ok: true,
      rating: Number(res.rating),
      likeCount: safeInt(res.likeCount),
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      rating: Rating.NONE,
      likeCount: 0,
      error: videoErrorMessage(error),
    };
  }
}

export async function videoToggleWatchLater(
  args: [string, boolean],
  store: Store,
): Promise<ReplyShape> {
  const videoId = (args[0] ?? "").trim();
  const add = Boolean(args[1]);
  if (!videoId) {
    return { ok: false, error: "動画IDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    if (add) {
      await callAuthedUnary(store, PlaylistService.method.addPlaylistItem, {
        playlistId: "WL",
        videoId,
      });
    } else {
      await callAuthedUnary(store, PlaylistService.method.removePlaylistItem, {
        playlistId: "WL",
        videoId,
      });
    }
    return okReply();
  } catch (error) {
    return videoErrReply(error);
  }
}

export async function videoLoadParty(
  args: [string, number] | [string],
  store: Store,
): Promise<VideoPartyResult> {
  const rawId = (args[0] ?? "").trim();
  if (!rawId) {
    return emptyParty("パーティーIDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    const serverUrl = ctx?.serverUrl ?? "";
    const resolvedId = runtimeState.activePartyByVideoId.get(rawId) ?? rawId;
    const guestToken = runtimeState.guestTokensByPartyId.get(resolvedId) ?? "";

    const res = await callAuthedUnary(store, WatchPartyService.method.getParty, {
      partyId: resolvedId,
      guestToken,
    });

    if (!res.session?.party) {
      return emptyParty("");
    }
    if (res.session.guestToken && res.session.party.id) {
      runtimeState.guestTokensByPartyId.set(res.session.party.id, res.session.guestToken);
    }
    if (res.session.party.video?.id) {
      runtimeState.activePartyByVideoId.set(res.session.party.video.id, res.session.party.id);
    }
    if (res.session.party.video?.shortId) {
      runtimeState.activePartyByVideoId.set(res.session.party.video.shortId, res.session.party.id);
    }

    return mapPartySession(res.session, serverUrl);
  } catch (error) {
    return emptyParty(videoErrorMessage(error));
  }
}

export async function videoCreateParty(
  args: [string, boolean, number] | [string, boolean] | [string],
  store: Store,
): Promise<VideoPartyJoinResult> {
  const videoId = (args[0] ?? "").trim();
  const allowGuests = typeof args[1] === "boolean" ? args[1] : true;
  const positionSeconds =
    typeof args[2] === "number" && Number.isFinite(args[2]) && args[2] >= 0 ? args[2] : 0;

  if (!videoId) {
    return {
      ok: false,
      partyId: "",
      code: "",
      videoId: "",
      memberCount: 0,
      realtimeTopic: "",
      error: "動画IDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, WatchPartyService.method.createParty, {
      videoId,
      playlistId: "",
      allowGuests,
      positionSeconds,
    });

    const party = res.session?.party;
    const partyId = party?.id ?? "";
    if (partyId) {
      runtimeState.activePartyByVideoId.set(videoId, partyId);
      if (party?.video?.id) runtimeState.activePartyByVideoId.set(party.video.id, partyId);
      if (party?.video?.shortId) {
        runtimeState.activePartyByVideoId.set(party.video.shortId, partyId);
      }
    }

    return {
      ok: true,
      partyId,
      code: party?.code ?? "",
      videoId: party?.video?.id ?? videoId,
      memberCount: safeInt(party?.memberCount) || (res.session?.members?.length ?? 1),
      realtimeTopic: res.session?.realtimeTopic ?? "",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      partyId: "",
      code: "",
      videoId: "",
      memberCount: 0,
      realtimeTopic: "",
      error: videoErrorMessage(error),
    };
  }
}

export async function videoJoinParty(
  args: [string, string] | [string],
  store: Store,
): Promise<VideoPartyJoinResult> {
  const code = (args[0] ?? "").trim();
  const guestName = (args[1] ?? "").trim();
  if (!code) {
    return {
      ok: false,
      partyId: "",
      code: "",
      videoId: "",
      memberCount: 0,
      realtimeTopic: "",
      error: "参加コードを入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const existingToken = runtimeState.guestTokensByPartyId.get(code) ?? "";
    const res = await callAuthedUnary(store, WatchPartyService.method.joinParty, {
      code,
      guestName,
      guestToken: existingToken,
    });

    const session = res.session;
    const party = session?.party;
    const partyId = party?.id ?? "";
    if (partyId && session?.guestToken) {
      runtimeState.guestTokensByPartyId.set(partyId, session.guestToken);
    }
    if (partyId && party?.video?.id) {
      runtimeState.activePartyByVideoId.set(party.video.id, partyId);
    }
    if (partyId && party?.video?.shortId) {
      runtimeState.activePartyByVideoId.set(party.video.shortId, partyId);
    }

    return {
      ok: true,
      partyId,
      code: party?.code ?? code,
      videoId: party?.video?.id ?? "",
      memberCount: safeInt(party?.memberCount) || (session?.members?.length ?? 0),
      realtimeTopic: session?.realtimeTopic ?? "",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      partyId: "",
      code: "",
      videoId: "",
      memberCount: 0,
      realtimeTopic: "",
      error: videoErrorMessage(error),
    };
  }
}

export async function videoLeaveParty(args: [string], store: Store): Promise<ReplyShape> {
  const rawId = (args[0] ?? "").trim();
  if (!rawId) {
    return { ok: false, error: "パーティーIDが指定されていません。" };
  }

  try {
    syncRuntimeAccount(store);
    const partyId = runtimeState.activePartyByVideoId.get(rawId) ?? rawId;
    const guestToken = runtimeState.guestTokensByPartyId.get(partyId) ?? "";

    await callAuthedUnary(store, WatchPartyService.method.leaveParty, {
      partyId,
      guestToken,
    });

    runtimeState.guestTokensByPartyId.delete(partyId);
    for (const [vid, pid] of runtimeState.activePartyByVideoId.entries()) {
      if (pid === partyId || vid === rawId) {
        runtimeState.activePartyByVideoId.delete(vid);
      }
    }
    return okReply();
  } catch (error) {
    return videoErrReply(error);
  }
}

export async function videoSetPartyPlayback(
  args: [string, boolean, number, number],
  store: Store,
): Promise<ReplyShape> {
  const rawId = (args[0] ?? "").trim();
  const playing = Boolean(args[1]);
  const positionSeconds =
    typeof args[2] === "number" && Number.isFinite(args[2]) && args[2] >= 0 ? args[2] : 0;
  const rate =
    typeof args[3] === "number" && Number.isFinite(args[3]) && args[3] >= 0.25 && args[3] <= 2
      ? args[3]
      : 1;

  if (!rawId) {
    return { ok: false, error: "パーティーIDが指定されていません。" };
  }

  try {
    syncRuntimeAccount(store);
    const partyId = runtimeState.activePartyByVideoId.get(rawId) ?? rawId;
    await callAuthedUnary(store, WatchPartyService.method.setPartyPlayback, {
      partyId,
      playing,
      positionSeconds,
      rate,
    });
    return okReply();
  } catch (error) {
    return videoErrReply(error);
  }
}

export async function videoSendPartyMessage(
  args: [string, string],
  store: Store,
): Promise<ReplyShape> {
  const rawId = (args[0] ?? "").trim();
  const text = (args[1] ?? "").trim();
  if (!rawId) {
    return { ok: false, error: "パーティーIDが指定されていません。" };
  }
  if (!text) {
    return { ok: false, error: "メッセージを入力してください。" };
  }

  try {
    syncRuntimeAccount(store);
    const partyId = runtimeState.activePartyByVideoId.get(rawId) ?? rawId;
    const guestToken = runtimeState.guestTokensByPartyId.get(partyId) ?? "";
    await callAuthedUnary(store, WatchPartyService.method.sendPartyMessage, {
      partyId,
      guestToken,
      text,
      stampId: "",
    });
    return okReply();
  } catch (error) {
    return videoErrReply(error);
  }
}

export async function videoLoadClips(
  args: [string, string, boolean, number] | [string, string] | [string] | [],
  store: Store,
): Promise<VideoClipsResult> {
  const filterKind = typeof args[0] === "string" && args[0].trim() ? args[0].trim() : "creator";
  const filterValue = typeof args[1] === "string" ? args[1].trim() : "";

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    const serverUrl = ctx?.serverUrl ?? "";
    const accountId = ctx?.accountId ?? "";

    let filter:
      | { case: "streamId"; value: string }
      | { case: "videoId"; value: string }
      | { case: "channelId"; value: string }
      | { case: "creatorId"; value: string };

    if (filterKind === "video") {
      if (!filterValue) {
        return {
          filterKind,
          filterValue: "",
          clips: [],
          nextCursor: "",
          hasMore: false,
          error: "",
        };
      }
      filter = { case: "videoId", value: filterValue };
    } else if (filterKind === "channel") {
      if (!filterValue) {
        return {
          filterKind,
          filterValue: "",
          clips: [],
          nextCursor: "",
          hasMore: false,
          error: "",
        };
      }
      filter = { case: "channelId", value: filterValue };
    } else if (filterKind === "stream") {
      if (!filterValue) {
        return {
          filterKind,
          filterValue: "",
          clips: [],
          nextCursor: "",
          hasMore: false,
          error: "",
        };
      }
      filter = { case: "streamId", value: filterValue };
    } else {
      filter = { case: "creatorId", value: filterValue || accountId };
    }

    const res = await callAuthedUnary(store, ClipService.method.listClips, {
      filter,
      page: { limit: 30, cursor: "" },
    });

    return {
      filterKind,
      filterValue: filter.value,
      clips: (res.clips ?? []).map((c) => toClipItem(c, serverUrl)),
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      error: "",
    };
  } catch (error) {
    return {
      filterKind,
      filterValue,
      clips: [],
      nextCursor: "",
      hasMore: false,
      error: videoErrorMessage(error),
    };
  }
}

export async function videoLoadClipDetail(
  args: [string, boolean, number] | [string, boolean] | [string],
  store: Store,
): Promise<VideoClipDetailResult> {
  const clipId = (args[0] ?? "").trim();
  if (!clipId) {
    return emptyClipDetail("クリップIDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    const serverUrl = ctx?.serverUrl ?? "";
    const res = await callAuthedUnary(store, ClipService.method.getClip, { clipId });

    const clip = res.clip;
    if (!clip?.id) {
      return emptyClipDetail("");
    }
    const base = toClipItem(clip, serverUrl);
    return {
      found: true,
      ...base,
      resolutionLabel: formatResolutionLabel(clip.playback),
      renditions: toRenditions(clip.playback, serverUrl),
      error: "",
    };
  } catch (error) {
    return emptyClipDetail(videoErrorMessage(error));
  }
}

export async function videoDeleteClip(args: [string], store: Store): Promise<ReplyShape> {
  const clipId = (args[0] ?? "").trim();
  if (!clipId) {
    return { ok: false, error: "クリップIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, ClipService.method.deleteClip, { clipId });
    return okReply();
  } catch (error) {
    return videoErrReply(error);
  }
}

export async function videoLoadChannels(
  args: [string, number] | [string] | [],
  store: Store,
): Promise<VideoChannelsResult> {
  const tabKind = typeof args[0] === "string" && args[0].trim() ? args[0].trim() : "all";

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    const serverUrl = ctx?.serverUrl ?? "";

    if (tabKind === "mine") {
      const res = await callAuthedUnary(store, ChannelService.method.listMyChannels, {});
      const channels = (res.channels ?? [])
        .map((c) => channelToChannelItem(c, serverUrl))
        .filter((c): c is VideoChannelItem => c !== null);
      return {
        tabKind,
        channels,
        maxChannels: safeInt(res.maxChannels) || 5,
        error: "",
      };
    }

    if (tabKind === "subscriptions") {
      const res = await callAuthedUnary(store, ChannelService.method.listSubscriptions, {
        page: { limit: 50, cursor: "" },
      });
      const channels: VideoChannelItem[] = [];
      for (const sub of res.subscriptions ?? []) {
        if (!sub.channel) continue;
        if (sub.channel.id) runtimeState.subscribedChannelIds.add(sub.channel.id);
        channels.push(
          summaryToChannelItem(
            sub.channel,
            serverUrl,
            true,
            sub.notificationLevel ?? NotificationLevel.PERSONALIZED,
          ),
        );
      }
      return { tabKind, channels, maxChannels: 5, error: "" };
    }

    if (tabKind === "recommended") {
      const res = await callAuthedUnary(store, ChannelService.method.listRecommendedChannels, {
        limit: 30,
      });
      const channels = (res.channels ?? []).map((ch) =>
        summaryToChannelItem(
          ch,
          serverUrl,
          runtimeState.subscribedChannelIds.has(ch.id),
          NotificationLevel.UNSPECIFIED,
        ),
      );
      return { tabKind, channels, maxChannels: 5, error: "" };
    }

    const [subsRes, recRes] = await Promise.allSettled([
      callAuthedUnary(store, ChannelService.method.listSubscriptions, {
        page: { limit: 30, cursor: "" },
      }),
      callAuthedUnary(store, ChannelService.method.listRecommendedChannels, { limit: 30 }),
    ]);

    if (subsRes.status === "rejected" && recRes.status === "rejected") {
      return {
        tabKind,
        channels: [],
        maxChannels: 5,
        error: videoErrorMessage(subsRes.reason),
      };
    }

    const byId = new Map<string, VideoChannelItem>();
    if (subsRes.status === "fulfilled") {
      for (const sub of subsRes.value.subscriptions ?? []) {
        if (!sub.channel?.id) continue;
        runtimeState.subscribedChannelIds.add(sub.channel.id);
        byId.set(
          sub.channel.id,
          summaryToChannelItem(
            sub.channel,
            serverUrl,
            true,
            sub.notificationLevel ?? NotificationLevel.PERSONALIZED,
          ),
        );
      }
    }
    if (recRes.status === "fulfilled") {
      for (const ch of recRes.value.channels ?? []) {
        if (!ch.id || byId.has(ch.id)) continue;
        byId.set(
          ch.id,
          summaryToChannelItem(
            ch,
            serverUrl,
            runtimeState.subscribedChannelIds.has(ch.id),
            NotificationLevel.UNSPECIFIED,
          ),
        );
      }
    }

    return {
      tabKind,
      channels: [...byId.values()],
      maxChannels: 5,
      error: "",
    };
  } catch (error) {
    return {
      tabKind,
      channels: [],
      maxChannels: 5,
      error: videoErrorMessage(error),
    };
  }
}

export async function videoLoadMyChannels(
  _args: [number] | [],
  store: Store,
): Promise<VideoChannelsResult> {
  return videoLoadChannels(["mine"], store);
}

export async function videoCreateChannel(
  args: [string, string, string] | [string, string],
  store: Store,
): Promise<VideoCreateChannelResult> {
  const handle = (args[0] ?? "").trim().replace(/^@+/, "");
  const name = (args[1] ?? "").trim();
  const description = typeof args[2] === "string" ? args[2].trim() : "";

  if (!handle) {
    return {
      ok: false,
      channelId: "",
      handle: "",
      name: "",
      error: "チャンネルハンドルを入力してください。",
    };
  }
  if (!name) {
    return {
      ok: false,
      channelId: "",
      handle: "",
      name: "",
      error: "チャンネル名を入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ChannelService.method.createChannel, {
      handle,
      name,
      description,
      iconAssetId: "",
      bannerAssetId: "",
      links: [],
    });
    const summary = res.channel?.summary;
    return {
      ok: true,
      channelId: summary?.id ?? "",
      handle: summary?.handle ?? handle,
      name: summary?.name ?? name,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      channelId: "",
      handle: "",
      name: "",
      error: videoErrorMessage(error),
    };
  }
}

export async function videoLoadChannelDetail(
  args: [string, string, boolean, number] | [string, string] | [string],
  store: Store,
): Promise<VideoChannelDetailResult> {
  const channelId = (args[0] ?? "").trim();
  const sortKind = typeof args[1] === "string" && args[1].trim() ? args[1].trim() : "newest";
  const isMinor = args[2] === true;

  if (!channelId) {
    return emptyChannelDetail("チャンネルIDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    const serverUrl = ctx?.serverUrl ?? "";
    const sort = parseChannelSort(sortKind);

    const [pageRes, videosRes] = await Promise.allSettled([
      callAuthedUnary(store, ChannelService.method.getChannelPage, { channelId }),
      callAuthedUnary(store, ChannelService.method.listChannelVideos, {
        channelId,
        sort,
        origin: VideoOrigin.UNSPECIFIED,
        page: { limit: 30, cursor: "" },
      }),
    ]);

    if (pageRes.status === "rejected") {
      return emptyChannelDetail(videoErrorMessage(pageRes.reason));
    }

    const ch = pageRes.value.channel;
    if (!ch?.summary) {
      return emptyChannelDetail("");
    }

    const summary = ch.summary;
    const subscribed = Boolean(ch.viewer?.subscribed);
    if (summary.id) {
      if (subscribed) runtimeState.subscribedChannelIds.add(summary.id);
      else runtimeState.subscribedChannelIds.delete(summary.id);
    }

    const sections = pageRes.value.sections ?? [];
    const playlists: VideoPlaylistItem[] = [];
    const sectionVideos: VideoSummary[] = [];
    const seenVideoIds = new Set<string>();

    for (const sec of sections) {
      if (sec.kind === ChannelSectionKind.PLAYLISTS) {
        for (const pl of sec.playlists ?? []) {
          const visLabel =
            pl.kind === PlaylistKind.WATCH_LATER || pl.kind === PlaylistKind.LIKED
              ? "非公開"
              : audienceLabel(pl.visibility, false);
          playlists.push({
            id: pl.id ?? "",
            shortId: pl.shortId ?? "",
            title: pl.title ?? "",
            description: pl.description ?? "",
            itemCount: safeInt(pl.itemCount),
            visibilityLabel: visLabel,
            thumbnailUrl: resolveMediaUrl(serverUrl, pl.thumbnail?.url),
          });
        }
      }
      for (const sv of sec.videos ?? []) {
        if (!sv.id || seenVideoIds.has(sv.id)) continue;
        seenVideoIds.add(sv.id);
        sectionVideos.push(sv);
      }
    }

    const listedVideos =
      videosRes.status === "fulfilled" && (videosRes.value.videos ?? []).length > 0
        ? videosRes.value.videos
        : sectionVideos;

    const videos = listedVideos
      .filter((v) => !(isMinor && v.ageRestricted))
      .map((v) => toVideoCardItem(v, serverUrl));

    const subscriberCount = safeInt(summary.subscriberCount);

    return {
      found: true,
      id: summary.id ?? channelId,
      handle: summary.handle ?? "",
      name: summary.name ?? "",
      iconUrl: resolveMediaUrl(serverUrl, summary.icon?.url),
      bannerUrl: resolveMediaUrl(serverUrl, ch.banner?.url),
      verified: Boolean(summary.verified),
      description: ch.description ?? "",
      subscriberCount,
      subscriberLabel: `${formatCountJa(subscriberCount)}人登録`,
      videoCount: safeInt(ch.videoCount),
      viewCount: safeInt(ch.viewCount),
      createdAtLabel: formatRelativeDate(timestampToEpochMs(ch.createdAt)),
      trailerVideoId: ch.trailerVideoId ?? "",
      isOwner: Boolean(ch.viewer?.isOwner),
      isDefault: Boolean(ch.viewer?.isDefault),
      subscribed,
      notificationLevel: Number(ch.viewer?.notificationLevel ?? NotificationLevel.UNSPECIFIED),
      links: (ch.links ?? []).map((l) => ({
        title: l.title || l.url || "",
        url: l.url ?? "",
      })),
      videos,
      playlists,
      error: "",
    };
  } catch (error) {
    return emptyChannelDetail(videoErrorMessage(error));
  }
}

export async function videoToggleSubscribe(
  args:
    | [string, boolean, number, string]
    | [string, boolean, number]
    | [string, boolean]
    | [string],
  store: Store,
): Promise<VideoSubscribeResult> {
  const channelId = (args[0] ?? "").trim();
  if (!channelId) {
    return {
      ok: false,
      subscribed: false,
      notificationLevel: NotificationLevel.UNSPECIFIED,
      subscriberCount: 0,
      error: "チャンネルIDが指定されていません。",
    };
  }

  syncRuntimeAccount(store);
  const nextSubscribed =
    typeof args[1] === "boolean" ? args[1] : !runtimeState.subscribedChannelIds.has(channelId);
  const rawLevel = Number(args[2] ?? NotificationLevel.PERSONALIZED);
  const notificationLevel =
    rawLevel === NotificationLevel.NONE ||
    rawLevel === NotificationLevel.PERSONALIZED ||
    rawLevel === NotificationLevel.ALL
      ? rawLevel
      : NotificationLevel.PERSONALIZED;
  const sourceVideoId = typeof args[3] === "string" ? args[3].trim() : "";

  try {
    if (nextSubscribed) {
      const res = await callAuthedUnary(store, ChannelService.method.subscribe, {
        channelId,
        notificationLevel,
        sourceVideoId,
      });
      runtimeState.subscribedChannelIds.add(channelId);
      const ch = res.channel;
      return {
        ok: true,
        subscribed: ch?.viewer?.subscribed ?? true,
        notificationLevel: Number(ch?.viewer?.notificationLevel ?? notificationLevel),
        subscriberCount: safeInt(ch?.summary?.subscriberCount),
        error: "",
      };
    }

    const res = await callAuthedUnary(store, ChannelService.method.unsubscribe, {
      channelId,
    });
    runtimeState.subscribedChannelIds.delete(channelId);
    const ch = res.channel;
    return {
      ok: true,
      subscribed: ch?.viewer?.subscribed ?? false,
      notificationLevel: Number(ch?.viewer?.notificationLevel ?? NotificationLevel.UNSPECIFIED),
      subscriberCount: safeInt(ch?.summary?.subscriberCount),
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      subscribed: runtimeState.subscribedChannelIds.has(channelId),
      notificationLevel: NotificationLevel.UNSPECIFIED,
      subscriberCount: 0,
      error: videoErrorMessage(error),
    };
  }
}

export const videoHandlers = {
  videoLoadFeed,
  videoLoadDetail,
  videoCreate,
  videoLoadParty,
  videoJoinParty,
  videoLeaveParty,
  videoLoadClips,
  videoLoadClipDetail,
  videoLoadChannels,
  videoLoadChannelDetail,
  videoToggleSubscribe,
  videoRate,
  videoToggleWatchLater,
  videoCreateParty,
  videoSetPartyPlayback,
  videoSendPartyMessage,
  videoLoadMyChannels,
  videoCreateChannel,
  videoDeleteClip,
} as const;
