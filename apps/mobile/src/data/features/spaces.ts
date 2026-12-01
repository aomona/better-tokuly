import type { Store } from "../../../app.contract.d.ts";
import type { UserSummary } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type AudioCredentials,
  type FriendInRoom,
  type Hangout,
  type HangoutMember,
  HangoutMemberState,
  HangoutService,
  LiveScope,
  ParticipantFilter,
  type PopularTag,
  type Space,
  SpaceAudience,
  SpaceEndReason,
  type SpaceParticipant,
  SpaceRole,
  SpaceService,
  SpaceState,
} from "../../../gen/tokuly/spaces/v1/spaces_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

const SPACE_TITLE_MAX = 80;
const HANGOUT_NAME_MAX = 40;
const SPACE_TAGS_MAX = 5;
const SPACE_TAG_MAX = 30;
const PIN_TEXT_MAX = 200;
const PIN_URL_MAX = 2000;

export interface SpaceSummaryItem {
  id: string;
  kind: string;
  title: string;
  tagsText: string;
  language: string;
  audience: string;
  audienceLabel: string;
  state: string;
  stateLabel: string;
  hostId: string;
  hostHandle: string;
  hostName: string;
  listenerCount: number;
  speakerCount: number;
  handCount: number;
  reminderCount: number;
  reminderSet: boolean;
  invited: boolean;
  isHost: boolean;
  isInside: boolean;
  scheduledAtMs: number;
  scheduledAtLabel: string;
  startedAtMs: number;
  startedAtLabel: string;
  friendsInsideSummary: string;
  isFriendSpace: boolean;
}

export interface HangoutSummaryItem {
  id: string;
  kind: string;
  name: string;
  emoji: string;
  ownerId: string;
  ownerHandle: string;
  ownerName: string;
  memberCount: number;
  insideCount: number;
  membersCanInvite: boolean;
  isOpen: boolean;
  isOwner: boolean;
  isInside: boolean;
  isInvited: boolean;
  muted: boolean;
  insideSummary: string;
  lastActiveLabel: string;
}

export interface FriendInRoomItem {
  userId: string;
  handle: string;
  displayName: string;
  targetId: string;
  targetKind: string;
  title: string;
  emoji: string;
  roleLabel: string;
  sinceLabel: string;
}

export interface PopularTagItem {
  tag: string;
  spaceCount: number;
  listenerCount: number;
}

export interface SpacesListResult {
  mode: string;
  audioEnabled: boolean;
  maxTitleLength: number;
  maxTags: number;
  maxScheduleDays: number;
  hostGraceSeconds: number;
  friendSpaces: SpaceSummaryItem[];
  publicSpaces: SpaceSummaryItem[];
  upcomingSpaces: SpaceSummaryItem[];
  mySpaces: SpaceSummaryItem[];
  hangouts: HangoutSummaryItem[];
  hangoutInvitations: HangoutSummaryItem[];
  friendsInRooms: FriendInRoomItem[];
  popularTags: PopularTagItem[];
  minorSafeMode: boolean;
  error: string;
}

export interface SpaceParticipantItem {
  userId: string;
  handle: string;
  displayName: string;
  verified: boolean;
  role: string;
  roleLabel: string;
  isHost: boolean;
  isCohost: boolean;
  isOnStage: boolean;
  isSelf: boolean;
  handRaised: boolean;
  handRaisedAtLabel: string;
  stageInvited: boolean;
  inside: boolean;
  joinedAtLabel: string;
}

export interface SpaceReactionRecord {
  id: string;
  spaceId: string;
  emoji: string;
  nonce: string;
  sentAtLabel: string;
}

export interface SpaceDetailResult {
  found: boolean;
  kind: string;
  id: string;
  title: string;
  emoji: string;
  tagsText: string;
  language: string;
  audience: string;
  audienceLabel: string;
  state: string;
  stateLabel: string;
  endReason: string;
  endReasonLabel: string;
  hostId: string;
  hostHandle: string;
  hostName: string;
  listenerCount: number;
  speakerCount: number;
  handCount: number;
  peakListeners: number;
  totalListeners: number;
  maxSpeakers: number;
  memberCount: number;
  hiddenListenerCount: number;
  reminderCount: number;
  scheduledAtLabel: string;
  startedAtLabel: string;
  endedAtLabel: string;
  durationMinutes: number;
  pinText: string;
  pinUrl: string;
  isInside: boolean;
  myRole: string;
  myRoleLabel: string;
  isHost: boolean;
  isModerator: boolean;
  isOnStage: boolean;
  handRaised: boolean;
  stageInvited: boolean;
  reminderSet: boolean;
  invited: boolean;
  membersCanInvite: boolean;
  canInvite: boolean;
  hangoutMuted: boolean;
  hangoutInvited: boolean;
  audioEnabled: boolean;
  hostGraceSeconds: number;
  audioConnected: boolean;
  audioUrl: string;
  audioRoom: string;
  audioCanPublish: boolean;
  audioExpiresAtLabel: string;
  localMicMuted: boolean;
  speakers: SpaceParticipantItem[];
  raisedHands: SpaceParticipantItem[];
  listeners: SpaceParticipantItem[];
  recentReactions: SpaceReactionRecord[];
  minorSafeMode: boolean;
  error: string;
}

export interface SpaceCreateResult {
  ok: boolean;
  kind: string;
  itemId: string;
  title: string;
  state: string;
  audience: string;
  audienceClamped: boolean;
  audioUrl: string;
  audioRoom: string;
  canPublish: boolean;
  message: string;
  error: string;
}

export interface SpaceActionResult {
  ok: boolean;
  op: string;
  kind: string;
  itemId: string;
  state: string;
  isInside: boolean;
  handRaised: boolean;
  myRole: string;
  localMicMuted: boolean;
  audioUrl: string;
  audioRoom: string;
  audioCanPublish: boolean;
  message: string;
  error: string;
}

export interface SpacesRuntimeSnapshot {
  accountId: string;
  activeVenueKind: string;
  activeVenueId: string;
  audioUrl: string;
  audioRoom: string;
  audioToken: string;
  audioCanPublish: boolean;
  audioExpiresAtLabel: string;
  localMicMuted: boolean;
  knownSpaceIds: string[];
  knownHangoutIds: string[];
  recentReactions: SpaceReactionRecord[];
  reactionSeq: number;
}

const runtimeState: SpacesRuntimeSnapshot = {
  accountId: "",
  activeVenueKind: "",
  activeVenueId: "",
  audioUrl: "",
  audioRoom: "",
  audioToken: "",
  audioCanPublish: false,
  audioExpiresAtLabel: "",
  localMicMuted: true,
  knownSpaceIds: [],
  knownHangoutIds: [],
  recentReactions: [],
  reactionSeq: 0,
};

function clearActiveVenue(): void {
  runtimeState.activeVenueKind = "";
  runtimeState.activeVenueId = "";
  runtimeState.audioUrl = "";
  runtimeState.audioRoom = "";
  runtimeState.audioToken = "";
  runtimeState.audioCanPublish = false;
  runtimeState.audioExpiresAtLabel = "";
  runtimeState.localMicMuted = true;
}

function resetSpacesRuntimeState(): void {
  runtimeState.accountId = "";
  clearActiveVenue();
  runtimeState.knownSpaceIds = [];
  runtimeState.knownHangoutIds = [];
  runtimeState.recentReactions = [];
  runtimeState.reactionSeq = 0;
}

function syncRuntimeAccount(store: Store): void {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetSpacesRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
}

function recordKnownSpaceId(spaceId: string): void {
  if (!spaceId) return;
  if (!runtimeState.knownSpaceIds.includes(spaceId)) {
    runtimeState.knownSpaceIds = [...runtimeState.knownSpaceIds.slice(-39), spaceId];
  }
}

function recordKnownHangoutId(hangoutId: string): void {
  if (!hangoutId) return;
  if (!runtimeState.knownHangoutIds.includes(hangoutId)) {
    runtimeState.knownHangoutIds = [...runtimeState.knownHangoutIds.slice(-39), hangoutId];
  }
}

function saveActiveCredentials(
  kind: "space" | "hangout",
  id: string,
  credentials: AudioCredentials | undefined,
  muted: boolean,
): void {
  runtimeState.activeVenueKind = kind;
  runtimeState.activeVenueId = id;
  runtimeState.audioUrl = credentials?.url ?? "";
  runtimeState.audioRoom = credentials?.room ?? "";
  runtimeState.audioToken = credentials?.token ?? "";
  runtimeState.audioCanPublish = Boolean(credentials?.canPublish);
  runtimeState.audioExpiresAtLabel = formatRelativeDate(timestampToEpochMs(credentials?.expiresAt));
  runtimeState.localMicMuted = muted;
}

registerForget("spaces", () => {
  resetSpacesRuntimeState();
});

/** Exposes in-memory runtime state for unit tests verifying `runForget()` and audio session tracking. */
export function getSpacesRuntimeSnapshotForTests(): SpacesRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    activeVenueKind: runtimeState.activeVenueKind,
    activeVenueId: runtimeState.activeVenueId,
    audioUrl: runtimeState.audioUrl,
    audioRoom: runtimeState.audioRoom,
    audioToken: runtimeState.audioToken,
    audioCanPublish: runtimeState.audioCanPublish,
    audioExpiresAtLabel: runtimeState.audioExpiresAtLabel,
    localMicMuted: runtimeState.localMicMuted,
    knownSpaceIds: [...runtimeState.knownSpaceIds],
    knownHangoutIds: [...runtimeState.knownHangoutIds],
    recentReactions: runtimeState.recentReactions.map((r) => ({ ...r })),
    reactionSeq: runtimeState.reactionSeq,
  };
}

