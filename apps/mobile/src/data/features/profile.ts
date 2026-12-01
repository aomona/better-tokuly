import { clone, type MessageInitShape } from "@bufbuild/protobuf";
import type { Store } from "../../../app.contract.d.ts";
import { ConversationService } from "../../../gen/tokuly/chat/v1/chat_pb.ts";
import { type UserSummary, Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  AccountService,
  Audience,
  BloodType,
  type Me,
  type OshiInput,
  type PrivacySettings,
  PrivacySettingsSchema,
  type Profile,
  type ProfileExtras,
  type ProfileFieldVisibility,
  type ProfileLinkInput,
  type ProfileQaCard,
  type ProfileQaCardInput,
  ProfileService,
  type ProfileTag,
  ProfileTagCategory,
  ProfileThemeStyle,
  Relationship,
  Zodiac,
} from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import { AssetKind, AssetStatus, MediaService } from "../../../gen/tokuly/media/v1/media_pb.ts";
import {
  type Note,
  NoteMuteService,
  NoteService,
  type RichText,
  type TextInline,
  type TimelineEntry,
  UserTimelineFilter,
} from "../../../gen/tokuly/notes/v1/notes_pb.ts";
import {
  FollowList,
  FollowRequestDirection,
  FollowService,
  FollowState,
  FriendRequestDirection,
  FriendService,
  FriendSource,
} from "../../../gen/tokuly/social/v1/social_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  type AuthContext,
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  okReply,
  type ReplyShape,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export type ProfileMutationReply = ReplyShape;

export interface ProfileUpdateReply {
  ok: boolean;
  handle: string;
  displayName: string;
  avatarUrl: string;
  bannerUrl: string;
  error: string;
}

export interface ProfileStatusReply {
  ok: boolean;
  emoji: string;
  text: string;
  expiresLabel: string;
  error: string;
}

export interface ProfileFollowReply {
  ok: boolean;
  followState: number;
  error: string;
}

export interface ProfileFriendActionReply {
  ok: boolean;
  relationship: number;
  error: string;
}

export interface ProfileMuteReply {
  ok: boolean;
  muted: boolean;
  error: string;
}

export interface ProfileBlockReply {
  ok: boolean;
  blocked: boolean;
  error: string;
}

export interface ProfileChatStartReply {
  ok: boolean;
  conversationId: string;
  error: string;
}

export interface ProfileAssetCheckReply {
  ok: boolean;
  assetId: string;
  url: string;
  kindLabel: string;
  statusLabel: string;
  error: string;
}

export interface ProfileOshiItem {
  id: string;
  name: string;
  emoji: string;
  url: string;
  imageUrl: string;
  imageAssetId: string;
}

export interface ProfileTagItem {
  key: string;
  category: number;
  categoryLabel: string;
  name: string;
}

export interface ProfileLinkItem {
  id: string;
  title: string;
  url: string;
  verified: boolean;
}

export interface ProfileQaCardItem {
  id: string;
  promptId: string;
  question: string;
  answer: string;
  hidden: boolean;
  visibility: number;
  visibilityLabel: string;
  circleId: string;
}

export interface ProfilePromptItem {
  id: string;
  question: string;
  group: string;
  emoji: string;
}

export interface ProfileTagSuggestionItem {
  name: string;
  count: number;
}

export interface ProfileTagSuggestionsResult {
  suggestions: ProfileTagSuggestionItem[];
  error: string;
}

export interface ProfileDomainCardItem {
  kind: string;
  title: string;
  text: string;
  emoji: string;
  path: string;
}

export interface ProfileNoteItem {
  id: string;
  authorHandle: string;
  authorDisplayName: string;
  text: string;
  createdAtLabel: string;
  visibilityLabel: string;
  likeCount: number;
  replyCount: number;
  renoteCount: number;
  pinned: boolean;
  hasMedia: boolean;
  firstImageUrl: string;
  mediaSummary: string;
  contentWarning: boolean;
  contentWarningText: string;
  isRenote: boolean;
  renotedByName: string;
}

export interface ProfileMeResult {
  found: boolean;
  userId: string;
  handle: string;
  displayName: string;
  bio: string;
  avatarAssetId: string;
  avatarUrl: string;
  bannerAssetId: string;
  bannerUrl: string;
  schoolName: string;
  locale: string;
  timeZone: string;
  birthdate: string;
  minor: boolean;
  bot: boolean;
  statusEmoji: string;
  statusText: string;
  statusExpiresLabel: string;
  mbti: string;
  bloodType: number;
  bloodTypeLabel: string;
  pronouns: string;
  zodiac: number;
  zodiacLabel: string;
  longBio: string;
  themeColor: string;
  themeStyle: number;
  themeStyleLabel: string;
  pinnedSongTitle: string;
  pinnedSongArtist: string;
  pinnedSongAlbum: string;
  pinnedSongArtworkUrl: string;
  pinnedSongTrackUrl: string;
  birthdayVisibleTo: number;
  birthdayShowYear: boolean;
  lockedAccount: boolean;
  pendingFollowRequests: number;
  profileViewTotal: number;
  profileView24h: number;
  friendCount: number;
  followerCount: number;
  followingCount: number;
  noteCount: number;
  introCount: number;
  bumpCount: number;
  exploredPercent: number;
  daysSinceJoined: number;
  fieldVisMbti: number;
  fieldVisBloodType: number;
  fieldVisPronouns: number;
  fieldVisZodiac: number;
  fieldVisOshi: number;
  fieldVisTags: number;
  fieldVisLinks: number;
  fieldVisLongBio: number;
  fieldVisPinnedSong: number;
  oshi: ProfileOshiItem[];
  tags: ProfileTagItem[];
  links: ProfileLinkItem[];
  qaCards: ProfileQaCardItem[];
  prompts: ProfilePromptItem[];
  error: string;
}

export interface ProfileUserDetailResult {
  found: boolean;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  bannerUrl: string;
  bio: string;
  schoolName: string;
  verified: boolean;
  bot: boolean;
  deleted: boolean;
  isSelf: boolean;
  relationship: number;
  relationshipLabel: string;
  isFriend: boolean;
  isBlocked: boolean;
  requestSent: boolean;
  requestReceived: boolean;
  bestFriend: boolean;
  followState: number;
  followsYou: boolean;
  locked: boolean;
  isMuted: boolean;
  mutedUntilLabel: string;
  friendMuted: boolean;
  friendFavorite: boolean;
  friendNickname: string;
  statusEmoji: string;
  statusText: string;
  nowPlayingTitle: string;
  nowPlayingArtist: string;
  nowPlayingArtworkUrl: string;
  nowPlayingTrackUrl: string;
  nowPlayingPlaying: boolean;
  birthdayLabel: string;
  joinedLabel: string;
  friendsSinceLabel: string;
  distanceMeters: number;
  distanceLabel: string;
  mutualFriendCount: number;
  mutualFriendsSummary: string;
  knownFollowerCount: number;
  knownFollowersSummary: string;
  friendCount: number;
  followerCount: number;
  followingCount: number;
  noteCount: number;
  introCount: number;
  bumpCount: number;
  profileViewCount: number;
  exploredPercent: number;
  daysSinceJoined: number;
  mbti: string;
  bloodTypeLabel: string;
  pronouns: string;
  zodiacLabel: string;
  longBio: string;
  themeColor: string;
  themeStyleLabel: string;
  pinnedSongTitle: string;
  pinnedSongArtist: string;
  pinnedSongArtworkUrl: string;
  pinnedSongTrackUrl: string;
  oshi: ProfileOshiItem[];
  tags: ProfileTagItem[];
  links: ProfileLinkItem[];
  qaCards: ProfileQaCardItem[];
  cards: ProfileDomainCardItem[];
  notes: ProfileNoteItem[];
  error: string;
}

export interface ProfileUserFriendItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  verified: boolean;
  bot: boolean;
  nickname: string;
  favorite: boolean;
  bestFriendRank: number;
  online: boolean;
  statusEmoji: string;
  statusText: string;
  friendsSinceLabel: string;
}

export interface ProfileUserFriendsResult {
  found: boolean;
  handle: string;
  displayName: string;
  isSelf: boolean;
  isPrivate: boolean;
  friends: ProfileUserFriendItem[];
  total: number;
  error: string;
}

export interface ProfileMediaItem {
  key: string;
  noteId: string;
  assetId: string;
  kind: string;
  kindLabel: string;
  url: string;
  previewUrl: string;
  altText: string;
  noteText: string;
  createdAtLabel: string;
  sensitiveMasked: boolean;
  durationLabel: string;
}

export interface ProfileUserMediaResult {
  found: boolean;
  handle: string;
  displayName: string;
  items: ProfileMediaItem[];
  totalCount: number;
  imageCount: number;
  videoCount: number;
  audioCount: number;
  error: string;
}

export interface ProfileFollowEntryItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  verified: boolean;
  bot: boolean;
  followState: number;
  followsYou: boolean;
  isFriend: boolean;
  isSelf: boolean;
  muted: boolean;
  followedAtLabel: string;
}

export interface ProfileFollowRequestItem {
  id: string;
  direction: string;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  knownFollowerCount: number;
  createdAtLabel: string;
}

export interface ProfileFollowsResult {
  targetHandle: string;
  isSelf: boolean;
  locked: boolean;
  tab: string;
  followerCount: number;
  followingCount: number;
  pendingRequestCount: number;
  isPrivate: boolean;
  entries: ProfileFollowEntryItem[];
  incomingRequests: ProfileFollowRequestItem[];
  outgoingRequests: ProfileFollowRequestItem[];
  error: string;
}

export interface ProfileRuntimeSnapshot {
  ownerKey: string;
  hasCachedExtras: boolean;
  cachedLinkCount: number;
  cachedCardCount: number;
  cachedTagCount: number;
  cachedOshiCount: number;
  mutedUserCount: number;
}

const MAX_DISPLAY_NAME_GRAPHEMES = 40;
const MAX_BIO_GRAPHEMES = 300;
const MAX_SCHOOL_GRAPHEMES = 60;
const MAX_STATUS_GRAPHEMES = 60;
const MAX_PRONOUNS_GRAPHEMES = 24;
const MAX_LONG_BIO_GRAPHEMES = 2000;
const MAX_CARD_QUESTION_GRAPHEMES = 60;
const MAX_CARD_ANSWER_GRAPHEMES = 200;
const MAX_OSHI_NAME_GRAPHEMES = 40;
const MAX_TAG_NAME_GRAPHEMES = 24;
const MAX_LINK_TITLE_GRAPHEMES = 40;
const MAX_LINKS = 8;
const MAX_CARDS = 30;
const MAX_TAGS = 30;
const MAX_OSHI = 10;

let cachedOwnerKey = "";
let cachedMe: Me | null = null;
let cachedPrivacy: PrivacySettings | null = null;
const mutedRenoteUserIds = new Set<string>();

function resetProfileCache(): void {
  cachedOwnerKey = "";
  cachedMe = null;
  cachedPrivacy = null;
  mutedRenoteUserIds.clear();
}

registerForget("profile", () => {
  resetProfileCache();
});

/** Exposed for unit tests to verify session switch / sign-out cleanup via `runForget()`. */
export function getProfileRuntimeSnapshotForTests(): ProfileRuntimeSnapshot {
  const extras = cachedMe?.extras;
  return {
    ownerKey: cachedOwnerKey,
    hasCachedExtras: Boolean(extras),
    cachedLinkCount: extras?.links.length ?? 0,
    cachedCardCount: extras?.qaCards.length ?? 0,
    cachedTagCount: extras?.tags.length ?? 0,
    cachedOshiCount: extras?.oshi.length ?? 0,
    mutedUserCount: mutedRenoteUserIds.size,
  };
}

function syncProfileContext(ctx: AuthContext): void {
  const key = `${ctx.serverUrl}:${ctx.accountId}:${ctx.authGen}`;
  if (cachedOwnerKey !== key) {
    resetProfileCache();
    cachedOwnerKey = key;
  }
}

