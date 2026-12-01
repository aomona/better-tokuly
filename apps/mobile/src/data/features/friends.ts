import type { Store } from "../../../app.contract.d.ts";
import { Relationship } from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import {
  type Friend,
  type FriendRequest,
  FriendRequestDirection,
  FriendService,
  FriendSource,
  type Suggestion,
} from "../../../gen/tokuly/social/v1/social_pb.ts";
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

export interface FriendItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  verified: boolean;
  bot: boolean;
  nickname: string;
  favorite: boolean;
  bestFriendRank: number;
  muted: boolean;
  online: boolean;
  statusEmoji: string;
  statusText: string;
  friendsSinceLabel: string;
  lastSeenLabel: string;
}

export interface FriendsListResult {
  friends: FriendItem[];
  total: number;
  error: string;
}

export interface FriendRequestItem {
  id: string;
  direction: string;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  message: string;
  sourceLabel: string;
  mutualCount: number;
  mutualNames: string;
  createdAtLabel: string;
}

export interface FriendsRequestsResult {
  incoming: FriendRequestItem[];
  outgoing: FriendRequestItem[];
  incomingCount: number;
  error: string;
}

export interface FriendsSendResult {
  ok: boolean;
  status: string;
  error: string;
}

export type FriendsActionResult = ReplyShape;

export interface FriendSuggestionItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  reason: string;
  reasonLabel: string;
  mutualCount: number;
  mutualNames: string;
}

export interface FriendsSuggestionsResult {
  suggestions: FriendSuggestionItem[];
  error: string;
}

export interface FriendsInviteResult {
  code: string;
  url: string;
  introCount: number;
  error: string;
}

export interface FriendsRuntimeSnapshot {
  accountId: string;
  friendIds: string[];
  incomingCount: number;
  lastInviteCode: string;
  lastInviteUrl: string;
}

const runtimeState: FriendsRuntimeSnapshot = {
  accountId: "",
  friendIds: [],
  incomingCount: 0,
  lastInviteCode: "",
  lastInviteUrl: "",
};

function resetFriendsRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.friendIds = [];
  runtimeState.incomingCount = 0;
  runtimeState.lastInviteCode = "";
  runtimeState.lastInviteUrl = "";
}

function syncRuntimeAccount(store: Store): void {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetFriendsRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
}

registerForget("friends", () => {
  resetFriendsRuntimeState();
});

export function getFriendsRuntimeSnapshotForTests(): FriendsRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    friendIds: [...runtimeState.friendIds],
    incomingCount: runtimeState.incomingCount,
    lastInviteCode: runtimeState.lastInviteCode,
    lastInviteUrl: runtimeState.lastInviteUrl,
  };
}

const FRIENDS_ERROR_MESSAGES_JA: Record<string, string> = {
  MISSING_TARGET: "追加するユーザーを指定してください。",
  USER_NOT_FOUND: "ユーザーが見つかりませんでした。",
  CANNOT_FRIEND_SELF: "自分自身にはリクエストを送れません。",
  USER_BLOCKED: "ブロック中のユーザーにはリクエストを送れません。",
  ALREADY_FRIENDS: "すでにともだちです。",
  FRIEND_REQUESTS_RESTRICTED: "相手のプライバシー設定によりリクエストを送れません。",
  FRIEND_LIMIT_REACHED: "ともだち数の上限に達しています。",
  TOO_MANY_PENDING_REQUESTS: "保留中のリクエストが多すぎます。",
  MESSAGE_TOO_LONG: "メッセージが長すぎます。",
  REQUEST_CHANGED: "相手のリクエスト状態が変わりました。もう一度試してください。",
  REQUEST_NOT_FOUND: "リクエストが見つかりませんでした。",
  NOT_FRIENDS: "ともだちではありません。",
  INVITE_NOT_FOUND: "招待リンクが見つかりませんでした。",
  QUERY_TOO_LONG: "検索キーワードが長すぎます。",
};

function friendsReadError(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = FRIENDS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function friendsActionError(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = FRIENDS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return { ok: false, error: mapped };
  }
  return errReply(error);
}

