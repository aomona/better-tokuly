import type { Store } from "../../../app.contract.d.ts";
import { SubjectType } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  AttendanceStatus,
  type Ban,
  type CalendarEvent,
  type Channel,
  type Community,
  CommunityBoardService,
  CommunityCategory,
  CommunityDiscoveryService,
  CommunityEventService,
  CommunityModerationService,
  CommunityService,
  CommunityVisibility,
  DirectorySort,
  type FriendsCommunity,
  HiddenReason,
  type Invite,
  type JoinRequest,
  type Member,
  MemberRole,
  MembershipStatus,
  ModerationAction,
  type ModerationLogEntry,
  NotificationLevel,
  Permission,
  type Poll,
  PostingPolicy,
  PostState,
  type Pseudonym,
  type Reply,
  ReviewDecision,
  type ReviewItem,
  RsvpAnswer,
  type Rule,
  type SafetySettings,
  type TagCount,
  type Thread,
  ThreadSort,
  TopWindow,
} from "../../../gen/tokuly/community/v1/community_pb.ts";
import {
  ReactionKind,
  ReactionService,
  ReportCategory,
  ReportService,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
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

export interface CommunitySummaryItem {
  id: string;
  handle: string;
  name: string;
  description: string;
  iconUrl: string;
  bannerUrl: string;
  categoryKey: string;
  categoryEmoji: string;
  categoryLabel: string;
  visibilityKey: string;
  visibilityLabel: string;
  schoolName: string;
  memberCount: number;
  maxMembers: number;
  threadCount: number;
  tagsCsv: string;
  memberStatus: string;
  memberStatusLabel: string;
  viewerRole: string;
  viewerRoleLabel: string;
  isMember: boolean;
  isStaff: boolean;
  hasUnread: boolean;
  pendingRequestCount: number;
  reviewQueueCount: number;
  friendsSummary: string;
  createdAtLabel: string;
  lastActivityLabel: string;
}

export interface CommunityCategoryOption {
  key: string;
  emoji: string;
  label: string;
}

export interface CommunityTagItem {
  tag: string;
  communityCount: number;
}

export interface CommunityDiscoveryData {
  joined: CommunitySummaryItem[];
  requested: CommunitySummaryItem[];
  directory: CommunitySummaryItem[];
  trending: CommunitySummaryItem[];
  friendsCommunities: CommunitySummaryItem[];
  schoolCommunities: CommunitySummaryItem[];
  schoolName: string;
  categories: CommunityCategoryOption[];
  popularTags: CommunityTagItem[];
  maxOwned: number;
  ownedCount: number;
  hasMoreDirectory: boolean;
  directoryNextCursor: string;
  error: string;
}

export interface CommunityInvitePreviewResult {
  ok: boolean;
  found: boolean;
  community: CommunitySummaryItem;
  inviterDisplayName: string;
  inviterHandle: string;
  error: string;
}

export interface CommunityHandleCheckResult {
  ok: boolean;
  available: boolean;
  normalized: string;
  reason: string;
  message: string;
  error: string;
}

export interface CommunityCreateResult {
  ok: boolean;
  communityId: string;
  handle: string;
  name: string;
  visibilityKey: string;
  minorGuarded: boolean;
  message: string;
  error: string;
}

export interface CommunityRuleItem {
  title: string;
  body: string;
}

export interface CommunityChannelItem {
  id: string;
  name: string;
  description: string;
  emoji: string;
  anonymous: boolean;
  moderatorOnly: boolean;
  slowModeSeconds: number;
  threadCount: number;
  hasUnread: boolean;
  canPost: boolean;
}

export interface CommunityPollOptionItem {
  id: string;
  text: string;
  voteCount: number;
  percent: number;
  votedByMe: boolean;
}

export interface CommunityThreadItem {
  id: string;
  shortId: string;
  communityId: string;
  channelId: string;
  channelName: string;
  title: string;
  body: string;
  authorId: string;
  authorHandle: string;
  authorDisplayName: string;
  isAnonymous: boolean;
  pseudonymLabel: string;
  tagsCsv: string;
  pinned: boolean;
  locked: boolean;
  announcement: boolean;
  hidden: boolean;
  hiddenReasonLabel: string;
  replyCount: number;
  likeCount: number;
  likedByMe: boolean;
  myReactionEmoji: string;
  commentCount: number;
  unread: boolean;
  unreadReplyCount: number;
  isMine: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canModerate: boolean;
  canReply: boolean;
  hasPoll: boolean;
  pollMultiple: boolean;
  pollClosed: boolean;
  pollVoterCount: number;
  pollResultsVisible: boolean;
  pollOptions: CommunityPollOptionItem[];
  createdAtLabel: string;
  lastActivityLabel: string;
}

export interface CommunityReplyItem {
  id: string;
  threadId: string;
  number: number;
  body: string;
  authorId: string;
  authorHandle: string;
  authorDisplayName: string;
  isAnonymous: boolean;
  pseudonymLabel: string;
  replyToExcerpt: string;
  replyToAuthor: string;
  byThreadAuthor: boolean;
  likeCount: number;
  likedByMe: boolean;
  myReactionEmoji: string;
  isMine: boolean;
  canDelete: boolean;
  hidden: boolean;
  createdAtLabel: string;
}

export interface CommunityEventItem {
  id: string;
  communityId: string;
  title: string;
  description: string;
  organizerName: string;
  organizerHandle: string;
  startsAtMs: number;
  startsAtLabel: string;
  endsAtLabel: string;
  online: boolean;
  onlineUrl: string;
  placeName: string;
  placeAddress: string;
  capacity: number;
  goingCount: number;
  waitlistCount: number;
  interestedCount: number;
  attendedCount: number;
  cancelled: boolean;
  cancelReason: string;
  myRsvp: string;
  myRsvpLabel: string;
  waitlistPosition: number;
  canManage: boolean;
  isFull: boolean;
}

export interface CommunityMemberItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  deleted: boolean;
  roleKey: string;
  roleLabel: string;
  joinedAtLabel: string;
  timedOut: boolean;
  timeoutUntilLabel: string;
  timeoutReason: string;
  isSelf: boolean;
  canManage: boolean;
}

export interface CommunityDetailData {
  found: boolean;
  canRead: boolean;
  community: CommunitySummaryItem;
  ownerHandle: string;
  ownerDisplayName: string;
  rules: CommunityRuleItem[];
  joinQuestions: string[];
  joinQuestionsCount: number;
  channels: CommunityChannelItem[];
  pinnedThreads: CommunityThreadItem[];
  threads: CommunityThreadItem[];
  announcements: CommunityThreadItem[];
  selectedThreadFound: boolean;
  selectedThread: CommunityThreadItem;
  replies: CommunityReplyItem[];
  events: CommunityEventItem[];
  members: CommunityMemberItem[];
  canPost: boolean;
  canCreateEvent: boolean;
  canModerate: boolean;
  canManageMembers: boolean;
  canInvite: boolean;
  membersCanInvite: boolean;
  membersCanCreateEvents: boolean;
  isTimedOut: boolean;
  timeoutUntilLabel: string;
  banReason: string;
  banExpiresLabel: string;
  notificationLevelKey: string;
  showOnProfile: boolean;
  error: string;
}

export interface CommunityJoinAnswerItem {
  question: string;
  answer: string;
}

export interface CommunityJoinRequestItem {
  id: string;
  communityId: string;
  userId: string;
  handle: string;
  displayName: string;
  answers: CommunityJoinAnswerItem[];
  answersSummary: string;
  createdAtLabel: string;
}

export interface CommunityBanItem {
  userId: string;
  handle: string;
  displayName: string;
  reason: string;
  bannedByName: string;
  expiresAtLabel: string;
  createdAtLabel: string;
}

export interface CommunityReviewItem {
  id: string;
  targetKind: string;
  threadId: string;
  threadTitle: string;
  body: string;
  authorLabel: string;
  isAnonymous: boolean;
  reasonKey: string;
  reasonLabel: string;
  reportCount: number;
  hiddenAtLabel: string;
}

export interface CommunityModLogItem {
  id: string;
  actionKey: string;
  actionLabel: string;
  actorLabel: string;
  targetLabel: string;
  reason: string;
  siteModeration: boolean;
  createdAtLabel: string;
}

export interface CommunityInviteItem {
  id: string;
  code: string;
  url: string;
  note: string;
  creatorLabel: string;
  useCount: number;
  maxUses: number;
  expiresAtLabel: string;
}

export interface CommunityModData {
  found: boolean;
  community: CommunitySummaryItem;
  isStaff: boolean;
  canManageMembers: boolean;
  canModerateContent: boolean;
  canManageSafety: boolean;
  canManageCommunity: boolean;
  canManageChannels: boolean;
  canViewLog: boolean;
  canManageRoles: boolean;
  canCreateInvite: boolean;
  viewerRoleRank: number;
  joinRequests: CommunityJoinRequestItem[];
  members: CommunityMemberItem[];
  bans: CommunityBanItem[];
  reviewQueue: CommunityReviewItem[];
  modLog: CommunityModLogItem[];
  invites: CommunityInviteItem[];
  channels: CommunityChannelItem[];
  rules: CommunityRuleItem[];
  rulesText: string;
  mutedWordsCsv: string;
  autoHideReports: number;
  effectiveAutoHideReports: number;
  error: string;
}

export interface CommunityActionReply {
  ok: boolean;
  message: string;
  error: string;
}

export interface CommunityJoinReply {
  ok: boolean;
  status: string;
  statusLabel: string;
  message: string;
  error: string;
}

export interface CommunityThreadReply {
  ok: boolean;
  threadId: string;
  shortId: string;
  message: string;
  error: string;
}

export interface CommunityReactReply {
  ok: boolean;
  liked: boolean;
  emoji: string;
  likeCount: number;
  message: string;
  error: string;
}

export interface CommunityEventReply {
  ok: boolean;
  eventId: string;
  rsvpStatus: string;
  rsvpLabel: string;
  message: string;
  error: string;
}

export interface CommunityInviteCreateReply {
  ok: boolean;
  inviteId: string;
  code: string;
  url: string;
  message: string;
  error: string;
}

export interface CommunityRuntimeSnapshot {
  accountId: string;
  cachedCommunityCount: number;
  likedPostKeys: string[];
  emojiPostKeys: string[];
  deletedThreadIds: string[];
  deletedReplyIds: string[];
}

interface CommunityRuntimeState {
  accountId: string;
  communitiesById: Map<string, Community>;
  likedPostKeys: Set<string>;
  emojiReactions: Map<string, string>;
  likeCountOverrides: Map<string, number>;
  deletedThreadIds: Set<string>;
  deletedReplyIds: Set<string>;
}

const runtimeState: CommunityRuntimeState = {
  accountId: "",
  communitiesById: new Map(),
  likedPostKeys: new Set(),
  emojiReactions: new Map(),
  likeCountOverrides: new Map(),
  deletedThreadIds: new Set(),
  deletedReplyIds: new Set(),
};

function resetCommunityRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.communitiesById.clear();
  runtimeState.likedPostKeys.clear();
  runtimeState.emojiReactions.clear();
  runtimeState.likeCountOverrides.clear();
  runtimeState.deletedThreadIds.clear();
  runtimeState.deletedReplyIds.clear();
}

function syncRuntimeAccount(store: Store): string {
  const ctx = activeAuthContext(store);
  const nextId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextId) {
    resetCommunityRuntimeState();
    runtimeState.accountId = nextId;
  }
  return nextId;
}

registerForget("community", () => {
  resetCommunityRuntimeState();
});

/** Exposed for unit tests to inspect and assert cleanup across `runForget()`. */
export function getCommunityRuntimeSnapshotForTests(): CommunityRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    cachedCommunityCount: runtimeState.communitiesById.size,
    likedPostKeys: [...runtimeState.likedPostKeys].sort(),
    emojiPostKeys: [...runtimeState.emojiReactions.entries()].map(([k, v]) => `${k}=${v}`).sort(),
    deletedThreadIds: [...runtimeState.deletedThreadIds].sort(),
    deletedReplyIds: [...runtimeState.deletedReplyIds].sort(),
  };
}

const CATEGORY_CATALOG: ReadonlyArray<{
  enumVal: CommunityCategory;
  key: string;
  emoji: string;
  label: string;
}> = [
  { enumVal: CommunityCategory.SCHOOL, key: "school", emoji: "🏫", label: "学校・クラス" },
  { enumVal: CommunityCategory.CLUB, key: "club", emoji: "⚽", label: "部活・サークル" },
  { enumVal: CommunityCategory.GAME, key: "game", emoji: "🎮", label: "ゲーム" },
  { enumVal: CommunityCategory.OSHI, key: "oshi", emoji: "💖", label: "推し活" },
  { enumVal: CommunityCategory.LOCAL, key: "local", emoji: "🏘️", label: "地元" },
  { enumVal: CommunityCategory.STUDY, key: "study", emoji: "📚", label: "勉強" },
  { enumVal: CommunityCategory.TECH, key: "tech", emoji: "💻", label: "テック" },
  { enumVal: CommunityCategory.OTHER, key: "other", emoji: "✨", label: "その他" },
];