const SPACES_TOKULY_ERRORS_JA: Record<string, string> = {
  SPACE_NOT_FOUND: "この音声スペースは見つかりませんでした。",
  HANGOUT_NOT_FOUND: "このたまり場は見つかりませんでした。",
  AUDIO_NOT_CONFIGURED: "このサーバーでは現在、音声機能を利用できません。",
  AUDIO_UNAVAILABLE: "音声サーバーに接続できませんでした。少し待ってから試してください。",
  ENTERING_ELSEWHERE: "べつのルームへ入室処理中です。もう一度お試しください。",
  ALREADY_HOSTING: "すでに別のスペースを開いています。先に終了してください。",
  TOO_MANY_SPACES: "予約できるスペース数の上限に達しています。",
  TOO_MANY_HANGOUTS: "作成できるたまり場数の上限に達しています。",
  HANGOUT_FULL: "たまり場のメンバー数が上限に達しています。",
  SPACE_FULL: "このスペースは満員です。",
  STAGE_FULL: "ステージの席がいっぱいです。",
  TOO_MANY_COHOSTS: "共同ホスト数の上限に達しています。",
  INVALID_TITLE: "タイトルは1〜80文字で入力してください。",
  INVALID_NAME: "名前は1〜40文字で入力してください。",
  INVALID_TAGS: "タグは5個まで・各30文字以内で入力してください。",
  INVALID_LANGUAGE: "言語の指定を確認してください。",
  INVALID_AUDIENCE: "公開範囲の指定が正しくありません。",
  INVALID_SCHEDULE: "予約日時は1分より先で、受付期間内の日時を指定してください。",
  INVALID_EMOJI: "絵文字を1つ入力してください。",
  INVALID_PIN: "固定メッセージは200文字以内、URLはhttp(s)形式で入力してください。",
  INVALID_NONCE: "送信に失敗しました。もう一度お試しください。",
  INVALID_USER: "このユーザーには操作を実行できません。",
  NOT_HOST: "ホストのみがこの操作を行えます。",
  NOT_OWNER: "オーナーのみがこの操作を行えます。",
  NOT_MODERATOR: "ホストまたは共同ホストのみがこの操作を行えます。",
  NOT_IN_SPACE: "スペースに入室してから操作してください。",
  TARGET_NOT_IN_SPACE: "対象のユーザーは現在スペースにいません。",
  NOT_ON_STAGE: "ステージ上のスピーカーのみ操作できます。",
  ALREADY_ON_STAGE: "すでにステージに上がっています。",
  NO_STAGE_INVITATION: "ステージへの招待が見つかりませんでした。",
  SPACE_NOT_LIVE: "この操作はライブ中のスペースでのみ行えます。",
  SPACE_NOT_SCHEDULED: "この操作は予約中のスペースでのみ行えます。",
  SPACE_NOT_ENDED: "終了または中止されたスペースのみ削除できます。",
  SPACE_ENDED: "このスペースはすでに終了しています。",
  BANNED_FROM_SPACE: "このスペースへの入室は制限されています。",
  CANNOT_MODERATE_USER: "この参加者を操作する権限がありません。",
  HOST_CANNOT_STEP_DOWN: "ホストはステージを降りられません。ホストを譲るか終了してください。",
  OWNER_CANNOT_QUIT: "オーナーは退出前に他のメンバーへ譲るか削除してください。",
  NOT_FRIENDS: "ともだちのみ招待できます。",
  TOO_MANY_INVITES: "一度に招待できるのは50人までです。",
  INVITES_NOT_ALLOWED: "このたまり場ではオーナーのみ招待できます。",
  NOT_A_MEMBER: "メンバーになってから入室できます。",
  NO_INVITATION: "招待が見つかりませんでした。",
  SIGN_IN_REQUIRED: "ログインが必要です。",
};

function spacesErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = SPACES_TOKULY_ERRORS_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function isNotFoundOrUnimplemented(error: unknown): boolean {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError) {
    return (
      error.code === "not_found" ||
      error.code === "unimplemented" ||
      error.tokulyCode === "SPACE_NOT_FOUND" ||
      error.tokulyCode === "HANGOUT_NOT_FOUND" ||
      error.status === 404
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

function epochMsToTimestamp(ms: number): { seconds: bigint; nanos: number } | undefined {
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  const wholeSeconds = Math.floor(ms / 1000);
  const nanos = Math.floor((ms % 1000) * 1_000_000);
  return { seconds: BigInt(wholeSeconds), nanos };
}

function displayNameOf(user: UserSummary | undefined): string {
  if (!user) return "ゲスト";
  const dn = (user.displayName ?? "").trim();
  const handle = (user.handle ?? "").trim();
  return dn || (handle ? `@${handle}` : "ゲスト");
}

function audienceCode(audience: SpaceAudience | undefined): string {
  switch (audience) {
    case SpaceAudience.PUBLIC:
      return "public";
    case SpaceAudience.INVITED:
      return "invited";
    case SpaceAudience.FRIENDS:
      return "friends";
    default:
      return "friends";
  }
}

function audienceLabel(audience: SpaceAudience | undefined): string {
  switch (audience) {
    case SpaceAudience.PUBLIC:
      return "だれでも (公開)";
    case SpaceAudience.INVITED:
      return "招待した人だけ";
    case SpaceAudience.FRIENDS:
      return "ともだち限定";
    default:
      return "ともだち限定";
  }
}

function spaceStateCode(state: SpaceState | undefined): string {
  switch (state) {
    case SpaceState.SCHEDULED:
      return "scheduled";
    case SpaceState.LIVE:
      return "live";
    case SpaceState.ENDED:
      return "ended";
    case SpaceState.CANCELLED:
      return "cancelled";
    default:
      return "unknown";
  }
}

function spaceStateLabel(state: SpaceState | undefined): string {
  switch (state) {
    case SpaceState.SCHEDULED:
      return "予約中";
    case SpaceState.LIVE:
      return "LIVE";
    case SpaceState.ENDED:
      return "終了";
    case SpaceState.CANCELLED:
      return "中止";
    default:
      return "";
  }
}

function endReasonCode(reason: SpaceEndReason | undefined): string {
  switch (reason) {
    case SpaceEndReason.HOST_ENDED:
      return "host_ended";
    case SpaceEndReason.HOST_LEFT:
      return "host_left";
    case SpaceEndReason.EMPTY:
      return "empty";
    case SpaceEndReason.MODERATION:
      return "moderation";
    case SpaceEndReason.ACCOUNT_CLOSED:
      return "account_closed";
    case SpaceEndReason.NEVER_STARTED:
      return "never_started";
    default:
      return "";
  }
}

function endReasonLabel(reason: SpaceEndReason | undefined): string {
  switch (reason) {
    case SpaceEndReason.HOST_ENDED:
      return "ホストがスペースを終了しました";
    case SpaceEndReason.HOST_LEFT:
      return "ホスト不在のため終了しました";
    case SpaceEndReason.EMPTY:
      return "参加者がいなくなったため終了しました";
    case SpaceEndReason.MODERATION:
      return "モデレーションにより終了しました";
    case SpaceEndReason.ACCOUNT_CLOSED:
      return "ホストのアカウント終了により終了しました";
    case SpaceEndReason.NEVER_STARTED:
      return "開始されないまま中止されました";
    default:
      return "";
  }
}

function roleCode(role: SpaceRole | undefined): string {
  switch (role) {
    case SpaceRole.HOST:
      return "host";
    case SpaceRole.COHOST:
      return "cohost";
    case SpaceRole.SPEAKER:
      return "speaker";
    case SpaceRole.LISTENER:
      return "listener";
    default:
      return "listener";
  }
}

function roleLabel(role: SpaceRole | undefined): string {
  switch (role) {
    case SpaceRole.HOST:
      return "ホスト";
    case SpaceRole.COHOST:
      return "共同ホスト";
    case SpaceRole.SPEAKER:
      return "スピーカー";
    default:
      return "リスナー";
  }
}

function isStageRole(role: SpaceRole | undefined): boolean {
  return role === SpaceRole.HOST || role === SpaceRole.COHOST || role === SpaceRole.SPEAKER;
}

function isModeratorRole(role: SpaceRole | undefined): boolean {
  return role === SpaceRole.HOST || role === SpaceRole.COHOST;
}

function formatTagsText(tags: readonly string[] | undefined): string {
  if (!tags || tags.length === 0) return "";
  return tags.map((t) => (t.startsWith("#") ? t : `#${t}`)).join(" ");
}

function summarizeFriendsInside(friends: readonly UserSummary[] | undefined): string {
  if (!friends || friends.length === 0) return "";
  const first = displayNameOf(friends[0]);
  if (friends.length === 1) return `${first}がいるよ`;
  return `${first}たち${friends.length}人がいるよ`;
}

function mapSpaceSummary(space: Space, accountId: string, isFriend = false): SpaceSummaryItem {
  const scheduledAtMs = timestampToEpochMs(space.scheduledAt);
  const startedAtMs = timestampToEpochMs(space.startedAt);
  const hostId = space.host?.id ?? "";
  const viewerRole = space.viewer?.role ?? SpaceRole.UNSPECIFIED;
  const friendsSummary = summarizeFriendsInside(space.friendsInside);
  return {
    id: space.id ?? "",
    kind: "space",
    title: space.title ?? "",
    tagsText: formatTagsText(space.tags),
    language: space.language ?? "",
    audience: audienceCode(space.audience),
    audienceLabel: audienceLabel(space.audience),
    state: spaceStateCode(space.state),
    stateLabel: spaceStateLabel(space.state),
    hostId,
    hostHandle: space.host?.handle ?? "",
    hostName: displayNameOf(space.host),
    listenerCount: safeInt(space.listenerCount),
    speakerCount: safeInt(space.speakerCount),
    handCount: safeInt(space.handCount),
    reminderCount: safeInt(space.reminderCount),
    reminderSet: Boolean(space.viewer?.reminderSet),
    invited: Boolean(space.viewer?.invited),
    isHost: viewerRole === SpaceRole.HOST || (Boolean(accountId) && hostId === accountId),
    isInside: Boolean(space.viewer?.inside),
    scheduledAtMs,
    scheduledAtLabel: formatRelativeDate(scheduledAtMs),
    startedAtMs,
    startedAtLabel: formatRelativeDate(startedAtMs),
    friendsInsideSummary: friendsSummary,
    isFriendSpace: isFriend || (space.friendsInside?.length ?? 0) > 0,
  };
}

function mapHangoutSummary(
  hangout: Hangout,
  accountId: string,
  isInvited = false,
): HangoutSummaryItem {
  const insideMembers = (hangout.members ?? []).filter(
    (m) => m.state === HangoutMemberState.MEMBER && m.inside,
  );
  const insideCount = safeInt(hangout.insideCount);
  let insideSummary = "今はだれもいないよ";
  if (insideMembers.length > 0) {
    const first = displayNameOf(insideMembers[0]?.user);
    insideSummary =
      insideMembers.length === 1
        ? `${first}がいるよ`
        : `${first}たち${insideMembers.length}人が通話中`;
  } else if (insideCount > 0) {
    insideSummary = `今${insideCount}人が通話中`;
  }
  const ownerId = hangout.owner?.id ?? "";
  const viewerState = hangout.viewer?.state ?? HangoutMemberState.UNSPECIFIED;
  return {
    id: hangout.id ?? "",
    kind: "hangout",
    name: hangout.name ?? "",
    emoji: (hangout.emoji ?? "").trim() || "🛋️",
    ownerId,
    ownerHandle: hangout.owner?.handle ?? "",
    ownerName: displayNameOf(hangout.owner),
    memberCount: safeInt(hangout.memberCount),
    insideCount,
    membersCanInvite: Boolean(hangout.membersCanInvite),
    isOpen: insideCount > 0,
    isOwner: Boolean(hangout.viewer?.owner) || (Boolean(accountId) && ownerId === accountId),
    isInside: Boolean(hangout.viewer?.inside),
    isInvited: isInvited || viewerState === HangoutMemberState.INVITED,
    muted: Boolean(hangout.viewer?.muted),
    insideSummary,
    lastActiveLabel: formatRelativeDate(timestampToEpochMs(hangout.lastActiveAt)),
  };
}

function mapFriendInRoom(item: FriendInRoom): FriendInRoomItem {
  const isHangout = Boolean(item.hangoutId);
  return {
    userId: item.user?.id ?? "",
    handle: item.user?.handle ?? "",
    displayName: displayNameOf(item.user),
    targetId: isHangout ? item.hangoutId : (item.spaceId ?? ""),
    targetKind: isHangout ? "hangout" : "space",
    title: item.title ?? "",
    emoji: item.emoji ?? "",
    roleLabel: isHangout ? "通話中" : roleLabel(item.role),
    sinceLabel: formatRelativeDate(timestampToEpochMs(item.since)),
  };
}

function mapPopularTag(tag: PopularTag): PopularTagItem {
  return {
    tag: tag.tag ?? "",
    spaceCount: safeInt(tag.spaceCount),
    listenerCount: safeInt(tag.listenerCount),
  };
}

function mapSpaceParticipant(p: SpaceParticipant, accountId: string): SpaceParticipantItem {
  const userId = p.user?.id ?? "";
  const handRaisedMs = timestampToEpochMs(p.handRaisedAt);
  const joinedAtMs = timestampToEpochMs(p.joinedAt);
  const onStage = isStageRole(p.role);
  return {
    userId,
    handle: p.user?.handle ?? "",
    displayName: displayNameOf(p.user),
    verified: Boolean(p.user?.verified),
    role: roleCode(p.role),
    roleLabel: roleLabel(p.role),
    isHost: p.role === SpaceRole.HOST,
    isCohost: p.role === SpaceRole.COHOST,
    isOnStage: onStage,
    isSelf: Boolean(accountId) && userId === accountId,
    handRaised: handRaisedMs > 0,
    handRaisedAtLabel: formatRelativeDate(handRaisedMs),
    stageInvited: Boolean(p.stageInvited),
    inside: true,
    joinedAtLabel: formatRelativeDate(joinedAtMs),
  };
}

function mapHangoutMember(m: HangoutMember, accountId: string): SpaceParticipantItem {
  const userId = m.user?.id ?? "";
  const invited = m.state === HangoutMemberState.INVITED;
  let role = "member";
  let label = "メンバー";
  if (m.owner) {
    role = "owner";
    label = "オーナー";
  } else if (invited) {
    role = "invited";
    label = "招待中";
  }
  return {
    userId,
    handle: m.user?.handle ?? "",
    displayName: displayNameOf(m.user),
    verified: Boolean(m.user?.verified),
    role,
    roleLabel: label,
    isHost: Boolean(m.owner),
    isCohost: false,
    isOnStage: Boolean(m.inside) && !invited,
    isSelf: Boolean(accountId) && userId === accountId,
    handRaised: false,
    handRaisedAtLabel: "",
    stageInvited: false,
    inside: Boolean(m.inside),
    joinedAtLabel: formatRelativeDate(timestampToEpochMs(m.inside ? m.insideSince : m.joinedAt)),
  };
}

function emptyListResult(mode: string, isMinor: boolean, error = ""): SpacesListResult {
  return {
    mode,
    audioEnabled: true,
    maxTitleLength: SPACE_TITLE_MAX,
    maxTags: SPACE_TAGS_MAX,
    maxScheduleDays: 14,
    hostGraceSeconds: 180,
    friendSpaces: [],
    publicSpaces: [],
    upcomingSpaces: [],
    mySpaces: [],
    hangouts: [],
    hangoutInvitations: [],
    friendsInRooms: [],
    popularTags: [],
    minorSafeMode: isMinor,
    error,
  };
}

function emptyDetailResult(
  id: string,
  kind: string,
  isMinor: boolean,
  error = "",
): SpaceDetailResult {
  return {
    found: false,
    kind,
    id,
    title: "",
    emoji: "",
    tagsText: "",
    language: "",
    audience: "friends",
    audienceLabel: "ともだち限定",
    state: "unknown",
    stateLabel: "",
    endReason: "",
    endReasonLabel: "",
    hostId: "",
    hostHandle: "",
    hostName: "",
    listenerCount: 0,
    speakerCount: 0,
    handCount: 0,
    peakListeners: 0,
    totalListeners: 0,
    maxSpeakers: 0,
    memberCount: 0,
    hiddenListenerCount: 0,
    reminderCount: 0,
    scheduledAtLabel: "",
    startedAtLabel: "",
    endedAtLabel: "",
    durationMinutes: 0,
    pinText: "",
    pinUrl: "",
    isInside: false,
    myRole: "listener",
    myRoleLabel: "リスナー",
    isHost: false,
    isModerator: false,
    isOnStage: false,
    handRaised: false,
    stageInvited: false,
    reminderSet: false,
    invited: false,
    membersCanInvite: false,
    canInvite: false,
    hangoutMuted: false,
    hangoutInvited: false,
    audioEnabled: true,
    hostGraceSeconds: 180,
    audioConnected: false,
    audioUrl: "",
    audioRoom: "",
    audioCanPublish: false,
    audioExpiresAtLabel: "",
    localMicMuted: true,
    speakers: [],
    raisedHands: [],
    listeners: [],
    recentReactions: [],
    minorSafeMode: isMinor,
    error,
  };
}

function emptyCreateResult(
  kind: string,
  error: string,
  audienceClamped = false,
): SpaceCreateResult {
  return {
    ok: false,
    kind,
    itemId: "",
    title: "",
    state: "",
    audience: "",
    audienceClamped,
    audioUrl: "",
    audioRoom: "",
    canPublish: false,
    message: "",
    error,
  };
}

function emptyActionResult(
  op: string,
  kind: string,
  itemId: string,
  error: string,
): SpaceActionResult {
  return {
    ok: false,
    op,
    kind,
    itemId,
    state: "",
    isInside: false,
    handRaised: false,
    myRole: "",
    localMicMuted: runtimeState.localMicMuted,
    audioUrl: "",
    audioRoom: "",
    audioCanPublish: false,
    message: "",
    error,
  };
}

function hasControlChars(text: string): boolean {
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function parseSpaceTags(raw: string): { tags: string[]; valid: boolean } {
  const tokens = raw
    .split(/[\s,、，]+/)
    .map((t) =>
      t
        .replace(/^[#＃]+/, "")
        .trim()
        .toLowerCase(),
    )
    .filter((t) => t.length > 0);
  const unique = [...new Set(tokens)];
  if (unique.length > SPACE_TAGS_MAX) {
    return { tags: [], valid: false };
  }
  for (const tag of unique) {
    const len = Array.from(tag).length;
    if (len < 1 || len > SPACE_TAG_MAX || /[#＃]/.test(tag) || hasControlChars(tag)) {
      return { tags: [], valid: false };
    }
  }
  return { tags: unique, valid: true };
}

function clampSpaceAudience(
  rawAudience: string,
  isMinor: boolean,
): { code: string; proto: SpaceAudience; clamped: boolean } {
  const clean = rawAudience.trim().toLowerCase();
  if (clean === "invited") {
    return { code: "invited", proto: SpaceAudience.INVITED, clamped: false };
  }
  if (clean === "public") {
    if (isMinor) {
      return { code: "friends", proto: SpaceAudience.FRIENDS, clamped: true };
    }
    return { code: "public", proto: SpaceAudience.PUBLIC, clamped: false };
  }
  return { code: "friends", proto: SpaceAudience.FRIENDS, clamped: false };
}

function normalizeNonce(rawCounter: number): string {
  const rand = Math.floor(Math.random() * 1_000_000_000).toString(36);
  const raw = `sp_${rawCounter}_${rand}`;
  return raw.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
}

function resolveKindAndId(
  rawKind: string,
  rawItemId: string,
): { kind: "space" | "hangout"; id: string; explicit: boolean } {
  const trimmed = rawItemId.trim();
  if (trimmed.startsWith("hangout:")) {
    return { kind: "hangout", id: trimmed.slice(8).trim(), explicit: true };
  }
  if (rawKind === "hangout") {
    return { kind: "hangout", id: trimmed, explicit: true };
  }
  if (rawKind === "space") {
    return { kind: "space", id: trimmed, explicit: true };
  }
  if (
    runtimeState.knownHangoutIds.includes(trimmed) &&
    !runtimeState.knownSpaceIds.includes(trimmed)
  ) {
    return { kind: "hangout", id: trimmed, explicit: false };
  }
  return { kind: "space", id: trimmed, explicit: false };
}

/** Loads live audio spaces, friend hangouts, upcoming spaces, and user spaces. */
export async function spacesLoadList(
  args: [string?, string?, boolean?, boolean?, number?] | unknown[],
  store: Store,
): Promise<SpacesListResult> {
  const rawMode = typeof args[0] === "string" ? args[0].trim() : "discover";
  const mode =
    rawMode === "hangouts" || rawMode === "upcoming" || rawMode === "mine" ? rawMode : "discover";
  const tag =
    typeof args[1] === "string"
      ? args[1]
          .replace(/^[#＃]+/, "")
          .trim()
          .toLowerCase()
      : "";
  const remindersOnly = args[2] === true;
  const isMinor = args[3] === true;

  syncRuntimeAccount(store);
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyListResult(mode, isMinor, "ログインが必要です。");
  }

  try {
    const configPromise = settleOptional(
      callAuthedUnary(store, SpaceService.method.getSpacesConfig, {}),
    );

    if (mode === "hangouts") {
      const [configRes, hangoutsRes] = await Promise.all([
        configPromise,
        callAuthedUnary(store, HangoutService.method.listHangouts, {}),
      ]);
      const cfg = configRes?.config;
      const hangouts = (hangoutsRes.hangouts ?? []).map((h) =>
        mapHangoutSummary(h, ctx.accountId, false),
      );
      const hangoutInvitations = (hangoutsRes.invitations ?? []).map((h) =>
        mapHangoutSummary(h, ctx.accountId, true),
      );
      for (const h of [...hangouts, ...hangoutInvitations]) recordKnownHangoutId(h.id);
      return {
        mode,
        audioEnabled: cfg ? Boolean(cfg.audioEnabled) : true,
        maxTitleLength: safeInt(cfg?.maxTitleLength) || SPACE_TITLE_MAX,
        maxTags: safeInt(cfg?.maxTags) || SPACE_TAGS_MAX,
        maxScheduleDays: safeInt(cfg?.maxScheduleDays) || 14,
        hostGraceSeconds: safeInt(cfg?.hostGraceSeconds) || 180,
        friendSpaces: [],
        publicSpaces: [],
        upcomingSpaces: [],
        mySpaces: [],
        hangouts,
        hangoutInvitations,
        friendsInRooms: [],
        popularTags: [],
        minorSafeMode: isMinor,
        error: "",
      };
    }

    if (mode === "upcoming") {
      const [configRes, upcomingRes] = await Promise.all([
        configPromise,
        callAuthedUnary(store, SpaceService.method.listUpcomingSpaces, {
          tag,
          language: "",
          remindersOnly,
          page: { limit: 30, cursor: "" },
        }),
      ]);
      const cfg = configRes?.config;
      const upcomingSpaces = (upcomingRes.spaces ?? []).map((s) =>
        mapSpaceSummary(s, ctx.accountId, false),
      );
      for (const s of upcomingSpaces) recordKnownSpaceId(s.id);
      return {
        mode,
        audioEnabled: cfg ? Boolean(cfg.audioEnabled) : true,
        maxTitleLength: safeInt(cfg?.maxTitleLength) || SPACE_TITLE_MAX,
        maxTags: safeInt(cfg?.maxTags) || SPACE_TAGS_MAX,
        maxScheduleDays: safeInt(cfg?.maxScheduleDays) || 14,
        hostGraceSeconds: safeInt(cfg?.hostGraceSeconds) || 180,
        friendSpaces: [],
        publicSpaces: [],
        upcomingSpaces,
        mySpaces: [],
        hangouts: [],
        hangoutInvitations: [],
        friendsInRooms: [],
        popularTags: [],
        minorSafeMode: isMinor,
        error: "",
      };
    }

    if (mode === "mine") {
      const [configRes, myRes] = await Promise.all([
        configPromise,
        callAuthedUnary(store, SpaceService.method.listMySpaces, {
          page: { limit: 30, cursor: "" },
        }),
      ]);
      const cfg = configRes?.config;
      const mySpaces = (myRes.spaces ?? []).map((s) => mapSpaceSummary(s, ctx.accountId, false));
      for (const s of mySpaces) recordKnownSpaceId(s.id);
      return {
        mode,
        audioEnabled: cfg ? Boolean(cfg.audioEnabled) : true,
        maxTitleLength: safeInt(cfg?.maxTitleLength) || SPACE_TITLE_MAX,
        maxTags: safeInt(cfg?.maxTags) || SPACE_TAGS_MAX,
        maxScheduleDays: safeInt(cfg?.maxScheduleDays) || 14,
        hostGraceSeconds: safeInt(cfg?.hostGraceSeconds) || 180,
        friendSpaces: [],
        publicSpaces: [],
        upcomingSpaces: [],
        mySpaces,
        hangouts: [],
        hangoutInvitations: [],
        friendsInRooms: [],
        popularTags: [],
        minorSafeMode: isMinor,
        error: "",
      };
    }

    const [
      configRes,
      publicRes,
      friendRes,
      upcomingRes,
      hangoutsRes,
      friendsInRoomsRes,
      tagsRes,
      myRes,
    ] = await Promise.all([
      configPromise,
      callAuthedUnary(store, SpaceService.method.listLiveSpaces, {
        scope: LiveScope.PUBLIC,
        tag,
        language: "",
        page: { limit: 30, cursor: "" },
      }),
      settleOptional(
        callAuthedUnary(store, SpaceService.method.listLiveSpaces, {
          scope: LiveScope.FRIENDS,
          tag: "",
          language: "",
          page: { limit: 20, cursor: "" },
        }),
      ),
      settleOptional(
        callAuthedUnary(store, SpaceService.method.listUpcomingSpaces, {
          tag,
          language: "",
          remindersOnly,
          page: { limit: 15, cursor: "" },
        }),
      ),
      settleOptional(callAuthedUnary(store, HangoutService.method.listHangouts, {})),
      settleOptional(callAuthedUnary(store, SpaceService.method.listFriendsInRooms, {})),
      settleOptional(
        callAuthedUnary(store, SpaceService.method.listPopularTags, { language: "", limit: 10 }),
      ),
      settleOptional(
        callAuthedUnary(store, SpaceService.method.listMySpaces, {
          page: { limit: 10, cursor: "" },
        }),
      ),
    ]);

    const cfg = configRes?.config;
    const friendSpaces = (friendRes?.spaces ?? [])
      .filter((s) => !tag || (s.tags ?? []).some((t) => t.toLowerCase() === tag))
      .map((s) => mapSpaceSummary(s, ctx.accountId, true));
    const friendIds = new Set(friendSpaces.map((s) => s.id));
    const publicSpaces = (publicRes.spaces ?? [])
      .filter((s) => !friendIds.has(s.id))
      .map((s) => mapSpaceSummary(s, ctx.accountId, false));
    const upcomingSpaces = (upcomingRes?.spaces ?? []).map((s) =>
      mapSpaceSummary(s, ctx.accountId, false),
    );
    const mySpaces = (myRes?.spaces ?? []).map((s) => mapSpaceSummary(s, ctx.accountId, false));
    const hangouts = (hangoutsRes?.hangouts ?? []).map((h) =>
      mapHangoutSummary(h, ctx.accountId, false),
    );
    const hangoutInvitations = (hangoutsRes?.invitations ?? []).map((h) =>
      mapHangoutSummary(h, ctx.accountId, true),
    );
    const friendsInRooms = (friendsInRoomsRes?.friends ?? []).map(mapFriendInRoom);
    const popularTags = (tagsRes?.tags ?? []).map(mapPopularTag);

    for (const s of [...friendSpaces, ...publicSpaces, ...upcomingSpaces, ...mySpaces]) {
      recordKnownSpaceId(s.id);
    }
    for (const h of [...hangouts, ...hangoutInvitations]) {
      recordKnownHangoutId(h.id);
    }
    for (const f of friendsInRooms) {
      if (f.targetKind === "hangout") recordKnownHangoutId(f.targetId);
      else recordKnownSpaceId(f.targetId);
    }

    return {
      mode,
      audioEnabled: cfg ? Boolean(cfg.audioEnabled) : true,
      maxTitleLength: safeInt(cfg?.maxTitleLength) || SPACE_TITLE_MAX,
      maxTags: safeInt(cfg?.maxTags) || SPACE_TAGS_MAX,
      maxScheduleDays: safeInt(cfg?.maxScheduleDays) || 14,
      hostGraceSeconds: safeInt(cfg?.hostGraceSeconds) || 180,
      friendSpaces,
      publicSpaces,
      upcomingSpaces,
      mySpaces,
      hangouts,
      hangoutInvitations,
      friendsInRooms,
      popularTags,
      minorSafeMode: isMinor,
      error: "",
    };
  } catch (error) {
    return emptyListResult(mode, isMinor, spacesErrorMessage(error));
  }
}

async function buildSpaceDetail(
  store: Store,
  accountId: string,
  space: Space,
  isMinor: boolean,
): Promise<SpaceDetailResult> {
  const id = space.id ?? "";
  recordKnownSpaceId(id);
  const [partRes, configRes] = await Promise.all([
    settleOptional(
      callAuthedUnary(store, SpaceService.method.listParticipants, {
        spaceId: id,
        filter: ParticipantFilter.UNSPECIFIED,
        page: { limit: 100, cursor: "" },
      }),
    ),
    settleOptional(callAuthedUnary(store, SpaceService.method.getSpacesConfig, {})),
  ]);

  const rawParticipants = partRes?.participants ?? [];
  const stageMap = new Map<string, SpaceParticipantItem>();
  const raisedHands: SpaceParticipantItem[] = [];
  const listeners: SpaceParticipantItem[] = [];

  for (const p of rawParticipants) {
    const mapped = mapSpaceParticipant(p, accountId);
    if (!mapped.userId) continue;
    if (mapped.isOnStage) {
      stageMap.set(mapped.userId, mapped);
    } else {
      listeners.push(mapped);
      if (mapped.handRaised) {
        raisedHands.push(mapped);
      }
    }
  }

  for (const p of space.stage ?? []) {
    const mapped = mapSpaceParticipant(p, accountId);
    if (mapped.userId && !stageMap.has(mapped.userId)) {
      stageMap.set(mapped.userId, mapped);
    }
  }

  const roleOrder: Record<string, number> = { host: 4, cohost: 3, speaker: 2, listener: 1 };
  const speakers = [...stageMap.values()].sort(
    (a, b) => (roleOrder[b.role] ?? 0) - (roleOrder[a.role] ?? 0),
  );

  const viewer = space.viewer;
  const viewerRole = viewer?.role ?? SpaceRole.UNSPECIFIED;
  const isHost =
    viewerRole === SpaceRole.HOST || (Boolean(accountId) && (space.host?.id ?? "") === accountId);
  const isModerator = isModeratorRole(viewerRole) || isHost;
  const isOnStage = isStageRole(viewerRole) || isHost;
  const isInside = Boolean(viewer?.inside);

  const startedAtMs = timestampToEpochMs(space.startedAt);
  const endedAtMs = timestampToEpochMs(space.endedAt);
  const durationMinutes =
    startedAtMs > 0 && endedAtMs > startedAtMs
      ? Math.max(1, Math.round((endedAtMs - startedAtMs) / 60_000))
      : 0;

  const hasSavedAudio =
    runtimeState.activeVenueKind === "space" && runtimeState.activeVenueId === id;
  const cfg = configRes?.config;

  return {
    found: true,
    kind: "space",
    id,
    title: space.title ?? "",
    emoji: "",
    tagsText: formatTagsText(space.tags),
    language: space.language ?? "",
    audience: audienceCode(space.audience),
    audienceLabel: audienceLabel(space.audience),
    state: spaceStateCode(space.state),
    stateLabel: spaceStateLabel(space.state),
    endReason: endReasonCode(space.endReason),
    endReasonLabel: endReasonLabel(space.endReason),
    hostId: space.host?.id ?? "",
    hostHandle: space.host?.handle ?? "",
    hostName: displayNameOf(space.host),
    listenerCount: safeInt(space.listenerCount),
    speakerCount: safeInt(space.speakerCount) || speakers.length,
    handCount: safeInt(space.handCount) || raisedHands.length,
    peakListeners: safeInt(space.peakListeners),
    totalListeners: safeInt(space.totalListeners),
    maxSpeakers: safeInt(space.maxSpeakers),
    memberCount: 0,
    hiddenListenerCount: safeInt(partRes?.hiddenCount),
    reminderCount: safeInt(space.reminderCount),
    scheduledAtLabel: formatRelativeDate(timestampToEpochMs(space.scheduledAt)),
    startedAtLabel: formatRelativeDate(startedAtMs),
    endedAtLabel: formatRelativeDate(endedAtMs),
    durationMinutes,
    pinText: space.pin?.text ?? "",
    pinUrl: space.pin?.url ?? "",
    isInside,
    myRole: roleCode(viewerRole),
    myRoleLabel: roleLabel(viewerRole),
    isHost,
    isModerator,
    isOnStage,
    handRaised: Boolean(viewer?.handRaised),
    stageInvited: Boolean(viewer?.stageInvited),
    reminderSet: Boolean(viewer?.reminderSet),
    invited: Boolean(viewer?.invited),
    membersCanInvite: false,
    canInvite: isModerator || (space.audience === SpaceAudience.PUBLIC && isInside),
    hangoutMuted: false,
    hangoutInvited: false,
    audioEnabled: cfg ? Boolean(cfg.audioEnabled) : true,
    hostGraceSeconds: safeInt(cfg?.hostGraceSeconds) || 180,
    audioConnected: hasSavedAudio || isInside,
    audioUrl: hasSavedAudio ? runtimeState.audioUrl : "",
    audioRoom: hasSavedAudio ? runtimeState.audioRoom : "",
    audioCanPublish: hasSavedAudio ? runtimeState.audioCanPublish : isOnStage,
    audioExpiresAtLabel: hasSavedAudio ? runtimeState.audioExpiresAtLabel : "",
    localMicMuted: hasSavedAudio ? runtimeState.localMicMuted : !isOnStage,
    speakers,
    raisedHands,
    listeners,
    recentReactions: runtimeState.recentReactions.filter((r) => r.spaceId === id),
    minorSafeMode: isMinor,
    error: "",
  };
}

async function buildHangoutDetail(
  store: Store,
  accountId: string,
  hangout: Hangout,
  isMinor: boolean,
): Promise<SpaceDetailResult> {
  const id = hangout.id ?? "";
  recordKnownHangoutId(id);
  const configRes = await settleOptional(
    callAuthedUnary(store, SpaceService.method.getSpacesConfig, {}),
  );
  const cfg = configRes?.config;
  const members = (hangout.members ?? []).map((m) => mapHangoutMember(m, accountId));
  const speakers = members.filter((m) => m.inside && m.role !== "invited");
  const listeners = members.filter((m) => !m.inside || m.role === "invited");
  const viewer = hangout.viewer;
  const isOwner =
    Boolean(viewer?.owner) || (Boolean(accountId) && (hangout.owner?.id ?? "") === accountId);
  const isInside = Boolean(viewer?.inside);
  const hangoutInvited = viewer?.state === HangoutMemberState.INVITED;
  const insideCount = safeInt(hangout.insideCount);
  const hasSavedAudio =
    runtimeState.activeVenueKind === "hangout" && runtimeState.activeVenueId === id;

  return {
    found: true,
    kind: "hangout",
    id,
    title: hangout.name ?? "",
    emoji: (hangout.emoji ?? "").trim() || "🛋️",
    tagsText: "",
    language: "",
    audience: "friends",
    audienceLabel: "ともだち・メンバー限定",
    state: insideCount > 0 ? "live" : "open",
    stateLabel: insideCount > 0 ? "通話中" : "オープン待機",
    endReason: "",
    endReasonLabel: "",
    hostId: hangout.owner?.id ?? "",
    hostHandle: hangout.owner?.handle ?? "",
    hostName: displayNameOf(hangout.owner),
    listenerCount: insideCount,
    speakerCount: speakers.length,
    handCount: 0,
    peakListeners: 0,
    totalListeners: 0,
    maxSpeakers: 0,
    memberCount: safeInt(hangout.memberCount),
    hiddenListenerCount: 0,
    reminderCount: 0,
    scheduledAtLabel: "",
    startedAtLabel: formatRelativeDate(timestampToEpochMs(hangout.lastActiveAt)),
    endedAtLabel: "",
    durationMinutes: 0,
    pinText: "",
    pinUrl: "",
    isInside,
    myRole: isOwner ? "owner" : hangoutInvited ? "invited" : "member",
    myRoleLabel: isOwner ? "オーナー" : hangoutInvited ? "招待中" : "メンバー",
    isHost: isOwner,
    isModerator: isOwner,
    isOnStage: isInside,
    handRaised: false,
    stageInvited: false,
    reminderSet: false,
    invited: hangoutInvited,
    membersCanInvite: Boolean(hangout.membersCanInvite),
    canInvite: Boolean(viewer?.canInvite) || isOwner,
    hangoutMuted: Boolean(viewer?.muted),
    hangoutInvited,
    audioEnabled: cfg ? Boolean(cfg.audioEnabled) : true,
    hostGraceSeconds: safeInt(cfg?.hostGraceSeconds) || 180,
    audioConnected: hasSavedAudio || isInside,
    audioUrl: hasSavedAudio ? runtimeState.audioUrl : "",
    audioRoom: hasSavedAudio ? runtimeState.audioRoom : "",
    audioCanPublish: hasSavedAudio ? runtimeState.audioCanPublish : isInside,
    audioExpiresAtLabel: hasSavedAudio ? runtimeState.audioExpiresAtLabel : "",
    localMicMuted: hasSavedAudio ? runtimeState.localMicMuted : !isInside,
    speakers,
    raisedHands: [],
    listeners,
    recentReactions: [],
    minorSafeMode: isMinor,
    error: "",
  };
}

/** Loads detail, stage speakers, raised hands, listeners, and audio state for a space or hangout. */
export async function spacesLoadDetail(
  args: [string?, boolean?, number?] | unknown[],
  store: Store,
): Promise<SpaceDetailResult> {
  const rawItemId = typeof args[0] === "string" ? args[0].trim() : "";
  const isMinor = args[1] === true;
  const resolved = resolveKindAndId("", rawItemId);

  syncRuntimeAccount(store);
  if (!resolved.id) {
    return emptyDetailResult("", resolved.kind, isMinor, "ルームIDが指定されていません。");
  }
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyDetailResult(resolved.id, resolved.kind, isMinor, "ログインが必要です。");
  }

  if (resolved.kind === "hangout") {
    try {
      const hangoutRes = await callAuthedUnary(store, HangoutService.method.getHangout, {
        hangoutId: resolved.id,
      });
      if (hangoutRes.hangout) {
        return buildHangoutDetail(store, ctx.accountId, hangoutRes.hangout, isMinor);
      }
    } catch (error) {
      if (resolved.explicit || !isNotFoundOrUnimplemented(error)) {
        return emptyDetailResult(resolved.id, "hangout", isMinor, spacesErrorMessage(error));
      }
    }
    try {
      const spaceRes = await callAuthedUnary(store, SpaceService.method.getSpace, {
        spaceId: resolved.id,
      });
      if (spaceRes.space) {
        return buildSpaceDetail(store, ctx.accountId, spaceRes.space, isMinor);
      }
      return emptyDetailResult(resolved.id, "space", isMinor, "このルームは見つかりませんでした。");
    } catch (error) {
      return emptyDetailResult(resolved.id, "space", isMinor, spacesErrorMessage(error));
    }
  }

  try {
    const spaceRes = await callAuthedUnary(store, SpaceService.method.getSpace, {
      spaceId: resolved.id,
    });
    if (spaceRes.space) {
      return buildSpaceDetail(store, ctx.accountId, spaceRes.space, isMinor);
    }
  } catch (error) {
    if (!isNotFoundOrUnimplemented(error)) {
      return emptyDetailResult(resolved.id, "space", isMinor, spacesErrorMessage(error));
    }
  }

  try {
    const hangoutRes = await callAuthedUnary(store, HangoutService.method.getHangout, {
      hangoutId: resolved.id,
    });
    if (hangoutRes.hangout) {
      return buildHangoutDetail(store, ctx.accountId, hangoutRes.hangout, isMinor);
    }
    return emptyDetailResult(resolved.id, "space", isMinor, "このルームは見つかりませんでした。");
  } catch (error) {
    return emptyDetailResult(resolved.id, "space", isMinor, spacesErrorMessage(error));
  }
}

/** Creates an audio space (live or scheduled) or friend hangout, clamping public visibility for minors. */
export async function spacesCreate(
  args:
    | [string?, string?, string?, string?, string?, number?, number?, string?, boolean?, boolean?]
    | unknown[],
  store: Store,
): Promise<SpaceCreateResult> {
  const mode = args[0] === "hangout" ? "hangout" : "space";
  const rawTitle = typeof args[1] === "string" ? args[1].trim() : "";
  const rawTags = typeof args[2] === "string" ? args[2] : "";
  const language = typeof args[3] === "string" ? args[3].trim() : "";
  const rawAudience = typeof args[4] === "string" ? args[4] : "friends";
  const scheduleMinutes = safeInt(typeof args[5] === "number" ? args[5] : Number(args[5] ?? 0));
  const nowMs = typeof args[6] === "number" ? args[6] : Number(args[6] ?? 0);
  const rawEmoji = typeof args[7] === "string" ? args[7].trim() : "";
  const membersCanInvite = args[8] !== false;
  const isMinor = args[9] === true;

  syncRuntimeAccount(store);
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyCreateResult(mode, "ログインが必要です。");
  }

  if (mode === "hangout") {
    const nameLen = Array.from(rawTitle).length;
    if (nameLen < 1 || nameLen > HANGOUT_NAME_MAX || hasControlChars(rawTitle)) {
      return emptyCreateResult("hangout", "たまり場の名前は1〜40文字で入力してください。");
    }
    try {
      const res = await callAuthedUnary(store, HangoutService.method.createHangout, {
        name: rawTitle,
        emoji: rawEmoji || "🛋️",
        membersCanInvite,
        inviteeIds: [],
      });
      const hangout = res.hangout;
      const hangoutId = hangout?.id ?? "";
      if (!hangoutId) {
        return emptyCreateResult("hangout", "たまり場の作成に失敗しました。");
      }
      recordKnownHangoutId(hangoutId);
      return {
        ok: true,
        kind: "hangout",
        itemId: hangoutId,
        title: hangout?.name ?? rawTitle,
        state: "open",
        audience: "friends",
        audienceClamped: false,
        audioUrl: "",
        audioRoom: "",
        canPublish: true,
        message: "たまり場をつくりました！",
        error: "",
      };
    } catch (error) {
      return emptyCreateResult("hangout", spacesErrorMessage(error));
    }
  }

  const titleLen = Array.from(rawTitle).length;
  if (titleLen < 1 || titleLen > SPACE_TITLE_MAX || hasControlChars(rawTitle)) {
    return emptyCreateResult("space", "タイトルは1〜80文字で入力してください。");
  }

  const parsedTags = parseSpaceTags(rawTags);
  if (!parsedTags.valid) {
    return emptyCreateResult("space", "タグは5個まで・各30文字以内で入力してください。");
  }

  const clamped = clampSpaceAudience(rawAudience, isMinor);

  let scheduledAt: { seconds: bigint; nanos: number } | undefined;
  if (scheduleMinutes > 0) {
    if (!Number.isFinite(nowMs) || nowMs <= 0) {
      return emptyCreateResult(
        "space",
        "予約日時の計算に必要な現在時刻を取得できませんでした。",
        clamped.clamped,
      );
    }
    const targetMs = nowMs + Math.max(2, scheduleMinutes) * 60_000;
    scheduledAt = epochMsToTimestamp(targetMs);
  }

  try {
    const res = await callAuthedUnary(store, SpaceService.method.createSpace, {
      title: rawTitle,
      tags: parsedTags.tags,
      language,
      audience: clamped.proto,
      scheduledAt,
      inviteeIds: [],
    });
    const space = res.space;
    const spaceId = space?.id ?? "";
    if (!spaceId) {
      return emptyCreateResult("space", "音声スペースの作成に失敗しました。", clamped.clamped);
    }
    recordKnownSpaceId(spaceId);
    if (res.credentials) {
      saveActiveCredentials("space", spaceId, res.credentials, false);
    }
    const msg = clamped.clamped
      ? "未成年保護モードにより公開範囲を「ともだち限定」に調整して作成しました！"
      : scheduledAt
        ? "音声スペースを予約しました！"
        : "音声スペースを開きました！";

    return {
      ok: true,
      kind: "space",
      itemId: spaceId,
      title: space?.title ?? rawTitle,
      state: spaceStateCode(space?.state) || (scheduledAt ? "scheduled" : "live"),
      audience: clamped.code,
      audienceClamped: clamped.clamped,
      audioUrl: res.credentials?.url ?? "",
      audioRoom: res.credentials?.room ?? "",
      canPublish: Boolean(res.credentials?.canPublish ?? !scheduledAt),
      message: msg,
      error: "",
    };
  } catch (error) {
    return emptyCreateResult("space", spacesErrorMessage(error), clamped.clamped);
  }
}

/** Joins a live audio space or friend hangout and stores LiveKit AudioCredentials. */
export async function spacesJoin(
  args: [string?, string?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const rawKind = typeof args[0] === "string" ? args[0].trim() : "";
  const rawId = typeof args[1] === "string" ? args[1].trim() : "";
  const resolved = resolveKindAndId(rawKind, rawId);

  syncRuntimeAccount(store);
  if (!resolved.id) {
    return emptyActionResult("join", resolved.kind, "", "ルームIDが指定されていません。");
  }
  if (!activeAuthContext(store)) {
    return emptyActionResult("join", resolved.kind, resolved.id, "ログインが必要です。");
  }

  try {
    if (resolved.kind === "hangout") {
      const res = await callAuthedUnary(store, HangoutService.method.joinHangout, {
        hangoutId: resolved.id,
      });
      recordKnownHangoutId(resolved.id);
      saveActiveCredentials("hangout", resolved.id, res.credentials, false);
      return {
        ok: true,
        op: "join",
        kind: "hangout",
        itemId: resolved.id,
        state: (res.hangout?.insideCount ?? 0) > 0 ? "live" : "open",
        isInside: true,
        handRaised: false,
        myRole: res.hangout?.viewer?.owner ? "owner" : "member",
        localMicMuted: false,
        audioUrl: res.credentials?.url ?? "",
        audioRoom: res.credentials?.room ?? "",
        audioCanPublish: Boolean(res.credentials?.canPublish ?? true),
        message: "たまり場に入りました！",
        error: "",
      };
    }

    const res = await callAuthedUnary(store, SpaceService.method.joinSpace, {
      spaceId: resolved.id,
    });
    recordKnownSpaceId(resolved.id);
    const myRole = roleCode(res.me?.role ?? res.space?.viewer?.role);
    const canPublish = Boolean(res.credentials?.canPublish) || isStageRole(res.me?.role);
    saveActiveCredentials("space", resolved.id, res.credentials, !canPublish);
    return {
      ok: true,
      op: "join",
      kind: "space",
      itemId: resolved.id,
      state: spaceStateCode(res.space?.state) || "live",
      isInside: true,
      handRaised: Boolean(res.space?.viewer?.handRaised),
      myRole,
      localMicMuted: !canPublish,
      audioUrl: res.credentials?.url ?? "",
      audioRoom: res.credentials?.room ?? "",
      audioCanPublish: canPublish,
      message: canPublish ? "ステージに入室しました！" : "リスナーとして入室しました。",
      error: "",
    };
  } catch (error) {
    return emptyActionResult("join", resolved.kind, resolved.id, spacesErrorMessage(error));
  }
}

/** Leaves an active audio space or hangout. */
export async function spacesLeave(
  args: [string?, string?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const rawKind = typeof args[0] === "string" ? args[0].trim() : "";
  const rawId = typeof args[1] === "string" ? args[1].trim() : "";
  const resolved = resolveKindAndId(rawKind, rawId);

  syncRuntimeAccount(store);
  if (!resolved.id) {
    return emptyActionResult("leave", resolved.kind, "", "ルームIDが指定されていません。");
  }
  if (!activeAuthContext(store)) {
    return emptyActionResult("leave", resolved.kind, resolved.id, "ログインが必要です。");
  }

  try {
    if (resolved.kind === "hangout") {
      await callAuthedUnary(store, HangoutService.method.leaveHangout, {
        hangoutId: resolved.id,
      });
    } else {
      await callAuthedUnary(store, SpaceService.method.leaveSpace, {
        spaceId: resolved.id,
      });
    }
    if (runtimeState.activeVenueId === resolved.id) {
      clearActiveVenue();
    }
    return {
      ok: true,
      op: "leave",
      kind: resolved.kind,
      itemId: resolved.id,
      state: "",
      isInside: false,
      handRaised: false,
      myRole: "",
      localMicMuted: true,
      audioUrl: "",
      audioRoom: "",
      audioCanPublish: false,
      message: "ルームから退出しました。",
      error: "",
    };
  } catch (error) {
    return emptyActionResult("leave", resolved.kind, resolved.id, spacesErrorMessage(error));
  }
}

/** Raises or lowers the caller's hand in a live audio space. */
export async function spacesSetHandRaised(
  args: [string?, boolean?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const spaceId = typeof args[0] === "string" ? args[0].trim() : "";
  const raised = args[1] === true;

  syncRuntimeAccount(store);
  if (!spaceId) {
    return emptyActionResult("hand", "space", "", "スペースIDが指定されていません。");
  }
  if (!activeAuthContext(store)) {
    return emptyActionResult("hand", "space", spaceId, "ログインが必要です。");
  }

  try {
    const res = await callAuthedUnary(store, SpaceService.method.setHandRaised, {
      spaceId,
      raised,
    });
    const handIsUp = res.me ? Boolean(res.me.handRaisedAt) || raised : raised;
    return {
      ok: true,
      op: "hand",
      kind: "space",
      itemId: spaceId,
      state: "live",
      isInside: true,
      handRaised: raised ? handIsUp : false,
      myRole: roleCode(res.me?.role),
      localMicMuted: runtimeState.localMicMuted,
      audioUrl: runtimeState.audioUrl,
      audioRoom: runtimeState.audioRoom,
      audioCanPublish: runtimeState.audioCanPublish,
      message: raised ? "手をあげました！" : "手をおろしました。",
      error: "",
    };
  } catch (error) {
    return emptyActionResult("hand", "space", spaceId, spacesErrorMessage(error));
  }
}

/** Accepts or declines a stage invitation sent by a moderator. */
export async function spacesRespondStageInvite(
  args: [string?, boolean?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const spaceId = typeof args[0] === "string" ? args[0].trim() : "";
  const accept = args[1] === true;

  syncRuntimeAccount(store);
  if (!spaceId) {
    return emptyActionResult("stage_invite_reply", "space", "", "スペースIDが指定されていません。");
  }
  if (!activeAuthContext(store)) {
    return emptyActionResult("stage_invite_reply", "space", spaceId, "ログインが必要です。");
  }

  try {
    const res = await callAuthedUnary(store, SpaceService.method.respondToStageInvite, {
      spaceId,
      accept,
    });
    const newRole = roleCode(res.me?.role);
    const onStage = accept && (isStageRole(res.me?.role) || Boolean(res.credentials?.canPublish));
    if (res.credentials) {
      saveActiveCredentials("space", spaceId, res.credentials, !onStage);
    } else if (runtimeState.activeVenueId === spaceId && onStage) {
      runtimeState.audioCanPublish = true;
      runtimeState.localMicMuted = false;
    }
    return {
      ok: true,
      op: "stage_invite_reply",
      kind: "space",
      itemId: spaceId,
      state: "live",
      isInside: true,
      handRaised: false,
      myRole: newRole,
      localMicMuted: !onStage,
      audioUrl: res.credentials?.url ?? runtimeState.audioUrl,
      audioRoom: res.credentials?.room ?? runtimeState.audioRoom,
      audioCanPublish: onStage,
      message: accept
        ? "ステージに上がりました！マイクをオンにして話せます。"
        : "ステージへの招待を辞退しました。",
      error: "",
    };
  } catch (error) {
    return emptyActionResult("stage_invite_reply", "space", spaceId, spacesErrorMessage(error));
  }
}

/** Executes moderator and stage controls: promote/invite, demote/step-down, mute, cohost, transfer, kick/ban/unban. */
export async function spacesStageControl(
  args: [string?, string?, string?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const op = typeof args[0] === "string" ? args[0].trim() : "";
  const spaceId = typeof args[1] === "string" ? args[1].trim() : "";
  const userId = typeof args[2] === "string" ? args[2].trim() : "";

  syncRuntimeAccount(store);
  if (!spaceId) {
    return emptyActionResult(op, "space", "", "スペースIDが指定されていません。");
  }
  if (!activeAuthContext(store)) {
    return emptyActionResult(op, "space", spaceId, "ログインが必要です。");
  }

  const needsTarget = op !== "to_audience" && op !== "demote" && op !== "step_down";
  if (needsTarget && !userId) {
    return emptyActionResult(op, "space", spaceId, "対象ユーザーが指定されていません。");
  }

  try {
    if (op === "invite_stage" || op === "promote") {
      const res = await callAuthedUnary(store, SpaceService.method.inviteToStage, {
        spaceId,
        userId,
      });
      return {
        ok: true,
        op,
        kind: "space",
        itemId: spaceId,
        state: "live",
        isInside: true,
        handRaised: false,
        myRole: "",
        localMicMuted: runtimeState.localMicMuted,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: res.onStage ? "ステージに上げました！" : "ステージへ招待を送りました。",
        error: "",
      };
    }

    if (op === "to_audience" || op === "demote" || op === "step_down") {
      const target = op === "step_down" ? "" : userId;
      await callAuthedUnary(store, SpaceService.method.moveToAudience, {
        spaceId,
        userId: target,
      });
      if (!target && runtimeState.activeVenueId === spaceId) {
        runtimeState.audioCanPublish = false;
        runtimeState.localMicMuted = true;
      }
      return {
        ok: true,
        op,
        kind: "space",
        itemId: spaceId,
        state: "live",
        isInside: true,
        handRaised: false,
        myRole: target ? "" : "listener",
        localMicMuted: target ? runtimeState.localMicMuted : true,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: target ? "オーディエンスにもどしました。" : "ステージから降りました。",
        error: "",
      };
    }

    if (op === "mute") {
      const res = await callAuthedUnary(store, SpaceService.method.muteSpeaker, {
        spaceId,
        userId,
      });
      const mutedTracks = safeInt(res.mutedTracks);
      return {
        ok: true,
        op,
        kind: "space",
        itemId: spaceId,
        state: "live",
        isInside: true,
        handRaised: false,
        myRole: "",
        localMicMuted: runtimeState.localMicMuted,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message:
          mutedTracks > 0 ? "スピーカーをミュートしました。" : "スピーカーはすでにミュート中です。",
        error: "",
      };
    }

    if (op === "make_cohost" || op === "remove_cohost") {
      const cohost = op === "make_cohost";
      await callAuthedUnary(store, SpaceService.method.setCohost, {
        spaceId,
        userId,
        cohost,
      });
      return {
        ok: true,
        op,
        kind: "space",
        itemId: spaceId,
        state: "live",
        isInside: true,
        handRaised: false,
        myRole: "",
        localMicMuted: runtimeState.localMicMuted,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: cohost ? "共同ホストに設定しました！" : "共同ホストを解除しました。",
        error: "",
      };
    }

    if (op === "transfer_host") {
      await callAuthedUnary(store, SpaceService.method.transferHost, { spaceId, userId });
      return {
        ok: true,
        op,
        kind: "space",
        itemId: spaceId,
        state: "live",
        isInside: true,
        handRaised: false,
        myRole: "cohost",
        localMicMuted: runtimeState.localMicMuted,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: "ホスト権限を譲りました。",
        error: "",
      };
    }

    if (op === "kick" || op === "ban") {
      const ban = op === "ban";
      await callAuthedUnary(store, SpaceService.method.removeParticipant, {
        spaceId,
        userId,
        ban,
      });
      return {
        ok: true,
        op,
        kind: "space",
        itemId: spaceId,
        state: "live",
        isInside: true,
        handRaised: false,
        myRole: "",
        localMicMuted: runtimeState.localMicMuted,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: ban ? "参加者をBANしました。" : "参加者を退出させました。",
        error: "",
      };
    }

    if (op === "unban") {
      await callAuthedUnary(store, SpaceService.method.unbanUser, { spaceId, userId });
      return {
        ok: true,
        op,
        kind: "space",
        itemId: spaceId,
        state: "live",
        isInside: true,
        handRaised: false,
        myRole: "",
        localMicMuted: runtimeState.localMicMuted,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: "BANを解除しました。",
        error: "",
      };
    }

    return emptyActionResult(op, "space", spaceId, "未対応のステージ操作です。");
  } catch (error) {
    return emptyActionResult(op, "space", spaceId, spacesErrorMessage(error));
  }
}

/** Sends an emoji reaction burst inside a live audio space. */
export async function spacesSendReaction(
  args: [string?, string?, number?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const spaceId = typeof args[0] === "string" ? args[0].trim() : "";
  const emoji = typeof args[1] === "string" ? args[1].trim() : "";
  const nowMs = typeof args[2] === "number" ? args[2] : Number(args[2] ?? 0);

  syncRuntimeAccount(store);
  if (!spaceId) {
    return emptyActionResult("reaction", "space", "", "スペースIDが指定されていません。");
  }
  if (!emoji) {
    return emptyActionResult("reaction", "space", spaceId, "絵文字を選択してください。");
  }
  if (!activeAuthContext(store)) {
    return emptyActionResult("reaction", "space", spaceId, "ログインが必要です。");
  }

  runtimeState.reactionSeq += 1;
  const nonce = normalizeNonce(runtimeState.reactionSeq);

  try {
    await callAuthedUnary(store, SpaceService.method.sendReaction, {
      spaceId,
      emoji,
      nonce,
    });
    const record: SpaceReactionRecord = {
      id: `${runtimeState.reactionSeq}_${nonce}`,
      spaceId,
      emoji,
      nonce,
      sentAtLabel: formatRelativeDate(nowMs),
    };
    runtimeState.recentReactions = [record, ...runtimeState.recentReactions.slice(0, 19)];
    return {
      ok: true,
      op: "reaction",
      kind: "space",
      itemId: spaceId,
      state: "live",
      isInside: true,
      handRaised: false,
      myRole: "",
      localMicMuted: runtimeState.localMicMuted,
      audioUrl: "",
      audioRoom: "",
      audioCanPublish: false,
      message: `${emoji} を送りました！`,
      error: "",
    };
  } catch (error) {
    return emptyActionResult("reaction", "space", spaceId, spacesErrorMessage(error));
  }
}

/** Pins or unpins a room note/link message at the top of an audio space (moderator only). */
export async function spacesSetPin(
  args: [string?, string?, string?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const spaceId = typeof args[0] === "string" ? args[0].trim() : "";
  const text = typeof args[1] === "string" ? args[1].trim() : "";
  const url = typeof args[2] === "string" ? args[2].trim() : "";

  syncRuntimeAccount(store);
  if (!spaceId) {
    return emptyActionResult("pin", "space", "", "スペースIDが指定されていません。");
  }
  if (!activeAuthContext(store)) {
    return emptyActionResult("pin", "space", spaceId, "ログインが必要です。");
  }
  if (Array.from(text).length > PIN_TEXT_MAX) {
    return emptyActionResult(
      "pin",
      "space",
      spaceId,
      "メッセージは200文字以内で入力してください。",
    );
  }
  if (url && (url.length > PIN_URL_MAX || !/^https?:\/\//i.test(url))) {
    return emptyActionResult(
      "pin",
      "space",
      spaceId,
      "リンクURLは http(s):// 形式で入力してください。",
    );
  }

  try {
    const res = await callAuthedUnary(store, SpaceService.method.setPin, {
      spaceId,
      text,
      url,
    });
    const isClear = text === "" && url === "";
    return {
      ok: true,
      op: "pin",
      kind: "space",
      itemId: spaceId,
      state: spaceStateCode(res.space?.state) || "live",
      isInside: Boolean(res.space?.viewer?.inside),
      handRaised: Boolean(res.space?.viewer?.handRaised),
      myRole: roleCode(res.space?.viewer?.role),
      localMicMuted: runtimeState.localMicMuted,
      audioUrl: "",
      audioRoom: "",
      audioCanPublish: false,
      message: isClear ? "ピン留めメッセージを解除しました。" : "メッセージをピン留めしました！",
      error: "",
    };
  } catch (error) {
    return emptyActionResult("pin", "space", spaceId, spacesErrorMessage(error));
  }
}

/** Manages room & hangout lifecycle: start, cancel, end, delete, reminders, hangout invite response, mute, quit. */
export async function spacesManageRoom(
  args: [string?, string?, string?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const op = typeof args[0] === "string" ? args[0].trim() : "";
  const rawKind = typeof args[1] === "string" ? args[1].trim() : "";
  const rawId = typeof args[2] === "string" ? args[2].trim() : "";
  const resolved = resolveKindAndId(rawKind, rawId);

  syncRuntimeAccount(store);
  if (!resolved.id) {
    return emptyActionResult(op, resolved.kind, "", "ルームIDが指定されていません。");
  }
  if (!activeAuthContext(store)) {
    return emptyActionResult(op, resolved.kind, resolved.id, "ログインが必要です。");
  }

  try {
    if (op === "start") {
      const res = await callAuthedUnary(store, SpaceService.method.startSpace, {
        spaceId: resolved.id,
      });
      if (res.credentials) {
        saveActiveCredentials("space", resolved.id, res.credentials, false);
      }
      return {
        ok: true,
        op,
        kind: "space",
        itemId: resolved.id,
        state: spaceStateCode(res.space?.state) || "live",
        isInside: true,
        handRaised: false,
        myRole: "host",
        localMicMuted: false,
        audioUrl: res.credentials?.url ?? "",
        audioRoom: res.credentials?.room ?? "",
        audioCanPublish: Boolean(res.credentials?.canPublish ?? true),
        message: "音声スペースを開始しました！",
        error: "",
      };
    }

    if (op === "cancel") {
      const res = await callAuthedUnary(store, SpaceService.method.cancelSpace, {
        spaceId: resolved.id,
      });
      if (runtimeState.activeVenueId === resolved.id) {
        clearActiveVenue();
      }
      return {
        ok: true,
        op,
        kind: "space",
        itemId: resolved.id,
        state: spaceStateCode(res.space?.state) || "cancelled",
        isInside: false,
        handRaised: false,
        myRole: "host",
        localMicMuted: true,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: "予約していたスペースを中止しました。",
        error: "",
      };
    }

    if (op === "end") {
      const res = await callAuthedUnary(store, SpaceService.method.endSpace, {
        spaceId: resolved.id,
      });
      if (runtimeState.activeVenueId === resolved.id) {
        clearActiveVenue();
      }
      return {
        ok: true,
        op,
        kind: "space",
        itemId: resolved.id,
        state: spaceStateCode(res.space?.state) || "ended",
        isInside: false,
        handRaised: false,
        myRole: "host",
        localMicMuted: true,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: "音声スペースを終了しました。おつかれさまでした！",
        error: "",
      };
    }

    if (op === "delete") {
      if (resolved.kind === "hangout") {
        await callAuthedUnary(store, HangoutService.method.deleteHangout, {
          hangoutId: resolved.id,
        });
      } else {
        await callAuthedUnary(store, SpaceService.method.deleteSpace, {
          spaceId: resolved.id,
        });
      }
      if (runtimeState.activeVenueId === resolved.id) {
        clearActiveVenue();
      }
      return {
        ok: true,
        op,
        kind: resolved.kind,
        itemId: resolved.id,
        state: "ended",
        isInside: false,
        handRaised: false,
        myRole: "",
        localMicMuted: true,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message:
          resolved.kind === "hangout" ? "たまり場を削除しました。" : "スペース履歴を削除しました。",
        error: "",
      };
    }

    if (op === "remind_on" || op === "remind_off") {
      const remind = op === "remind_on";
      await callAuthedUnary(store, SpaceService.method.setReminder, {
        spaceId: resolved.id,
        remind,
      });
      return {
        ok: true,
        op,
        kind: "space",
        itemId: resolved.id,
        state: "scheduled",
        isInside: false,
        handRaised: false,
        myRole: "",
        localMicMuted: true,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: remind ? "開始リマインドを設定しました！" : "リマインドを解除しました。",
        error: "",
      };
    }

    if (op === "accept_hangout" || op === "decline_hangout") {
      const accept = op === "accept_hangout";
      await callAuthedUnary(store, HangoutService.method.respondToHangoutInvite, {
        hangoutId: resolved.id,
        accept,
      });
      recordKnownHangoutId(resolved.id);
      return {
        ok: true,
        op,
        kind: "hangout",
        itemId: resolved.id,
        state: "open",
        isInside: false,
        handRaised: false,
        myRole: accept ? "member" : "",
        localMicMuted: true,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: accept ? "たまり場に参加しました！" : "招待を辞退しました。",
        error: "",
      };
    }

    if (op === "mute_hangout" || op === "unmute_hangout") {
      const muted = op === "mute_hangout";
      await callAuthedUnary(store, HangoutService.method.setHangoutMuted, {
        hangoutId: resolved.id,
        muted,
      });
      return {
        ok: true,
        op,
        kind: "hangout",
        itemId: resolved.id,
        state: "open",
        isInside: runtimeState.activeVenueId === resolved.id,
        handRaised: false,
        myRole: "",
        localMicMuted: runtimeState.localMicMuted,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: muted ? "たまり場の通知をオフにしました。" : "たまり場の通知をオンにしました。",
        error: "",
      };
    }

    if (op === "quit") {
      await callAuthedUnary(store, HangoutService.method.quitHangout, {
        hangoutId: resolved.id,
      });
      if (runtimeState.activeVenueId === resolved.id) {
        clearActiveVenue();
      }
      return {
        ok: true,
        op,
        kind: "hangout",
        itemId: resolved.id,
        state: "open",
        isInside: false,
        handRaised: false,
        myRole: "",
        localMicMuted: true,
        audioUrl: "",
        audioRoom: "",
        audioCanPublish: false,
        message: "たまり場から抜けました。",
        error: "",
      };
    }

    return emptyActionResult(op, resolved.kind, resolved.id, "未対応のルーム操作です。");
  } catch (error) {
    return emptyActionResult(op, resolved.kind, resolved.id, spacesErrorMessage(error));
  }
}

/** Toggles local microphone mute state in the Phase 3 LiveKit placeholder state. */
export async function spacesToggleLocalMic(
  args: [string?, boolean?] | unknown[],
  store: Store,
): Promise<SpaceActionResult> {
  const itemId = typeof args[0] === "string" ? args[0].trim() : "";
  const muted = args[1] === true;

  syncRuntimeAccount(store);
  if (!activeAuthContext(store)) {
    return emptyActionResult("local_mic", "space", itemId, "ログインが必要です。");
  }

  runtimeState.localMicMuted = muted;
  return {
    ok: true,
    op: "local_mic",
    kind: runtimeState.activeVenueKind || "space",
    itemId,
    state: "live",
    isInside: runtimeState.activeVenueId === itemId,
    handRaised: false,
    myRole: "",
    localMicMuted: muted,
    audioUrl: runtimeState.audioUrl,
    audioRoom: runtimeState.audioRoom,
    audioCanPublish: runtimeState.audioCanPublish,
    message: muted ? "マイクをミュートしました。" : "マイクをオンにしました。",
    error: "",
  };
}

export const spacesHandlers = {
  spacesLoadList,
  spacesLoadDetail,
  spacesCreate,
  spacesJoin,
  spacesLeave,
  spacesSetHandRaised,
  spacesRespondStageInvite,
  spacesStageControl,
  spacesSendReaction,
  spacesSetPin,
  spacesManageRoom,
  spacesToggleLocalMic,
} as const;