function friendSourceLabel(source: FriendSource): string {
  switch (source) {
    case FriendSource.HANDLE:
      return "ハンドル";
    case FriendSource.QR:
      return "QRコード";
    case FriendSource.INVITE_LINK:
      return "招待リンク";
    case FriendSource.NEARBY:
      return "近くの人";
    case FriendSource.BUMP:
      return "Bump";
    case FriendSource.SUGGESTION:
      return "おすすめ";
    case FriendSource.CONTACTS:
      return "連絡先";
    case FriendSource.PROFILE:
      return "プロフィール";
    default:
      return "";
  }
}

function suggestionReasonLabel(reason: string): string {
  switch (reason) {
    case "FRIEND_OF_FRIEND":
      return "ともだちのともだち";
    case "CONTACT":
      return "連絡先から";
    case "INVITED_BY":
      return "あなたを招待した人";
    case "INVITED":
      return "招待リンクから参加";
    case "SAME_SCHOOL":
      return "同じ学校";
    case "NEARBY_OFTEN":
      return "よく近くにいる人";
    default:
      return "おすすめのユーザー";
  }
}

function formatMutualNames(
  mutualFriends: ReadonlyArray<{ displayName: string; handle: string }>,
  mutualCount: number,
): string {
  if (mutualCount <= 0) return "";
  const names = mutualFriends
    .map((u) => u.displayName || (u.handle ? `@${u.handle}` : ""))
    .filter((n) => n.length > 0);
  if (names.length === 0) {
    return `共通のともだち ${mutualCount}人`;
  }
  const more = Math.max(0, mutualCount - names.length);
  if (more > 0) {
    return `${names.join("、")}ほか${more}人と共通のともだち`;
  }
  return `${names.join("、")}と共通のともだち`;
}

function toFriendItem(friend: Friend): FriendItem {
  const u = friend.user;
  const handle = u?.handle ?? "";
  const displayName = (u?.displayName ?? "") || (handle ? `@${handle}` : "不明なユーザー");
  return {
    userId: u?.id ?? "",
    handle,
    displayName,
    avatarUrl: u?.avatar?.url ?? "",
    verified: Boolean(u?.verified),
    bot: Boolean(u?.bot),
    nickname: friend.nickname ?? "",
    favorite: Boolean(friend.favorite),
    bestFriendRank: safeInt(friend.bestFriendRank),
    muted: Boolean(friend.muted),
    online: Boolean(friend.online),
    statusEmoji: friend.status?.emoji ?? "",
    statusText: friend.status?.text ?? "",
    friendsSinceLabel: formatRelativeDate(timestampToEpochMs(friend.friendsSince)),
    lastSeenLabel: formatRelativeDate(timestampToEpochMs(friend.lastSeenAt)),
  };
}

function toFriendRequestItem(
  req: FriendRequest,
  direction: "incoming" | "outgoing",
): FriendRequestItem {
  const peer = direction === "incoming" ? req.from : req.to;
  const handle = peer?.handle ?? "";
  const displayName = (peer?.displayName ?? "") || (handle ? `@${handle}` : "不明なユーザー");
  const mutualCount = safeInt(req.mutualFriendCount);
  return {
    id: req.id ?? "",
    direction,
    userId: peer?.id ?? "",
    handle,
    displayName,
    avatarUrl: peer?.avatar?.url ?? "",
    message: req.message ?? "",
    sourceLabel: friendSourceLabel(req.source),
    mutualCount,
    mutualNames: formatMutualNames(req.mutualFriends ?? [], mutualCount),
    createdAtLabel: formatRelativeDate(timestampToEpochMs(req.createdAt)),
  };
}

function toSuggestionItem(s: Suggestion): FriendSuggestionItem {
  const u = s.user;
  const handle = u?.handle ?? "";
  const displayName = (u?.displayName ?? "") || (handle ? `@${handle}` : "不明なユーザー");
  const mutualCount = safeInt(s.mutualFriendCount);
  const reason = s.reason ?? "";
  return {
    userId: u?.id ?? "",
    handle,
    displayName,
    avatarUrl: u?.avatar?.url ?? "",
    reason,
    reasonLabel: suggestionReasonLabel(reason),
    mutualCount,
    mutualNames: formatMutualNames(s.mutualFriends ?? [], mutualCount),
  };
}