const STAFF_PERMISSIONS: ReadonlyArray<Permission> = [
  Permission.MODERATE_CONTENT,
  Permission.MANAGE_MEMBERS,
  Permission.VIEW_MODERATION_LOG,
  Permission.MANAGE_SAFETY,
  Permission.MANAGE_CHANNELS,
  Permission.MANAGE_COMMUNITY,
];

const COMMUNITY_ERROR_MESSAGES_JA: Record<string, string> = {
  COMMUNITY_NOT_FOUND: "コミュニティが見つかりませんでした。",
  NOT_A_MEMBER: "この操作にはコミュニティへの参加が必要です。",
  PERMISSION_DENIED: "この操作を行う権限がありません。",
  NAME_INVALID: "名前は1〜50文字で入力してください。",
  HANDLE_INVALID: "ハンドルは3〜24文字の英小文字・数字・_・- で入力してください。",
  HANDLE_RESERVED: "このハンドルは予約されているため使えません。",
  HANDLE_TAKEN: "このハンドルはすでに使われています。",
  CATEGORY_INVALID: "カテゴリを選択してください。",
  VISIBILITY_INVALID: "公開範囲を選択してください。",
  DESCRIPTION_TOO_LONG: "説明文が長すぎます。",
  TAG_INVALID: "無効なタグが含まれています。",
  TOO_MANY_TAGS: "タグは10個以内で指定してください。",
  SCHOOL_NAME_INVALID: "学校名を確認してください。",
  COMMUNITY_LIMIT_REACHED: "作成できるコミュニティ数の上限に達しています。",
  INVITE_INVALID: "招待コードが無効か有効期限切れです。",
  INVITE_NOT_FOUND: "招待が見つかりませんでした。",
  BANNED: "このコミュニティでは参加が制限されています。",
  COMMUNITY_FULL: "このコミュニティは定員に達しています。",
  JOIN_LIMIT_REACHED: "参加できるコミュニティ数の上限に達しています。",
  ANSWERS_REQUIRED: "参加申請の質問への回答が必要です。",
  ANSWER_TOO_LONG: "回答は500文字以内で入力してください。",
  OWNER_CANNOT_LEAVE: "オーナーは退出する前にオーナー権限を譲るか削除する必要があります。",
  REQUEST_NOT_FOUND: "参加リクエストが見つかりませんでした。",
  MEMBER_NOT_FOUND: "メンバーが見つかりませんでした。",
  CANNOT_TARGET_SELF: "自分自身を対象にすることはできません。",
  ROLE_INVALID: "指定された役割が無効です。",
  CHANNEL_NOT_FOUND: "チャンネルが見つかりませんでした。",
  CHANNEL_NAME_INVALID: "チャンネル名は1〜30文字で入力してください。",
  POSTING_RESTRICTED: "このチャンネルにはモデレーター以上のみ投稿できます。",
  TIMED_OUT: "タイムアウト中のため投稿・投票・出欠回答はできません。",
  SLOW_MODE: "スローモード中です。少し待ってから再度投稿してください。",
  TITLE_INVALID: "タイトルは1〜100文字で入力してください。",
  BODY_TOO_LONG: "本文が長すぎます。",
  THREAD_EMPTY: "スレッドのタイトルと本文を入力してください。",
  THREAD_NOT_FOUND: "スレッドが見つかりませんでした。",
  THREAD_LOCKED: "このスレッドはロックされています。",
  THREAD_HIDDEN: "このスレッドは確認待ちのため操作できません。",
  TOO_MANY_PINNED: "ピン留めは1チャンネル5件までです。",
  POLL_INVALID: "アンケートの選択肢は2〜6個で入力してください。",
  POLL_CLOSED: "このアンケートは終了しています。",
  REPLY_EMPTY: "返信の本文を入力してください。",
  REPLY_NOT_FOUND: "返信が見つかりませんでした。",
  REASON_REQUIRED: "理由を入力してください。",
  REASON_TOO_LONG: "理由は300文字以内で入力してください。",
  CONFLICT_OF_INTEREST: "自分自身の投稿に関するモデレーション操作はできません。",
  POST_NOT_HIDDEN: "この投稿はすでに確認済みです。",
  BAN_NOT_FOUND: "BAN情報が見つかりませんでした。",
  EVENT_NOT_FOUND: "イベントが見つかりませんでした。",
  EVENT_CANCELLED: "このイベントは中止されています。",
  EVENT_ENDED: "このイベントは終了しています。",
  TIME_INVALID: "日時の指定を確認してください（開始は現在以降、終了は開始以降）。",
  PLACE_INVALID: "開催場所を入力してください。",
  URL_INVALID: "オンラインURLは https:// から始まる形式で入力してください。",
  CAPACITY_INVALID: "定員の指定が正しくありません。",
  TOO_MANY_MUTED_WORDS: "NGワードは200個以内で設定してください。",
  MUTED_WORD_INVALID: "無効なNGワードが含まれています。",
  THRESHOLD_INVALID: "自動非表示のしきい値を確認してください。",
  DURATION_INVALID: "期間の指定が正しくありません。",
  QUERY_TOO_LONG: "検索キーワードが長すぎます。",
  ALREADY_REPORTED: "すでに通報済みです。",
  CANNOT_REPORT_OWN: "自分自身の投稿は通報できません。",
};

