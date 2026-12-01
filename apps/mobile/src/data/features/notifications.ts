import type { Store } from "../../../app.contract.d.ts";
import {
  InboxService,
  type Notification,
  type Preferences,
  PreferencesService,
  PushPreview,
} from "../../../gen/tokuly/notify/v1/notify_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface NotificationItemData {
  id: string;
  kind: string;
  category: string;
  title: string;
  body: string;
  actorId: string;
  actorHandle: string;
  actorDisplayName: string;
  actorAvatarUrl: string;
  actorUnnamed: boolean;
  imageUrl: string;
  path: string;
  targetRoute: string;
  targetKind: string;
  groupCount: number;
  read: boolean;
  urgent: boolean;
  occurredAtMs: number;
  occurredAtLabel: string;
  subjectType: number;
  subjectId: string;
}

export interface NotificationsInboxState {
  items: NotificationItemData[];
  unreadTotal: number;
  nextCursor: string;
  hasMore: boolean;
  newestId: string;
  error: string;
}

export interface NotificationDetailState {
  found: boolean;
  id: string;
  kind: string;
  category: string;
  title: string;
  body: string;
  actorId: string;
  actorHandle: string;
  actorDisplayName: string;
  actorAvatarUrl: string;
  actorUnnamed: boolean;
  imageUrl: string;
  path: string;
  targetRoute: string;
  targetUrl: string;
  targetKind: string;
  externalBlocked: boolean;
  groupCount: number;
  read: boolean;
  urgent: boolean;
  occurredAtMs: number;
  occurredAtLabel: string;
  dataJson: string;
  error: string;
}

export interface NotifyMutationReply {
  ok: boolean;
  affectedCount: number;
  unreadTotal: number;
  error: string;
}

export interface NotifyCategoryPref {
  category: string;
  label: string;
  description: string;
  inbox: boolean;
  push: boolean;
  inboxLocked: boolean;
}

export interface NotifyPrefsState {
  categories: NotifyCategoryPref[];
  quietEnabled: boolean;
  quietStartMinute: number;
  quietEndMinute: number;
  quietStartLabel: string;
  quietEndLabel: string;
  quietNow: boolean;
  pushPaused: boolean;
  pushPauseUntilMs: number;
  pushPauseUntilLabel: string;
  timeZone: string;
  pushPreview: number;
  error: string;
}

export interface NotifyPrefsReply {
  ok: boolean;
  error: string;
}

export interface MutedUserItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  mutedAtMs: number;
  mutedAtLabel: string;
}

export interface MutedUsersState {
  users: MutedUserItem[];
  hasMore: boolean;
  error: string;
}

interface CachedNotificationEntry {
  item: NotificationItemData;
  targetUrl: string;
  externalBlocked: boolean;
  dataJson: string;
}

const detailCache = new Map<string, CachedNotificationEntry>();

registerForget("notifications", () => {
  detailCache.clear();
});

const NOTIFY_CODE_MESSAGES_JA: Record<string, string> = {
  QUIET_HOURS_INVALID: "おやすみ時間の開始と終了は別の時刻にしてください。",
  CATEGORY_LOCKED: "大事なお知らせのためオフにできません。",
  CATEGORY_UNKNOWN: "指定された通知カテゴリが見つかりませんでした。",
  PUSH_PREVIEW_INVALID: "選択されたロック画面表示設定は無効です。",
  PAUSE_DURATION_INVALID: "一時停止の期間が正しくありません。",
  NOTIFICATION_NOT_FOUND: "対象の通知が見つかりませんでした。",
  INVALID_ID: "通知IDの形式が正しくありません。",
  TARGET_REQUIRED: "対象の通知を選択してください。",
  IDS_REQUIRED: "対象の通知を選択してください。",
  TOO_MANY_IDS: "一度に処理できる件数を超えています。",
};

function notifyErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = NOTIFY_CODE_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function accountPrefix(store: Store): string {
  const ctx = activeAuthContext(store);
  return ctx ? `${ctx.serverUrl}::${ctx.accountId}` : "";
}

function cacheKey(prefix: string, id: string): string {
  return `${prefix}::${id}`;
}