const PROFILE_ERRORS_JA: Record<string, string> = {
  USER_NOT_FOUND: "ユーザーが見つかりませんでした。",
  DISPLAY_NAME_INVALID: "表示名は1〜40文字で入力してください。",
  HANDLE_INVALID: "ハンドルは3〜24文字の英小文字・数字・_・-で入力してください。",
  HANDLE_TAKEN: "このハンドルはすでに使われています。",
  HANDLE_RESERVED: "このハンドルは使用できません。",
  HANDLE_RATE_LIMITED: "ハンドルの変更回数制限に達しています。しばらくしてからお試しください。",
  BIO_TOO_LONG: "自己紹介は300文字以内で入力してください。",
  SCHOOL_NAME_INVALID: "学校名は60文字以内で入力してください。",
  ASSET_NOT_FOUND: "指定されたメディアアセットが見つかりませんでした。",
  ASSET_WRONG_PURPOSE: "このメディアはこの用途には使用できません。",
  ASSET_NOT_READY: "メディアの処理が完了していません。少し待ってからお試しください。",
  STATUS_INVALID: "ステータスは60文字以内で入力してください。",
  MBTI_INVALID: "MBTIは ENFP や INFJ-T の形式で入力してください。",
  BLOOD_TYPE_INVALID: "血液型の選択が正しくありません。",
  PRONOUNS_INVALID: "呼ばれ方は24文字以内で入力してください。",
  LONG_BIO_TOO_LONG: "長めの自己紹介は2000文字以内で入力してください。",
  THEME_INVALID: "テーマカラーまたはスタイルの指定が正しくありません。",
  VISIBILITY_INVALID: "公開範囲の選択が正しくありません。",
  TOO_MANY_OSHI: "推しは10人まで登録できます。",
  OSHI_INVALID: "推しの入力内容を確認してください（URLは https:// のみ対応）。",
  TOO_MANY_TAGS: "好きなものは30個まで登録できます。",
  TAG_INVALID: "好きなものは24文字以内で、# や , は使えません。",
  TOO_MANY_LINKS: "リンクは8個まで登録できます。",
  LINK_INVALID: "有効な http(s) リンクと40文字以内のタイトルを入力してください。",
  TOO_MANY_CARDS: "質問カードは30枚まで登録できます。",
  CARD_INVALID: "質問（60文字以内）と答え（1〜200文字）を確認してください。",
  PROMPT_NOT_FOUND: "選択した質問が見つかりませんでした。",
  CARD_NOT_FOUND: "指定されたカードが見つかりませんでした。",
  SPOTIFY_NOT_CONNECTED: "Spotifyが連携されていません。",
  TRACK_INVALID: "有効なSpotifyの曲URLまたはIDを入力してください。",
  NOTHING_PLAYING: "現在再生中の曲がありません。",
  BIRTHDAY_YEAR_RESTRICTED:
    "18歳未満のアカウントでは誕生日を全体に公開したまま生まれ年を表示できません。",
  SETTING_RESTRICTED: "18歳未満のアカウントではこの公開範囲には変更できません。",
  FRIEND_LIST_PRIVATE: "このユーザーのともだちリストは非公開です。",
  FOLLOW_LIST_PRIVATE: "このユーザーのフォローリストは非公開です。",
  CANNOT_FOLLOW_SELF: "自分自身をフォローすることはできません。",
  CANNOT_BLOCK_SELF: "自分自身をブロックすることはできません。",
  CANNOT_FRIEND_SELF: "自分自身にともだちリクエストは送れません。",
  USER_BLOCKED: "ブロック中のユーザーには操作できません。",
  FRIEND_REQUESTS_RESTRICTED: "相手のプライバシー設定によりリクエストを送れません。",
  DM_NOT_ALLOWED: "相手のプライバシー設定によりDMを開始できません。",
  NOT_FOLLOWING: "このユーザーをフォローしていません。",
  NOT_FRIENDS: "ともだちではありません。",
  REQUEST_NOT_FOUND: "リクエストが見つかりませんでした。",
  ASSET_FAILED: "メディアの処理に失敗しました。",
};

function profileErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = PROFILE_ERRORS_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function profileErrReply(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  return { ok: false, error: profileErrorMessage(error) };
}

function isOptionalError(error: unknown): boolean {
  return (
    error instanceof RpcError &&
    (error.code === "not_found" ||
      error.code === "unimplemented" ||
      error.code === "permission_denied" ||
      error.status === 404)
  );
}

function graphemeLength(value: string): number {
  return Array.from(value).length;
}

function hasControlChars(value: string, allowNewlineTab = false): boolean {
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    if (allowNewlineTab && (code === 0x0a || code === 0x09)) continue;
    if (code < 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f)) {
      return true;
    }
  }
  return false;
}

function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

function isValidHttpUrl(raw: string, httpsOnly: boolean): boolean {
  try {
    const url = new URL(raw.trim());
    const schemeOk = httpsOnly
      ? url.protocol === "https:"
      : url.protocol === "http:" || url.protocol === "https:";
    return (
      schemeOk &&
      url.hostname.includes(".") &&
      url.username === "" &&
      url.password === "" &&
      Array.from(url.href).length <= 500
    );
  } catch {
    return false;
  }
}

function safeExternalUrl(raw: string, isMinor: boolean): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return isValidHttpUrl(trimmed, isMinor) ? trimmed : "";
}

function localizedText(lt?: { ja: string; en: string } | null): string {
  if (!lt) return "";
  return lt.ja || lt.en || "";
}

function displayNameOf(user: UserSummary | undefined): string {
  if (!user) return "不明なユーザー";
  if (user.deleted) return "退会済みユーザー";
  const dn = user.displayName.trim();
  if (dn) return dn;
  return user.handle ? `@${user.handle}` : "ユーザー";
}

function bloodTypeLabel(bt: BloodType): string {
  switch (bt) {
    case BloodType.A:
      return "A型";
    case BloodType.B:
      return "B型";
    case BloodType.O:
      return "O型";
    case BloodType.AB:
      return "AB型";
    default:
      return "ひみつ";
  }
}

function zodiacLabel(z: Zodiac): string {
  switch (z) {
    case Zodiac.ARIES:
      return "おひつじ座";
    case Zodiac.TAURUS:
      return "おうし座";
    case Zodiac.GEMINI:
      return "ふたご座";
    case Zodiac.CANCER:
      return "かに座";
    case Zodiac.LEO:
      return "しし座";
    case Zodiac.VIRGO:
      return "おとめ座";
    case Zodiac.LIBRA:
      return "てんびん座";
    case Zodiac.SCORPIO:
      return "さそり座";
    case Zodiac.SAGITTARIUS:
      return "いて座";
    case Zodiac.CAPRICORN:
      return "やぎ座";
    case Zodiac.AQUARIUS:
      return "みずがめ座";
    case Zodiac.PISCES:
      return "うお座";
    default:
      return "";
  }
}

function tagCategoryLabel(cat: ProfileTagCategory): string {
  switch (cat) {
    case ProfileTagCategory.MUSIC:
      return "音楽";
    case ProfileTagCategory.GAMES:
      return "ゲーム";
    case ProfileTagCategory.FOOD:
      return "食べ物";
    case ProfileTagCategory.ANIME_MANGA:
      return "アニメ・マンガ";
    case ProfileTagCategory.SPORTS:
      return "スポーツ";
    case ProfileTagCategory.MOVIES_TV:
      return "映画・ドラマ";
    case ProfileTagCategory.BOOKS:
      return "本";
    case ProfileTagCategory.FASHION:
      return "ファッション";
    default:
      return "そのほか";
  }
}

function themeStyleLabel(style: ProfileThemeStyle): string {
  switch (style) {
    case ProfileThemeStyle.POP:
      return "ポップ";
    case ProfileThemeStyle.PASTEL:
      return "パステル";
    case ProfileThemeStyle.NEON:
      return "ネオン";
    case ProfileThemeStyle.MONO:
      return "モノクロ";
    case ProfileThemeStyle.NIGHT:
      return "ナイト";
    default:
      return "おまかせ";
  }
}

function visibilityLabel(v: Visibility): string {
  switch (v) {
    case Visibility.PUBLIC:
      return "だれでも";
    case Visibility.FOLLOWERS:
      return "フォロワー";
    case Visibility.FRIENDS:
      return "ともだち";
    case Visibility.CLOSE_FRIENDS:
      return "親しい友達";
    case Visibility.CIRCLE:
      return "サークル";
    case Visibility.PRIVATE:
      return "自分だけ";
    default:
      return "だれでも";
  }
}

function relationshipLabel(rel: Relationship): string {
  switch (rel) {
    case Relationship.SELF:
      return "あなた";
    case Relationship.FRIENDS:
      return "ともだち";
    case Relationship.REQUEST_SENT:
      return "リクエスト送信済み";
    case Relationship.REQUEST_RECEIVED:
      return "リクエストが届いています";
    case Relationship.BLOCKED:
      return "ブロック中";
    default:
      return "ともだちではない";
  }
}

function formatDistanceMeters(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return "";
  if (meters < 1000) return `約${Math.max(1, Math.round(meters))} m`;
  return `約${(meters / 1000).toFixed(1)} km`;
}

function formatDurationSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function extractInlineText(inlines: ReadonlyArray<TextInline>): string {
  return inlines
    .map((inline) => {
      switch (inline.inline.case) {
        case "text":
          return inline.inline.value;
        case "code":
          return inline.inline.value;
        case "span":
          return extractInlineText(inline.inline.value.children);
        case "effect":
          return extractInlineText(inline.inline.value.children);
        case "mention":
          return `@${inline.inline.value.handle}`;
        case "hashtag":
          return `#${inline.inline.value.text || inline.inline.value.tag}`;
        case "emoji":
          return `:${inline.inline.value.name}:`;
        case "link": {
          const label = extractInlineText(inline.inline.value.label);
          return label || inline.inline.value.url;
        }
        default:
          return "";
      }
    })
    .join("");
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

function mapOshiList(extras: ProfileExtras | undefined, isMinor: boolean): ProfileOshiItem[] {
  return (extras?.oshi ?? []).map((o, idx) => ({
    id: o.id || `idx:${idx}`,
    name: o.name ?? "",
    emoji: o.emoji ?? "",
    url: safeExternalUrl(o.url ?? "", isMinor),
    imageUrl: o.image?.url ?? "",
    imageAssetId: o.image?.assetId ?? "",
  }));
}

function mapTagList(extras: ProfileExtras | undefined): ProfileTagItem[] {
  return (extras?.tags ?? []).map((t, idx) => ({
    key: `${t.category}:${t.name}:${idx}`,
    category: safeInt(t.category),
    categoryLabel: tagCategoryLabel(t.category),
    name: t.name ?? "",
  }));
}

function mapLinkList(extras: ProfileExtras | undefined, isMinor: boolean): ProfileLinkItem[] {
  return (extras?.links ?? []).map((l, idx) => ({
    id: l.id || `idx:${idx}`,
    title: l.title || l.url || "",
    url: safeExternalUrl(l.url ?? "", isMinor),
    verified: Boolean(l.verified),
  }));
}

function mapQaCardList(extras: ProfileExtras | undefined): ProfileQaCardItem[] {
  return (extras?.qaCards ?? []).map((c: ProfileQaCard, idx) => {
    const vis = safeInt(c.audience?.visibility) || Visibility.PUBLIC;
    return {
      id: c.id || `idx:${idx}`,
      promptId: c.promptId ?? "",
      question: localizedText(c.question),
      answer: c.answer ?? "",
      hidden: Boolean(c.hidden),
      visibility: vis,
      visibilityLabel: visibilityLabel(vis),
      circleId: c.audience?.circleId ?? "",
    };
  });
}

function mapProfileNote(
  entry: TimelineEntry,
  isMinor: boolean,
  index: number,
): ProfileNoteItem | null {
  const note: Note | undefined = entry.note;
  if (!note) return null;
  const rawText = note.text || extractRichTextPlain(note.body);
  const cw = Boolean(note.contentWarning);
  const cwText = note.contentWarningText ?? "";
  const maskedForMinor = isMinor && cw;
  const attachments = note.attachments ?? [];
  const remoteImages = note.remote?.images ?? [];
  const attCount = attachments.length + remoteImages.length + (note.remote?.media?.length ?? 0);
  const firstImageUrl = maskedForMinor
    ? ""
    : (attachments.find((a) => Boolean(a.image?.url || a.url))?.image?.url ??
      attachments.find((a) => Boolean(a.url))?.url ??
      remoteImages[0]?.image?.url ??
      "");
  const mediaSummary =
    attCount > 0
      ? `メディア ${attCount}件`
      : note.stamp?.name
        ? `スタンプ: ${note.stamp.name}`
        : "";
  const text = maskedForMinor
    ? cwText
      ? `注意書き (${cwText}) ・ 未成年保護のため内容を伏せています`
      : "センシティブな内容 ・ 未成年保護のため内容を伏せています"
    : rawText;

  return {
    id: note.id || `note_${index}`,
    authorHandle: note.author?.handle ?? "",
    authorDisplayName: displayNameOf(note.author),
    text,
    createdAtLabel: formatRelativeDate(timestampToEpochMs(note.createdAt)),
    visibilityLabel: visibilityLabel(note.visibility),
    likeCount: safeInt(note.counters?.likeCount),
    replyCount: safeInt(note.counters?.replyCount),
    renoteCount: safeInt(note.counters?.renoteCount),
    pinned: Boolean(note.pinned),
    hasMedia: attCount > 0,
    firstImageUrl,
    mediaSummary,
    contentWarning: cw,
    contentWarningText: cwText,
    isRenote: Boolean(entry.renote),
    renotedByName: entry.renote?.user ? displayNameOf(entry.renote.user) : "",
  };
}

function emptyProfileMeResult(error = ""): ProfileMeResult {
  return {
    found: false,
    userId: "",
    handle: "",
    displayName: "",
    bio: "",
    avatarAssetId: "",
    avatarUrl: "",
    bannerAssetId: "",
    bannerUrl: "",
    schoolName: "",
    locale: "ja",
    timeZone: "Asia/Tokyo",
    birthdate: "",
    minor: false,
    bot: false,
    statusEmoji: "",
    statusText: "",
    statusExpiresLabel: "",
    mbti: "",
    bloodType: BloodType.UNSPECIFIED,
    bloodTypeLabel: "ひみつ",
    pronouns: "",
    zodiac: Zodiac.UNSPECIFIED,
    zodiacLabel: "",
    longBio: "",
    themeColor: "",
    themeStyle: ProfileThemeStyle.UNSPECIFIED,
    themeStyleLabel: "おまかせ",
    pinnedSongTitle: "",
    pinnedSongArtist: "",
    pinnedSongAlbum: "",
    pinnedSongArtworkUrl: "",
    pinnedSongTrackUrl: "",
    birthdayVisibleTo: Audience.NOBODY,
    birthdayShowYear: false,
    lockedAccount: false,
    pendingFollowRequests: 0,
    profileViewTotal: 0,
    profileView24h: 0,
    friendCount: 0,
    followerCount: 0,
    followingCount: 0,
    noteCount: 0,
    introCount: 0,
    bumpCount: 0,
    exploredPercent: 0,
    daysSinceJoined: 0,
    fieldVisMbti: Visibility.PUBLIC,
    fieldVisBloodType: Visibility.PUBLIC,
    fieldVisPronouns: Visibility.PUBLIC,
    fieldVisZodiac: Visibility.PRIVATE,
    fieldVisOshi: Visibility.PUBLIC,
    fieldVisTags: Visibility.PUBLIC,
    fieldVisLinks: Visibility.PUBLIC,
    fieldVisLongBio: Visibility.PUBLIC,
    fieldVisPinnedSong: Visibility.PUBLIC,
    oshi: [],
    tags: [],
    links: [],
    qaCards: [],
    prompts: [],
    error,
  };
}

function emptyUserDetailResult(handle: string, error = ""): ProfileUserDetailResult {
  return {
    found: false,
    userId: "",
    handle,
    displayName: handle ? `@${handle}` : "",
    avatarUrl: "",
    bannerUrl: "",
    bio: "",
    schoolName: "",
    verified: false,
    bot: false,
    deleted: false,
    isSelf: false,
    relationship: Relationship.NONE,
    relationshipLabel: "",
    isFriend: false,
    isBlocked: false,
    requestSent: false,
    requestReceived: false,
    bestFriend: false,
    followState: FollowState.NONE,
    followsYou: false,
    locked: false,
    isMuted: false,
    mutedUntilLabel: "",
    friendMuted: false,
    friendFavorite: false,
    friendNickname: "",
    statusEmoji: "",
    statusText: "",
    nowPlayingTitle: "",
    nowPlayingArtist: "",
    nowPlayingArtworkUrl: "",
    nowPlayingTrackUrl: "",
    nowPlayingPlaying: false,
    birthdayLabel: "",
    joinedLabel: "",
    friendsSinceLabel: "",
    distanceMeters: -1,
    distanceLabel: "",
    mutualFriendCount: 0,
    mutualFriendsSummary: "",
    knownFollowerCount: 0,
    knownFollowersSummary: "",
    friendCount: 0,
    followerCount: 0,
    followingCount: 0,
    noteCount: 0,
    introCount: 0,
    bumpCount: 0,
    profileViewCount: 0,
    exploredPercent: 0,
    daysSinceJoined: 0,
    mbti: "",
    bloodTypeLabel: "",
    pronouns: "",
    zodiacLabel: "",
    longBio: "",
    themeColor: "",
    themeStyleLabel: "",
    pinnedSongTitle: "",
    pinnedSongArtist: "",
    pinnedSongArtworkUrl: "",
    pinnedSongTrackUrl: "",
    oshi: [],
    tags: [],
    links: [],
    qaCards: [],
    cards: [],
    notes: [],
    error,
  };
}

function normalizeVisibilityOrDefault(v: number | undefined, fallback: Visibility): Visibility {
  return v && v !== Visibility.UNSPECIFIED ? (v as Visibility) : fallback;
}

function currentFieldVisibilityInit(
  vis: ProfileFieldVisibility | undefined,
): MessageInitShape<typeof AccountService.method.updateProfileExtras.input>["visibility"] {
  return {
    mbti: normalizeVisibilityOrDefault(vis?.mbti, Visibility.PUBLIC),
    bloodType: normalizeVisibilityOrDefault(vis?.bloodType, Visibility.PUBLIC),
    pronouns: normalizeVisibilityOrDefault(vis?.pronouns, Visibility.PUBLIC),
    zodiac: normalizeVisibilityOrDefault(vis?.zodiac, Visibility.PRIVATE),
    oshi: normalizeVisibilityOrDefault(vis?.oshi, Visibility.PUBLIC),
    tags: normalizeVisibilityOrDefault(vis?.tags, Visibility.PUBLIC),
    links: normalizeVisibilityOrDefault(vis?.links, Visibility.PUBLIC),
    longBio: normalizeVisibilityOrDefault(vis?.longBio, Visibility.PUBLIC),
    pinnedSong: normalizeVisibilityOrDefault(vis?.pinnedSong, Visibility.PUBLIC),
  };
}

async function ensureCachedMe(store: Store, ctx: AuthContext): Promise<Me | null> {
  syncProfileContext(ctx);
  if (cachedMe) return cachedMe;
  const res = await callAuthedUnary(store, AccountService.method.getMe, {});
  cachedMe = res.me ?? null;
  return cachedMe;
}

function toOshiInputs(extras: ProfileExtras | undefined): OshiInput[] {
  return (extras?.oshi ?? []).map((o) => ({
    id: o.id ?? "",
    name: o.name ?? "",
    url: o.url ?? "",
    emoji: o.emoji ?? "",
  })) as unknown as OshiInput[];
}

function toTagInputs(extras: ProfileExtras | undefined): ProfileTag[] {
  return (extras?.tags ?? []).map((t) => ({
    category: t.category,
    name: t.name ?? "",
  })) as unknown as ProfileTag[];
}

function toLinkInputs(extras: ProfileExtras | undefined): ProfileLinkInput[] {
  return (extras?.links ?? []).map((l) => ({
    title: l.title ?? "",
    url: l.url ?? "",
  })) as unknown as ProfileLinkInput[];
}

function toQaCardInputs(extras: ProfileExtras | undefined): ProfileQaCardInput[] {
  return (extras?.qaCards ?? []).map((c) => ({
    id: c.id ?? "",
    promptId: c.promptId ?? "",
    question: c.promptId ? "" : localizedText(c.question),
    answer: c.answer ?? "",
    hidden: Boolean(c.hidden),
    audience: {
      visibility: c.audience?.visibility || Visibility.PUBLIC,
      circleId: c.audience?.circleId ?? "",
    },
  })) as unknown as ProfileQaCardInput[];
}

function resolveIndexByIdOrSentinel(
  items: ReadonlyArray<{ id?: string; url?: string }>,
  target: string,
): number {
  const clean = target.trim();
  if (!clean) return -1;
  const byId = items.findIndex((item) => (item.id ?? "") === clean);
  if (byId >= 0) return byId;
  if (clean.startsWith("idx:")) {
    const idx = Number.parseInt(clean.slice(4), 10);
    if (Number.isInteger(idx) && idx >= 0 && idx < items.length) return idx;
  }
  return items.findIndex((item) => (item.url ?? "") === clean);
}

/** Loads the signed-in user's editable profile,プロフ帳 extras, prompts, views, and settings. */
export async function profileLoadMe(
  args: [number, boolean] | [number] | [],
  store: Store,
): Promise<ProfileMeResult> {
  const argIsMinor = args[1] === true;
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyProfileMeResult("ログインが必要です。");
  syncProfileContext(ctx);

  try {
    const meRes = await callAuthedUnary(store, AccountService.method.getMe, {});
    const me = meRes.me;
    if (!me) {
      return emptyProfileMeResult("プロフィール情報を取得できませんでした。");
    }
    cachedMe = me;

    const handle = me.user?.handle || ctx.handle;
    const [settingsRes, profileRes, promptsRes, viewsRes, followSettingsRes] =
      await Promise.allSettled([
        callAuthedUnary(store, AccountService.method.getSettings, {}),
        handle
          ? callAuthedUnary(store, ProfileService.method.getProfile, {
              by: { case: "handle", value: handle },
            })
          : Promise.resolve(null),
        callAuthedUnary(store, ProfileService.method.listProfilePrompts, {}),
        callAuthedUnary(store, ProfileService.method.getProfileViews, {}),
        callAuthedUnary(store, FollowService.method.getFollowSettings, {}),
      ]);

    for (const r of [settingsRes, profileRes, promptsRes, viewsRes, followSettingsRes]) {
      if (r.status === "rejected" && isBakeError(r.reason)) {
        throw r.reason;
      }
    }

    const privacy =
      settingsRes.status === "fulfilled" ? (settingsRes.value.settings?.privacy ?? null) : null;
    if (privacy) cachedPrivacy = privacy;

    const profile: Profile | undefined =
      profileRes.status === "fulfilled" && profileRes.value
        ? (profileRes.value.profile ?? undefined)
        : undefined;
    const prompts = promptsRes.status === "fulfilled" ? (promptsRes.value.prompts ?? []) : [];
    const views = viewsRes.status === "fulfilled" ? viewsRes.value : undefined;
    const followSettings =
      followSettingsRes.status === "fulfilled" ? followSettingsRes.value : undefined;

    const extras = me.extras ?? profile?.extras;
    const vis = extras?.visibility;
    const stats = profile?.stats;
    const isMinorEffective = Boolean(me.minor) || argIsMinor;

    return {
      found: true,
      userId: me.user?.id ?? ctx.accountId,
      handle,
      displayName: me.user?.displayName ?? "",
      bio: me.bio ?? "",
      avatarAssetId: me.user?.avatar?.assetId ?? "",
      avatarUrl: me.user?.avatar?.url ?? "",
      bannerAssetId: me.banner?.assetId ?? "",
      bannerUrl: me.banner?.url ?? "",
      schoolName: me.schoolName || profile?.schoolName || "",
      locale: me.locale || "ja",
      timeZone: me.timeZone || "Asia/Tokyo",
      birthdate: me.birthdate ?? "",
      minor: isMinorEffective,
      bot: Boolean(me.bot),
      statusEmoji: me.status?.emoji ?? "",
      statusText: me.status?.text ?? "",
      statusExpiresLabel: formatRelativeDate(timestampToEpochMs(me.status?.expiresAt)),
      mbti: extras?.mbti ?? "",
      bloodType: safeInt(extras?.bloodType),
      bloodTypeLabel: bloodTypeLabel(extras?.bloodType ?? BloodType.UNSPECIFIED),
      pronouns: extras?.pronouns ?? "",
      zodiac: safeInt(extras?.zodiac),
      zodiacLabel: zodiacLabel(extras?.zodiac ?? Zodiac.UNSPECIFIED),
      longBio: extras?.longBio ?? "",
      themeColor: extras?.theme?.color ?? "",
      themeStyle: safeInt(extras?.theme?.style),
      themeStyleLabel: themeStyleLabel(extras?.theme?.style ?? ProfileThemeStyle.UNSPECIFIED),
      pinnedSongTitle: extras?.pinnedSong?.title ?? "",
      pinnedSongArtist: extras?.pinnedSong?.artist ?? "",
      pinnedSongAlbum: extras?.pinnedSong?.album ?? "",
      pinnedSongArtworkUrl: extras?.pinnedSong?.artworkUrl ?? "",
      pinnedSongTrackUrl: extras?.pinnedSong?.trackUrl ?? "",
      birthdayVisibleTo: safeInt(privacy?.birthdayVisibleTo) || Audience.NOBODY,
      birthdayShowYear: Boolean(privacy?.birthdayShowYear),
      lockedAccount: Boolean(followSettings?.settings?.locked),
      pendingFollowRequests: safeInt(followSettings?.pendingRequestCount),
      profileViewTotal: views ? safeInt(views.total) : safeInt(stats?.profileViewCount),
      profileView24h: safeInt(views?.last24h),
      friendCount: safeInt(stats?.friendCount),
      followerCount: safeInt(stats?.followerCount),
      followingCount: safeInt(stats?.followingCount),
      noteCount: safeInt(stats?.noteCount),
      introCount: safeInt(stats?.introCount),
      bumpCount: safeInt(stats?.bumpCount),
      exploredPercent: Number.isFinite(stats?.exploredPercent)
        ? Math.round((stats?.exploredPercent ?? 0) * 10) / 10
        : 0,
      daysSinceJoined: safeInt(stats?.daysSinceJoined),
      fieldVisMbti: normalizeVisibilityOrDefault(vis?.mbti, Visibility.PUBLIC),
      fieldVisBloodType: normalizeVisibilityOrDefault(vis?.bloodType, Visibility.PUBLIC),
      fieldVisPronouns: normalizeVisibilityOrDefault(vis?.pronouns, Visibility.PUBLIC),
      fieldVisZodiac: normalizeVisibilityOrDefault(vis?.zodiac, Visibility.PRIVATE),
      fieldVisOshi: normalizeVisibilityOrDefault(vis?.oshi, Visibility.PUBLIC),
      fieldVisTags: normalizeVisibilityOrDefault(vis?.tags, Visibility.PUBLIC),
      fieldVisLinks: normalizeVisibilityOrDefault(vis?.links, Visibility.PUBLIC),
      fieldVisLongBio: normalizeVisibilityOrDefault(vis?.longBio, Visibility.PUBLIC),
      fieldVisPinnedSong: normalizeVisibilityOrDefault(vis?.pinnedSong, Visibility.PUBLIC),
      oshi: mapOshiList(extras, false),
      tags: mapTagList(extras),
      links: mapLinkList(extras, false),
      qaCards: mapQaCardList(extras),
      prompts: prompts.map((p) => ({
        id: p.id ?? "",
        question: localizedText(p.question),
        group: p.group ?? "",
        emoji: p.emoji ?? "",
      })),
      error: "",
    };
  } catch (error) {
    return emptyProfileMeResult(profileErrorMessage(error));
  }
}

/** Suggests popular favorite tags for the profile book tag picker. */
export async function profileLoadTagSuggestions(
  args: [number, number, string] | [number, number] | [number],
  store: Store,
): Promise<ProfileTagSuggestionsResult> {
  const category = safeInt(args[1]);
  const query = typeof args[2] === "string" ? args[2].trim().slice(0, MAX_TAG_NAME_GRAPHEMES) : "";
  const ctx = activeAuthContext(store);
  if (!ctx) return { suggestions: [], error: "ログインが必要です。" };

  try {
    const res = await callAuthedUnary(store, ProfileService.method.suggestProfileTags, {
      category: category as ProfileTagCategory,
      query,
    });
    return {
      suggestions: (res.suggestions ?? []).map((s) => ({
        name: s.name ?? "",
        count: safeInt(s.count),
      })),
      error: "",
    };
  } catch (error) {
    if (isOptionalError(error)) {
      return { suggestions: [], error: "" };
    }
    return { suggestions: [], error: profileErrorMessage(error) };
  }
}

/** Checks a media asset reference via MediaService before attaching as avatar or header. */
export async function profileCheckAsset(
  args: [string],
  store: Store,
): Promise<ProfileAssetCheckReply> {
  const assetId = (args[0] ?? "").trim();
  if (!assetId) {
    return {
      ok: false,
      assetId: "",
      url: "",
      kindLabel: "",
      statusLabel: "",
      error: "アセットIDを入力してください。",
    };
  }
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      assetId,
      url: "",
      kindLabel: "",
      statusLabel: "",
      error: "ログインが必要です。",
    };
  }
  try {
    const res = await callAuthedUnary(store, MediaService.method.getAsset, { assetId });
    const asset = res.asset;
    if (!asset) {
      return {
        ok: false,
        assetId,
        url: "",
        kindLabel: "",
        statusLabel: "",
        error: "メディアが見つかりませんでした。",
      };
    }
    const statusLabel =
      asset.status === AssetStatus.READY
        ? "利用可能"
        : asset.status === AssetStatus.FAILED
          ? "処理失敗"
          : "処理中";
    const kindLabel =
      asset.kind === AssetKind.VIDEO
        ? "動画"
        : asset.kind === AssetKind.ANIMATION
          ? "アニメーション"
          : "画像";
    return {
      ok: asset.status === AssetStatus.READY || asset.status === AssetStatus.UNSPECIFIED,
      assetId: asset.id || assetId,
      url: asset.image?.url || asset.url || "",
      kindLabel,
      statusLabel,
      error:
        asset.status === AssetStatus.FAILED ? asset.error || "メディア処理に失敗しました。" : "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      assetId,
      url: "",
      kindLabel: "",
      statusLabel: "",
      error: profileErrorMessage(error),
    };
  }
}