function communityReadError(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = COMMUNITY_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function communityActionError(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = COMMUNITY_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return errReply(error).error;
}

function unwrapSettled<T>(result: PromiseSettledResult<T>): T | null {
  if (result.status === "fulfilled") return result.value;
  if (isBakeError(result.reason)) throw result.reason;
  return null;
}

function epochMsToTimestamp(ms: number): { seconds: bigint; nanos: number } | undefined {
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  const wholeSeconds = Math.floor(ms / 1000);
  const nanos = Math.max(0, Math.floor((ms - wholeSeconds * 1000) * 1_000_000));
  return { seconds: BigInt(wholeSeconds), nanos };
}

function categoryMeta(cat: CommunityCategory): CommunityCategoryOption {
  const found = CATEGORY_CATALOG.find((c) => c.enumVal === cat);
  return found
    ? { key: found.key, emoji: found.emoji, label: found.label }
    : { key: "other", emoji: "✨", label: "その他" };
}

function parseCategory(raw: string): CommunityCategory {
  const clean = raw.trim().toLowerCase();
  const found = CATEGORY_CATALOG.find((c) => c.key === clean);
  return found ? found.enumVal : CommunityCategory.UNSPECIFIED;
}

function visibilityMeta(vis: CommunityVisibility): { key: string; label: string } {
  switch (vis) {
    case CommunityVisibility.PUBLIC:
      return { key: "public", label: "だれでもOK" };
    case CommunityVisibility.RESTRICTED:
      return { key: "restricted", label: "承認制" };
    case CommunityVisibility.HIDDEN:
      return { key: "hidden", label: "招待のみ" };
    default:
      return { key: "public", label: "公開" };
  }
}

function parseVisibility(raw: string): CommunityVisibility {
  switch (raw.trim().toLowerCase()) {
    case "restricted":
    case "2":
      return CommunityVisibility.RESTRICTED;
    case "hidden":
    case "private":
    case "3":
      return CommunityVisibility.HIDDEN;
    default:
      return CommunityVisibility.PUBLIC;
  }
}

function isAdultRestrictedInput(
  rawVisibility: string,
  tags: string[],
  name: string,
  description: string,
  ageRestricted: boolean,
): boolean {
  if (ageRestricted) return true;
  const vis = rawVisibility.trim().toLowerCase();
  if (
    vis === "adult" ||
    vis === "nsfw" ||
    vis === "18+" ||
    vis === "r18" ||
    vis === "age_restricted"
  ) {
    return true;
  }
  const combined = `${tags.join(" ")} ${name} ${description}`.toLowerCase();
  return /(?:^|[\s#,])(r18|r-18|nsfw|18\+|adult|アダルト|成人向け)(?:$|[\s#,])/i.test(combined);
}

function isCommunityAdultFlagged(c: Community): boolean {
  const combined =
    `${(c.tags ?? []).join(" ")} ${c.name ?? ""} ${c.description ?? ""}`.toLowerCase();
  return /(?:^|[\s#,])(r18|r-18|nsfw|18\+|adult|アダルト|成人向け)(?:$|[\s#,])/i.test(combined);
}

function memberStatusMeta(status: MembershipStatus): { key: string; label: string } {
  switch (status) {
    case MembershipStatus.MEMBER:
      return { key: "member", label: "参加中" };
    case MembershipStatus.REQUESTED:
      return { key: "requested", label: "承認待ち" };
    case MembershipStatus.BANNED:
      return { key: "banned", label: "利用制限" };
    default:
      return { key: "none", label: "未参加" };
  }
}

function roleMeta(role: MemberRole): { key: string; label: string } {
  switch (role) {
    case MemberRole.OWNER:
      return { key: "owner", label: "オーナー" };
    case MemberRole.ADMIN:
      return { key: "admin", label: "管理者" };
    case MemberRole.MODERATOR:
      return { key: "moderator", label: "モデレーター" };
    case MemberRole.MEMBER:
      return { key: "member", label: "メンバー" };
    default:
      return { key: "", label: "" };
  }
}

function parseMemberRole(raw: string): MemberRole {
  switch (raw.trim().toLowerCase()) {
    case "owner":
      return MemberRole.OWNER;
    case "admin":
      return MemberRole.ADMIN;
    case "moderator":
      return MemberRole.MODERATOR;
    case "member":
      return MemberRole.MEMBER;
    default:
      return MemberRole.UNSPECIFIED;
  }
}

function hasViewerPermission(c: Community | undefined, perm: Permission): boolean {
  return Boolean(c?.viewer?.permissions?.includes(perm));
}

function hasStaffPermissions(c: Community | undefined): boolean {
  return STAFF_PERMISSIONS.some((p) => hasViewerPermission(c, p));
}

function formatPseudonym(p: Pseudonym | undefined): string {
  if (!p) return "";
  const name = p.name?.ja || p.name?.en || "匿名メンバー";
  const emoji = p.emoji ? `${p.emoji} ` : "";
  const tag = p.tag ? ` #${p.tag}` : "";
  return `${emoji}${name}${tag}`.trim();
}

function hiddenReasonLabel(reason: HiddenReason): string {
  switch (reason) {
    case HiddenReason.REPORTS:
      return "通報により非表示";
    case HiddenReason.MUTED_WORD:
      return "NGワードにより確認待ち";
    default:
      return "確認待ち";
  }
}

function notificationLevelToKey(level: NotificationLevel): string {
  switch (level) {
    case NotificationLevel.ALL:
      return "all";
    case NotificationLevel.MENTIONS:
      return "mentions";
    case NotificationLevel.NONE:
      return "none";
    default:
      return "all";
  }
}

function parseNotificationLevel(raw: string): NotificationLevel {
  switch (raw.trim().toLowerCase()) {
    case "mentions":
      return NotificationLevel.MENTIONS;
    case "none":
    case "off":
      return NotificationLevel.NONE;
    default:
      return NotificationLevel.ALL;
  }
}

function rsvpStatusMeta(status: AttendanceStatus): { key: string; label: string } {
  switch (status) {
    case AttendanceStatus.GOING:
      return { key: "going", label: "参加予定" };
    case AttendanceStatus.WAITLISTED:
      return { key: "waitlisted", label: "キャンセル待ち" };
    case AttendanceStatus.INTERESTED:
      return { key: "interested", label: "気になる" };
    case AttendanceStatus.NOT_GOING:
      return { key: "not_going", label: "不参加" };
    default:
      return { key: "", label: "" };
  }
}

function modActionLabel(action: ModerationAction): string {
  switch (action) {
    case ModerationAction.MEMBER_REMOVED:
      return "メンバーを退出させた";
    case ModerationAction.MEMBER_BANNED:
      return "BANした";
    case ModerationAction.MEMBER_UNBANNED:
      return "BANを解除した";
    case ModerationAction.MEMBER_TIMED_OUT:
      return "タイムアウトした";
    case ModerationAction.TIMEOUT_CLEARED:
      return "タイムアウトを解除した";
    case ModerationAction.ROLE_CHANGED:
      return "役割を変更した";
    case ModerationAction.OWNERSHIP_TRANSFERRED:
      return "オーナーを譲渡した";
    case ModerationAction.JOIN_REQUEST_APPROVED:
      return "参加リクエストを承認した";
    case ModerationAction.JOIN_REQUEST_DECLINED:
      return "参加リクエストを見送った";
    case ModerationAction.THREAD_DELETED:
      return "スレッドを削除した";
    case ModerationAction.REPLY_DELETED:
      return "返信を削除した";
    case ModerationAction.POST_HIDDEN:
      return "投稿を非表示にした";
    case ModerationAction.POST_RESTORED:
      return "投稿を復元した";
    case ModerationAction.POST_REMOVED:
      return "確認して投稿を削除した";
    case ModerationAction.THREAD_PINNED:
      return "スレッドをピン留めした";
    case ModerationAction.THREAD_UNPINNED:
      return "ピン留めを外した";
    case ModerationAction.THREAD_LOCKED:
      return "スレッドをロックした";
    case ModerationAction.THREAD_UNLOCKED:
      return "ロックを解除した";
    case ModerationAction.ANNOUNCEMENT_SET:
      return "お知らせに設定した";
    case ModerationAction.ANNOUNCEMENT_CLEARED:
      return "お知らせを解除した";
    case ModerationAction.AUTHOR_REVEALED:
      return "匿名の投稿者を確認した";
    case ModerationAction.SAFETY_SETTINGS_CHANGED:
      return "安全設定を変更した";
    case ModerationAction.SLOW_MODE_CHANGED:
      return "スローモードを変更した";
    case ModerationAction.CHANNEL_CREATED:
      return "チャンネルを作成した";
    case ModerationAction.CHANNEL_UPDATED:
      return "チャンネルを編集した";
    case ModerationAction.CHANNEL_DELETED:
      return "チャンネルを削除した";
    case ModerationAction.COMMUNITY_UPDATED:
      return "コミュニティ設定を変更した";
    case ModerationAction.CONTENT_TAKEN_DOWN:
      return "運営がコンテンツを削除した";
    case ModerationAction.EVENT_REMOVED:
      return "イベントを削除した";
    case ModerationAction.INVITE_REVOKED:
      return "招待を無効にした";
    default:
      return "管理操作";
  }
}

function emptyCommunitySummary(id = ""): CommunitySummaryItem {
  return {
    id,
    handle: "",
    name: "",
    description: "",
    iconUrl: "",
    bannerUrl: "",
    categoryKey: "other",
    categoryEmoji: "✨",
    categoryLabel: "その他",
    visibilityKey: "public",
    visibilityLabel: "公開",
    schoolName: "",
    memberCount: 0,
    maxMembers: 0,
    threadCount: 0,
    tagsCsv: "",
    memberStatus: "none",
    memberStatusLabel: "未参加",
    viewerRole: "",
    viewerRoleLabel: "",
    isMember: false,
    isStaff: false,
    hasUnread: false,
    pendingRequestCount: 0,
    reviewQueueCount: 0,
    friendsSummary: "",
    createdAtLabel: "",
    lastActivityLabel: "",
  };
}

function mapCommunitySummary(c: Community, friendsSummary = ""): CommunitySummaryItem {
  if (c.id) {
    runtimeState.communitiesById.set(c.id, c);
  }
  const cat = categoryMeta(c.category);
  const vis = visibilityMeta(c.visibility);
  const status = memberStatusMeta(c.viewer?.status ?? MembershipStatus.NONE);
  const role = roleMeta(c.viewer?.role ?? MemberRole.UNSPECIFIED);
  const tags = (c.tags ?? []).filter(Boolean);
  return {
    id: c.id ?? "",
    handle: c.handle ?? "",
    name: c.name || (c.handle ? `@${c.handle}` : "コミュニティ"),
    description: c.description ?? "",
    iconUrl: c.icon?.url ?? "",
    bannerUrl: c.banner?.url ?? "",
    categoryKey: cat.key,
    categoryEmoji: cat.emoji,
    categoryLabel: cat.label,
    visibilityKey: vis.key,
    visibilityLabel: vis.label,
    schoolName: c.schoolName ?? "",
    memberCount: safeInt(c.memberCount),
    maxMembers: safeInt(c.maxMembers),
    threadCount: safeInt(c.threadCount),
    tagsCsv: tags.map((t) => `#${t}`).join(" "),
    memberStatus: status.key,
    memberStatusLabel: status.label,
    viewerRole: role.key,
    viewerRoleLabel: role.label,
    isMember: c.viewer?.status === MembershipStatus.MEMBER,
    isStaff: hasStaffPermissions(c),
    hasUnread: Boolean(c.viewer?.hasUnread),
    pendingRequestCount: safeInt(c.viewer?.pendingRequestCount),
    reviewQueueCount: safeInt(c.viewer?.reviewQueueCount),
    friendsSummary,
    createdAtLabel: formatRelativeDate(timestampToEpochMs(c.createdAt)),
    lastActivityLabel: formatRelativeDate(timestampToEpochMs(c.lastActivityAt)),
  };
}

function mapFriendsCommunity(fc: FriendsCommunity): CommunitySummaryItem | null {
  if (!fc.community) return null;
  const count = safeInt(fc.friendCount) || (fc.friends?.length ?? 0);
  const names = (fc.friends ?? [])
    .slice(0, 2)
    .map((u) => u.displayName || (u.handle ? `@${u.handle}` : ""))
    .filter(Boolean);
  const summary =
    names.length > 0
      ? count > names.length
        ? `${names.join("・")}ほか${count - names.length}人のともだちが参加中`
        : `${names.join("・")}が参加中`
      : count > 0
        ? `ともだち ${count}人が参加中`
        : "";
  return mapCommunitySummary(fc.community, summary);
}

function mapChannelItem(ch: Channel): CommunityChannelItem {
  return {
    id: ch.id ?? "",
    name: ch.name ?? "",
    description: ch.description ?? "",
    emoji: ch.emoji ?? "",
    anonymous: Boolean(ch.anonymous),
    moderatorOnly: ch.posting === PostingPolicy.MODERATORS,
    slowModeSeconds: safeInt(ch.slowModeSeconds),
    threadCount: safeInt(ch.threadCount),
    hasUnread: Boolean(ch.hasUnread),
    canPost: Boolean(ch.canPost),
  };
}

function mapPollOptions(poll: Poll | undefined): CommunityPollOptionItem[] {
  if (!poll) return [];
  const totalVotes = (poll.options ?? []).reduce((sum, opt) => sum + safeInt(opt.voteCount), 0);
  const myIds = new Set(poll.myOptionIds ?? []);
  return (poll.options ?? []).map((opt) => {
    const votes = safeInt(opt.voteCount);
    const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
    return {
      id: opt.id ?? "",
      text: opt.text ?? "",
      voteCount: votes,
      percent: pct,
      votedByMe: myIds.has(opt.id),
    };
  });
}

function emptyThreadItem(id = ""): CommunityThreadItem {
  return {
    id,
    shortId: "",
    communityId: "",
    channelId: "",
    channelName: "",
    title: "",
    body: "",
    authorId: "",
    authorHandle: "",
    authorDisplayName: "",
    isAnonymous: false,
    pseudonymLabel: "",
    tagsCsv: "",
    pinned: false,
    locked: false,
    announcement: false,
    hidden: false,
    hiddenReasonLabel: "",
    replyCount: 0,
    likeCount: 0,
    likedByMe: false,
    myReactionEmoji: "",
    commentCount: 0,
    unread: false,
    unreadReplyCount: 0,
    isMine: false,
    canEdit: false,
    canDelete: false,
    canModerate: false,
    canReply: false,
    hasPoll: false,
    pollMultiple: false,
    pollClosed: false,
    pollVoterCount: 0,
    pollResultsVisible: false,
    pollOptions: [],
    createdAtLabel: "",
    lastActivityLabel: "",
  };
}

function mapThreadItem(t: Thread, channelMap: Map<string, Channel>): CommunityThreadItem {
  const ch = channelMap.get(t.channelId);
  const isAnonymous = Boolean(t.pseudonym);
  const authorHandle = isAnonymous ? "" : (t.author?.handle ?? "");
  const authorDisplayName = isAnonymous
    ? formatPseudonym(t.pseudonym)
    : t.author?.deleted
      ? "削除されたユーザー"
      : t.author?.displayName || (authorHandle ? `@${authorHandle}` : "メンバー");
  const key = `thread:${t.id}`;
  const serverLikes = safeInt(t.likeCount);
  const likeCount = runtimeState.likeCountOverrides.get(key) ?? serverLikes;
  const likedByMe = runtimeState.likedPostKeys.has(key);
  const myReactionEmoji = runtimeState.emojiReactions.get(key) ?? "";
  const hidden = t.state === PostState.HIDDEN;

  return {
    id: t.id ?? "",
    shortId: t.shortId || t.id || "",
    communityId: t.communityId ?? "",
    channelId: t.channelId ?? "",
    channelName: ch ? `${ch.emoji ? `${ch.emoji} ` : ""}${ch.name}` : "",
    title: t.title ?? "",
    body: t.body ?? "",
    authorId: isAnonymous ? "" : (t.author?.id ?? ""),
    authorHandle,
    authorDisplayName,
    isAnonymous,
    pseudonymLabel: isAnonymous ? formatPseudonym(t.pseudonym) : "",
    tagsCsv: (t.tags ?? [])
      .filter(Boolean)
      .map((tag) => `#${tag}`)
      .join(" "),
    pinned: Boolean(t.pinned),
    locked: Boolean(t.locked),
    announcement: Boolean(t.announcement),
    hidden,
    hiddenReasonLabel: hidden ? hiddenReasonLabel(t.hiddenReason) : "",
    replyCount: safeInt(t.replyCount),
    likeCount,
    likedByMe,
    myReactionEmoji,
    commentCount: safeInt(t.commentCount),
    unread: Boolean(t.viewer?.unread),
    unreadReplyCount: safeInt(t.viewer?.unreadReplyCount),
    isMine: Boolean(t.viewer?.mine),
    canEdit: Boolean(t.viewer?.canEdit),
    canDelete: Boolean(t.viewer?.canDelete),
    canModerate: Boolean(t.viewer?.canModerate),
    canReply: Boolean(t.viewer?.canReply),
    hasPoll: Boolean(t.poll && t.poll.options.length > 0),
    pollMultiple: Boolean(t.poll?.multipleChoice),
    pollClosed: Boolean(t.poll?.closed),
    pollVoterCount: safeInt(t.poll?.voterCount),
    pollResultsVisible: Boolean(t.poll?.resultsVisible),
    pollOptions: mapPollOptions(t.poll),
    createdAtLabel: formatRelativeDate(timestampToEpochMs(t.createdAt)),
    lastActivityLabel: formatRelativeDate(timestampToEpochMs(t.lastActivityAt)),
  };
}

function mapReplyItem(r: Reply): CommunityReplyItem {
  const isAnonymous = Boolean(r.pseudonym);
  const authorHandle = isAnonymous ? "" : (r.author?.handle ?? "");
  const authorDisplayName = isAnonymous
    ? formatPseudonym(r.pseudonym)
    : r.author?.deleted
      ? "削除されたユーザー"
      : r.author?.displayName || (authorHandle ? `@${authorHandle}` : "メンバー");
  const key = `reply:${r.id}`;
  const serverLikes = safeInt(r.likeCount);
  const likeCount = runtimeState.likeCountOverrides.get(key) ?? serverLikes;
  const likedByMe = runtimeState.likedPostKeys.has(key);
  const myReactionEmoji = runtimeState.emojiReactions.get(key) ?? "";
  const replyToAuthor = r.replyTo
    ? r.replyTo.pseudonym
      ? formatPseudonym(r.replyTo.pseudonym)
      : r.replyTo.author?.displayName ||
        (r.replyTo.author?.handle ? `@${r.replyTo.author.handle}` : "")
    : "";

  return {
    id: r.id ?? "",
    threadId: r.threadId ?? "",
    number: safeInt(r.number),
    body: r.body ?? "",
    authorId: isAnonymous ? "" : (r.author?.id ?? ""),
    authorHandle,
    authorDisplayName,
    isAnonymous,
    pseudonymLabel: isAnonymous ? formatPseudonym(r.pseudonym) : "",
    replyToExcerpt: r.replyTo?.unavailable
      ? "(削除または非表示の返信)"
      : (r.replyTo?.excerpt ?? ""),
    replyToAuthor,
    byThreadAuthor: Boolean(r.byThreadAuthor),
    likeCount,
    likedByMe,
    myReactionEmoji,
    isMine: Boolean(r.viewer?.mine),
    canDelete: Boolean(r.viewer?.canDelete),
    hidden: r.state === PostState.HIDDEN,
    createdAtLabel: formatRelativeDate(timestampToEpochMs(r.createdAt)),
  };
}

function mapEventItem(ev: CalendarEvent): CommunityEventItem {
  const startsAtMs = timestampToEpochMs(ev.startsAt);
  const endsAtMs = timestampToEpochMs(ev.endsAt);
  const rsvp = rsvpStatusMeta(ev.viewer?.status ?? AttendanceStatus.UNSPECIFIED);
  const capacity = safeInt(ev.capacity);
  const goingCount = safeInt(ev.goingCount);
  const isFull = capacity > 0 && goingCount >= capacity;
  const orgHandle = ev.organizer?.handle ?? "";
  const orgName = ev.organizer?.displayName || (orgHandle ? `@${orgHandle}` : "主催者");

  return {
    id: ev.id ?? "",
    communityId: ev.communityId ?? "",
    title: ev.title ?? "",
    description: ev.description ?? "",
    organizerName: orgName,
    organizerHandle: orgHandle,
    startsAtMs,
    startsAtLabel: formatRelativeDate(startsAtMs),
    endsAtLabel: formatRelativeDate(endsAtMs),
    online: Boolean(ev.online),
    onlineUrl: ev.onlineUrl ?? "",
    placeName: ev.place?.name ?? "",
    placeAddress: ev.place?.address ?? "",
    capacity,
    goingCount,
    waitlistCount: safeInt(ev.waitlistCount),
    interestedCount: safeInt(ev.interestedCount),
    attendedCount: safeInt(ev.attendedCount),
    cancelled: Boolean(ev.cancelled),
    cancelReason: ev.cancelReason ?? "",
    myRsvp: rsvp.key,
    myRsvpLabel: rsvp.label,
    waitlistPosition: safeInt(ev.viewer?.waitlistPosition),
    canManage: Boolean(ev.viewer?.canManage),
    isFull,
  };
}

function mapMemberItem(
  m: Member,
  myAccountId: string,
  viewerRole: MemberRole,
  canManageMembers: boolean,
  nowMs: number,
): CommunityMemberItem {
  const user = m.user;
  const handle = user?.handle ?? "";
  const deleted = Boolean(user?.deleted);
  const displayName = deleted
    ? "削除されたユーザー"
    : user?.displayName || (handle ? `@${handle}` : "メンバー");
  const role = roleMeta(m.role);
  const timeoutMs = timestampToEpochMs(m.timeoutUntil);
  const timedOut = timeoutMs > 0 && (nowMs <= 0 || timeoutMs > nowMs);
  const isSelf = Boolean(user?.id && user.id === myAccountId);
  const canManage =
    canManageMembers && !isSelf && viewerRole > m.role && m.role !== MemberRole.OWNER;

  return {
    userId: user?.id ?? "",
    handle,
    displayName,
    avatarUrl: user?.avatar?.url ?? "",
    deleted,
    roleKey: role.key,
    roleLabel: role.label,
    joinedAtLabel: formatRelativeDate(timestampToEpochMs(m.joinedAt)),
    timedOut,
    timeoutUntilLabel: timedOut ? formatRelativeDate(timeoutMs) : "",
    timeoutReason: timedOut ? (m.timeoutReason ?? "") : "",
    isSelf,
    canManage,
  };
}

function mapJoinRequestItem(req: JoinRequest): CommunityJoinRequestItem {
  const handle = req.user?.handle ?? "";
  const displayName = req.user?.displayName || (handle ? `@${handle}` : "申請ユーザー");
  const answers: CommunityJoinAnswerItem[] = (req.answers ?? []).map((a) => ({
    question: a.question ?? "",
    answer: a.answer ?? "",
  }));
  const answersSummary = answers
    .map((a) => (a.question ? `${a.question}: ${a.answer}` : a.answer))
    .filter(Boolean)
    .join(" / ");
  return {
    id: req.id ?? "",
    communityId: req.communityId ?? "",
    userId: req.user?.id ?? "",
    handle,
    displayName,
    answers,
    answersSummary,
    createdAtLabel: formatRelativeDate(timestampToEpochMs(req.createdAt)),
  };
}

function mapBanItem(ban: Ban): CommunityBanItem {
  const handle = ban.user?.handle ?? "";
  const displayName = ban.user?.displayName || (handle ? `@${handle}` : "ユーザー");
  const byHandle = ban.bannedBy?.handle ?? "";
  const bannedByName = ban.bannedBy?.displayName || (byHandle ? `@${byHandle}` : "スタッフ");
  return {
    userId: ban.user?.id ?? "",
    handle,
    displayName,
    reason: ban.reason ?? "",
    bannedByName,
    expiresAtLabel: formatRelativeDate(timestampToEpochMs(ban.expiresAt)),
    createdAtLabel: formatRelativeDate(timestampToEpochMs(ban.createdAt)),
  };
}

function mapReviewItem(item: ReviewItem): CommunityReviewItem | null {
  if (item.post.case === "thread") {
    const t = item.post.value;
    const isAnon = Boolean(t.pseudonym);
    const authorLabel = isAnon
      ? formatPseudonym(t.pseudonym)
      : t.author?.displayName || (t.author?.handle ? `@${t.author.handle}` : "メンバー");
    return {
      id: t.id ?? "",
      targetKind: "thread",
      threadId: t.id ?? "",
      threadTitle: item.threadTitle || t.title || "スレッド",
      body: t.body ?? "",
      authorLabel,
      isAnonymous: isAnon,
      reasonKey: item.reason === HiddenReason.MUTED_WORD ? "muted_word" : "reports",
      reasonLabel:
        item.reason === HiddenReason.MUTED_WORD
          ? "NGワード"
          : `通報 ${safeInt(item.reportCount)}件`,
      reportCount: safeInt(item.reportCount),
      hiddenAtLabel: formatRelativeDate(timestampToEpochMs(item.hiddenAt)),
    };
  }
  if (item.post.case === "reply") {
    const r = item.post.value;
    const isAnon = Boolean(r.pseudonym);
    const authorLabel = isAnon
      ? formatPseudonym(r.pseudonym)
      : r.author?.displayName || (r.author?.handle ? `@${r.author.handle}` : "メンバー");
    return {
      id: r.id ?? "",
      targetKind: "reply",
      threadId: r.threadId ?? "",
      threadTitle: item.threadTitle || "スレッド返信",
      body: r.body ?? "",
      authorLabel,
      isAnonymous: isAnon,
      reasonKey: item.reason === HiddenReason.MUTED_WORD ? "muted_word" : "reports",
      reasonLabel:
        item.reason === HiddenReason.MUTED_WORD
          ? "NGワード"
          : `通報 ${safeInt(item.reportCount)}件`,
      reportCount: safeInt(item.reportCount),
      hiddenAtLabel: formatRelativeDate(timestampToEpochMs(item.hiddenAt)),
    };
  }
  return null;
}

function mapModLogItem(entry: ModerationLogEntry): CommunityModLogItem {
  const actorHandle = entry.actor?.handle ?? "";
  const actorLabel = entry.actor
    ? entry.actor.displayName || (actorHandle ? `@${actorHandle}` : "スタッフ")
    : "自動処理";
  const targetHandle = entry.targetUser?.handle ?? "";
  const targetLabel = entry.targetPseudonym
    ? formatPseudonym(entry.targetPseudonym)
    : entry.targetUser
      ? entry.targetUser.displayName || (targetHandle ? `@${targetHandle}` : "")
      : "";
  return {
    id: entry.id ?? "",
    actionKey: String(entry.action),
    actionLabel: modActionLabel(entry.action),
    actorLabel: entry.siteModeration ? `${actorLabel} (運営)` : actorLabel,
    targetLabel,
    reason: entry.reason ?? "",
    siteModeration: Boolean(entry.siteModeration),
    createdAtLabel: formatRelativeDate(timestampToEpochMs(entry.createdAt)),
  };
}

function mapInviteItem(inv: Invite): CommunityInviteItem {
  const cHandle = inv.creator?.handle ?? "";
  const creatorLabel = inv.creator?.displayName || (cHandle ? `@${cHandle}` : "メンバー");
  return {
    id: inv.id ?? "",
    code: inv.code ?? "",
    url: inv.url ?? "",
    note: inv.note ?? "",
    creatorLabel,
    useCount: safeInt(inv.useCount),
    maxUses: safeInt(inv.maxUses),
    expiresAtLabel: formatRelativeDate(timestampToEpochMs(inv.expiresAt)),
  };
}

function parseTagsCsv(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(/[\s,、]+/)
        .map((s) => s.trim().replace(/^#+/, "").toLowerCase())
        .filter((s) => s.length > 0 && s.length <= 30),
    ),
  ].slice(0, 10);
}

function parseRulesText(raw: string): Array<{ title: string; body: string }> {
  const rules: Array<{ title: string; body: string }> = [];
  for (const line of raw.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean) continue;
    const sepIdx = clean.search(/[:：]/);
    if (sepIdx > 0) {
      const title = clean.slice(0, sepIdx).trim().slice(0, 100);
      const body = clean
        .slice(sepIdx + 1)
        .trim()
        .slice(0, 500);
      if (title) rules.push({ title, body });
    } else {
      rules.push({ title: clean.slice(0, 100), body: "" });
    }
    if (rules.length >= 20) break;
  }
  return rules;
}

function extractInviteCode(raw: string): string {
  const clean = raw.trim();
  if (!clean) return "";
  const match = /\/join\/([A-Za-z0-9_-]+)(?:[/?#].*)?$/.exec(clean);
  return match?.[1] ?? clean;
}

function parseDirectorySort(raw: string): DirectorySort {
  switch (raw.trim().toLowerCase()) {
    case "new":
      return DirectorySort.NEW;
    case "active":
      return DirectorySort.ACTIVE;
    default:
      return DirectorySort.MEMBERS;
  }
}

function parseThreadSort(raw: string): ThreadSort {
  switch (raw.trim().toLowerCase()) {
    case "new":
      return ThreadSort.NEW;
    case "top":
      return ThreadSort.TOP;
    default:
      return ThreadSort.HOT;
  }
}

function parseDateTimeMs(raw: string): number {
  const clean = raw.trim();
  if (!clean) return 0;
  const normalized = clean.includes(" ") && !clean.includes("T") ? clean.replace(" ", "T") : clean;
  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function catalogOptions(): CommunityCategoryOption[] {
  return CATEGORY_CATALOG.map((c) => ({ key: c.key, emoji: c.emoji, label: c.label }));
}

function emptyDiscoveryData(error = ""): CommunityDiscoveryData {
  return {
    joined: [],
    requested: [],
    directory: [],
    trending: [],
    friendsCommunities: [],
    schoolCommunities: [],
    schoolName: "",
    categories: catalogOptions(),
    popularTags: [],
    maxOwned: 0,
    ownedCount: 0,
    hasMoreDirectory: false,
    directoryNextCursor: "",
    error,
  };
}

function emptyDetailData(id = "", error = ""): CommunityDetailData {
  return {
    found: false,
    canRead: false,
    community: emptyCommunitySummary(id),
    ownerHandle: "",
    ownerDisplayName: "",
    rules: [],
    joinQuestions: [],
    joinQuestionsCount: 0,
    channels: [],
    pinnedThreads: [],
    threads: [],
    announcements: [],
    selectedThreadFound: false,
    selectedThread: emptyThreadItem(),
    replies: [],
    events: [],
    members: [],
    canPost: false,
    canCreateEvent: false,
    canModerate: false,
    canManageMembers: false,
    canInvite: false,
    membersCanInvite: false,
    membersCanCreateEvents: false,
    isTimedOut: false,
    timeoutUntilLabel: "",
    banReason: "",
    banExpiresLabel: "",
    notificationLevelKey: "all",
    showOnProfile: false,
    error,
  };
}

function emptyModData(id = "", error = ""): CommunityModData {
  return {
    found: false,
    community: emptyCommunitySummary(id),
    isStaff: false,
    canManageMembers: false,
    canModerateContent: false,
    canManageSafety: false,
    canManageCommunity: false,
    canManageChannels: false,
    canViewLog: false,
    canManageRoles: false,
    canCreateInvite: false,
    viewerRoleRank: 0,
    joinRequests: [],
    members: [],
    bans: [],
    reviewQueue: [],
    modLog: [],
    invites: [],
    channels: [],
    rules: [],
    rulesText: "",
    mutedWordsCsv: "",
    autoHideReports: 0,
    effectiveAutoHideReports: 0,
    error,
  };
}

/** Loads joined communities, directory search, category filter, trending, friends, and school communities. */
export async function communityLoadDiscovery(
  args: [number, string?, string?, string?, string?, boolean?] | [],
  store: Store,
): Promise<CommunityDiscoveryData> {
  const [
    authGen = 0,
    _tab = "joined",
    rawQuery = "",
    rawCategory = "",
    rawSort = "members",
    isMinor = false,
  ] = args ?? [];

  if (authGen <= 0) return emptyDiscoveryData();
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyDiscoveryData("ログインが必要です。");
  syncRuntimeAccount(store);

  const query = rawQuery.trim();
  const rawCatClean = rawCategory.trim();
  const category =
    rawCatClean && rawCatClean !== "all"
      ? parseCategory(rawCatClean)
      : CommunityCategory.UNSPECIFIED;
  const sort = parseDirectorySort(rawSort);

  try {
    const [myRes, dirRes, trendRes, friendsRes, schoolRes, tagsRes] = await Promise.allSettled([
      callAuthedUnary(store, CommunityService.method.listMyCommunities, {
        page: { limit: 50, cursor: "" },
      }),
      callAuthedUnary(store, CommunityDiscoveryService.method.listDirectory, {
        category,
        tag: "",
        language: "",
        query,
        sort,
        page: { limit: 40, cursor: "" },
      }),
      callAuthedUnary(store, CommunityDiscoveryService.method.listTrending, {
        category,
        limit: 12,
      }),
      callAuthedUnary(store, CommunityDiscoveryService.method.listFriendsCommunities, {
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, CommunityDiscoveryService.method.listSchoolCommunities, {
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, CommunityDiscoveryService.method.listPopularTags, {
        category,
        limit: 12,
      }),
    ]);

    const myVal = unwrapSettled(myRes);
    const dirVal = unwrapSettled(dirRes);
    const trendVal = unwrapSettled(trendRes);
    const friendsVal = unwrapSettled(friendsRes);
    const schoolVal = unwrapSettled(schoolRes);
    const tagsVal = unwrapSettled(tagsRes);

    const filterVisible = (list: Community[] | undefined): CommunitySummaryItem[] =>
      (list ?? [])
        .filter((c) => !(isMinor && isCommunityAdultFlagged(c)))
        .map((c) => mapCommunitySummary(c));

    const joined = filterVisible(myVal?.communities);
    const requested = filterVisible(myVal?.requested);
    const directory = filterVisible(dirVal?.communities);
    const trending = filterVisible(trendVal?.communities);
    const friendsCommunities = (friendsVal?.communities ?? [])
      .filter((fc) => !(isMinor && fc.community && isCommunityAdultFlagged(fc.community)))
      .map(mapFriendsCommunity)
      .filter((item): item is CommunitySummaryItem => item !== null);
    const schoolCommunities = filterVisible(schoolVal?.communities);
    const popularTags: CommunityTagItem[] = (tagsVal?.tags ?? [])
      .filter((t: TagCount) => Boolean(t.tag))
      .map((t: TagCount) => ({
        tag: t.tag,
        communityCount: safeInt(t.communityCount),
      }));

    let error = "";
    if (!myVal && !dirVal && !trendVal) {
      if (myRes.status === "rejected") error = communityReadError(myRes.reason);
      else if (dirRes.status === "rejected") error = communityReadError(dirRes.reason);
    }

    return {
      joined,
      requested,
      directory,
      trending,
      friendsCommunities,
      schoolCommunities,
      schoolName: schoolVal?.schoolName ?? "",
      categories: catalogOptions(),
      popularTags,
      maxOwned: safeInt(myVal?.maxOwned),
      ownedCount: safeInt(myVal?.ownedCount),
      hasMoreDirectory: Boolean(dirVal?.page?.hasMore),
      directoryNextCursor: dirVal?.page?.nextCursor ?? "",
      error,
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDiscoveryData(communityReadError(error));
  }
}

/** Previews a community invite code or URL before joining. */
export async function communityPreviewInvite(
  args: [string] | [],
  store: Store,
): Promise<CommunityInvitePreviewResult> {
  const [rawInput = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      found: false,
      community: emptyCommunitySummary(),
      inviterDisplayName: "",
      inviterHandle: "",
      error: "ログインが必要です。",
    };
  }

  const inviteCode = extractInviteCode(rawInput);
  if (!inviteCode) {
    return {
      ok: false,
      found: false,
      community: emptyCommunitySummary(),
      inviterDisplayName: "",
      inviterHandle: "",
      error: "招待コードまたはリンクを入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, CommunityService.method.previewInvite, {
      inviteCode,
    });
    if (!res.community) {
      return {
        ok: false,
        found: false,
        community: emptyCommunitySummary(),
        inviterDisplayName: "",
        inviterHandle: "",
        error: "招待が見つかりませんでした。",
      };
    }
    const inviterHandle = res.inviter?.handle ?? "";
    const inviterDisplayName =
      res.inviter?.displayName || (inviterHandle ? `@${inviterHandle}` : "");
    return {
      ok: true,
      found: true,
      community: mapCommunitySummary(res.community),
      inviterDisplayName,
      inviterHandle,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      found: false,
      community: emptyCommunitySummary(),
      inviterDisplayName: "",
      inviterHandle: "",
      error: communityActionError(error),
    };
  }
}

/** Validates handle availability via CommunityService.CheckHandle. */
export async function communityCheckHandle(
  args: [string] | [],
  store: Store,
): Promise<CommunityHandleCheckResult> {
  const [rawHandle = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      available: false,
      normalized: "",
      reason: "UNAUTHENTICATED",
      message: "",
      error: "ログインが必要です。",
    };
  }

  const clean = rawHandle.trim().toLowerCase();
  if (!clean) {
    return {
      ok: false,
      available: false,
      normalized: "",
      reason: "HANDLE_INVALID",
      message: "",
      error: "ハンドルを入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, CommunityService.method.checkHandle, {
      handle: clean,
    });
    const available = Boolean(res.available);
    const reason = res.reason ?? "";
    const errMsg = available
      ? ""
      : (COMMUNITY_ERROR_MESSAGES_JA[reason] ?? "このハンドルは利用できません。");
    return {
      ok: available,
      available,
      normalized: res.normalized || clean,
      reason,
      message: available ? `「${res.normalized || clean}」は利用できます！` : "",
      error: errMsg,
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      available: false,
      normalized: clean,
      reason: "",
      message: "",
      error: communityActionError(error),
    };
  }
}

/** Creates a community via CommunityService.CreateCommunity with minor visibility/adult guards. */
export async function communityCreate(
  args:
    | [
        string,
        string,
        string?,
        string?,
        string?,
        string?,
        string?,
        string?,
        string?,
        boolean?,
        boolean?,
        boolean?,
        boolean?,
      ]
    | [],
  store: Store,
): Promise<CommunityCreateResult> {
  const [
    rawName = "",
    rawHandle = "",
    rawDescription = "",
    rawCategory = "club",
    rawVisibility = "public",
    rawTagsCsv = "",
    rawSchoolName = "",
    rawRulesText = "",
    rawJoinQuestionsText = "",
    membersCanInvite = true,
    membersCanCreateEvents = false,
    isMinor = false,
    ageRestricted = false,
  ] = args ?? [];

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      communityId: "",
      handle: "",
      name: "",
      visibilityKey: "",
      minorGuarded: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  syncRuntimeAccount(store);

  const name = rawName.trim();
  if (!name || name.length > 50) {
    return {
      ok: false,
      communityId: "",
      handle: "",
      name: "",
      visibilityKey: "",
      minorGuarded: false,
      message: "",
      error: "名前は1〜50文字で入力してください。",
    };
  }

  const handle = rawHandle
    .trim()
    .toLowerCase()
    .replace(/^[@+]+/, "");
  if (!/^[a-z0-9_-]{3,24}$/.test(handle)) {
    return {
      ok: false,
      communityId: "",
      handle,
      name,
      visibilityKey: "",
      minorGuarded: false,
      message: "",
      error: "ハンドルは3〜24文字の英小文字・数字・_・- で入力してください。",
    };
  }

  const description = rawDescription.trim();
  const category = parseCategory(rawCategory);
  if (category === CommunityCategory.UNSPECIFIED) {
    return {
      ok: false,
      communityId: "",
      handle,
      name,
      visibilityKey: "",
      minorGuarded: false,
      message: "",
      error: "カテゴリを選択してください。",
    };
  }

  const tags = parseTagsCsv(rawTagsCsv);
  if (
    isMinor &&
    isAdultRestrictedInput(rawVisibility, tags, name, description, Boolean(ageRestricted))
  ) {
    return {
      ok: false,
      communityId: "",
      handle,
      name,
      visibilityKey: "",
      minorGuarded: true,
      message: "",
      error: "未成年保護モードでは成人向け・年齢制限コミュニティを作成できません。",
    };
  }

  let visibility = parseVisibility(rawVisibility);
  let minorGuarded = false;
  if (isMinor && visibility === CommunityVisibility.HIDDEN) {
    // Minors cannot create secret unlisted communities; clamp safely to RESTRICTED (approval-based).
    visibility = CommunityVisibility.RESTRICTED;
    minorGuarded = true;
  }

  const schoolName =
    category === CommunityCategory.SCHOOL || category === CommunityCategory.CLUB
      ? rawSchoolName.trim()
      : "";
  const rules = parseRulesText(rawRulesText);
  const joinQuestions = rawJoinQuestionsText
    .split(/\r?\n/)
    .map((q) => q.trim())
    .filter((q) => q.length > 0)
    .slice(0, 5);

  try {
    const res = await callAuthedUnary(store, CommunityService.method.createCommunity, {
      name,
      handle,
      description,
      category,
      visibility,
      language: "ja",
      tags,
      rules,
      joinQuestions,
      iconAssetId: "",
      bannerAssetId: "",
      schoolName,
      settings: {
        membersCanInvite: Boolean(membersCanInvite),
        membersCanCreateEvents: Boolean(membersCanCreateEvents),
      },
    });

    const created = res.community;
    if (created?.id) {
      runtimeState.communitiesById.set(created.id, created);
    }
    const visKey = visibilityMeta(created?.visibility ?? visibility).key;

    return {
      ok: true,
      communityId: created?.id ?? "",
      handle: created?.handle || handle,
      name: created?.name || name,
      visibilityKey: visKey,
      minorGuarded,
      message: minorGuarded
        ? `コミュニティ「${created?.name || name}」を承認制で作成しました（未成年保護）。`
        : `コミュニティ「${created?.name || name}」を作成しました！`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      communityId: "",
      handle,
      name,
      visibilityKey: "",
      minorGuarded,
      message: "",
      error: communityActionError(error),
    };
  }
}

/** Loads community detail: info, membership, channels, threads/replies, events, and members. */
export async function communityLoadDetail(
  args:
    | [number, string, string?, string?, string?, boolean?, string?, string?, boolean?, number?]
    | [],
  store: Store,
): Promise<CommunityDetailData> {
  const [
    authGen = 0,
    rawItemId = "",
    rawChannelId = "",
    rawSort = "hot",
    rawSelectedThreadId = "",
    pastEvents = false,
    rawMemberQuery = "",
    rawMemberRole = "",
    isMinor = false,
    nowMs = 0,
  ] = args ?? [];

  const itemId = rawItemId.trim();
  if (authGen <= 0 || !itemId) return emptyDetailData(itemId);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyDetailData(itemId, "ログインが必要です。");
  syncRuntimeAccount(store);

  try {
    const communityRes = await callAuthedUnary(store, CommunityService.method.getCommunity, {
      communityId: itemId,
    });
    const c = communityRes.community;
    if (!c) {
      return emptyDetailData(itemId, "コミュニティが見つかりませんでした。");
    }

    const communityId = c.id || itemId;
    const summary = mapCommunitySummary(c);
    const isMember = c.viewer?.status === MembershipStatus.MEMBER;
    const canRead = c.visibility === CommunityVisibility.PUBLIC || isMember;
    const canManageMembers = hasViewerPermission(c, Permission.MANAGE_MEMBERS);
    const canModerate = hasViewerPermission(c, Permission.MODERATE_CONTENT);
    const canPost = isMember && hasViewerPermission(c, Permission.POST);
    const canCreateEvent = isMember && hasViewerPermission(c, Permission.CREATE_EVENT);
    const canInvite = isMember && hasViewerPermission(c, Permission.CREATE_INVITE);

    const timeoutMs = timestampToEpochMs(c.viewer?.timeoutUntil);
    const isTimedOut = timeoutMs > 0 && (nowMs <= 0 || timeoutMs > nowMs);
    const ownerHandle = c.owner?.handle ?? "";
    const ownerDisplayName = c.owner?.displayName || (ownerHandle ? `@${ownerHandle}` : "");

    const baseResult: CommunityDetailData = {
      ...emptyDetailData(communityId),
      found: true,
      canRead,
      community: summary,
      ownerHandle,
      ownerDisplayName,
      rules: (c.rules ?? []).map((r: Rule) => ({
        title: r.title ?? "",
        body: r.body ?? "",
      })),
      joinQuestions: [...(c.joinQuestions ?? [])],
      joinQuestionsCount: (c.joinQuestions ?? []).length,
      canPost,
      canCreateEvent,
      canModerate,
      canManageMembers,
      canInvite,
      membersCanInvite: Boolean(c.settings?.membersCanInvite),
      membersCanCreateEvents: Boolean(c.settings?.membersCanCreateEvents),
      isTimedOut,
      timeoutUntilLabel: isTimedOut ? formatRelativeDate(timeoutMs) : "",
      banReason: c.viewer?.banReason ?? "",
      banExpiresLabel: formatRelativeDate(timestampToEpochMs(c.viewer?.banExpiresAt)),
      notificationLevelKey: notificationLevelToKey(
        c.viewer?.notificationLevel ?? NotificationLevel.ALL,
      ),
      showOnProfile: Boolean(c.viewer?.showOnProfile),
    };

    if (!canRead) {
      return baseResult;
    }

    const channelId = rawChannelId.trim();
    const sort = parseThreadSort(rawSort);
    const selectedThreadId = rawSelectedThreadId.trim();
    const memberQuery = rawMemberQuery.trim();
    const memberRole = parseMemberRole(rawMemberRole);

    const [
      channelsRes,
      threadsRes,
      announcementsRes,
      eventsRes,
      membersRes,
      threadRes,
      repliesRes,
    ] = await Promise.allSettled([
      callAuthedUnary(store, CommunityBoardService.method.listChannels, { communityId }),
      callAuthedUnary(store, CommunityBoardService.method.listThreads, {
        communityId,
        channelId,
        sort,
        window: TopWindow.ALL,
        tag: "",
        page: { limit: 30, cursor: "" },
      }),
      callAuthedUnary(store, CommunityBoardService.method.listAnnouncements, {
        communityId,
        page: { limit: 10, cursor: "" },
      }),
      callAuthedUnary(store, CommunityEventService.method.listEvents, {
        communityId,
        past: Boolean(pastEvents),
        page: { limit: 30, cursor: "" },
      }),
      isMember
        ? callAuthedUnary(store, CommunityService.method.listMembers, {
            communityId,
            query: memberQuery,
            role: memberRole,
            page: { limit: 50, cursor: "" },
          })
        : Promise.resolve(null),
      selectedThreadId
        ? callAuthedUnary(store, CommunityBoardService.method.getThread, {
            threadId: selectedThreadId,
          })
        : Promise.resolve(null),
      selectedThreadId
        ? callAuthedUnary(store, CommunityBoardService.method.listReplies, {
            threadId: selectedThreadId,
            newestFirst: false,
            page: { limit: 50, cursor: "" },
          })
        : Promise.resolve(null),
    ]);

    const channelsVal = unwrapSettled(channelsRes);
    const threadsVal = unwrapSettled(threadsRes);
    const announcementsVal = unwrapSettled(announcementsRes);
    const eventsVal = unwrapSettled(eventsRes);
    const membersVal = unwrapSettled(membersRes);
    const threadVal = unwrapSettled(threadRes);
    const repliesVal = unwrapSettled(repliesRes);

    const rawChannels = channelsVal?.channels ?? [];
    const channelMap = new Map<string, Channel>();
    for (const ch of rawChannels) {
      if (ch.id) channelMap.set(ch.id, ch);
    }

    const filterThreads = (list: Thread[] | undefined): CommunityThreadItem[] =>
      (list ?? [])
        .filter((t) => t.id && !runtimeState.deletedThreadIds.has(t.id))
        .filter((t) => !(isMinor && t.author?.bot && !t.viewer?.mine))
        .map((t) => mapThreadItem(t, channelMap));

    const pinnedThreads = filterThreads(threadsVal?.pinned);
    const pinnedIds = new Set(pinnedThreads.map((t) => t.id));
    const threads = filterThreads(threadsVal?.threads).filter((t) => !pinnedIds.has(t.id));
    const announcements = filterThreads(announcementsVal?.threads);

    const selectedThreadObj =
      threadVal?.thread && !runtimeState.deletedThreadIds.has(threadVal.thread.id)
        ? mapThreadItem(threadVal.thread, channelMap)
        : emptyThreadItem();
    const selectedThreadFound = Boolean(selectedThreadObj.id);
    const replies = (repliesVal?.replies ?? [])
      .filter((r) => r.id && !runtimeState.deletedReplyIds.has(r.id))
      .map(mapReplyItem);

    const events = (eventsVal?.events ?? []).map(mapEventItem);
    const viewerRole = c.viewer?.role ?? MemberRole.UNSPECIFIED;
    const members = (membersVal?.members ?? []).map((m) =>
      mapMemberItem(m, ctx.accountId, viewerRole, canManageMembers, nowMs),
    );

    return {
      ...baseResult,
      channels: rawChannels.map(mapChannelItem),
      pinnedThreads,
      threads,
      announcements,
      selectedThreadFound,
      selectedThread: selectedThreadObj,
      replies,
      events,
      members,
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDetailData(itemId, communityReadError(error));
  }
}

/** Joins a community directly, by invite code, or with answers to join questions. */
export async function communityJoin(
  args: [string, string?, string?] | [],
  store: Store,
): Promise<CommunityJoinReply> {
  const [rawCommunityId = "", rawInviteCode = "", rawAnswersText = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, status: "", statusLabel: "", message: "", error: "ログインが必要です。" };
  }
  syncRuntimeAccount(store);

  const communityId = rawCommunityId.trim();
  const inviteCode = extractInviteCode(rawInviteCode);
  if (!communityId && !inviteCode) {
    return {
      ok: false,
      status: "",
      statusLabel: "",
      message: "",
      error: "コミュニティまたは招待コードを指定してください。",
    };
  }

  const answers = rawAnswersText.trim()
    ? rawAnswersText.split(/\r?\n/).map((line) => line.trim())
    : [];

  try {
    const res = await callAuthedUnary(store, CommunityService.method.joinCommunity, {
      communityId,
      inviteCode,
      answers,
    });
    if (res.community?.id) {
      runtimeState.communitiesById.set(res.community.id, res.community);
    }
    const meta = memberStatusMeta(res.status);
    const isRequested = res.status === MembershipStatus.REQUESTED;
    return {
      ok: true,
      status: meta.key,
      statusLabel: meta.label,
      message: isRequested
        ? "参加リクエストを送信しました。スタッフの承認をお待ちください。"
        : "コミュニティに参加しました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      status: "",
      statusLabel: "",
      message: "",
      error: communityActionError(error),
    };
  }
}

/** Leaves a community via CommunityService.LeaveCommunity. */
export async function communityLeave(
  args: [string] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, message: "", error: "ログインが必要です。" };
  }
  const communityId = rawCommunityId.trim();
  if (!communityId) {
    return { ok: false, message: "", error: "コミュニティIDが指定されていません。" };
  }

  try {
    await callAuthedUnary(store, CommunityService.method.leaveCommunity, { communityId });
    return { ok: true, message: "コミュニティから退出しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Withdraws a pending join request via CommunityService.CancelJoinRequest. */
export async function communityCancelJoinRequest(
  args: [string] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, message: "", error: "ログインが必要です。" };
  }
  const communityId = rawCommunityId.trim();
  if (!communityId) {
    return { ok: false, message: "", error: "コミュニティIDが指定されていません。" };
  }

  try {
    await callAuthedUnary(store, CommunityService.method.cancelJoinRequest, { communityId });
    return { ok: true, message: "参加リクエストを取り消しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Updates caller's own notification level / profile visibility inside a community. */
export async function communityUpdateMembership(
  args: [string, string?, boolean?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = "", rawLevel = "", rawShowOnProfile] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, message: "", error: "ログインが必要です。" };
  }
  const communityId = rawCommunityId.trim();
  if (!communityId) {
    return { ok: false, message: "", error: "コミュニティIDが指定されていません。" };
  }

  try {
    await callAuthedUnary(store, CommunityService.method.updateMembership, {
      communityId,
      notificationLevel: rawLevel ? parseNotificationLevel(rawLevel) : undefined,
      showOnProfile: typeof rawShowOnProfile === "boolean" ? rawShowOnProfile : undefined,
    });
    return { ok: true, message: "参加設定を更新しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Creates a board thread (resolving default channel if omitted) with optional poll. */
export async function communityCreateThread(
  args: [string, string, string, string, string?, string?, boolean?] | [],
  store: Store,
): Promise<CommunityThreadReply> {
  const [
    rawCommunityId = "",
    rawChannelId = "",
    rawTitle = "",
    rawBody = "",
    rawTagsCsv = "",
    rawPollOptionsText = "",
    pollMultiple = false,
  ] = args ?? [];

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, threadId: "", shortId: "", message: "", error: "ログインが必要です。" };
  }
  syncRuntimeAccount(store);

  const communityId = rawCommunityId.trim();
  let channelId = rawChannelId.trim();
  const title = rawTitle.trim();
  const body = rawBody.trim();
  const pollOptions = rawPollOptionsText
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  if (!title || title.length > 100) {
    return {
      ok: false,
      threadId: "",
      shortId: "",
      message: "",
      error: "タイトルは1〜100文字で入力してください。",
    };
  }
  if (!body && pollOptions.length < 2) {
    return {
      ok: false,
      threadId: "",
      shortId: "",
      message: "",
      error: "本文またはアンケート選択肢（2件以上）を入力してください。",
    };
  }
  if (pollOptions.length === 1 || pollOptions.length > 6) {
    return {
      ok: false,
      threadId: "",
      shortId: "",
      message: "",
      error: "アンケートを使う場合は選択肢を2〜6個入力してください。",
    };
  }

  try {
    if (!channelId && communityId) {
      const chRes = await callAuthedUnary(store, CommunityBoardService.method.listChannels, {
        communityId,
      });
      const postable = (chRes.channels ?? []).find((c) => c.canPost) ?? chRes.channels?.[0];
      channelId = postable?.id ?? "";
    }
    if (!channelId) {
      return {
        ok: false,
        threadId: "",
        shortId: "",
        message: "",
        error: "投稿先のチャンネルが見つかりませんでした。",
      };
    }

    const res = await callAuthedUnary(store, CommunityBoardService.method.createThread, {
      channelId,
      title,
      body,
      assetIds: [],
      stampId: "",
      poll:
        pollOptions.length >= 2
          ? {
              options: pollOptions,
              multipleChoice: Boolean(pollMultiple),
            }
          : undefined,
      tags: parseTagsCsv(rawTagsCsv).slice(0, 5),
    });

    const thread = res.thread;
    return {
      ok: true,
      threadId: thread?.id ?? "",
      shortId: thread?.shortId || thread?.id || "",
      message: "スレッドを投稿しました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      threadId: "",
      shortId: "",
      message: "",
      error: communityActionError(error),
    };
  }
}

/** Posts a reply to a community board thread. */
export async function communityCreateReply(
  args: [string, string, string?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawThreadId = "", rawBody = "", rawReplyToId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, message: "", error: "ログインが必要です。" };
  }
  const threadId = rawThreadId.trim();
  const body = rawBody.trim();
  if (!threadId) {
    return { ok: false, message: "", error: "スレッドIDが指定されていません。" };
  }
  if (!body) {
    return { ok: false, message: "", error: "返信の本文を入力してください。" };
  }

  try {
    await callAuthedUnary(store, CommunityBoardService.method.createReply, {
      threadId,
      body,
      assetIds: [],
      stampId: "",
      replyToId: rawReplyToId.trim(),
    });
    return { ok: true, message: "返信を投稿しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Deletes a thread (with optional reason for staff moderation). */
export async function communityDeleteThread(
  args: [string, string?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawThreadId = "", rawReason = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const threadId = rawThreadId.trim();
  if (!threadId) return { ok: false, message: "", error: "スレッドIDが指定されていません。" };

  try {
    await callAuthedUnary(store, CommunityBoardService.method.deleteThread, {
      threadId,
      reason: rawReason.trim(),
    });
    runtimeState.deletedThreadIds.add(threadId);
    return { ok: true, message: "スレッドを削除しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Deletes a board reply. */
export async function communityDeleteReply(
  args: [string, string?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawReplyId = "", rawReason = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const replyId = rawReplyId.trim();
  if (!replyId) return { ok: false, message: "", error: "返信IDが指定されていません。" };

  try {
    await callAuthedUnary(store, CommunityBoardService.method.deleteReply, {
      replyId,
      reason: rawReason.trim(),
    });
    runtimeState.deletedReplyIds.add(replyId);
    return { ok: true, message: "返信を削除しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Reacts (like or emoji) to a community thread, reply, or event via ReactionService. */
export async function communityReactPost(
  args: [string, string, string?, string?, boolean?] | [],
  store: Store,
): Promise<CommunityReactReply> {
  const [
    rawKind = "thread",
    rawId = "",
    rawReactionKind = "like",
    rawEmoji = "",
    currentlyActive = false,
  ] = args ?? [];

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      liked: false,
      emoji: "",
      likeCount: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  syncRuntimeAccount(store);

  const id = rawId.trim();
  if (!id) {
    return {
      ok: false,
      liked: false,
      emoji: "",
      likeCount: 0,
      message: "",
      error: "対象IDが指定されていません。",
    };
  }

  const kindNorm = rawKind.trim().toLowerCase();
  const subjectType =
    kindNorm === "reply"
      ? SubjectType.COMMUNITY_REPLY
      : kindNorm === "event"
        ? SubjectType.COMMUNITY_EVENT
        : SubjectType.COMMUNITY_THREAD;
  const cacheKey = `${kindNorm === "reply" ? "reply" : kindNorm === "event" ? "event" : "thread"}:${id}`;
  const isEmoji = rawReactionKind.trim().toLowerCase() === "emoji" && rawEmoji.trim() !== "";
  const reactionPayload = isEmoji
    ? { kind: ReactionKind.EMOJI, emoji: rawEmoji.trim() }
    : { kind: ReactionKind.LIKE, emoji: "" };

  try {
    if (currentlyActive) {
      const res = await callAuthedUnary(store, ReactionService.method.removeReaction, {
        subject: { type: subjectType, id },
        reaction: reactionPayload,
      });
      const likeCount = safeInt(res.reactions?.likeCount);
      runtimeState.likeCountOverrides.set(cacheKey, likeCount);
      if (isEmoji) {
        runtimeState.emojiReactions.delete(cacheKey);
      } else {
        runtimeState.likedPostKeys.delete(cacheKey);
      }
      return {
        ok: true,
        liked: runtimeState.likedPostKeys.has(cacheKey),
        emoji: runtimeState.emojiReactions.get(cacheKey) ?? "",
        likeCount,
        message: "リアクションを取り消しました。",
        error: "",
      };
    }

    const res = await callAuthedUnary(store, ReactionService.method.setReaction, {
      subject: { type: subjectType, id },
      reaction: reactionPayload,
    });
    const likeCount = safeInt(res.reactions?.likeCount);
    runtimeState.likeCountOverrides.set(cacheKey, likeCount);
    if (isEmoji) {
      runtimeState.emojiReactions.set(cacheKey, rawEmoji.trim());
    } else {
      runtimeState.likedPostKeys.add(cacheKey);
    }
    return {
      ok: true,
      liked: runtimeState.likedPostKeys.has(cacheKey),
      emoji: runtimeState.emojiReactions.get(cacheKey) ?? "",
      likeCount,
      message: isEmoji ? `${rawEmoji.trim()} でリアクションしました！` : "いいねしました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      liked: Boolean(currentlyActive),
      emoji: "",
      likeCount: 0,
      message: "",
      error: communityActionError(error),
    };
  }
}

/** Pins or unpins a thread via CommunityBoardService.PinThread. */
export async function communityPinThread(
  args: [string, boolean] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawThreadId = "", pinned = true] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const threadId = rawThreadId.trim();
  if (!threadId) return { ok: false, message: "", error: "スレッドIDが指定されていません。" };

  try {
    await callAuthedUnary(store, CommunityBoardService.method.pinThread, {
      threadId,
      pinned: Boolean(pinned),
    });
    return {
      ok: true,
      message: pinned ? "スレッドをピン留めしました。" : "ピン留めを解除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Locks or unlocks a thread via CommunityBoardService.LockThread. */
export async function communityLockThread(
  args: [string, boolean] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawThreadId = "", locked = true] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const threadId = rawThreadId.trim();
  if (!threadId) return { ok: false, message: "", error: "スレッドIDが指定されていません。" };

  try {
    await callAuthedUnary(store, CommunityBoardService.method.lockThread, {
      threadId,
      locked: Boolean(locked),
    });
    return {
      ok: true,
      message: locked ? "スレッドをロックしました。" : "ロックを解除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Marks or unmarks a thread as a community announcement. */
export async function communitySetAnnouncement(
  args: [string, boolean] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawThreadId = "", announcement = true] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const threadId = rawThreadId.trim();
  if (!threadId) return { ok: false, message: "", error: "スレッドIDが指定されていません。" };

  try {
    await callAuthedUnary(store, CommunityBoardService.method.setAnnouncement, {
      threadId,
      announcement: Boolean(announcement),
    });
    return {
      ok: true,
      message: announcement ? "お知らせに設定しました。" : "お知らせを解除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Casts or updates a poll vote on a thread. */
export async function communityVotePoll(
  args: [string, string] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawThreadId = "", rawOptionIdsCsv = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const threadId = rawThreadId.trim();
  if (!threadId) return { ok: false, message: "", error: "スレッドIDが指定されていません。" };
  const optionIds = rawOptionIdsCsv
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  try {
    await callAuthedUnary(store, CommunityBoardService.method.votePoll, {
      threadId,
      optionIds,
    });
    return {
      ok: true,
      message: optionIds.length > 0 ? "アンケートに投票しました。" : "投票を取り消しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Marks a thread, channel, or community as read. */
export async function communityMarkRead(
  args: [string, string] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawTargetKind = "community", rawTargetId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const targetId = rawTargetId.trim();
  if (!targetId) return { ok: false, message: "", error: "対象IDが指定されていません。" };

  const target =
    rawTargetKind === "thread"
      ? ({ case: "threadId", value: targetId } as const)
      : rawTargetKind === "channel"
        ? ({ case: "channelId", value: targetId } as const)
        : ({ case: "communityId", value: targetId } as const);

  try {
    await callAuthedUnary(store, CommunityBoardService.method.markRead, { target });
    return { ok: true, message: "既読にしました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Creates a community event via CommunityEventService.CreateEvent. */
export async function communityCreateEvent(
  args:
    | [
        string,
        string,
        string?,
        string?,
        string?,
        boolean?,
        string?,
        string?,
        string?,
        number?,
        number?,
      ]
    | [],
  store: Store,
): Promise<CommunityEventReply> {
  const [
    rawCommunityId = "",
    rawTitle = "",
    rawDescription = "",
    rawStartsAt = "",
    rawEndsAt = "",
    online = false,
    rawPlaceName = "",
    rawAddress = "",
    rawOnlineUrl = "",
    rawCapacity = 0,
    nowMs = 0,
  ] = args ?? [];

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: "ログインが必要です。",
    };
  }

  const communityId = rawCommunityId.trim();
  const title = rawTitle.trim();
  if (!communityId) {
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: "コミュニティIDが指定されていません。",
    };
  }
  if (!title || title.length > 100) {
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: "イベント名は1〜100文字で入力してください。",
    };
  }

  const placeName = rawPlaceName.trim();
  const onlineUrl = rawOnlineUrl.trim();
  if (!online && !placeName) {
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: "開催場所の名前を入力してください（オンライン開催の場合はスイッチをオン）。",
    };
  }
  if (online && onlineUrl && !/^https:\/\//i.test(onlineUrl)) {
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: "オンラインURLは https:// から始まる形式で入力してください。",
    };
  }

  let startMs = parseDateTimeMs(rawStartsAt);
  if (startMs <= 0 && nowMs > 0) {
    startMs = nowMs + 3_600_000;
  }
  if (startMs <= 0) {
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: "開始日時を YYYY-MM-DD HH:MM 形式で入力してください。",
    };
  }

  let endMs = parseDateTimeMs(rawEndsAt);
  if (endMs <= startMs) {
    endMs = startMs + 7_200_000;
  }

  const capacity =
    typeof rawCapacity === "number" && Number.isFinite(rawCapacity) && rawCapacity > 0
      ? Math.min(100_000, Math.round(rawCapacity))
      : 0;

  try {
    const res = await callAuthedUnary(store, CommunityEventService.method.createEvent, {
      communityId,
      title,
      description: rawDescription.trim(),
      startsAt: epochMsToTimestamp(startMs),
      endsAt: epochMsToTimestamp(endMs),
      place: online
        ? undefined
        : {
            name: placeName,
            address: rawAddress.trim(),
          },
      online: Boolean(online),
      onlineUrl: online ? onlineUrl : "",
      coverAssetId: "",
      capacity,
    });

    const ev = res.event;
    const rsvp = rsvpStatusMeta(ev?.viewer?.status ?? AttendanceStatus.GOING);
    return {
      ok: true,
      eventId: ev?.id ?? "",
      rsvpStatus: rsvp.key,
      rsvpLabel: rsvp.label,
      message: `イベント「${ev?.title || title}」を作成しました！`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: communityActionError(error),
    };
  }
}

/** Submits RSVP answer (`going`, `interested`, `not_going`) for a community event. */
export async function communityRsvpEvent(
  args: [string, string] | [],
  store: Store,
): Promise<CommunityEventReply> {
  const [rawEventId = "", rawAnswer = "going"] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: "ログインが必要です。",
    };
  }

  const eventId = rawEventId.trim();
  if (!eventId) {
    return {
      ok: false,
      eventId: "",
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: "イベントIDが指定されていません。",
    };
  }

  let answer = RsvpAnswer.GOING;
  switch (rawAnswer.trim().toLowerCase()) {
    case "interested":
      answer = RsvpAnswer.INTERESTED;
      break;
    case "not_going":
    case "notgoing":
      answer = RsvpAnswer.NOT_GOING;
      break;
    default:
      answer = RsvpAnswer.GOING;
      break;
  }

  try {
    const res = await callAuthedUnary(store, CommunityEventService.method.rsvp, {
      eventId,
      answer,
    });
    const meta = rsvpStatusMeta(res.event?.viewer?.status ?? AttendanceStatus.UNSPECIFIED);
    const label = meta.label || (answer === RsvpAnswer.NOT_GOING ? "不参加" : "回答済み");
    return {
      ok: true,
      eventId: res.event?.id || eventId,
      rsvpStatus: meta.key || rawAnswer.trim().toLowerCase(),
      rsvpLabel: label,
      message:
        meta.key === "waitlisted"
          ? "定員に達しているためキャンセル待ちに登録しました。"
          : `出欠を「${label}」に更新しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      eventId,
      rsvpStatus: "",
      rsvpLabel: "",
      message: "",
      error: communityActionError(error),
    };
  }
}

/** Cancels a community event via CommunityEventService.CancelEvent. */
export async function communityCancelEvent(
  args: [string, string?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawEventId = "", rawReason = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const eventId = rawEventId.trim();
  if (!eventId) return { ok: false, message: "", error: "イベントIDが指定されていません。" };

  try {
    await callAuthedUnary(store, CommunityEventService.method.cancelEvent, {
      eventId,
      reason: rawReason.trim(),
    });
    return { ok: true, message: "イベントを中止しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Loads the moderation console: join requests, members, bans, review queue, safety/rules, mod log, invites. */
export async function communityLoadMod(
  args: [number, string, boolean?, number?] | [],
  store: Store,
): Promise<CommunityModData> {
  const [authGen = 0, rawItemId = "", _isMinor = false, nowMs = 0] = args ?? [];
  const itemId = rawItemId.trim();
  if (authGen <= 0 || !itemId) return emptyModData(itemId);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyModData(itemId, "ログインが必要です。");
  syncRuntimeAccount(store);

  try {
    const communityRes = await callAuthedUnary(store, CommunityService.method.getCommunity, {
      communityId: itemId,
    });
    const c = communityRes.community;
    if (!c) {
      return emptyModData(itemId, "コミュニティが見つかりませんでした。");
    }

    const communityId = c.id || itemId;
    const summary = mapCommunitySummary(c);
    const viewerRole = c.viewer?.role ?? MemberRole.UNSPECIFIED;
    const isStaff = hasStaffPermissions(c);
    const canManageMembers = hasViewerPermission(c, Permission.MANAGE_MEMBERS);
    const canModerateContent = hasViewerPermission(c, Permission.MODERATE_CONTENT);
    const canManageSafety = hasViewerPermission(c, Permission.MANAGE_SAFETY);
    const canManageCommunity = hasViewerPermission(c, Permission.MANAGE_COMMUNITY);
    const canManageChannels = hasViewerPermission(c, Permission.MANAGE_CHANNELS);
    const canViewLog = hasViewerPermission(c, Permission.VIEW_MODERATION_LOG);
    const canManageRoles = hasViewerPermission(c, Permission.MANAGE_ROLES);
    const canCreateInvite = hasViewerPermission(c, Permission.CREATE_INVITE);
    const isMember = c.viewer?.status === MembershipStatus.MEMBER;

    const [requestsRes, membersRes, bansRes, queueRes, safetyRes, logRes, invitesRes, channelsRes] =
      await Promise.allSettled([
        canManageMembers
          ? callAuthedUnary(store, CommunityService.method.listJoinRequests, {
              communityId,
              page: { limit: 50, cursor: "" },
            })
          : Promise.resolve(null),
        isMember
          ? callAuthedUnary(store, CommunityService.method.listMembers, {
              communityId,
              query: "",
              role: MemberRole.UNSPECIFIED,
              page: { limit: 100, cursor: "" },
            })
          : Promise.resolve(null),
        canManageMembers
          ? callAuthedUnary(store, CommunityModerationService.method.listBans, {
              communityId,
              page: { limit: 50, cursor: "" },
            })
          : Promise.resolve(null),
        canModerateContent
          ? callAuthedUnary(store, CommunityModerationService.method.listReviewQueue, {
              communityId,
              page: { limit: 50, cursor: "" },
            })
          : Promise.resolve(null),
        canManageSafety
          ? callAuthedUnary(store, CommunityModerationService.method.getSafetySettings, {
              communityId,
            })
          : Promise.resolve(null),
        canViewLog
          ? callAuthedUnary(store, CommunityModerationService.method.listModerationLog, {
              communityId,
              action: ModerationAction.UNSPECIFIED,
              page: { limit: 30, cursor: "" },
            })
          : Promise.resolve(null),
        canCreateInvite
          ? callAuthedUnary(store, CommunityService.method.listInvites, {
              communityId,
              page: { limit: 30, cursor: "" },
            })
          : Promise.resolve(null),
        c.visibility === CommunityVisibility.PUBLIC || isMember
          ? callAuthedUnary(store, CommunityBoardService.method.listChannels, {
              communityId,
            })
          : Promise.resolve(null),
      ]);

    const reqVal = unwrapSettled(requestsRes);
    const memVal = unwrapSettled(membersRes);
    const banVal = unwrapSettled(bansRes);
    const queueVal = unwrapSettled(queueRes);
    const safetyVal = unwrapSettled(safetyRes);
    const logVal = unwrapSettled(logRes);
    const invVal = unwrapSettled(invitesRes);
    const chVal = unwrapSettled(channelsRes);

    const rules: CommunityRuleItem[] = (c.rules ?? []).map((r) => ({
      title: r.title ?? "",
      body: r.body ?? "",
    }));
    const rulesText = rules.map((r) => (r.body ? `${r.title}: ${r.body}` : r.title)).join("\n");
    const safety: SafetySettings | undefined = safetyVal?.settings;

    return {
      found: true,
      community: summary,
      isStaff,
      canManageMembers,
      canModerateContent,
      canManageSafety,
      canManageCommunity,
      canManageChannels,
      canViewLog,
      canManageRoles,
      canCreateInvite,
      viewerRoleRank: safeInt(viewerRole),
      joinRequests: (reqVal?.requests ?? []).map(mapJoinRequestItem),
      members: (memVal?.members ?? []).map((m) =>
        mapMemberItem(m, ctx.accountId, viewerRole, canManageMembers, nowMs),
      ),
      bans: (banVal?.bans ?? []).map(mapBanItem),
      reviewQueue: (queueVal?.items ?? [])
        .map(mapReviewItem)
        .filter((item): item is CommunityReviewItem => item !== null),
      modLog: (logVal?.entries ?? []).map(mapModLogItem),
      invites: (invVal?.invites ?? []).map(mapInviteItem),
      channels: (chVal?.channels ?? []).map(mapChannelItem),
      rules,
      rulesText,
      mutedWordsCsv: (safety?.mutedWords ?? []).join(", "),
      autoHideReports: safeInt(safety?.autoHideReports),
      effectiveAutoHideReports: safeInt(safety?.effectiveAutoHideReports),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyModData(itemId, communityReadError(error));
  }
}

/** Approves or declines a pending join request via CommunityService.RespondJoinRequest. */
export async function communityRespondJoinRequest(
  args: [string, boolean] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawRequestId = "", approve = true] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const requestId = rawRequestId.trim();
  if (!requestId) return { ok: false, message: "", error: "リクエストIDが指定されていません。" };

  try {
    await callAuthedUnary(store, CommunityService.method.respondJoinRequest, {
      requestId,
      approve: Boolean(approve),
    });
    return {
      ok: true,
      message: approve ? "参加リクエストを承認しました。" : "参加リクエストを見送りました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Changes a member's role (`member`, `moderator`, `admin`) via CommunityService.SetMemberRole. */
export async function communitySetMemberRole(
  args: [string, string, string] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = "", rawUserId = "", rawRole = "member"] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const communityId = rawCommunityId.trim();
  const userId = rawUserId.trim();
  const role = parseMemberRole(rawRole);
  if (!communityId || !userId || role === MemberRole.UNSPECIFIED) {
    return { ok: false, message: "", error: "コミュニティ・メンバー・役割を指定してください。" };
  }

  try {
    await callAuthedUnary(store, CommunityService.method.setMemberRole, {
      communityId,
      userId,
      role,
    });
    return {
      ok: true,
      message: `役割を「${roleMeta(role).label}」に変更しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Kicks (removes) a member via CommunityModerationService.RemoveMember. */
export async function communityKickMember(
  args: [string, string, string?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = "", rawUserId = "", rawReason = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const communityId = rawCommunityId.trim();
  const userId = rawUserId.trim();
  if (!communityId || !userId) {
    return { ok: false, message: "", error: "コミュニティとメンバーを指定してください。" };
  }

  try {
    await callAuthedUnary(store, CommunityModerationService.method.removeMember, {
      communityId,
      userId,
      reason: rawReason.trim(),
    });
    return { ok: true, message: "メンバーを退出させました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Bans a member (permanently or for `durationSeconds`) via CommunityModerationService.BanMember. */
export async function communityBanMember(
  args: [string, string, string?, number?, number?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = "", rawUserId = "", rawReason = "", durationSeconds = 0, nowMs = 0] =
    args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const communityId = rawCommunityId.trim();
  const userId = rawUserId.trim();
  const reason = rawReason.trim();
  if (!communityId || !userId) {
    return { ok: false, message: "", error: "コミュニティと対象ユーザーを指定してください。" };
  }
  if (!reason) {
    return { ok: false, message: "", error: "BANの理由を入力してください。" };
  }

  const expiresAt =
    typeof durationSeconds === "number" &&
    Number.isFinite(durationSeconds) &&
    durationSeconds > 0 &&
    nowMs > 0
      ? epochMsToTimestamp(nowMs + durationSeconds * 1000)
      : undefined;

  try {
    await callAuthedUnary(store, CommunityModerationService.method.banMember, {
      communityId,
      userId,
      reason,
      expiresAt,
    });
    return { ok: true, message: "ユーザーをBANしました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Unbans a member via CommunityModerationService.UnbanMember. */
export async function communityUnbanMember(
  args: [string, string] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = "", rawUserId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const communityId = rawCommunityId.trim();
  const userId = rawUserId.trim();
  if (!communityId || !userId) {
    return { ok: false, message: "", error: "コミュニティと対象ユーザーを指定してください。" };
  }

  try {
    await callAuthedUnary(store, CommunityModerationService.method.unbanMember, {
      communityId,
      userId,
    });
    return { ok: true, message: "BANを解除しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Timeouts a member (`durationSeconds > 0`) or clears timeout (`<= 0`). */
export async function communityTimeoutMember(
  args: [string, string, number, string?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = "", rawUserId = "", durationSeconds = 3600, rawReason = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const communityId = rawCommunityId.trim();
  const userId = rawUserId.trim();
  if (!communityId || !userId) {
    return { ok: false, message: "", error: "コミュニティとメンバーを指定してください。" };
  }

  try {
    if (durationSeconds <= 0) {
      await callAuthedUnary(store, CommunityModerationService.method.clearTimeout, {
        communityId,
        userId,
      });
      return { ok: true, message: "タイムアウトを解除しました。", error: "" };
    }
    await callAuthedUnary(store, CommunityModerationService.method.timeoutMember, {
      communityId,
      userId,
      durationSeconds: Math.max(60, Math.min(28 * 86_400, Math.round(durationSeconds))),
      reason: rawReason.trim(),
    });
    return { ok: true, message: "メンバーをタイムアウトしました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Reviews a hidden/reported post (`restore` or `remove`) via CommunityModerationService.ReviewPost. */
export async function communityReviewPost(
  args: [string, string, string, string?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawTargetKind = "thread", rawTargetId = "", rawDecision = "restore", rawReason = ""] =
    args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const targetId = rawTargetId.trim();
  if (!targetId) return { ok: false, message: "", error: "対象の投稿IDが指定されていません。" };

  const isRestore = rawDecision.trim().toLowerCase() !== "remove";
  const decision = isRestore ? ReviewDecision.RESTORE : ReviewDecision.REMOVE;
  const postRef =
    rawTargetKind.trim().toLowerCase() === "reply"
      ? ({ case: "replyId", value: targetId } as const)
      : ({ case: "threadId", value: targetId } as const);

  try {
    await callAuthedUnary(store, CommunityModerationService.method.reviewPost, {
      post: { post: postRef },
      decision,
      reason: rawReason.trim(),
    });
    if (!isRestore) {
      if (postRef.case === "threadId") runtimeState.deletedThreadIds.add(targetId);
      else runtimeState.deletedReplyIds.add(targetId);
    }
    return {
      ok: true,
      message: isRestore ? "投稿を復元して公開しました。" : "投稿を削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Reports a community, thread, reply, or event via ReportService.CreateReport. */
export async function communityReportPost(
  args: [string, string, string?, string?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawKind = "thread", rawId = "", rawCategory = "spam", rawText = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const id = rawId.trim();
  if (!id) return { ok: false, message: "", error: "通報対象のIDが指定されていません。" };

  const subjectType =
    rawKind === "reply"
      ? SubjectType.COMMUNITY_REPLY
      : rawKind === "event"
        ? SubjectType.COMMUNITY_EVENT
        : rawKind === "community"
          ? SubjectType.COMMUNITY
          : SubjectType.COMMUNITY_THREAD;

  let category = ReportCategory.SPAM;
  switch (rawCategory.trim().toLowerCase()) {
    case "harassment":
      category = ReportCategory.HARASSMENT;
      break;
    case "hate":
      category = ReportCategory.HATE;
      break;
    case "sexual":
      category = ReportCategory.SEXUAL;
      break;
    default:
      category = ReportCategory.SPAM;
      break;
  }

  try {
    await callAuthedUnary(store, ReportService.method.createReport, {
      subject: { type: subjectType, id },
      category,
      text: rawText.trim(),
      forwardToRemote: false,
    });
    return { ok: true, message: "通報を受け付けました。スタッフが確認します。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Updates community rules via CommunityService.UpdateCommunity. */
export async function communityUpdateRules(
  args: [string, string] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = "", rawRulesText = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const communityId = rawCommunityId.trim();
  if (!communityId)
    return { ok: false, message: "", error: "コミュニティIDが指定されていません。" };

  const rules = parseRulesText(rawRulesText);
  try {
    const res = await callAuthedUnary(store, CommunityService.method.updateCommunity, {
      communityId,
      rules: { rules },
    });
    if (res.community?.id) {
      runtimeState.communitiesById.set(res.community.id, res.community);
    }
    return { ok: true, message: `ルールを更新しました（${rules.length}件）。`, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Updates safety settings (muted words and auto-hide threshold). */
export async function communityUpdateSafety(
  args: [string, string, number] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawCommunityId = "", rawMutedWordsCsv = "", rawThreshold = 0] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const communityId = rawCommunityId.trim();
  if (!communityId)
    return { ok: false, message: "", error: "コミュニティIDが指定されていません。" };

  const words = [
    ...new Set(
      rawMutedWordsCsv
        .split(/[,、\n]+/)
        .map((w) => w.trim())
        .filter((w) => w.length > 0 && w.length <= 40),
    ),
  ].slice(0, 200);
  const autoHideReports =
    typeof rawThreshold === "number" && Number.isFinite(rawThreshold) && rawThreshold > 0
      ? Math.max(2, Math.min(50, Math.round(rawThreshold)))
      : 0;

  try {
    await callAuthedUnary(store, CommunityModerationService.method.updateSafetySettings, {
      communityId,
      mutedWords: { values: words },
      autoHideReports,
    });
    return { ok: true, message: "安全設定を保存しました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Creates an invite link/code via CommunityService.CreateInvite. */
export async function communityCreateInvite(
  args: [string, number?, number?, string?] | [],
  store: Store,
): Promise<CommunityInviteCreateReply> {
  const [rawCommunityId = "", maxUses = 0, expiresInSeconds = 0, rawNote = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      inviteId: "",
      code: "",
      url: "",
      message: "",
      error: "ログインが必要です。",
    };
  }
  const communityId = rawCommunityId.trim();
  if (!communityId) {
    return {
      ok: false,
      inviteId: "",
      code: "",
      url: "",
      message: "",
      error: "コミュニティIDが指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, CommunityService.method.createInvite, {
      communityId,
      maxUses: typeof maxUses === "number" && maxUses > 0 ? Math.round(maxUses) : 0,
      expiresInSeconds:
        typeof expiresInSeconds === "number" && expiresInSeconds > 0
          ? Math.round(expiresInSeconds)
          : 0,
      note: rawNote.trim(),
    });
    const inv = res.invite;
    return {
      ok: true,
      inviteId: inv?.id ?? "",
      code: inv?.code ?? "",
      url: inv?.url ?? "",
      message: `招待コード「${inv?.code ?? ""}」を作成しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      inviteId: "",
      code: "",
      url: "",
      message: "",
      error: communityActionError(error),
    };
  }
}

/** Revokes an invite via CommunityService.RevokeInvite. */
export async function communityRevokeInvite(
  args: [string] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [rawInviteId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const inviteId = rawInviteId.trim();
  if (!inviteId) return { ok: false, message: "", error: "招待IDが指定されていません。" };

  try {
    await callAuthedUnary(store, CommunityService.method.revokeInvite, { inviteId });
    return { ok: true, message: "招待を無効にしました。", error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

/** Creates a board channel via CommunityBoardService.CreateChannel. */
export async function communityCreateChannel(
  args: [string, string, string?, string?, boolean?, boolean?] | [],
  store: Store,
): Promise<CommunityActionReply> {
  const [
    rawCommunityId = "",
    rawName = "",
    rawDescription = "",
    rawEmoji = "",
    moderatorOnly = false,
    anonymous = false,
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, message: "", error: "ログインが必要です。" };
  const communityId = rawCommunityId.trim();
  const name = rawName.trim();
  if (!communityId || !name) {
    return { ok: false, message: "", error: "チャンネル名を入力してください。" };
  }

  try {
    await callAuthedUnary(store, CommunityBoardService.method.createChannel, {
      communityId,
      name,
      description: rawDescription.trim(),
      emoji: rawEmoji.trim(),
      posting: moderatorOnly ? PostingPolicy.MODERATORS : PostingPolicy.EVERYONE,
      anonymous: Boolean(anonymous),
    });
    return { ok: true, message: `チャンネル「${name}」を作成しました。`, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: communityActionError(error) };
  }
}

export const communityHandlers = {
  communityLoadDiscovery,
  communityPreviewInvite,
  communityCheckHandle,
  communityCreate,
  communityLoadDetail,
  communityJoin,
  communityLeave,
  communityCancelJoinRequest,
  communityUpdateMembership,
  communityCreateThread,
  communityCreateReply,
  communityDeleteThread,
  communityDeleteReply,
  communityReactPost,
  communityPinThread,
  communityLockThread,
  communitySetAnnouncement,
  communityVotePoll,
  communityMarkRead,
  communityCreateEvent,
  communityRsvpEvent,
  communityCancelEvent,
  communityLoadMod,
  communityRespondJoinRequest,
  communitySetMemberRole,
  communityKickMember,
  communityBanMember,
  communityUnbanMember,
  communityTimeoutMember,
  communityReviewPost,
  communityReportPost,
  communityUpdateRules,
  communityUpdateSafety,
  communityCreateInvite,
  communityRevokeInvite,
  communityCreateChannel,
} as const;