function formatMinutes(minute: number): string {
  const clamped = ((Math.round(minute) % 1440) + 1440) % 1440;
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${hh < 10 ? `0${hh}` : String(hh)}:${mm < 10 ? `0${mm}` : String(mm)}`;
}

const EXACT_APP_ROUTE_PATTERNS: RegExp[] = [
  /^\/open$/,
  /^\/map\/(layers|gatherings(\/[^/]+)?|trips(\/[^/]+)?|sos|bump)$/,
  /^\/places(\/(new|nearby|[^/]+))?$/,
  /^\/footprints(\/(fog|heatmap|[^/]+))?$/,
  /^\/plans(\/(new|free|[^/]+))?$/,
  /^\/quest(\/(missions|badges|leaderboard|[^/]+))?$/,
  /^\/school(\/(timetable|study|campus|rooms\/[^/]+))?$/,
  /^\/stamps(\/(passport|rallies|scan|[^/]+))?$/,
  /^\/moments(\/(new|memories|[^/]+))?$/,
  /^\/miniapps(\/(store|perms|[^/]+))?$/,
  /^\/notes(\/(new|[^/]+))?$/,
  /^\/notelists(\/[^/]+)?$/,
  /^\/stories(\/(new|[^/]+))?$/,
  /^\/shorts(\/(new|[^/]+))?$/,
  /^\/video(\/(new|parties\/[^/]+|[^/]+))?$/,
  /^\/clips(\/[^/]+)?$/,
  /^\/channels(\/[^/]+)?$/,
  /^\/live(\/(go|[^/]+))?$/,
  /^\/news(\/[^/]+)?$/,
  /^\/search(\/trends)?$/,
  /^\/engagement\/comments\/[^/]+$/,
  /^\/engagement\/[^/]+\/[^/]+$/,
  /^\/chat(\/(new|[^/]+(\/(info|media))?))?$/,
  /^\/calls(\/(active\/[^/]+|[^/]+))?$/,
  /^\/spaces(\/(new|[^/]+))?$/,
  /^\/ask(\/(new|inbox|[^/]+))?$/,
  /^\/friends(\/(requests|add|suggestions|qr))?$/,
  /^\/profile\/(edit|book)$/,
  /^\/u\/[^/]+(\/(friends|media))?$/,
  /^\/community(\/(new|[^/]+(\/mod)?))?$/,
  /^\/federation(\/(relays|domain))?$/,
  /^\/follows$/,
  /^\/emoji(\/(new|packs|[^/]+))?$/,
  /^\/notifications(\/(settings|[^/]+))?$/,
  /^\/history(\/(on-this-day|recap|[^/]+))?$/,
  /^\/me(\/(accounts(\/(add|server))?|settings(\/(privacy|security|appearance|notifications|location|account|delete|export))?|licenses|wallet(\/(pass|history|payouts|gifts))?|media(\/(capture|trim|upload))?|web(\/view)?))?$/,
];

function normalizeCommunityPath(kind: string, pathname: string): string {
  const communityPost = /^\/c\/([^/?#]+)\/(?:t|events)\/[^/?#]+/.exec(pathname);
  if (communityPost?.[1]) {
    return `/community/${communityPost[1]}`;
  }
  if (kind.startsWith("community.")) {
    const communityRoot = /^\/c\/([^/?#]+)/.exec(pathname);
    if (communityRoot?.[1]) {
      return `/community/${communityRoot[1]}`;
    }
  }
  const webGroup = /^\/g\/([^/?#]+)/.exec(pathname);
  if (webGroup?.[1]) {
    return `/community/${webGroup[1]}`;
  }
  if (pathname === "/inbox") {
    return "/notifications";
  }
  if (pathname === "/settings/notifications") {
    return "/notifications/settings";
  }
  return pathname;
}

export function resolveNotificationTarget(
  kind: string,
  rawPath: string,
  serverUrl: string,
  isMinor: boolean,
): { targetRoute: string; targetUrl: string; targetKind: string; externalBlocked: boolean } {
  const trimmed = rawPath.trim();
  if (!trimmed) {
    return { targetRoute: "", targetUrl: "", targetKind: "none", externalBlocked: false };
  }

  let baseOrigin = "";
  let parsed: URL;
  try {
    baseOrigin = new URL(serverUrl).origin;
    parsed = new URL(trimmed, serverUrl);
  } catch {
    return { targetRoute: "", targetUrl: "", targetKind: "none", externalBlocked: false };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { targetRoute: "", targetUrl: "", targetKind: "none", externalBlocked: false };
  }

  if (parsed.origin !== baseOrigin) {
    if (isMinor) {
      return { targetRoute: "", targetUrl: "", targetKind: "blocked", externalBlocked: true };
    }
    return {
      targetRoute: "",
      targetUrl: parsed.href,
      targetKind: "external",
      externalBlocked: false,
    };
  }

  const rawPathname =
    parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, "") : parsed.pathname;
  const normalizedPathname = normalizeCommunityPath(kind, rawPathname);

  for (const pattern of EXACT_APP_ROUTE_PATTERNS) {
    if (pattern.test(normalizedPathname)) {
      return {
        targetRoute: normalizedPathname,
        targetUrl: "",
        targetKind: "app",
        externalBlocked: false,
      };
    }
  }

  return {
    targetRoute: "",
    targetUrl: parsed.href,
    targetKind: "web",
    externalBlocked: false,
  };
}

function mapNotification(
  n: Notification,
  serverUrl: string,
  isMinor: boolean,
): CachedNotificationEntry {
  const kind = n.kind ?? "";
  const rawPath = n.path ?? "";
  const occurredAtMs = timestampToEpochMs(n.occurredAt);
  const resolved = resolveNotificationTarget(kind, rawPath, serverUrl, isMinor);
  const actorUnnamed = Boolean(n.actorUnnamed);
  const actorDisplayName = n.actor?.displayName || (actorUnnamed ? "だれか" : "");

  const item: NotificationItemData = {
    id: n.id ?? "",
    kind,
    category: n.category ?? "",
    title: n.title ?? "",
    body: n.body ?? "",
    actorId: n.actor?.id ?? "",
    actorHandle: n.actor?.handle ?? "",
    actorDisplayName,
    actorAvatarUrl: n.actor?.avatar?.url ?? "",
    actorUnnamed,
    imageUrl: n.imageUrl ?? "",
    path: rawPath,
    targetRoute: resolved.targetRoute,
    targetKind: resolved.targetKind,
    groupCount: safeInt(n.groupCount) || 1,
    read: Boolean(n.read),
    urgent: Boolean(n.urgent),
    occurredAtMs,
    occurredAtLabel: formatRelativeDate(occurredAtMs),
    subjectType: safeInt(n.subject?.type),
    subjectId: n.subject?.id ?? "",
  };

  return {
    item,
    targetUrl: resolved.targetUrl,
    externalBlocked: resolved.externalBlocked,
    dataJson: n.dataJson ?? "",
  };
}

function emptyDetailState(id: string, error = ""): NotificationDetailState {
  return {
    found: false,
    id,
    kind: "",
    category: "",
    title: "",
    body: "",
    actorId: "",
    actorHandle: "",
    actorDisplayName: "",
    actorAvatarUrl: "",
    actorUnnamed: false,
    imageUrl: "",
    path: "",
    targetRoute: "",
    targetUrl: "",
    targetKind: "none",
    externalBlocked: false,
    groupCount: 0,
    read: false,
    urgent: false,
    occurredAtMs: 0,
    occurredAtLabel: "",
    dataJson: "",
    error,
  };
}

function detailFromCached(entry: CachedNotificationEntry): NotificationDetailState {
  const { item } = entry;
  return {
    found: true,
    id: item.id,
    kind: item.kind,
    category: item.category,
    title: item.title,
    body: item.body,
    actorId: item.actorId,
    actorHandle: item.actorHandle,
    actorDisplayName: item.actorDisplayName,
    actorAvatarUrl: item.actorAvatarUrl,
    actorUnnamed: item.actorUnnamed,
    imageUrl: item.imageUrl,
    path: item.path,
    targetRoute: item.targetRoute,
    targetUrl: entry.targetUrl,
    targetKind: item.targetKind,
    externalBlocked: entry.externalBlocked,
    groupCount: item.groupCount,
    read: item.read,
    urgent: item.urgent,
    occurredAtMs: item.occurredAtMs,
    occurredAtLabel: item.occurredAtLabel,
    dataJson: entry.dataJson,
    error: "",
  };
}

function emptyPrefsState(isMinor: boolean, error = ""): NotifyPrefsState {
  return {
    categories: [],
    quietEnabled: false,
    quietStartMinute: 22 * 60,
    quietEndMinute: 7 * 60,
    quietStartLabel: "22:00",
    quietEndLabel: "07:00",
    quietNow: false,
    pushPaused: false,
    pushPauseUntilMs: 0,
    pushPauseUntilLabel: "",
    timeZone: "",
    pushPreview: isMinor ? PushPreview.SENDER_ONLY : PushPreview.FULL,
    error,
  };
}

function mapPreferences(prefs: Preferences | undefined, isMinor: boolean): NotifyPrefsState {
  if (!prefs) return emptyPrefsState(isMinor);
  const quietEnabled = Boolean(prefs.quietHours?.enabled);
  const quietStartMinute =
    prefs.quietHours !== undefined ? safeInt(prefs.quietHours.startMinute) : 22 * 60;
  const quietEndMinute =
    prefs.quietHours !== undefined ? safeInt(prefs.quietHours.endMinute) : 7 * 60;
  const pushPaused = Boolean(prefs.pushPause?.paused);
  const pushPauseUntilMs = timestampToEpochMs(prefs.pushPause?.until);
  const rawPreview = safeInt(prefs.pushPreview);
  const pushPreview =
    rawPreview === PushPreview.FULL ||
    rawPreview === PushPreview.SENDER_ONLY ||
    rawPreview === PushPreview.HIDDEN
      ? rawPreview
      : isMinor
        ? PushPreview.SENDER_ONLY
        : PushPreview.FULL;

  return {
    categories: (prefs.categories ?? []).map((cat) => ({
      category: cat.category ?? "",
      label: cat.label ?? cat.category ?? "",
      description: cat.description ?? "",
      inbox: Boolean(cat.inbox),
      push: Boolean(cat.push),
      inboxLocked: Boolean(cat.inboxLocked),
    })),
    quietEnabled,
    quietStartMinute,
    quietEndMinute,
    quietStartLabel: formatMinutes(quietStartMinute),
    quietEndLabel: formatMinutes(quietEndMinute),
    quietNow: Boolean(prefs.quietNow),
    pushPaused,
    pushPauseUntilMs,
    pushPauseUntilLabel: pushPauseUntilMs > 0 ? formatRelativeDate(pushPauseUntilMs) : "",
    timeZone: prefs.timeZone ?? "",
    pushPreview,
    error: "",
  };
}

function updateCachedReadFlags(prefix: string, ids: string[] | null, category: string): void {
  if (!prefix) return;
  const idSet = ids ? new Set(ids) : null;
  for (const [key, entry] of detailCache.entries()) {
    if (!key.startsWith(`${prefix}::`)) continue;
    if (idSet && !idSet.has(entry.item.id)) continue;
    if (!idSet && category && entry.item.category !== category) continue;
    detailCache.set(key, {
      ...entry,
      item: { ...entry.item, read: true },
    });
  }
}

/** Loads the signed-in user's notification inbox, optionally filtered by unread/category. */
export async function notificationsLoadInbox(
  args: [string, string, boolean, number] | unknown[],
  store: Store,
): Promise<NotificationsInboxState> {
  const rawFilter = args[0];
  const unreadOnly = rawFilter === true || rawFilter === "unread";
  const category = typeof args[1] === "string" ? args[1].trim() : "";
  const isMinor = args[2] === true;
  const ctx = activeAuthContext(store);
  const prefix = ctx ? `${ctx.serverUrl}::${ctx.accountId}` : "";

  try {
    const res = await callAuthedUnary(store, InboxService.method.listNotifications, {
      page: { limit: 40, cursor: "" },
      category,
      unreadOnly,
    });
    const serverUrl = ctx?.serverUrl ?? "http://127.0.0.1:8787";
    const items: NotificationItemData[] = [];
    for (const raw of res.notifications ?? []) {
      const mapped = mapNotification(raw, serverUrl, isMinor);
      if (prefix && mapped.item.id) {
        detailCache.set(cacheKey(prefix, mapped.item.id), mapped);
      }
      items.push(mapped.item);
    }
    return {
      items,
      unreadTotal: safeInt(res.unread?.total),
      nextCursor: res.page?.nextCursor ?? "",
      hasMore: Boolean(res.page?.hasMore),
      newestId: items[0]?.id ?? "",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      items: [],
      unreadTotal: 0,
      nextCursor: "",
      hasMore: false,
      newestId: "",
      error: notifyErrorMessage(error),
    };
  }
}

/** Loads one notification's full detail from cache or by scanning inbox pages. */
export async function notificationsLoadDetail(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<NotificationDetailState> {
  const itemId = typeof args[0] === "string" ? args[0].trim() : "";
  const isMinor = args[1] === true;
  if (!itemId) {
    return emptyDetailState("", "通知IDが指定されていません。");
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyDetailState(itemId, "ログインが必要です。");
  }
  const prefix = `${ctx.serverUrl}::${ctx.accountId}`;
  const cached = detailCache.get(cacheKey(prefix, itemId));
  if (cached) {
    // Re-evaluate target resolution against current isMinor flag for safety.
    const resolved = resolveNotificationTarget(
      cached.item.kind,
      cached.item.path,
      ctx.serverUrl,
      isMinor,
    );
    const refreshed: CachedNotificationEntry = {
      ...cached,
      item: {
        ...cached.item,
        targetRoute: resolved.targetRoute,
        targetKind: resolved.targetKind,
      },
      targetUrl: resolved.targetUrl,
      externalBlocked: resolved.externalBlocked,
    };
    detailCache.set(cacheKey(prefix, itemId), refreshed);
    return detailFromCached(refreshed);
  }

  try {
    let cursor = "";
    for (let pageIndex = 0; pageIndex < 3; pageIndex += 1) {
      const res = await callAuthedUnary(store, InboxService.method.listNotifications, {
        page: { limit: 50, cursor },
        category: "",
        unreadOnly: false,
      });
      for (const raw of res.notifications ?? []) {
        const mapped = mapNotification(raw, ctx.serverUrl, isMinor);
        if (mapped.item.id) {
          detailCache.set(cacheKey(prefix, mapped.item.id), mapped);
        }
        if (mapped.item.id === itemId) {
          return detailFromCached(mapped);
        }
      }
      if (!res.page?.hasMore || !res.page.nextCursor) break;
      cursor = res.page.nextCursor;
    }
    return emptyDetailState(itemId);
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDetailState(itemId, notifyErrorMessage(error));
  }
}

/** Marks specific notification IDs as read. */
export async function notificationsMarkRead(
  args: [string | string[]] | unknown[],
  store: Store,
): Promise<NotifyMutationReply> {
  const raw = args[0];
  const ids = Array.isArray(raw)
    ? raw
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .map((v) => v.trim())
    : typeof raw === "string" && raw.trim()
      ? [raw.trim()]
      : [];

  if (ids.length === 0) {
    return {
      ok: false,
      affectedCount: 0,
      unreadTotal: 0,
      error: "対象の通知が指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, InboxService.method.markRead, {
      target: { case: "ids", value: { ids } },
      category: "",
    });
    updateCachedReadFlags(accountPrefix(store), ids, "");
    return {
      ok: true,
      affectedCount: safeInt(res.markedCount),
      unreadTotal: safeInt(res.unread?.total),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      affectedCount: 0,
      unreadTotal: 0,
      error: notifyErrorMessage(error),
    };
  }
}

/** Marks all notifications (or everything up to `upToId`) as read. */
export async function notificationsMarkAllRead(
  args: [string?, string?] | unknown[],
  store: Store,
): Promise<NotifyMutationReply> {
  const upToId = typeof args[0] === "string" ? args[0].trim() : "";
  const category = typeof args[1] === "string" ? args[1].trim() : "";

  try {
    const res = await callAuthedUnary(store, InboxService.method.markRead, {
      target: upToId ? { case: "upToId", value: upToId } : { case: "all", value: true },
      category,
    });
    updateCachedReadFlags(accountPrefix(store), null, category);
    return {
      ok: true,
      affectedCount: safeInt(res.markedCount),
      unreadTotal: safeInt(res.unread?.total),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      affectedCount: 0,
      unreadTotal: 0,
      error: notifyErrorMessage(error),
    };
  }
}

/** Deletes a specific notification from the inbox. */
export async function notificationsDelete(
  args: [string] | unknown[],
  store: Store,
): Promise<NotifyMutationReply> {
  const itemId = typeof args[0] === "string" ? args[0].trim() : "";
  if (!itemId) {
    return {
      ok: false,
      affectedCount: 0,
      unreadTotal: 0,
      error: "削除する通知が指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, InboxService.method.deleteNotifications, {
      notificationIds: [itemId],
    });
    const prefix = accountPrefix(store);
    if (prefix) {
      detailCache.delete(cacheKey(prefix, itemId));
    }
    return {
      ok: true,
      affectedCount: safeInt(res.deletedCount),
      unreadTotal: safeInt(res.unread?.total),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      affectedCount: 0,
      unreadTotal: 0,
      error: notifyErrorMessage(error),
    };
  }
}

/** Clears read notifications, optionally restricted to one category. */
export async function notificationsClearRead(
  args: [string?] | unknown[],
  store: Store,
): Promise<NotifyMutationReply> {
  const category = typeof args[0] === "string" ? args[0].trim() : "";
  try {
    const res = await callAuthedUnary(store, InboxService.method.clearNotifications, {
      category,
      readOnly: true,
    });
    const prefix = accountPrefix(store);
    if (prefix) {
      for (const [key, entry] of detailCache.entries()) {
        if (!key.startsWith(`${prefix}::`)) continue;
        if (entry.item.read && (!category || entry.item.category === category)) {
          detailCache.delete(key);
        }
      }
    }
    return {
      ok: true,
      affectedCount: safeInt(res.deletedCount),
      unreadTotal: safeInt(res.unread?.total),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      affectedCount: 0,
      unreadTotal: 0,
      error: notifyErrorMessage(error),
    };
  }
}

/** Loads notification preferences (categories, quiet hours, push pause, lock-screen preview). */
export async function notificationsLoadPrefs(
  args: [boolean, number] | unknown[],
  store: Store,
): Promise<NotifyPrefsState> {
  const isMinor = args[0] === true;
  try {
    const res = await callAuthedUnary(store, PreferencesService.method.getPreferences, {});
    return mapPreferences(res.preferences, isMinor);
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyPrefsState(isMinor, notifyErrorMessage(error));
  }
}

/** Updates category toggles, quiet hours, or push lock-screen preview preferences. */
export async function notificationsUpdatePrefs(
  args: [string, string, boolean, number, number, boolean] | unknown[],
  store: Store,
): Promise<NotifyPrefsReply> {
  const mode = typeof args[0] === "string" ? args[0].trim() : "";
  const category = typeof args[1] === "string" ? args[1].trim() : "";
  const flag = args[2] === true;
  const numA = typeof args[3] === "number" && Number.isFinite(args[3]) ? Math.trunc(args[3]) : 0;
  const numB = typeof args[4] === "number" && Number.isFinite(args[4]) ? Math.trunc(args[4]) : 0;
  const isMinor = args[5] === true;

  try {
    if (mode === "category_inbox" || mode === "category_push") {
      if (!category) {
        return { ok: false, error: "通知カテゴリが指定されていません。" };
      }
      await callAuthedUnary(store, PreferencesService.method.updatePreferences, {
        categories: [
          mode === "category_inbox" ? { category, inbox: flag } : { category, push: flag },
        ],
        pushPreview: PushPreview.UNSPECIFIED,
      });
      return { ok: true, error: "" };
    }

    if (mode === "quiet_hours") {
      if (numA < 0 || numA >= 1440 || numB < 0 || numB >= 1440 || numA === numB) {
        return {
          ok: false,
          error: "おやすみ時間の開始と終了は別の時刻にしてください。",
        };
      }
      await callAuthedUnary(store, PreferencesService.method.updatePreferences, {
        categories: [],
        quietHours: {
          enabled: flag,
          startMinute: numA,
          endMinute: numB,
        },
        pushPreview: PushPreview.UNSPECIFIED,
      });
      return { ok: true, error: "" };
    }

    if (mode === "push_preview") {
      if (
        numA !== PushPreview.FULL &&
        numA !== PushPreview.SENDER_ONLY &&
        numA !== PushPreview.HIDDEN
      ) {
        return { ok: false, error: "ロック画面の表示設定が正しくありません。" };
      }
      if (isMinor && numA === PushPreview.FULL) {
        return {
          ok: false,
          error: "未成年保護モードでは、ロック画面に通知内容の全文を表示できません。",
        };
      }
      await callAuthedUnary(store, PreferencesService.method.updatePreferences, {
        categories: [],
        pushPreview: numA,
      });
      return { ok: true, error: "" };
    }

    return { ok: false, error: "不明な設定変更モードです。" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: notifyErrorMessage(error) };
  }
}

/** Pauses push notifications for `durationSeconds` (0 = until resumed). */
export async function notificationsPausePush(
  args: [number] | unknown[],
  store: Store,
): Promise<NotifyPrefsReply> {
  const durationSeconds =
    typeof args[0] === "number" && Number.isFinite(args[0]) ? Math.max(0, Math.trunc(args[0])) : 0;

  try {
    await callAuthedUnary(store, PreferencesService.method.pausePush, {
      durationSeconds,
    });
    return { ok: true, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: notifyErrorMessage(error) };
  }
}

/** Resumes paused push notifications. */
export async function notificationsResumePush(
  _args: unknown[],
  store: Store,
): Promise<NotifyPrefsReply> {
  try {
    await callAuthedUnary(store, PreferencesService.method.resumePush, {});
    return { ok: true, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, error: notifyErrorMessage(error) };
  }
}

/** Loads users muted from sending notifications. */
export async function notificationsLoadMutedUsers(
  _args: [number] | unknown[],
  store: Store,
): Promise<MutedUsersState> {
  try {
    const res = await callAuthedUnary(store, PreferencesService.method.listMutedUsers, {
      page: { limit: 50, cursor: "" },
    });
    const users: MutedUserItem[] = (res.users ?? [])
      .filter((entry) => Boolean(entry.user?.id))
      .map((entry) => {
        const mutedAtMs = timestampToEpochMs(entry.mutedAt);
        return {
          userId: entry.user?.id ?? "",
          handle: entry.user?.handle ?? "",
          displayName: entry.user?.displayName || entry.user?.handle || "",
          avatarUrl: entry.user?.avatar?.url ?? "",
          mutedAtMs,
          mutedAtLabel: formatRelativeDate(mutedAtMs),
        };
      });
    return {
      users,
      hasMore: Boolean(res.page?.hasMore),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      users: [],
      hasMore: false,
      error: notifyErrorMessage(error),
    };
  }
}

/** Mutes notifications originating from a specific user ID. */
export async function notificationsMuteUser(
  args: [string] | unknown[],
  store: Store,
): Promise<NotifyMutationReply> {
  const userId = typeof args[0] === "string" ? args[0].trim() : "";
  if (!userId) {
    return {
      ok: false,
      affectedCount: 0,
      unreadTotal: 0,
      error: "対象ユーザーIDが指定されていません。",
    };
  }
  try {
    await callAuthedUnary(store, PreferencesService.method.muteUser, { userId });
    return { ok: true, affectedCount: 1, unreadTotal: 0, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, affectedCount: 0, unreadTotal: 0, error: notifyErrorMessage(error) };
  }
}

/** Unmutes a user so their notifications arrive again. */
export async function notificationsUnmuteUser(
  args: [string] | unknown[],
  store: Store,
): Promise<NotifyMutationReply> {
  const userId = typeof args[0] === "string" ? args[0].trim() : "";
  if (!userId) {
    return {
      ok: false,
      affectedCount: 0,
      unreadTotal: 0,
      error: "対象ユーザーIDが指定されていません。",
    };
  }
  try {
    await callAuthedUnary(store, PreferencesService.method.unmuteUser, { userId });
    return { ok: true, affectedCount: 1, unreadTotal: 0, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, affectedCount: 0, unreadTotal: 0, error: notifyErrorMessage(error) };
  }
}

export const notificationsHandlers = {
  notificationsLoadInbox,
  notificationsLoadDetail,
  notificationsMarkRead,
  notificationsMarkAllRead,
  notificationsDelete,
  notificationsClearRead,
  notificationsLoadPrefs,
  notificationsUpdatePrefs,
  notificationsPausePush,
  notificationsResumePush,
  notificationsLoadMutedUsers,
  notificationsMuteUser,
  notificationsUnmuteUser,
} as const;