/** Updates basic profile fields (displayName, handle, bio, school, avatarRef, headerRef). */
export async function profileUpdateBasic(
  args: [string, string, string, string, string, string, boolean, boolean, number],
  store: Store,
): Promise<ProfileUpdateReply> {
  const [
    rawDisplayName,
    rawHandle,
    rawBio,
    rawSchool,
    rawAvatarRef,
    rawHeaderRef,
    clearAvatar,
    clearHeader,
  ] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      handle: "",
      displayName: "",
      avatarUrl: "",
      bannerUrl: "",
      error: "ログインが必要です。",
    };
  }
  syncProfileContext(ctx);

  const displayName = (rawDisplayName ?? "").trim();
  const handle = normalizeHandle(rawHandle ?? "");
  const bio = (rawBio ?? "").trim();
  const schoolName = (rawSchool ?? "").trim();
  const avatarRef = (rawAvatarRef ?? "").trim();
  const headerRef = (rawHeaderRef ?? "").trim();

  if (
    graphemeLength(displayName) < 1 ||
    graphemeLength(displayName) > MAX_DISPLAY_NAME_GRAPHEMES ||
    hasControlChars(displayName)
  ) {
    return {
      ok: false,
      handle: "",
      displayName: "",
      avatarUrl: "",
      bannerUrl: "",
      error: PROFILE_ERRORS_JA.DISPLAY_NAME_INVALID!,
    };
  }
  const currentHandle = normalizeHandle(cachedMe?.user?.handle ?? ctx.handle);
  if (handle && handle !== currentHandle && !/^[a-z0-9][a-z0-9_-]{2,23}$/.test(handle)) {
    return {
      ok: false,
      handle: "",
      displayName: "",
      avatarUrl: "",
      bannerUrl: "",
      error: PROFILE_ERRORS_JA.HANDLE_INVALID!,
    };
  }
  if (graphemeLength(bio) > MAX_BIO_GRAPHEMES) {
    return {
      ok: false,
      handle: "",
      displayName: "",
      avatarUrl: "",
      bannerUrl: "",
      error: PROFILE_ERRORS_JA.BIO_TOO_LONG!,
    };
  }
  if (graphemeLength(schoolName) > MAX_SCHOOL_GRAPHEMES || hasControlChars(schoolName)) {
    return {
      ok: false,
      handle: "",
      displayName: "",
      avatarUrl: "",
      bannerUrl: "",
      error: PROFILE_ERRORS_JA.SCHOOL_NAME_INVALID!,
    };
  }
  if (hasControlChars(avatarRef) || hasControlChars(headerRef)) {
    return {
      ok: false,
      handle: "",
      displayName: "",
      avatarUrl: "",
      bannerUrl: "",
      error: PROFILE_ERRORS_JA.ASSET_NOT_FOUND!,
    };
  }

  try {
    const input: MessageInitShape<typeof AccountService.method.updateProfile.input> = {
      displayName,
      bio,
      schoolName,
    };
    if (handle && handle !== (cachedMe?.user?.handle ?? ctx.handle)) {
      input.handle = handle;
    }
    if (clearAvatar) {
      input.avatarAssetId = "";
    } else if (avatarRef && avatarRef !== (cachedMe?.user?.avatar?.assetId ?? "")) {
      input.avatarAssetId = avatarRef;
    }
    if (clearHeader) {
      input.bannerAssetId = "";
    } else if (headerRef && headerRef !== (cachedMe?.banner?.assetId ?? "")) {
      input.bannerAssetId = headerRef;
    }

    const res = await callAuthedUnary(store, AccountService.method.updateProfile, input);
    if (res.me) cachedMe = res.me;

    return {
      ok: true,
      handle: res.me?.user?.handle ?? (handle || ctx.handle),
      displayName: res.me?.user?.displayName ?? displayName,
      avatarUrl: res.me?.user?.avatar?.url ?? "",
      bannerUrl: res.me?.banner?.url ?? "",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      handle: "",
      displayName: "",
      avatarUrl: "",
      bannerUrl: "",
      error: profileErrorMessage(error),
    };
  }
}

/** Updates or clears the signed-in user's ephemeral mood status. */
export async function profileSetStatus(
  args: [string, string, number, number],
  store: Store,
): Promise<ProfileStatusReply> {
  const [rawEmoji, rawText, rawExpiresInSeconds] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, emoji: "", text: "", expiresLabel: "", error: "ログインが必要です。" };
  }
  syncProfileContext(ctx);

  const emoji = Array.from((rawEmoji ?? "").trim())
    .slice(0, 2)
    .join("");
  const text = (rawText ?? "").trim();
  const expiresInSeconds = Math.max(0, safeInt(rawExpiresInSeconds));

  if (graphemeLength(text) > MAX_STATUS_GRAPHEMES || hasControlChars(text)) {
    return {
      ok: false,
      emoji: "",
      text: "",
      expiresLabel: "",
      error: PROFILE_ERRORS_JA.STATUS_INVALID!,
    };
  }

  try {
    const res = await callAuthedUnary(store, AccountService.method.setStatus, {
      emoji,
      text,
      expiresInSeconds,
    });
    if (cachedMe) {
      cachedMe.status = res.status;
    }
    return {
      ok: true,
      emoji: res.status?.emoji ?? emoji,
      text: res.status?.text ?? text,
      expiresLabel: formatRelativeDate(timestampToEpochMs(res.status?.expiresAt)),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      emoji: "",
      text: "",
      expiresLabel: "",
      error: profileErrorMessage(error),
    };
  }
}