function sourceFromMode(mode: string): FriendSource {
  switch (mode) {
    case "suggestion":
      return FriendSource.SUGGESTION;
    case "invite":
      return FriendSource.INVITE_LINK;
    case "qr":
      return FriendSource.QR;
    case "nearby":
      return FriendSource.NEARBY;
    case "bump":
      return FriendSource.BUMP;
    case "userId":
      return FriendSource.PROFILE;
    default:
      return FriendSource.HANDLE;
  }
}

export async function friendsLoadList(
  args: [number, string] | [string] | [],
  store: Store,
): Promise<FriendsListResult> {
  const query =
    typeof args[1] === "string"
      ? args[1].trim()
      : typeof args[0] === "string"
        ? args[0].trim()
        : "";
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, FriendService.method.listFriends, {
      userId: "",
      query,
      page: { limit: 100, cursor: "" },
    });
    const friends = (res.friends ?? [])
      .filter((f) => Boolean(f.user?.id || f.user?.handle))
      .map(toFriendItem);
    const total = safeInt(res.total) > 0 ? safeInt(res.total) : friends.length;
    if (!query) {
      runtimeState.friendIds = friends.map((f) => f.userId).filter((id) => id.length > 0);
    }
    return { friends, total, error: "" };
  } catch (error) {
    return { friends: [], total: 0, error: friendsReadError(error) };
  }
}

export async function friendsLoadRequests(
  _args: [number] | [],
  store: Store,
): Promise<FriendsRequestsResult> {
  try {
    syncRuntimeAccount(store);
    const [inRes, outRes] = await Promise.all([
      callAuthedUnary(store, FriendService.method.listFriendRequests, {
        direction: FriendRequestDirection.INCOMING,
        page: { limit: 100, cursor: "" },
      }),
      callAuthedUnary(store, FriendService.method.listFriendRequests, {
        direction: FriendRequestDirection.OUTGOING,
        page: { limit: 100, cursor: "" },
      }),
    ]);
    const incoming = (inRes.requests ?? []).map((r) => toFriendRequestItem(r, "incoming"));
    const outgoing = (outRes.requests ?? []).map((r) => toFriendRequestItem(r, "outgoing"));
    const incomingCount =
      safeInt(inRes.incomingCount) > 0 ? safeInt(inRes.incomingCount) : incoming.length;
    runtimeState.incomingCount = incomingCount;
    return { incoming, outgoing, incomingCount, error: "" };
  } catch (error) {
    return {
      incoming: [],
      outgoing: [],
      incomingCount: 0,
      error: friendsReadError(error),
    };
  }
}

export async function friendsSendRequest(
  args: [string, string, string] | [string, string] | [string],
  store: Store,
): Promise<FriendsSendResult> {
  const rawTarget = (args[0] ?? "").trim();
  const mode = (args[1] ?? "handle").trim();
  const message = (args[2] ?? "").trim();

  if (!rawTarget) {
    return { ok: false, status: "", error: "ハンドルまたはユーザーIDを入力してください。" };
  }

  try {
    syncRuntimeAccount(store);
    const useUserId =
      mode === "userId" ||
      mode === "suggestion" ||
      mode === "invite" ||
      mode === "qr" ||
      mode === "nearby" ||
      mode === "bump";

    if (useUserId) {
      const res = await callAuthedUnary(store, FriendService.method.sendFriendRequest, {
        target: { case: "userId", value: rawTarget },
        source: sourceFromMode(mode),
        message,
      });
      const status = res.relationship === Relationship.FRIENDS ? "friends" : "requested";
      return { ok: true, status, error: "" };
    }

    const cleanHandle = rawTarget.replace(/^@+/, "").trim();
    if (!cleanHandle) {
      return { ok: false, status: "", error: "ハンドルを入力してください。" };
    }
    const res = await callAuthedUnary(store, FriendService.method.sendFriendRequest, {
      target: { case: "handle", value: cleanHandle },
      source: FriendSource.HANDLE,
      message,
    });
    const status = res.relationship === Relationship.FRIENDS ? "friends" : "requested";
    return { ok: true, status, error: "" };
  } catch (error) {
    const reply = friendsActionError(error);
    return { ok: false, status: "", error: reply.error };
  }
}