/** Updates profile book attributes (MBTI, blood type, pronouns, long bio, theme, birthday visibility). */
export async function profileUpdateExtras(
  args: [string, number, string, string, string, number, number, boolean, boolean, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [
    rawMbti,
    rawBloodType,
    rawPronouns,
    rawLongBio,
    rawThemeColor,
    rawThemeStyle,
    rawBirthdayVis,
    birthdayShowYear,
    argIsMinor,
  ] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  const mbti = (rawMbti ?? "").trim().replace(/[a-z]/g, (c) => c.toUpperCase());
  const pronouns = (rawPronouns ?? "").trim();
  const longBio = (rawLongBio ?? "").trim().replaceAll("\r\n", "\n");
  const themeColor = (rawThemeColor ?? "").trim();
  const bloodType = safeInt(rawBloodType);
  const themeStyle = safeInt(rawThemeStyle);
  const birthdayVisibleTo = safeInt(rawBirthdayVis);
  const isMinor = Boolean(argIsMinor) || Boolean(cachedMe?.minor);

  if (!/^(?:[EI][SN][TF][JP](?:-[AT])?)?$/.test(mbti)) {
    return { ok: false, error: PROFILE_ERRORS_JA.MBTI_INVALID! };
  }
  if (graphemeLength(pronouns) > MAX_PRONOUNS_GRAPHEMES || hasControlChars(pronouns)) {
    return { ok: false, error: PROFILE_ERRORS_JA.PRONOUNS_INVALID! };
  }
  if (graphemeLength(longBio) > MAX_LONG_BIO_GRAPHEMES || hasControlChars(longBio, true)) {
    return { ok: false, error: PROFILE_ERRORS_JA.LONG_BIO_TOO_LONG! };
  }
  if (themeColor !== "" && !/^#[0-9a-fA-F]{6}$/.test(themeColor)) {
    return { ok: false, error: PROFILE_ERRORS_JA.THEME_INVALID! };
  }
  if (isMinor && birthdayVisibleTo === Audience.EVERYONE && birthdayShowYear) {
    return { ok: false, error: PROFILE_ERRORS_JA.BIRTHDAY_YEAR_RESTRICTED! };
  }

  try {
    const extrasInput: MessageInitShape<typeof AccountService.method.updateProfileExtras.input> = {
      mbti,
      bloodType: bloodType as BloodType,
      pronouns,
      longBio,
      theme: {
        color: themeColor,
        style: themeStyle as ProfileThemeStyle,
      },
    };
    const res = await callAuthedUnary(
      store,
      AccountService.method.updateProfileExtras,
      extrasInput,
    );
    if (cachedMe && res.extras) {
      cachedMe.extras = res.extras;
    }

    if (birthdayVisibleTo > 0) {
      let basePrivacy = cachedPrivacy;
      if (!basePrivacy) {
        try {
          const settingsRes = await callAuthedUnary(store, AccountService.method.getSettings, {});
          basePrivacy = settingsRes.settings?.privacy ?? null;
        } catch (err) {
          if (isBakeError(err)) throw err;
          if (!isOptionalError(err)) return profileErrReply(err);
        }
      }
      const nextPrivacy: MessageInitShape<typeof PrivacySettingsSchema> = basePrivacy
        ? {
            ...clone(PrivacySettingsSchema, basePrivacy),
            birthdayVisibleTo: birthdayVisibleTo as Audience,
            birthdayShowYear: Boolean(birthdayShowYear) && birthdayVisibleTo !== Audience.NOBODY,
          }
        : {
            friendRequestsFrom: isMinor ? Audience.FRIENDS_OF_FRIENDS : Audience.EVERYONE,
            discoverableTo: isMinor ? Audience.FRIENDS_OF_FRIENDS : Audience.EVERYONE,
            friendListVisibleTo: Audience.FRIENDS,
            footprintsVisibleTo: Audience.FRIENDS,
            directMessagesFrom: Audience.FRIENDS,
            callsFrom: Audience.FRIENDS,
            defaultNoteVisibility: isMinor ? Visibility.FOLLOWERS : Visibility.PUBLIC,
            birthdayVisibleTo: birthdayVisibleTo as Audience,
            birthdayShowYear: Boolean(birthdayShowYear) && birthdayVisibleTo !== Audience.NOBODY,
            nearbyDiscoverable: false,
            shareBattery: true,
            shareActivity: true,
            shareOnlineStatus: true,
            sharePlaceLabels: true,
            shareNowPlaying: true,
            recordHistory: true,
            locationHistoryDays: 30,
            shareViews: true,
          };

      const updRes = await callAuthedUnary(store, AccountService.method.updateSettings, {
        privacy: nextPrivacy,
      });
      if (updRes.settings?.privacy) {
        cachedPrivacy = updRes.settings.privacy;
      }
    }

    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Adds or updates a profile link and optionally updates links field visibility. */
export async function profileSaveLink(
  args: [string, string, string, number, boolean, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawTitle, rawUrl, rawLinkId, rawVisibility, argIsMinor] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  const title = (rawTitle ?? "").trim();
  const url = (rawUrl ?? "").trim();
  const isMinor = Boolean(argIsMinor) || Boolean(cachedMe?.minor);

  if (graphemeLength(title) > MAX_LINK_TITLE_GRAPHEMES || hasControlChars(title)) {
    return { ok: false, error: PROFILE_ERRORS_JA.LINK_INVALID! };
  }
  if (!isValidHttpUrl(url, isMinor)) {
    return {
      ok: false,
      error: isMinor
        ? "未成年保護モードでは https:// で始まる有効なURLのみ登録できます。"
        : PROFILE_ERRORS_JA.LINK_INVALID!,
    };
  }

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toLinkInputs(me?.extras);
    const idx = resolveIndexByIdOrSentinel(me?.extras?.links ?? [], rawLinkId ?? "");
    const nextItem = { title, url } as unknown as ProfileLinkInput;
    if (idx >= 0) {
      items[idx] = nextItem;
    } else {
      if (items.length >= MAX_LINKS) {
        return { ok: false, error: PROFILE_ERRORS_JA.TOO_MANY_LINKS! };
      }
      items.push(nextItem);
    }

    const vis = safeInt(rawVisibility);
    const extrasInput: MessageInitShape<typeof AccountService.method.updateProfileExtras.input> = {
      links: { items },
    };
    if (vis > 0) {
      const nextVis = currentFieldVisibilityInit(me?.extras?.visibility);
      if (nextVis) {
        nextVis.links = vis as Visibility;
        extrasInput.visibility = nextVis;
      }
    }

    const res = await callAuthedUnary(
      store,
      AccountService.method.updateProfileExtras,
      extrasInput,
    );
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Removes a website link from the signed-in user's profile. */
export async function profileRemoveLink(
  args: [string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawId] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toLinkInputs(me?.extras);
    const idx = resolveIndexByIdOrSentinel(me?.extras?.links ?? [], rawId ?? "");
    if (idx < 0) {
      return { ok: false, error: "削除対象のリンクが見つかりませんでした。" };
    }
    items.splice(idx, 1);
    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      links: { items },
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Triggers background rel="me" verification check on the user's profile links. */
export async function profileRecheckLinks(
  _args: [number] | [],
  store: Store,
): Promise<ProfileMutationReply> {
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  try {
    await callAuthedUnary(store, AccountService.method.recheckProfileLinks, {});
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Creates or updates a プロフ帳 Q&A card. */
export async function profileSaveQaCard(
  args: [string, string, string, string, boolean, number, string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawCardId, rawPromptId, rawQuestion, rawAnswer, hidden, rawVisibility, rawCircleId] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  const promptId = (rawPromptId ?? "").trim();
  const question = (rawQuestion ?? "").trim();
  const answer = (rawAnswer ?? "").trim().replaceAll("\r\n", "\n");
  const visibility = normalizeVisibilityOrDefault(safeInt(rawVisibility), Visibility.PUBLIC);
  const circleId = (rawCircleId ?? "").trim();

  if (
    !promptId &&
    (graphemeLength(question) < 1 ||
      graphemeLength(question) > MAX_CARD_QUESTION_GRAPHEMES ||
      hasControlChars(question))
  ) {
    return { ok: false, error: PROFILE_ERRORS_JA.CARD_INVALID! };
  }
  if (
    graphemeLength(answer) < 1 ||
    graphemeLength(answer) > MAX_CARD_ANSWER_GRAPHEMES ||
    hasControlChars(answer, true)
  ) {
    return { ok: false, error: PROFILE_ERRORS_JA.CARD_INVALID! };
  }

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toQaCardInputs(me?.extras);
    const idx = resolveIndexByIdOrSentinel(me?.extras?.qaCards ?? [], rawCardId ?? "");
    const nextCard = {
      id: idx >= 0 ? (me?.extras?.qaCards[idx]?.id ?? "") : "",
      promptId,
      question: promptId ? "" : question,
      answer,
      hidden: Boolean(hidden),
      audience: { visibility, circleId },
    } as unknown as ProfileQaCardInput;

    if (idx >= 0) {
      items[idx] = nextCard;
    } else {
      if (items.length >= MAX_CARDS) {
        return { ok: false, error: PROFILE_ERRORS_JA.TOO_MANY_CARDS! };
      }
      items.push(nextCard);
    }

    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      qaCards: { items },
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Deletes a プロフ帳 Q&A card. */
export async function profileDeleteQaCard(
  args: [string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawCardId] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toQaCardInputs(me?.extras);
    const idx = resolveIndexByIdOrSentinel(me?.extras?.qaCards ?? [], rawCardId ?? "");
    if (idx < 0) return { ok: false, error: PROFILE_ERRORS_JA.CARD_NOT_FOUND! };
    items.splice(idx, 1);
    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      qaCards: { items },
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Reorders a プロフ帳 Q&A card up or down. */
export async function profileMoveQaCard(
  args: [string, string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawCardId, direction] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toQaCardInputs(me?.extras);
    const idx = resolveIndexByIdOrSentinel(me?.extras?.qaCards ?? [], rawCardId ?? "");
    if (idx < 0) return { ok: false, error: PROFILE_ERRORS_JA.CARD_NOT_FOUND! };
    const delta = direction === "up" ? -1 : 1;
    const swapIdx = idx + delta;
    if (swapIdx < 0 || swapIdx >= items.length) {
      return okReply();
    }
    const current = items[idx]!;
    const target = items[swapIdx]!;
    items[idx] = target;
    items[swapIdx] = current;

    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      qaCards: { items },
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Adds a favorite thing tag to the user's profile book. */
export async function profileAddTag(
  args: [number, string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawCategory, rawName] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  const category = (safeInt(rawCategory) || ProfileTagCategory.OTHER) as ProfileTagCategory;
  const name = (rawName ?? "").split(/\s+/u).filter(Boolean).join(" ");
  if (
    graphemeLength(name) < 1 ||
    graphemeLength(name) > MAX_TAG_NAME_GRAPHEMES ||
    /[#,]/.test(name) ||
    hasControlChars(name)
  ) {
    return { ok: false, error: PROFILE_ERRORS_JA.TAG_INVALID! };
  }

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toTagInputs(me?.extras);
    const exists = items.some(
      (t) => t.category === category && t.name.toLowerCase() === name.toLowerCase(),
    );
    if (exists) return okReply();
    if (items.length >= MAX_TAGS) {
      return { ok: false, error: PROFILE_ERRORS_JA.TOO_MANY_TAGS! };
    }
    items.push({ category, name } as unknown as ProfileTag);
    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      tags: { items },
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Removes a favorite thing tag from the user's profile book. */
export async function profileRemoveTag(
  args: [number, string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawCategory, rawName] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  const category = safeInt(rawCategory);
  const name = (rawName ?? "").trim();

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toTagInputs(me?.extras).filter(
      (t) => !(safeInt(t.category) === category && t.name === name),
    );
    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      tags: { items },
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Adds or updates an 推し entry in the user's profile book. */
export async function profileSaveOshi(
  args: [string, string, string, string, string, boolean, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawOshiId, rawName, rawEmoji, rawUrl, rawImageAssetId, argIsMinor] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  const name = (rawName ?? "").trim();
  const emoji = Array.from((rawEmoji ?? "").trim())
    .slice(0, 1)
    .join("");
  const url = (rawUrl ?? "").trim();
  const imageAssetId = (rawImageAssetId ?? "").trim();
  const isMinor = Boolean(argIsMinor) || Boolean(cachedMe?.minor);

  if (
    graphemeLength(name) < 1 ||
    graphemeLength(name) > MAX_OSHI_NAME_GRAPHEMES ||
    hasControlChars(name)
  ) {
    return { ok: false, error: PROFILE_ERRORS_JA.OSHI_INVALID! };
  }
  if (emoji && /^[A-Za-z0-9]+$/.test(emoji)) {
    return { ok: false, error: PROFILE_ERRORS_JA.OSHI_INVALID! };
  }
  if (url && !isValidHttpUrl(url, true)) {
    return {
      ok: false,
      error: isMinor
        ? "未成年保護モードでは https:// で始まるURLのみ登録できます。"
        : PROFILE_ERRORS_JA.OSHI_INVALID!,
    };
  }

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toOshiInputs(me?.extras);
    const idx = resolveIndexByIdOrSentinel(me?.extras?.oshi ?? [], rawOshiId ?? "");
    const prevAssetId = idx >= 0 ? (me?.extras?.oshi[idx]?.image?.assetId ?? "") : "";
    const nextItem: Record<string, unknown> = {
      id: idx >= 0 ? (me?.extras?.oshi[idx]?.id ?? "") : "",
      name,
      url,
      emoji,
    };
    if (imageAssetId) {
      nextItem.imageAssetId = imageAssetId;
    } else if (idx >= 0 && prevAssetId) {
      nextItem.imageAssetId = "";
    }

    if (idx >= 0) {
      items[idx] = nextItem as unknown as OshiInput;
    } else {
      if (items.length >= MAX_OSHI) {
        return { ok: false, error: PROFILE_ERRORS_JA.TOO_MANY_OSHI! };
      }
      items.push(nextItem as unknown as OshiInput);
    }

    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      oshi: { items },
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Removes an 推し entry from the user's profile book. */
export async function profileRemoveOshi(
  args: [string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawOshiId] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  try {
    const me = await ensureCachedMe(store, ctx);
    const items = toOshiInputs(me?.extras);
    const idx = resolveIndexByIdOrSentinel(me?.extras?.oshi ?? [], rawOshiId ?? "");
    if (idx < 0) return { ok: false, error: "削除対象の推しが見つかりませんでした。" };
    items.splice(idx, 1);
    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      oshi: { items },
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Pins or clears a Spotify song on the user's profile. */
export async function profilePinSong(
  args: [string, boolean, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawTrack, clear] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  try {
    const res = await callAuthedUnary(store, AccountService.method.pinSong, {
      track: clear ? "" : (rawTrack ?? "").trim(),
      clear: Boolean(clear),
    });
    if (cachedMe?.extras) {
      cachedMe.extras.pinnedSong = res.song;
    }
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Updates one field visibility setting inside ProfileFieldVisibility, enforcing minor safety. */
export async function profileUpdateFieldVisibility(
  args: [string, number, boolean, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [field, rawVis, argIsMinor] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  const vis = normalizeVisibilityOrDefault(safeInt(rawVis), Visibility.PUBLIC);
  const isMinor = Boolean(argIsMinor) || Boolean(cachedMe?.minor);

  if (isMinor && field === "zodiac" && vis === Visibility.PUBLIC) {
    return {
      ok: false,
      error: "18歳未満のアカウントでは誕生日に連動する星座を「だれでも」に公開できません。",
    };
  }

  try {
    const me = await ensureCachedMe(store, ctx);
    const nextVis = currentFieldVisibilityInit(me?.extras?.visibility);
    if (!nextVis) return { ok: false, error: PROFILE_ERRORS_JA.VISIBILITY_INVALID! };

    switch (field) {
      case "mbti":
        nextVis.mbti = vis;
        break;
      case "bloodType":
        nextVis.bloodType = vis;
        break;
      case "pronouns":
        nextVis.pronouns = vis;
        break;
      case "zodiac":
        nextVis.zodiac = vis;
        break;
      case "oshi":
        nextVis.oshi = vis;
        break;
      case "tags":
        nextVis.tags = vis;
        break;
      case "links":
        nextVis.links = vis;
        break;
      case "longBio":
        nextVis.longBio = vis;
        break;
      case "pinnedSong":
        nextVis.pinnedSong = vis;
        break;
      default:
        return { ok: false, error: PROFILE_ERRORS_JA.VISIBILITY_INVALID! };
    }

    const res = await callAuthedUnary(store, AccountService.method.updateProfileExtras, {
      visibility: nextVis,
    });
    if (cachedMe && res.extras) cachedMe.extras = res.extras;
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Toggles whether the caller's account requires follow approval (locked account). */
export async function profileToggleLockAccount(
  args: [boolean, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [locked] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };
  try {
    await callAuthedUnary(store, FollowService.method.updateFollowSettings, {
      settings: { locked: Boolean(locked) },
    });
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

function mapTimelineFilter(tab: string): UserTimelineFilter {
  switch (tab) {
    case "replies":
      return UserTimelineFilter.WITH_REPLIES;
    case "media":
      return UserTimelineFilter.MEDIA;
    case "likes":
      return UserTimelineFilter.LIKES;
    default:
      return UserTimelineFilter.NOTES;
  }
}

/** Loads a user profile (`/u/:handle`), follow summary, friendship prefs, and recent notes. */
export async function profileLoadUser(
  args: [number, string, boolean, string] | [number, string, boolean] | [number, string],
  store: Store,
): Promise<ProfileUserDetailResult> {
  const cleanHandle = normalizeHandle(args[1] ?? "");
  const isMinor = args[2] === true;
  const notesFilter = typeof args[3] === "string" ? args[3] : "notes";
  if (!cleanHandle) {
    return emptyUserDetailResult("", "ハンドルが指定されていません。");
  }
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyUserDetailResult(cleanHandle, "ログインが必要です。");
  syncProfileContext(ctx);

  try {
    const profileRes = await callAuthedUnary(store, ProfileService.method.getProfile, {
      by: { case: "handle", value: cleanHandle },
    });
    const profile = profileRes.profile;
    if (!profile?.user) {
      return emptyUserDetailResult(cleanHandle, "ユーザーが見つかりませんでした。");
    }

    const user = profile.user;
    const userId = user.id ?? "";
    const isSelf = profile.relationship === Relationship.SELF || userId === ctx.accountId;
    const isFriend = profile.relationship === Relationship.FRIENDS;
    const isBlocked = profile.relationship === Relationship.BLOCKED;

    const [followRes, timelineRes, friendshipRes, viewRes] = await Promise.allSettled([
      userId && !isBlocked
        ? callAuthedUnary(store, FollowService.method.getFollowSummary, { userId })
        : Promise.resolve(null),
      userId && !isBlocked
        ? callAuthedUnary(store, NoteService.method.getUserTimeline, {
            userId,
            filter: mapTimelineFilter(notesFilter),
            page: { limit: 20, cursor: "" },
          })
        : Promise.resolve(null),
      userId && isFriend
        ? callAuthedUnary(store, FriendService.method.getFriendship, { userId })
        : Promise.resolve(null),
      !isSelf && !isBlocked && userId
        ? callAuthedUnary(store, ProfileService.method.recordProfileView, { userId })
        : Promise.resolve(null),
    ]);

    for (const r of [followRes, timelineRes, friendshipRes, viewRes]) {
      if (r.status === "rejected" && isBakeError(r.reason)) {
        throw r.reason;
      }
    }

    const summary = followRes.status === "fulfilled" ? followRes.value?.summary : undefined;
    const timeline = timelineRes.status === "fulfilled" ? timelineRes.value : undefined;
    const friendship =
      friendshipRes.status === "fulfilled" ? friendshipRes.value?.friendship : undefined;

    const pinnedList: ProfileNoteItem[] = (timeline?.pinnedNotes ?? [])
      .map((n, idx) => mapProfileNote({ note: n } as TimelineEntry, isMinor, idx))
      .filter((n): n is ProfileNoteItem => n !== null);
    const pinnedIds = new Set(pinnedList.map((p) => p.id));
    const entryNotes: ProfileNoteItem[] = (timeline?.entries ?? [])
      .map((e, idx) => mapProfileNote(e, isMinor, idx))
      .filter((n): n is ProfileNoteItem => n !== null && !pinnedIds.has(n.id));
    const notes = notesFilter === "notes" ? [...pinnedList, ...entryNotes] : entryNotes;

    const extras = isBlocked ? undefined : profile.extras;
    const stats = isBlocked ? undefined : profile.stats;
    const friendPrefs = friendship?.friend;
    const followMuted = Boolean(summary?.prefs?.muted);
    const friendMuted = Boolean(friendPrefs?.muted);
    const isMuted = followMuted || friendMuted || mutedRenoteUserIds.has(userId);
    const mutedUntilLabel = formatRelativeDate(timestampToEpochMs(summary?.prefs?.mutedUntil));

    const mutualCount = safeInt(profile.mutualFriendCount);
    const mutualNames = (profile.mutualFriends ?? []).map((u) => displayNameOf(u)).filter(Boolean);
    const mutualFriendsSummary =
      mutualCount <= 0
        ? ""
        : mutualNames.length > 0
          ? mutualCount > mutualNames.length
            ? `${mutualNames.join("、")} ほか${mutualCount - mutualNames.length}人`
            : mutualNames.join("、")
          : `${mutualCount}人の共通のともだち`;

    const knownCount = safeInt(summary?.knownFollowerCount);
    const knownNames = (summary?.knownFollowers ?? []).map((u) => displayNameOf(u)).filter(Boolean);
    const knownFollowersSummary =
      knownCount <= 0
        ? ""
        : knownNames.length > 0
          ? knownCount > knownNames.length
            ? `${knownNames.join("、")} ほか${knownCount - knownNames.length}人がフォロー中`
            : `${knownNames.join("、")}がフォロー中`
          : `${knownCount}人のフォロー中の人がフォロー`;

    const rawDistance = typeof profile.distanceMeters === "number" ? profile.distanceMeters : -1;
    const distanceMeters = isMinor || isBlocked || rawDistance < 0 ? -1 : rawDistance;
    const distanceLabel =
      isMinor || isBlocked || distanceMeters < 0 ? "" : formatDistanceMeters(distanceMeters);

    const bday = profile.birthday;
    const birthdayLabel =
      !isBlocked && bday?.month && bday?.day
        ? bday.year > 0 && !isMinor
          ? `${bday.year}年${bday.month}月${bday.day}日`
          : `${bday.month}月${bday.day}日`
        : "";

    const rawNowPlaying = !isBlocked ? profile.nowPlaying : undefined;
    const rawPinnedSong = extras?.pinnedSong;

    return {
      found: true,
      userId,
      handle: user.handle || cleanHandle,
      displayName: displayNameOf(user),
      avatarUrl: user.avatar?.url ?? "",
      bannerUrl: isBlocked ? "" : (profile.banner?.url ?? ""),
      bio: isBlocked ? "" : (profile.bio ?? ""),
      schoolName: isBlocked ? "" : (profile.schoolName ?? ""),
      verified: Boolean(user.verified),
      bot: Boolean(profile.bot || user.bot),
      deleted: Boolean(user.deleted),
      isSelf,
      relationship: safeInt(profile.relationship),
      relationshipLabel: relationshipLabel(profile.relationship),
      isFriend,
      isBlocked,
      requestSent: profile.relationship === Relationship.REQUEST_SENT,
      requestReceived: profile.relationship === Relationship.REQUEST_RECEIVED,
      bestFriend: Boolean(profile.bestFriend),
      followState: safeInt(summary?.relation?.following) || FollowState.NONE,
      followsYou: Boolean(summary?.relation?.followsYou),
      locked: Boolean(summary?.locked),
      isMuted,
      mutedUntilLabel,
      friendMuted,
      friendFavorite: Boolean(friendPrefs?.favorite),
      friendNickname: friendPrefs?.nickname ?? "",
      statusEmoji: isBlocked ? "" : (profile.status?.emoji ?? ""),
      statusText: isBlocked ? "" : (profile.status?.text ?? ""),
      nowPlayingTitle: rawNowPlaying?.title ?? "",
      nowPlayingArtist: rawNowPlaying?.artist ?? "",
      nowPlayingArtworkUrl: rawNowPlaying?.artworkUrl ?? "",
      nowPlayingTrackUrl: safeExternalUrl(rawNowPlaying?.trackUrl ?? "", isMinor),
      nowPlayingPlaying: Boolean(rawNowPlaying?.playing),
      birthdayLabel,
      joinedLabel: formatRelativeDate(timestampToEpochMs(profile.joinedAt)),
      friendsSinceLabel: isFriend
        ? formatRelativeDate(timestampToEpochMs(profile.friendsSince))
        : "",
      distanceMeters,
      distanceLabel,
      mutualFriendCount: isBlocked ? 0 : mutualCount,
      mutualFriendsSummary: isBlocked ? "" : mutualFriendsSummary,
      knownFollowerCount: isBlocked ? 0 : knownCount,
      knownFollowersSummary: isBlocked ? "" : knownFollowersSummary,
      friendCount: safeInt(stats?.friendCount),
      followerCount: summary ? safeInt(summary.followerCount) : safeInt(stats?.followerCount),
      followingCount: summary ? safeInt(summary.followingCount) : safeInt(stats?.followingCount),
      noteCount: safeInt(stats?.noteCount),
      introCount: safeInt(stats?.introCount),
      bumpCount: safeInt(stats?.bumpCount),
      profileViewCount: safeInt(stats?.profileViewCount),
      exploredPercent: Number.isFinite(stats?.exploredPercent)
        ? Math.round((stats?.exploredPercent ?? 0) * 10) / 10
        : 0,
      daysSinceJoined: safeInt(stats?.daysSinceJoined),
      mbti: extras?.mbti ?? "",
      bloodTypeLabel:
        extras && extras.bloodType !== BloodType.UNSPECIFIED
          ? bloodTypeLabel(extras.bloodType)
          : "",
      pronouns: extras?.pronouns ?? "",
      zodiacLabel: extras ? zodiacLabel(extras.zodiac) : "",
      longBio: extras?.longBio ?? "",
      themeColor: extras?.theme?.color ?? "",
      themeStyleLabel: extras?.theme?.style ? themeStyleLabel(extras.theme.style) : "",
      pinnedSongTitle: rawPinnedSong?.title ?? "",
      pinnedSongArtist: rawPinnedSong?.artist ?? "",
      pinnedSongArtworkUrl: rawPinnedSong?.artworkUrl ?? "",
      pinnedSongTrackUrl: safeExternalUrl(rawPinnedSong?.trackUrl ?? "", isMinor),
      oshi: mapOshiList(extras, isMinor),
      tags: mapTagList(extras),
      links: mapLinkList(extras, isMinor),
      qaCards: mapQaCardList(extras),
      cards: isBlocked
        ? []
        : [...(profile.cards ?? [])]
            .sort((a, b) => a.order - b.order)
            .map((c) => ({
              kind: c.kind ?? "",
              title: localizedText(c.title),
              text: localizedText(c.text),
              emoji: c.emoji ?? "",
              path: c.path ?? "",
            })),
      notes: isBlocked ? [] : notes,
      error: "",
    };
  } catch (error) {
    return emptyUserDetailResult(cleanHandle, profileErrorMessage(error));
  }
}

/** Follows or unfollows a target user. */
export async function profileToggleFollow(
  args: [string, string, string, number],
  store: Store,
): Promise<ProfileFollowReply> {
  const [rawUserId, rawHandle, actionKind] = args;
  const userId = (rawUserId ?? "").trim();
  const handle = normalizeHandle(rawHandle ?? "");
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, followState: 0, error: "ログインが必要です。" };

  try {
    if (actionKind === "unfollow") {
      if (!userId) return { ok: false, followState: 0, error: "ユーザーIDが指定されていません。" };
      await callAuthedUnary(store, FollowService.method.unfollow, { userId });
      return { ok: true, followState: FollowState.NONE, error: "" };
    }
    const target = userId
      ? ({ case: "userId", value: userId } as const)
      : ({ case: "handle", value: handle } as const);
    if (!target.value) {
      return { ok: false, followState: 0, error: "フォロー対象が指定されていません。" };
    }
    const res = await callAuthedUnary(store, FollowService.method.follow, { target });
    return { ok: true, followState: safeInt(res.state) || FollowState.FOLLOWING, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, followState: 0, error: profileErrorMessage(error) };
  }
}

/** Performs friend actions from a user profile: add, accept, cancel, remove. */
export async function profileFriendAction(
  args: [string, string, string, string, number],
  store: Store,
): Promise<ProfileFriendActionReply> {
  const [rawUserId, rawHandle, actionKind, rawMessage] = args;
  const userId = (rawUserId ?? "").trim();
  const handle = normalizeHandle(rawHandle ?? "");
  const message = (rawMessage ?? "").trim();
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, relationship: 0, error: "ログインが必要です。" };

  try {
    if (actionKind === "remove") {
      if (!userId) return { ok: false, relationship: 0, error: "ユーザーIDが必要です。" };
      await callAuthedUnary(store, FriendService.method.removeFriend, { userId });
      return { ok: true, relationship: Relationship.NONE, error: "" };
    }

    if (actionKind === "cancel") {
      const listRes = await callAuthedUnary(store, FriendService.method.listFriendRequests, {
        direction: FriendRequestDirection.OUTGOING,
        page: { limit: 100, cursor: "" },
      });
      const req = (listRes.requests ?? []).find(
        (r) => (userId && r.to?.id === userId) || (handle && r.to?.handle === handle),
      );
      if (!req) return { ok: false, relationship: 0, error: PROFILE_ERRORS_JA.REQUEST_NOT_FOUND! };
      await callAuthedUnary(store, FriendService.method.cancelFriendRequest, { requestId: req.id });
      return { ok: true, relationship: Relationship.NONE, error: "" };
    }

    if (actionKind === "accept") {
      const listRes = await callAuthedUnary(store, FriendService.method.listFriendRequests, {
        direction: FriendRequestDirection.INCOMING,
        page: { limit: 100, cursor: "" },
      });
      const req = (listRes.requests ?? []).find(
        (r) => (userId && r.from?.id === userId) || (handle && r.from?.handle === handle),
      );
      if (req) {
        await callAuthedUnary(store, FriendService.method.respondFriendRequest, {
          requestId: req.id,
          accept: true,
        });
        return { ok: true, relationship: Relationship.FRIENDS, error: "" };
      }
      // Fall through to sendFriendRequest (auto-accepts crossed requests if supported).
    }

    const target = userId
      ? ({ case: "userId", value: userId } as const)
      : ({ case: "handle", value: handle } as const);
    if (!target.value) {
      return { ok: false, relationship: 0, error: "対象ユーザーを指定してください。" };
    }
    const res = await callAuthedUnary(store, FriendService.method.sendFriendRequest, {
      target,
      source: FriendSource.PROFILE,
      message,
    });
    return {
      ok: true,
      relationship: safeInt(res.relationship) || Relationship.REQUEST_SENT,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, relationship: 0, error: profileErrorMessage(error) };
  }
}

/** Mutes or unmutes a user across follow preferences, friend notifications, or renotes. */
export async function profileSetMute(
  args: [string, boolean, number, boolean, boolean, number],
  store: Store,
): Promise<ProfileMuteReply> {
  const [rawUserId, mute, rawMuteSeconds, isFriend, isFollowing] = args;
  const userId = (rawUserId ?? "").trim();
  if (!userId) return { ok: false, muted: false, error: "ユーザーIDが指定されていません。" };
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, muted: false, error: "ログインが必要です。" };
  syncProfileContext(ctx);

  const shouldMute = Boolean(mute);
  const muteSeconds = BigInt(Math.max(0, safeInt(rawMuteSeconds)));

  try {
    let applied = false;
    if (isFollowing) {
      try {
        await callAuthedUnary(store, FollowService.method.updateFollowPrefs, {
          userId,
          muted: shouldMute,
          muteSeconds,
        });
        applied = true;
      } catch (err) {
        if (isBakeError(err)) throw err;
        if (!(err instanceof RpcError && err.tokulyCode === "NOT_FOLLOWING")) {
          return { ok: false, muted: !shouldMute, error: profileErrorMessage(err) };
        }
      }
    }

    if (isFriend) {
      await callAuthedUnary(store, FriendService.method.updateFriendPrefs, {
        userId,
        muted: shouldMute,
      });
      applied = true;
    }

    if (!applied) {
      if (shouldMute) {
        await callAuthedUnary(store, NoteMuteService.method.hideRenotesFrom, { userId });
      } else {
        await callAuthedUnary(store, NoteMuteService.method.showRenotesFrom, { userId });
      }
    }

    if (shouldMute) {
      mutedRenoteUserIds.add(userId);
    } else {
      mutedRenoteUserIds.delete(userId);
    }
    return { ok: true, muted: shouldMute, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, muted: !shouldMute, error: profileErrorMessage(error) };
  }
}

/** Blocks or unblocks a user silently. */
export async function profileSetBlock(
  args: [string, boolean, number],
  store: Store,
): Promise<ProfileBlockReply> {
  const [rawUserId, block] = args;
  const userId = (rawUserId ?? "").trim();
  if (!userId) return { ok: false, blocked: false, error: "ユーザーIDが指定されていません。" };
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, blocked: false, error: "ログインが必要です。" };

  const shouldBlock = Boolean(block);
  try {
    if (shouldBlock) {
      await callAuthedUnary(store, FriendService.method.blockUser, { userId });
    } else {
      await callAuthedUnary(store, FriendService.method.unblockUser, { userId });
    }
    return { ok: true, blocked: shouldBlock, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, blocked: !shouldBlock, error: profileErrorMessage(error) };
  }
}

/** Opens or creates a direct chat conversation with the profile owner. */
export async function profileStartDirectChat(
  args: [string, number],
  store: Store,
): Promise<ProfileChatStartReply> {
  const [rawUserId] = args;
  const userId = (rawUserId ?? "").trim();
  if (!userId) return { ok: false, conversationId: "", error: "ユーザーIDが指定されていません。" };
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, conversationId: "", error: "ログインが必要です。" };

  try {
    const res = await callAuthedUnary(store, ConversationService.method.openDirect, { userId });
    const convId = res.conversation?.id ?? "";
    if (!convId) {
      return { ok: false, conversationId: "", error: "チャットを開始できませんでした。" };
    }
    return { ok: true, conversationId: convId, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, conversationId: "", error: profileErrorMessage(error) };
  }
}

/** Loads a user's friend list (`/u/:handle/friends`), honoring privacy and minor safety. */
export async function profileLoadUserFriends(
  args: [number, string, string, boolean] | [number, string, string] | [number, string],
  store: Store,
): Promise<ProfileUserFriendsResult> {
  const cleanHandle = normalizeHandle(args[1] ?? "");
  const query = typeof args[2] === "string" ? args[2].trim() : "";
  const isMinor = args[3] === true;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      found: false,
      handle: cleanHandle,
      displayName: cleanHandle ? `@${cleanHandle}` : "",
      isSelf: false,
      isPrivate: false,
      friends: [],
      total: 0,
      error: "ログインが必要です。",
    };
  }

  try {
    let targetUserId = "";
    let displayName = cleanHandle ? `@${cleanHandle}` : "自分";
    let isSelf = !cleanHandle || cleanHandle === ctx.handle.toLowerCase();

    if (cleanHandle) {
      const profileRes = await callAuthedUnary(store, ProfileService.method.getProfile, {
        by: { case: "handle", value: cleanHandle },
      });
      if (!profileRes.profile?.user) {
        return {
          found: false,
          handle: cleanHandle,
          displayName: `@${cleanHandle}`,
          isSelf: false,
          isPrivate: false,
          friends: [],
          total: 0,
          error: "ユーザーが見つかりませんでした。",
        };
      }
      targetUserId = profileRes.profile.user.id ?? "";
      displayName = displayNameOf(profileRes.profile.user);
      isSelf =
        profileRes.profile.relationship === Relationship.SELF || targetUserId === ctx.accountId;
    }

    const listRes = await callAuthedUnary(store, FriendService.method.listFriends, {
      userId: isSelf ? "" : targetUserId,
      query,
      page: { limit: 100, cursor: "" },
    });

    const friends: ProfileUserFriendItem[] = (listRes.friends ?? [])
      .filter((f) => Boolean(f.user?.id || f.user?.handle))
      .filter((f) => !(isMinor && !isSelf && f.user?.bot))
      .map((f) => ({
        userId: f.user?.id ?? "",
        handle: f.user?.handle ?? "",
        displayName: displayNameOf(f.user),
        avatarUrl: f.user?.avatar?.url ?? "",
        verified: Boolean(f.user?.verified),
        bot: Boolean(f.user?.bot),
        nickname: f.nickname ?? "",
        favorite: Boolean(f.favorite),
        bestFriendRank: safeInt(f.bestFriendRank),
        online: Boolean(f.online),
        statusEmoji: f.status?.emoji ?? "",
        statusText: f.status?.text ?? "",
        friendsSinceLabel: formatRelativeDate(timestampToEpochMs(f.friendsSince)),
      }));

    return {
      found: true,
      handle: cleanHandle || ctx.handle,
      displayName,
      isSelf,
      isPrivate: false,
      friends,
      total: safeInt(listRes.total) > 0 ? safeInt(listRes.total) : friends.length,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    const isPrivate = error instanceof RpcError && error.tokulyCode === "FRIEND_LIST_PRIVATE";
    return {
      found: isPrivate,
      handle: cleanHandle,
      displayName: cleanHandle ? `@${cleanHandle}` : "",
      isSelf: false,
      isPrivate,
      friends: [],
      total: 0,
      error: isPrivate ? "" : profileErrorMessage(error),
    };
  }
}

/** Loads a user's posted media attachments (`/u/:handle/media`) with type filtering and minor safety. */
export async function profileLoadUserMedia(
  args: [number, string, string, boolean] | [number, string, string] | [number, string],
  store: Store,
): Promise<ProfileUserMediaResult> {
  const cleanHandle = normalizeHandle(args[1] ?? "");
  const kindFilter = typeof args[2] === "string" && args[2] ? args[2] : "all";
  const isMinor = args[3] === true;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      found: false,
      handle: cleanHandle,
      displayName: cleanHandle ? `@${cleanHandle}` : "",
      items: [],
      totalCount: 0,
      imageCount: 0,
      videoCount: 0,
      audioCount: 0,
      error: "ログインが必要です。",
    };
  }

  try {
    const profileRes = await callAuthedUnary(store, ProfileService.method.getProfile, {
      by: { case: "handle", value: cleanHandle || ctx.handle },
    });
    if (!profileRes.profile?.user) {
      return {
        found: false,
        handle: cleanHandle,
        displayName: cleanHandle ? `@${cleanHandle}` : "",
        items: [],
        totalCount: 0,
        imageCount: 0,
        videoCount: 0,
        audioCount: 0,
        error: "ユーザーが見つかりませんでした。",
      };
    }

    const user = profileRes.profile.user;
    const userId = user.id ?? "";
    const displayName = displayNameOf(user);

    const timelineRes = await callAuthedUnary(store, NoteService.method.getUserTimeline, {
      userId,
      filter: UserTimelineFilter.MEDIA,
      page: { limit: 50, cursor: "" },
    });

    const missingAssetIds: string[] = [];
    for (const entry of timelineRes.entries ?? []) {
      for (const att of entry.note?.attachments ?? []) {
        if (att.assetId && !att.url && !att.image?.url && !att.video?.poster?.url) {
          missingAssetIds.push(att.assetId);
        }
      }
    }
    const hydratedAssets = new Map<string, { url: string; previewUrl: string }>();
    if (missingAssetIds.length > 0) {
      try {
        const batchRes = await callAuthedUnary(store, MediaService.method.batchGetAssets, {
          assetIds: missingAssetIds.slice(0, 50),
        });
        for (const a of batchRes.assets ?? []) {
          hydratedAssets.set(a.id, {
            url: a.url ?? "",
            previewUrl: a.image?.url || a.video?.poster?.url || a.url || "",
          });
        }
      } catch (err) {
        if (isBakeError(err)) throw err;
      }
    }

    const allItems: ProfileMediaItem[] = [];
    for (const entry of timelineRes.entries ?? []) {
      const note = entry.note;
      if (!note) continue;
      const noteText = note.text || extractRichTextPlain(note.body);
      const createdAtLabel = formatRelativeDate(timestampToEpochMs(note.createdAt));
      const noteCw = Boolean(note.contentWarning);

      const attachments = note.attachments ?? [];
      for (let i = 0; i < attachments.length; i += 1) {
        const att = attachments[i]!;
        const detail = (note.attachmentDetails ?? []).find((d) => d.assetId === att.assetId);
        const sensitiveMasked = isMinor && (noteCw || Boolean(detail?.sensitive));
        const kind =
          att.kind === AssetKind.VIDEO ? "video" : att.kind === AssetKind.AUDIO ? "audio" : "image";
        const kindLabel =
          att.kind === AssetKind.VIDEO
            ? "動画"
            : att.kind === AssetKind.AUDIO
              ? "音声"
              : att.kind === AssetKind.ANIMATION
                ? "アニメーション"
                : "写真";
        const hydrated = att.assetId ? hydratedAssets.get(att.assetId) : undefined;
        const rawUrl = att.url || hydrated?.url || "";
        const rawPreview =
          att.image?.url || att.video?.poster?.url || att.url || hydrated?.previewUrl || "";

        allItems.push({
          key: `${note.id}:${i}:${att.assetId}`,
          noteId: note.id ?? "",
          assetId: att.assetId ?? "",
          kind,
          kindLabel,
          url: sensitiveMasked ? "" : rawUrl,
          previewUrl: sensitiveMasked ? "" : rawPreview,
          altText: detail?.altText ?? "",
          noteText: sensitiveMasked ? "未成年保護のため内容を伏せています" : noteText,
          createdAtLabel,
          sensitiveMasked,
          durationLabel: formatDurationSeconds(att.video?.durationSeconds ?? 0),
        });
      }

      const remoteImages = note.remote?.images ?? [];
      for (let i = 0; i < remoteImages.length; i += 1) {
        const img = remoteImages[i]!;
        const sensitiveMasked = isMinor && noteCw;
        allItems.push({
          key: `${note.id}:ri:${i}`,
          noteId: note.id ?? "",
          assetId: img.image?.assetId ?? "",
          kind: "image",
          kindLabel: "写真",
          url: sensitiveMasked ? "" : (img.image?.url ?? ""),
          previewUrl: sensitiveMasked ? "" : (img.image?.url ?? ""),
          altText: img.alt ?? "",
          noteText: sensitiveMasked ? "未成年保護のため内容を伏せています" : noteText,
          createdAtLabel,
          sensitiveMasked,
          durationLabel: "",
        });
      }
    }

    const imageCount = allItems.filter((i) => i.kind === "image").length;
    const videoCount = allItems.filter((i) => i.kind === "video").length;
    const audioCount = allItems.filter((i) => i.kind === "audio").length;
    const filtered =
      kindFilter === "all" ? allItems : allItems.filter((i) => i.kind === kindFilter);

    return {
      found: true,
      handle: user.handle || cleanHandle,
      displayName,
      items: filtered,
      totalCount: allItems.length,
      imageCount,
      videoCount,
      audioCount,
      error: "",
    };
  } catch (error) {
    return {
      found: false,
      handle: cleanHandle,
      displayName: cleanHandle ? `@${cleanHandle}` : "",
      items: [],
      totalCount: 0,
      imageCount: 0,
      videoCount: 0,
      audioCount: 0,
      error: profileErrorMessage(error),
    };
  }
}

function mapFollowListEnum(tab: string): FollowList {
  switch (tab) {
    case "followers":
      return FollowList.FOLLOWERS;
    case "mutuals":
      return FollowList.MUTUALS;
    default:
      return FollowList.FOLLOWING;
  }
}

/** Loads follower/following/mutual lists and follow requests (`/follows`). */
export async function profileLoadFollows(
  args: [number, string, string, string, boolean] | [number, string, string, string] | [number],
  store: Store,
): Promise<ProfileFollowsResult> {
  const targetHandle = normalizeHandle(typeof args[1] === "string" ? args[1] : "");
  const tab = typeof args[2] === "string" && args[2] ? args[2] : "following";
  const query = typeof args[3] === "string" ? args[3].trim() : "";
  const isMinor = args[4] === true;
  const ctx = activeAuthContext(store);

  if (!ctx) {
    return {
      targetHandle,
      isSelf: true,
      locked: false,
      tab,
      followerCount: 0,
      followingCount: 0,
      pendingRequestCount: 0,
      isPrivate: false,
      entries: [],
      incomingRequests: [],
      outgoingRequests: [],
      error: "ログインが必要です。",
    };
  }

  try {
    let targetUserId = "";
    let isSelf = !targetHandle || targetHandle === ctx.handle.toLowerCase();
    if (!isSelf && targetHandle) {
      const pRes = await callAuthedUnary(store, ProfileService.method.getProfile, {
        by: { case: "handle", value: targetHandle },
      });
      targetUserId = pRes.profile?.user?.id ?? "";
      isSelf = pRes.profile?.relationship === Relationship.SELF || targetUserId === ctx.accountId;
    }

    const [summaryRes, settingsRes] = await Promise.allSettled([
      callAuthedUnary(store, FollowService.method.getFollowSummary, {
        userId: isSelf ? "" : targetUserId,
      }),
      isSelf
        ? callAuthedUnary(store, FollowService.method.getFollowSettings, {})
        : Promise.resolve(null),
    ]);

    for (const r of [summaryRes, settingsRes]) {
      if (r.status === "rejected" && isBakeError(r.reason)) {
        throw r.reason;
      }
    }

    const summary = summaryRes.status === "fulfilled" ? summaryRes.value.summary : undefined;
    const settingsVal =
      settingsRes.status === "fulfilled" && settingsRes.value ? settingsRes.value : undefined;
    const locked = settingsVal ? Boolean(settingsVal.settings?.locked) : Boolean(summary?.locked);
    let pendingRequestCount = safeInt(settingsVal?.pendingRequestCount);
    const followerCount = safeInt(summary?.followerCount);
    const followingCount = safeInt(summary?.followingCount);

    if (tab === "requests" && isSelf) {
      const [inRes, outRes] = await Promise.all([
        callAuthedUnary(store, FollowService.method.listFollowRequests, {
          direction: FollowRequestDirection.INCOMING,
          page: { limit: 50, cursor: "" },
        }),
        callAuthedUnary(store, FollowService.method.listFollowRequests, {
          direction: FollowRequestDirection.OUTGOING,
          page: { limit: 50, cursor: "" },
        }),
      ]);
      const incomingRequests: ProfileFollowRequestItem[] = (inRes.requests ?? []).map((r) => ({
        id: r.id ?? "",
        direction: "incoming",
        userId: r.from?.id ?? "",
        handle: r.from?.handle ?? "",
        displayName: displayNameOf(r.from),
        avatarUrl: r.from?.avatar?.url ?? "",
        knownFollowerCount: safeInt(r.knownFollowerCount),
        createdAtLabel: formatRelativeDate(timestampToEpochMs(r.createdAt)),
      }));
      const outgoingRequests: ProfileFollowRequestItem[] = (outRes.requests ?? []).map((r) => ({
        id: r.id ?? "",
        direction: "outgoing",
        userId: r.to?.id ?? "",
        handle: r.to?.handle ?? "",
        displayName: displayNameOf(r.to),
        avatarUrl: r.to?.avatar?.url ?? "",
        knownFollowerCount: safeInt(r.knownFollowerCount),
        createdAtLabel: formatRelativeDate(timestampToEpochMs(r.createdAt)),
      }));
      pendingRequestCount =
        safeInt(inRes.incomingCount) > 0 ? safeInt(inRes.incomingCount) : incomingRequests.length;
      return {
        targetHandle: targetHandle || ctx.handle,
        isSelf,
        locked,
        tab,
        followerCount,
        followingCount,
        pendingRequestCount,
        isPrivate: false,
        entries: [],
        incomingRequests,
        outgoingRequests,
        error: "",
      };
    }

    const listRes = await callAuthedUnary(store, FollowService.method.listFollows, {
      userId: isSelf ? "" : targetUserId,
      list: mapFollowListEnum(tab),
      query,
      page: { limit: 50, cursor: "" },
    });

    const entries: ProfileFollowEntryItem[] = (listRes.entries ?? [])
      .filter((e) => Boolean(e.user?.id || e.user?.handle))
      .filter((e) => !(isMinor && !isSelf && e.user?.bot))
      .map((e) => ({
        userId: e.user?.id ?? "",
        handle: e.user?.handle ?? "",
        displayName: displayNameOf(e.user),
        avatarUrl: e.user?.avatar?.url ?? "",
        verified: Boolean(e.user?.verified),
        bot: Boolean(e.user?.bot),
        followState: safeInt(e.relation?.following) || FollowState.NONE,
        followsYou: Boolean(e.relation?.followsYou),
        isFriend: Boolean(e.relation?.friends),
        isSelf: Boolean(e.relation?.self) || e.user?.id === ctx.accountId,
        muted: Boolean(e.prefs?.muted),
        followedAtLabel: formatRelativeDate(timestampToEpochMs(e.followedAt)),
      }));

    return {
      targetHandle: targetHandle || ctx.handle,
      isSelf,
      locked,
      tab,
      followerCount,
      followingCount,
      pendingRequestCount,
      isPrivate: false,
      entries,
      incomingRequests: [],
      outgoingRequests: [],
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    const isPrivate = error instanceof RpcError && error.tokulyCode === "FOLLOW_LIST_PRIVATE";
    return {
      targetHandle,
      isSelf: !targetHandle,
      locked: false,
      tab,
      followerCount: 0,
      followingCount: 0,
      pendingRequestCount: 0,
      isPrivate,
      entries: [],
      incomingRequests: [],
      outgoingRequests: [],
      error: isPrivate ? "" : profileErrorMessage(error),
    };
  }
}

/** Approves or silently declines an incoming follow request. */
export async function profileRespondFollowRequest(
  args: [string, boolean, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawRequestId, approve] = args;
  const requestId = (rawRequestId ?? "").trim();
  if (!requestId) return { ok: false, error: "リクエストIDが指定されていません。" };
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };

  try {
    await callAuthedUnary(store, FollowService.method.respondFollowRequest, {
      requestId,
      approve: Boolean(approve),
    });
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Withdraws an outgoing follow request. */
export async function profileCancelFollowRequest(
  args: [string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawRequestId] = args;
  const requestId = (rawRequestId ?? "").trim();
  if (!requestId) return { ok: false, error: "リクエストIDが指定されていません。" };
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };

  try {
    await callAuthedUnary(store, FollowService.method.cancelFollowRequest, { requestId });
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

/** Silently removes a follower from the signed-in user's follower list. */
export async function profileRemoveFollower(
  args: [string, number],
  store: Store,
): Promise<ProfileMutationReply> {
  const [rawUserId] = args;
  const userId = (rawUserId ?? "").trim();
  if (!userId) return { ok: false, error: "ユーザーIDが指定されていません。" };
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインが必要です。" };

  try {
    await callAuthedUnary(store, FollowService.method.removeFollower, { userId });
    return okReply();
  } catch (error) {
    return profileErrReply(error);
  }
}

export const profileHandlers = {
  profileLoadMe,
  profileLoadTagSuggestions,
  profileCheckAsset,
  profileUpdateBasic,
  profileSetStatus,
  profileUpdateExtras,
  profileSaveLink,
  profileRemoveLink,
  profileRecheckLinks,
  profileSaveQaCard,
  profileDeleteQaCard,
  profileMoveQaCard,
  profileAddTag,
  profileRemoveTag,
  profileSaveOshi,
  profileRemoveOshi,
  profilePinSong,
  profileUpdateFieldVisibility,
  profileToggleLockAccount,
  profileLoadUser,
  profileToggleFollow,
  profileFriendAction,
  profileSetMute,
  profileSetBlock,
  profileStartDirectChat,
  profileLoadUserFriends,
  profileLoadUserMedia,
  profileLoadFollows,
  profileRespondFollowRequest,
  profileCancelFollowRequest,
  profileRemoveFollower,
} as const;