export async function friendsAcceptRequest(
  args: [string],
  store: Store,
): Promise<FriendsActionResult> {
  const requestId = (args[0] ?? "").trim();
  if (!requestId) {
    return { ok: false, error: "リクエストIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, FriendService.method.respondFriendRequest, {
      requestId,
      accept: true,
    });
    if (runtimeState.incomingCount > 0) {
      runtimeState.incomingCount -= 1;
    }
    return okReply();
  } catch (error) {
    return friendsActionError(error);
  }
}

export async function friendsDeclineRequest(
  args: [string, string] | [string],
  store: Store,
): Promise<FriendsActionResult> {
  const requestId = (args[0] ?? "").trim();
  const direction = (args[1] ?? "incoming").trim();
  if (!requestId) {
    return { ok: false, error: "リクエストIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    if (direction === "outgoing") {
      await callAuthedUnary(store, FriendService.method.cancelFriendRequest, {
        requestId,
      });
    } else {
      await callAuthedUnary(store, FriendService.method.respondFriendRequest, {
        requestId,
        accept: false,
      });
      if (runtimeState.incomingCount > 0) {
        runtimeState.incomingCount -= 1;
      }
    }
    return okReply();
  } catch (error) {
    return friendsActionError(error);
  }
}

export async function friendsRemoveFriend(
  args: [string],
  store: Store,
): Promise<FriendsActionResult> {
  const userId = (args[0] ?? "").trim();
  if (!userId) {
    return { ok: false, error: "ユーザーIDが指定されていません。" };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, FriendService.method.removeFriend, { userId });
    runtimeState.friendIds = runtimeState.friendIds.filter((id) => id !== userId);
    return okReply();
  } catch (error) {
    return friendsActionError(error);
  }
}

export async function friendsLoadSuggestions(
  args: [number, number] | [number] | [],
  store: Store,
): Promise<FriendsSuggestionsResult> {
  const rawLimit = typeof args[1] === "number" ? args[1] : 20;
  const limit = Math.min(50, Math.max(1, safeInt(rawLimit) || 20));
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, FriendService.method.listSuggestions, { limit });
    const suggestions = (res.suggestions ?? [])
      .filter((s) => Boolean(s.user?.id || s.user?.handle))
      .map(toSuggestionItem);
    return { suggestions, error: "" };
  } catch (error) {
    return { suggestions: [], error: friendsReadError(error) };
  }
}

export async function friendsCreateInvite(
  args: [number, boolean] | [number] | [],
  store: Store,
): Promise<FriendsInviteResult> {
  const forceReset = Boolean(args[1]);
  try {
    syncRuntimeAccount(store);
    const res = forceReset
      ? await callAuthedUnary(store, FriendService.method.resetMyInvite, {})
      : await callAuthedUnary(store, FriendService.method.getMyInvite, {});
    const invite = res.invite;
    const code = invite?.code ?? "";
    const url = invite?.url ?? "";
    const introCount = safeInt(invite?.introCount);
    runtimeState.lastInviteCode = code;
    runtimeState.lastInviteUrl = url;
    return { code, url, introCount, error: "" };
  } catch (error) {
    return { code: "", url: "", introCount: 0, error: friendsReadError(error) };
  }
}

export const friendsHandlers = {
  friendsLoadList,
  friendsLoadRequests,
  friendsSendRequest,
  friendsAcceptRequest,
  friendsDeclineRequest,
  friendsRemoveFriend,
  friendsLoadSuggestions,
  friendsCreateInvite,
} as const;
