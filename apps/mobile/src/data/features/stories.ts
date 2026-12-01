import type { Store } from "../../../app.contract.d.ts";
import { ConversationService, MessageService } from "../../../gen/tokuly/chat/v1/chat_pb.ts";
import type { UserSummary } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type MapStoryReel,
  MapStoryService,
  type MapStoryTrayEntry,
} from "../../../gen/tokuly/feed/v1/feed_pb.ts";
import { AssetKind } from "../../../gen/tokuly/media/v1/media_pb.ts";
import {
  type Highlight,
  type Story,
  StoryAudience,
  type StoryDay,
  type StoryItem,
  type StoryReel,
  StoryService,
  type StoryViewer,
} from "../../../gen/tokuly/notes/v1/notes_pb.ts";
import { FriendService } from "../../../gen/tokuly/social/v1/social_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  type AuthContext,
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

const MAX_TITLE_CHARS = 140;
const MAX_CAPTION_CHARS = 200;
const MAX_CLOSE_FRIENDS = 150;

export interface StoryMediaItem {
  index: number;
  assetId: string;
  kind: string;
  url: string;
  posterUrl: string;
  caption: string;
  durationSeconds: number;
  width: number;
  height: number;
}

export interface StorySummary {
  id: string;
  ownerId: string;
  ownerHandle: string;
  ownerDisplayName: string;
  ownerAvatarUrl: string;
  title: string;
  caption: string;
  audience: string;
  audienceLabel: string;
  itemCount: number;
  mediaKind: string;
  previewUrl: string;
  viewed: boolean;
  myReaction: string;
  viewCount: number;
  reactionCount: number;
  expired: boolean;
  highlighted: boolean;
  isMine: boolean;
  createdAtMs: number;
  createdAtLabel: string;
  expiresAtMs: number;
  expiresAtLabel: string;
}

export interface StoryReelItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  hasUnseen: boolean;
  storyCount: number;
  firstStoryId: string;
  latestStoryTitle: string;
  previewUrl: string;
  latestAtMs: number;
  latestAtLabel: string;
  isMine: boolean;
}

export interface MapStoryTrayItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  itemCount: number;
  unseenCount: number;
  previewImageUrl: string;
  latestAtMs: number;
  latestAtLabel: string;
  lat: number;
  lng: number;
  locationRedacted: boolean;
  firstActivityId: string;
  summary: string;
}

export interface StoriesFeedResult {
  reels: StoryReelItem[];
  stories: StorySummary[];
  mapStories: MapStoryTrayItem[];
  myStoryCount: number;
  unseenReelCount: number;
  mapUnseenReelCount: number;
  minorSafeMode: boolean;
  error: string;
}

export interface StoryArchiveDay {
  date: string;
  storyCount: number;
  coverUrl: string;
}

export interface StoryHighlightItem {
  id: string;
  title: string;
  coverUrl: string;
  storyCount: number;
  updatedAtLabel: string;
}

export interface StoriesArchiveResult {
  stories: StorySummary[];
  days: StoryArchiveDay[];
  highlights: StoryHighlightItem[];
  selectedDate: string;
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface StoryViewerEntry {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  reaction: string;
  viewedAtMs: number;
  viewedAtLabel: string;
}

export interface StoryDetailResult {
  found: boolean;
  story: StorySummary;
  items: StoryMediaItem[];
  viewers: StoryViewerEntry[];
  viewersNextCursor: string;
  viewersHasMore: boolean;
  audienceUserCount: number;
  minorSafeMode: boolean;
  canReact: boolean;
  canReply: boolean;
  canDelete: boolean;
  error: string;
}

export interface StoryCreateResult {
  ok: boolean;
  storyId: string;
  title: string;
  audience: string;
  error: string;
}

export interface StoryActionResult {
  ok: boolean;
  storyId: string;
  viewed: boolean;
  myReaction: string;
  viewCount: number;
  reactionCount: number;
  message: string;
  error: string;
}

export interface StoryFriendCandidate {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
}

export interface StoryFriendsResult {
  friends: StoryFriendCandidate[];
  error: string;
}

interface CachedStoryRecord {
  summary: StorySummary;
  items: StoryMediaItem[];
  audienceUserCount: number;
}

const storyCache = new Map<string, CachedStoryRecord>();
const mapActivityCache = new Map<string, string[]>();
const deletedStoryKeys = new Set<string>();
let idempotencyCounter = 0;

registerForget("stories", () => {
  storyCache.clear();
  mapActivityCache.clear();
  deletedStoryKeys.clear();
  idempotencyCounter = 0;
});

/** Exposed for unit tests to inspect in-memory cache clearing behavior. */
export function getStoriesRuntimeStatsForTests(): {
  cachedStories: number;
  cachedMapReels: number;
  deletedCount: number;
} {
  return {
    cachedStories: storyCache.size,
    cachedMapReels: mapActivityCache.size,
    deletedCount: deletedStoryKeys.size,
  };
}

const STORIES_ERROR_MESSAGES_JA: Record<string, string> = {
  STORY_EMPTY: "写真・動画または本文を入力してください。",
  TOO_MANY_ITEMS: "写真や動画は10個まで追加できます。",
  TITLE_TOO_LONG: "タイトルは140文字以内で入力してください。",
  CAPTION_TOO_LONG: "キャプションは200文字以内で入力してください。",
  ATTACHMENT_UNSUPPORTED: "サポートされていないファイル形式です。",
  ASSET_NOT_FOUND: "指定されたメディアが見つかりませんでした。",
  ASSET_WRONG_PURPOSE: "ストーリー用のメディアを指定してください。",
  ASSET_NOT_READY: "メディアの処理がまだ完了していません。",
  ASSET_FAILED: "メディアの処理に失敗しました。",
  AUDIENCE_EMPTY: "親しい友達を1人以上選択してください。",
  AUDIENCE_TOO_LARGE: "親しい友達は150人まで選択できます。",
  AUDIENCE_NOT_FRIENDS: "親しい友達にはともだちのみ選択できます。",
  INVALID_IDEMPOTENCY_KEY: "送信キーが正しくありません。",
  REQUEST_IN_PROGRESS: "現在送信中です。しばらくお待ちください。",
  STORY_NOT_FOUND: "記憶が見つからないか、公開期限が終了しました。",
  INVALID_REACTION: "リアクションは1つの絵文字を指定してください。",
  CANNOT_REACT_TO_OWN_STORY: "自分の記憶にはリアクションできません。",
  INVALID_MONTH: "指定された年月が正しくありません。",
  INVALID_DATE: "日付の形式が正しくありません。",
  DM_NOT_ALLOWED: "相手のプライバシー設定により返信を送信できません。",
  CANNOT_MESSAGE_SELF: "自分自身には返信できません。",
  IDS_REQUIRED: "対象が見つかりませんでした。",
};

function storiesErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = STORIES_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function isOptionalRpcError(error: unknown): boolean {
  return (
    error instanceof RpcError &&
    (error.code === "not_found" || error.code === "unimplemented" || error.status === 404)
  );
}

function accountKey(ctx: AuthContext): string {
  return `${ctx.serverUrl}::${ctx.accountId}`;
}

function storyKey(ctx: AuthContext, storyId: string): string {
  return `${accountKey(ctx)}::${storyId}`;
}

function nextIdempotencyKey(authGen: number): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  idempotencyCounter += 1;
  const rand = Math.random().toString(36).slice(2, 10);
  return `exact-story-${authGen}-${idempotencyCounter}-${rand}`;
}

function resolveDisplayName(user: UserSummary | undefined): string {
  if (!user || user.deleted) return "退会済みユーザー";
  const name = user.displayName.trim();
  if (name) return name;
  return user.handle ? `@${user.handle}` : "ともだち";
}

function audienceToKey(audience: StoryAudience): string {
  return audience === StoryAudience.CLOSE_FRIENDS ? "close_friends" : "friends";
}

function audienceToLabel(audience: StoryAudience): string {
  return audience === StoryAudience.CLOSE_FRIENDS ? "親しい友達" : "ともだち全員";
}

function mapMediaItem(item: StoryItem, index: number): StoryMediaItem {
  const att = item.media;
  const isVideo = att?.kind === AssetKind.VIDEO;
  const kind = isVideo ? "video" : att?.kind === AssetKind.IMAGE ? "image" : "unknown";
  const posterUrl = (att?.video?.poster?.url ?? att?.image?.url ?? "").trim();
  const mainUrl = isVideo
    ? (att?.video?.mp4Url || att?.video?.hlsUrl || att?.url || posterUrl).trim()
    : (att?.image?.url || att?.url || "").trim();
  const width = safeInt(att?.video?.width || att?.image?.width);
  const height = safeInt(att?.video?.height || att?.image?.height);
  const durationSeconds = Number(att?.video?.durationSeconds ?? 0) || 0;
  return {
    index,
    assetId: att?.assetId ?? "",
    kind,
    url: mainUrl,
    posterUrl,
    caption: item.caption ?? "",
    durationSeconds: Number.isFinite(durationSeconds) ? Math.round(durationSeconds) : 0,
    width,
    height,
  };
}

function mapStorySummary(
  story: Story,
  myAccountId: string,
  fallbackOwner?: UserSummary,
): { summary: StorySummary; items: StoryMediaItem[] } {
  const owner = story.owner ?? fallbackOwner;
  const ownerId = owner?.id ?? "";
  const isMine = Boolean(myAccountId) && ownerId === myAccountId;
  const items = (story.items ?? []).map((it, idx) => mapMediaItem(it, idx));
  const first = items[0];
  const createdAtMs = timestampToEpochMs(story.createdAt);
  const expiresAtMs = timestampToEpochMs(story.expiresAt);
  const firstCaption = items.find((it) => it.caption.trim())?.caption.trim() ?? "";
  const previewUrl =
    items.find((it) => it.posterUrl || it.url)?.posterUrl || items.find((it) => it.url)?.url || "";

  const summary: StorySummary = {
    id: story.id ?? "",
    ownerId,
    ownerHandle: owner?.handle ?? "",
    ownerDisplayName: resolveDisplayName(owner),
    ownerAvatarUrl: owner?.avatar?.url ?? "",
    title: story.title ?? "",
    caption: firstCaption,
    audience: audienceToKey(story.audience),
    audienceLabel: audienceToLabel(story.audience),
    itemCount: items.length,
    mediaKind: first ? first.kind : "text",
    previewUrl,
    viewed: isMine ? true : Boolean(story.viewed),
    myReaction: story.myReaction ?? "",
    viewCount: safeInt(story.viewCount),
    reactionCount: safeInt(story.reactionCount),
    expired: Boolean(story.expired),
    highlighted: Boolean(story.highlighted),
    isMine,
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    expiresAtMs,
    expiresAtLabel: formatRelativeDate(expiresAtMs),
  };

  return { summary, items };
}

function emptySummary(): StorySummary {
  return {
    id: "",
    ownerId: "",
    ownerHandle: "",
    ownerDisplayName: "",
    ownerAvatarUrl: "",
    title: "",
    caption: "",
    audience: "friends",
    audienceLabel: "ともだち全員",
    itemCount: 0,
    mediaKind: "text",
    previewUrl: "",
    viewed: false,
    myReaction: "",
    viewCount: 0,
    reactionCount: 0,
    expired: false,
    highlighted: false,
    isMine: false,
    createdAtMs: 0,
    createdAtLabel: "",
    expiresAtMs: 0,
    expiresAtLabel: "",
  };
}

function emptyFeed(minorSafeMode: boolean, error = ""): StoriesFeedResult {
  return {
    reels: [],
    stories: [],
    mapStories: [],
    myStoryCount: 0,
    unseenReelCount: 0,
    mapUnseenReelCount: 0,
    minorSafeMode,
    error,
  };
}

function emptyArchive(selectedDate: string, error = ""): StoriesArchiveResult {
  return {
    stories: [],
    days: [],
    highlights: [],
    selectedDate,
    nextCursor: "",
    hasMore: false,
    error,
  };
}

function emptyDetail(minorSafeMode: boolean, error = ""): StoryDetailResult {
  return {
    found: false,
    story: emptySummary(),
    items: [],
    viewers: [],
    viewersNextCursor: "",
    viewersHasMore: false,
    audienceUserCount: 0,
    minorSafeMode,
    canReact: false,
    canReply: false,
    canDelete: false,
    error,
  };
}

function emptyAction(storyId: string, error = ""): StoryActionResult {
  return {
    ok: false,
    storyId,
    viewed: false,
    myReaction: "",
    viewCount: 0,
    reactionCount: 0,
    message: "",
    error,
  };
}

function isUserVisibleForMinor(
  user: UserSummary | undefined,
  myAccountId: string,
  isMinor: boolean,
): boolean {
  if (!user) return true;
  if (user.deleted) return false;
  if (isMinor && user.bot && user.id !== myAccountId) {
    return false;
  }
  return true;
}

function mapReelEntry(
  reel: StoryReel,
  ctx: AuthContext,
  isMinor: boolean,
): { reelItem: StoryReelItem | null; summaries: StorySummary[] } {
  const user = reel.user;
  if (!isUserVisibleForMinor(user, ctx.accountId, isMinor)) {
    return { reelItem: null, summaries: [] };
  }

  const isMine = Boolean(user?.id) && user?.id === ctx.accountId;
  const visibleSummaries: StorySummary[] = [];

  for (const rawStory of reel.stories ?? []) {
    const sId = rawStory.id ?? "";
    if (!sId || deletedStoryKeys.has(storyKey(ctx, sId))) continue;
    const mapped = mapStorySummary(rawStory, ctx.accountId, user);
    if (isMinor && rawStory.owner?.bot && !mapped.summary.isMine) {
      continue;
    }
    storyCache.set(storyKey(ctx, sId), {
      summary: mapped.summary,
      items: mapped.items,
      audienceUserCount: (rawStory.audienceUserIds ?? []).length,
    });
    visibleSummaries.push(mapped.summary);
  }

  if (visibleSummaries.length === 0) {
    return { reelItem: null, summaries: [] };
  }

  const firstUnseen = visibleSummaries.find((s) => !s.viewed);
  const lead = firstUnseen ?? visibleSummaries[0]!;
  const latest = visibleSummaries[visibleSummaries.length - 1] ?? lead;
  const latestAtMs = timestampToEpochMs(reel.latestAt) || latest.createdAtMs;
  const hasUnseen = isMine ? false : visibleSummaries.some((s) => !s.viewed);

  return {
    reelItem: {
      userId: user?.id ?? lead.ownerId,
      handle: user?.handle ?? lead.ownerHandle,
      displayName: isMine ? "あなたの記憶" : resolveDisplayName(user),
      avatarUrl: user?.avatar?.url ?? "",
      hasUnseen,
      storyCount: visibleSummaries.length,
      firstStoryId: lead.id,
      latestStoryTitle: latest.title || latest.caption || "記憶",
      previewUrl: latest.previewUrl || lead.previewUrl,
      latestAtMs,
      latestAtLabel: formatRelativeDate(latestAtMs),
      isMine,
    },
    summaries: visibleSummaries,
  };
}

function mapMapTrayEntry(
  entry: MapStoryTrayEntry,
  myAccountId: string,
  isMinor: boolean,
): MapStoryTrayItem | null {
  const user = entry.user;
  if (!isUserVisibleForMinor(user, myAccountId, isMinor)) {
    return null;
  }
  const latestAtMs = timestampToEpochMs(entry.latestAt);
  const rawLat = Number(entry.latestLocation?.lat ?? 0) || 0;
  const rawLng = Number(entry.latestLocation?.lng ?? 0) || 0;
  return {
    userId: user?.id ?? "",
    handle: user?.handle ?? "",
    displayName: resolveDisplayName(user),
    avatarUrl: user?.avatar?.url ?? "",
    itemCount: safeInt(entry.itemCount),
    unseenCount: safeInt(entry.unseenCount),
    previewImageUrl: entry.previewImageUrl ?? "",
    latestAtMs,
    latestAtLabel: formatRelativeDate(latestAtMs),
    lat: isMinor ? 0 : rawLat,
    lng: isMinor ? 0 : rawLng,
    locationRedacted: isMinor,
    firstActivityId: "",
    summary: isMinor
      ? `${safeInt(entry.itemCount)}件のおでかけ記憶（座標は安全保護により非表示）`
      : `${safeInt(entry.itemCount)}件のマップ記憶`,
  };
}

/** Loads active story tray reels, live stories, and 48-hour map story tray entries. */
export async function storiesLoadFeed(
  args: [number?, boolean?] = [],
  store: Store,
): Promise<StoriesFeedResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const isMinor = args[1] === true;
  if (authGen <= 0) return emptyFeed(isMinor);

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyFeed(isMinor, "ログインが必要です。");

  const [trayRes, mapRes] = await Promise.allSettled([
    callAuthedUnary(store, StoryService.method.getStoryTray, {}),
    callAuthedUnary(store, MapStoryService.method.getMapStoryTray, {}),
  ]);

  if (trayRes.status === "rejected" && isBakeError(trayRes.reason)) {
    throw trayRes.reason;
  }
  if (mapRes.status === "rejected" && isBakeError(mapRes.reason)) {
    throw mapRes.reason;
  }

  if (trayRes.status === "rejected") {
    return emptyFeed(isMinor, storiesErrorMessage(trayRes.reason));
  }

  const reels: StoryReelItem[] = [];
  const stories: StorySummary[] = [];
  let myStoryCount = 0;
  let unseenReelCount = 0;

  for (const reel of trayRes.value.reels ?? []) {
    const mapped = mapReelEntry(reel, ctx, isMinor);
    if (!mapped.reelItem) continue;
    reels.push(mapped.reelItem);
    stories.push(...mapped.summaries);
    if (mapped.reelItem.isMine) {
      myStoryCount += mapped.reelItem.storyCount;
    } else if (mapped.reelItem.hasUnseen) {
      unseenReelCount += 1;
    }
  }

  const mapStories: MapStoryTrayItem[] = [];
  let mapUnseenReelCount = 0;
  if (mapRes.status === "fulfilled") {
    for (const entry of mapRes.value.entries ?? []) {
      const mapped = mapMapTrayEntry(entry, ctx.accountId, isMinor);
      if (mapped?.userId) {
        mapStories.push(mapped);
      }
    }
    mapUnseenReelCount = isMinor
      ? mapStories.filter((m) => m.unseenCount > 0).length
      : safeInt(mapRes.value.unseenReelCount);
  } else if (!isOptionalRpcError(mapRes.reason)) {
    // Non-fatal fallback for map story tray if feed service is temporarily unavailable.
    mapUnseenReelCount = 0;
  }

  return {
    reels,
    stories,
    mapStories,
    myStoryCount,
    unseenReelCount,
    mapUnseenReelCount,
    minorSafeMode: isMinor,
    error: "",
  };
}

function mapArchiveDay(day: StoryDay): StoryArchiveDay {
  return {
    date: day.date ?? "",
    storyCount: safeInt(day.storyCount),
    coverUrl: day.cover?.url ?? "",
  };
}

function mapHighlight(h: Highlight): StoryHighlightItem {
  const updatedMs = timestampToEpochMs(h.updatedAt);
  return {
    id: h.id ?? "",
    title: h.title ?? "",
    coverUrl: h.cover?.url ?? "",
    storyCount: safeInt(h.storyCount),
    updatedAtLabel: formatRelativeDate(updatedMs),
  };
}

/** Loads the signed-in user's story archive, calendar days, and highlights. */
export async function storiesLoadArchive(
  args: [number?, string?, number?, number?] = [],
  store: Store,
): Promise<StoriesArchiveResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const selectedDate = (args[1] ?? "").trim();
  const requestedYear = safeInt(args[2]);
  const requestedMonth = safeInt(args[3]);

  if (authGen <= 0) return emptyArchive(selectedDate);

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyArchive(selectedDate, "ログインが必要です。");

  const [archiveRes, highlightsRes] = await Promise.allSettled([
    callAuthedUnary(store, StoryService.method.listArchivedStories, {
      date: selectedDate,
      page: { cursor: "", limit: 30 },
    }),
    callAuthedUnary(store, StoryService.method.listHighlights, {
      userId: ctx.accountId,
    }),
  ]);

  if (archiveRes.status === "rejected" && isBakeError(archiveRes.reason)) {
    throw archiveRes.reason;
  }
  if (highlightsRes.status === "rejected" && isBakeError(highlightsRes.reason)) {
    throw highlightsRes.reason;
  }

  if (archiveRes.status === "rejected") {
    return emptyArchive(selectedDate, storiesErrorMessage(archiveRes.reason));
  }

  const stories: StorySummary[] = [];
  for (const raw of archiveRes.value.stories ?? []) {
    const id = raw.id ?? "";
    if (!id || deletedStoryKeys.has(storyKey(ctx, id))) continue;
    const mapped = mapStorySummary(raw, ctx.accountId);
    storyCache.set(storyKey(ctx, id), {
      summary: mapped.summary,
      items: mapped.items,
      audienceUserCount: (raw.audienceUserIds ?? []).length,
    });
    stories.push(mapped.summary);
  }

  let calendarYear = requestedYear;
  let calendarMonth = requestedMonth;
  if (calendarYear <= 0 || calendarMonth < 1 || calendarMonth > 12) {
    const firstMs = stories[0]?.createdAtMs ?? 0;
    if (firstMs > 0) {
      const dt = new Date(firstMs);
      calendarYear = dt.getUTCFullYear();
      calendarMonth = dt.getUTCMonth() + 1;
    }
  }

  let days: StoryArchiveDay[] = [];
  if (calendarYear > 0 && calendarMonth >= 1 && calendarMonth <= 12) {
    try {
      const calRes = await callAuthedUnary(store, StoryService.method.getStoryCalendar, {
        year: calendarYear,
        month: calendarMonth,
      });
      days = (calRes.days ?? []).map(mapArchiveDay);
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (!isOptionalRpcError(error)) {
        days = [];
      }
    }
  }

  const highlights =
    highlightsRes.status === "fulfilled"
      ? (highlightsRes.value.highlights ?? []).map(mapHighlight)
      : [];

  return {
    stories,
    days,
    highlights,
    selectedDate,
    nextCursor: archiveRes.value.page?.nextCursor ?? "",
    hasMore: Boolean(archiveRes.value.page?.hasMore),
    error: "",
  };
}

function mapStoryViewer(viewer: StoryViewer): StoryViewerEntry {
  const viewedAtMs = timestampToEpochMs(viewer.viewedAt);
  return {
    userId: viewer.user?.id ?? "",
    handle: viewer.user?.handle ?? "",
    displayName: resolveDisplayName(viewer.user),
    avatarUrl: viewer.user?.avatar?.url ?? "",
    reaction: viewer.reaction ?? "",
    viewedAtMs,
    viewedAtLabel: formatRelativeDate(viewedAtMs),
  };
}

async function loadMapStoryDetail(
  store: Store,
  ctx: AuthContext,
  targetUserId: string,
  isMinor: boolean,
): Promise<StoryDetailResult> {
  const cleanUserId = targetUserId.trim();
  if (!cleanUserId) {
    return emptyDetail(isMinor, "ユーザーIDが指定されていません。");
  }
  try {
    const res = await callAuthedUnary(store, MapStoryService.method.listMapStories, {
      userId: cleanUserId,
    });
    const candidates: MapStoryReel[] = [];
    if (res.myReel) candidates.push(res.myReel);
    candidates.push(...(res.reels ?? []));
    const reel = candidates.find((r) => r.user?.id === cleanUserId) ?? candidates[0];
    if (!reel || (reel.items ?? []).length === 0) {
      return emptyDetail(isMinor, "表示できるマップ記憶が見つかりませんでした。");
    }
    if (!isUserVisibleForMinor(reel.user, ctx.accountId, isMinor)) {
      return emptyDetail(isMinor, "未成年保護モードではこの記憶を表示できません。");
    }

    const owner = reel.user;
    const isMine = owner?.id === ctx.accountId;
    const activityIds: string[] = [];
    const items: StoryMediaItem[] = reel.items.map((item, idx) => {
      const act = item.activity;
      if (act?.id) activityIds.push(act.id);
      const locNote =
        !isMinor && act?.location
          ? ` (${act.location.lat.toFixed(3)}, ${act.location.lng.toFixed(3)})`
          : "";
      const caption = `${act?.summary || act?.kindLabel || "おでかけ記憶"}${locNote}`;
      return {
        index: idx,
        assetId: act?.id ?? "",
        kind: act?.imageUrl ? "image" : "unknown",
        url: act?.imageUrl ?? "",
        posterUrl: act?.imageUrl ?? "",
        caption,
        durationSeconds: 0,
        width: 0,
        height: 0,
      };
    });

    const fullId = `map:${cleanUserId}`;
    mapActivityCache.set(storyKey(ctx, fullId), activityIds);

    const latestMs = timestampToEpochMs(reel.latestAt);
    const unseenCount = safeInt(reel.unseenCount);
    const summary: StorySummary = {
      id: fullId,
      ownerId: owner?.id ?? cleanUserId,
      ownerHandle: owner?.handle ?? "",
      ownerDisplayName: resolveDisplayName(owner),
      ownerAvatarUrl: owner?.avatar?.url ?? "",
      title: `${resolveDisplayName(owner)}のマップ記憶`,
      caption: items[0]?.caption ?? "",
      audience: "friends",
      audienceLabel: isMinor ? "ともだち (座標保護中)" : "マップ記憶 (48時間)",
      itemCount: items.length,
      mediaKind: items[0]?.url ? "image" : "text",
      previewUrl: items[0]?.url ?? "",
      viewed: isMine || unseenCount === 0,
      myReaction: "",
      viewCount: 0,
      reactionCount: 0,
      expired: false,
      highlighted: false,
      isMine,
      createdAtMs: latestMs,
      createdAtLabel: formatRelativeDate(latestMs),
      expiresAtMs: 0,
      expiresAtLabel: "",
    };

    return {
      found: true,
      story: summary,
      items,
      viewers: [],
      viewersNextCursor: "",
      viewersHasMore: false,
      audienceUserCount: 0,
      minorSafeMode: isMinor,
      canReact: false,
      canReply: false,
      canDelete: false,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDetail(isMinor, storiesErrorMessage(error));
  }
}

/** Loads a single story (or `map:<userId>` map story) with segments and owner viewer list. */
export async function storiesLoadDetail(
  args: [number?, string?, boolean?] = [],
  store: Store,
): Promise<StoryDetailResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const itemId = (args[1] ?? "").trim();
  const isMinor = args[2] === true;

  if (authGen <= 0) return emptyDetail(isMinor);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyDetail(isMinor, "ログインが必要です。");
  if (!itemId) return emptyDetail(isMinor, "記憶IDが指定されていません。");

  if (itemId.startsWith("map:")) {
    return loadMapStoryDetail(store, ctx, itemId.slice(4), isMinor);
  }

  if (deletedStoryKeys.has(storyKey(ctx, itemId))) {
    return emptyDetail(isMinor, "この記憶は削除されました。");
  }

  try {
    const res = await callAuthedUnary(store, StoryService.method.getStory, {
      storyId: itemId,
    });
    const raw = res.story;
    if (!raw?.id) {
      return emptyDetail(isMinor, "記憶が見つかりませんでした。");
    }

    if (!isUserVisibleForMinor(raw.owner, ctx.accountId, isMinor)) {
      return emptyDetail(isMinor, "未成年保護モードではこの記憶を表示できません。");
    }

    const mapped = mapStorySummary(raw, ctx.accountId);
    storyCache.set(storyKey(ctx, raw.id), {
      summary: mapped.summary,
      items: mapped.items,
      audienceUserCount: (raw.audienceUserIds ?? []).length,
    });

    let viewers: StoryViewerEntry[] = [];
    let viewersNextCursor = "";
    let viewersHasMore = false;

    if (mapped.summary.isMine) {
      try {
        const viewersRes = await callAuthedUnary(store, StoryService.method.listStoryViewers, {
          storyId: raw.id,
          page: { cursor: "", limit: 30 },
        });
        viewers = (viewersRes.viewers ?? []).map(mapStoryViewer);
        viewersNextCursor = viewersRes.page?.nextCursor ?? "";
        viewersHasMore = Boolean(viewersRes.page?.hasMore);
        if (viewersRes.viewCount > 0) {
          mapped.summary.viewCount = safeInt(viewersRes.viewCount);
        }
        if (viewersRes.reactionCount > 0) {
          mapped.summary.reactionCount = safeInt(viewersRes.reactionCount);
        }
      } catch (viewerErr) {
        if (isBakeError(viewerErr)) throw viewerErr;
        if (!isOptionalRpcError(viewerErr)) {
          viewers = [];
        }
      }
    }

    return {
      found: true,
      story: mapped.summary,
      items: mapped.items,
      viewers,
      viewersNextCursor,
      viewersHasMore,
      audienceUserCount: (raw.audienceUserIds ?? []).length,
      minorSafeMode: isMinor,
      canReact: !mapped.summary.isMine && !mapped.summary.expired,
      canReply: !mapped.summary.isMine && !mapped.summary.expired,
      canDelete: mapped.summary.isMine,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDetail(isMinor, storiesErrorMessage(error));
  }
}

/** Creates and publishes a new 24-hour story with optional mood, caption, and audience scope. */
export async function storiesCreateStory(
  args: [string?, string?, string?, string?, string?, string?, boolean?] = [],
  store: Store,
): Promise<StoryCreateResult> {
  const [
    rawTitle = "",
    rawCaption = "",
    rawMood = "",
    rawAudience = "friends",
    rawAudienceIdsCsv = "",
    rawAssetId = "",
    isMinorArg = false,
  ] = args;

  const isMinor = isMinorArg === true;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, storyId: "", title: "", audience: "", error: "ログインが必要です。" };
  }

  const cleanTitle = rawTitle.trim();
  const cleanMood = rawMood.trim();
  const cleanCaption = rawCaption.trim();
  const cleanAssetId = rawAssetId.trim();
  const effectiveTitle = cleanTitle
    ? cleanMood
      ? `${cleanMood} ${cleanTitle}`
      : cleanTitle
    : cleanMood;

  if (!effectiveTitle && !cleanCaption && !cleanAssetId) {
    return {
      ok: false,
      storyId: "",
      title: "",
      audience: "",
      error: "タイトル・気分・キャプションのいずれかを入力してください。",
    };
  }

  if (effectiveTitle.length > MAX_TITLE_CHARS) {
    return {
      ok: false,
      storyId: "",
      title: "",
      audience: "",
      error: "タイトルは140文字以内で入力してください。",
    };
  }

  if (cleanCaption.length > MAX_CAPTION_CHARS) {
    return {
      ok: false,
      storyId: "",
      title: "",
      audience: "",
      error: "キャプションは200文字以内で入力してください。",
    };
  }

  const normalizedAudience = rawAudience.trim().toLowerCase();
  let protoAudience = StoryAudience.FRIENDS;
  let audienceKey = "friends";

  if (normalizedAudience === "" || normalizedAudience === "friends") {
    protoAudience = StoryAudience.FRIENDS;
    audienceKey = "friends";
  } else if (normalizedAudience === "close_friends" || normalizedAudience === "close") {
    protoAudience = StoryAudience.CLOSE_FRIENDS;
    audienceKey = "close_friends";
  } else {
    return {
      ok: false,
      storyId: "",
      title: "",
      audience: "",
      error: isMinor
        ? "未成年保護モードでは、記憶の公開範囲は「ともだち全員」または「親しい友達」のみに制限されています。"
        : "記憶の公開範囲は「ともだち全員」または「親しい友達」から選択してください。",
    };
  }

  const pickedIds = Array.from(
    new Set(
      rawAudienceIdsCsv
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    ),
  );

  if (protoAudience === StoryAudience.CLOSE_FRIENDS) {
    if (pickedIds.length === 0) {
      return {
        ok: false,
        storyId: "",
        title: "",
        audience: "",
        error: "親しい友達を1人以上選択してください。",
      };
    }
    if (pickedIds.length > MAX_CLOSE_FRIENDS) {
      return {
        ok: false,
        storyId: "",
        title: "",
        audience: "",
        error: "親しい友達は150人まで選択できます。",
      };
    }
  }

  try {
    const res = await callAuthedUnary(store, StoryService.method.createStory, {
      title: effectiveTitle,
      items: [{ assetId: cleanAssetId, caption: cleanCaption }],
      audience: protoAudience,
      audienceUserIds: protoAudience === StoryAudience.CLOSE_FRIENDS ? pickedIds : [],
      idempotencyKey: nextIdempotencyKey(ctx.authGen),
    });

    const created = res.story;
    if (created?.id) {
      const mapped = mapStorySummary(created, ctx.accountId);
      storyCache.set(storyKey(ctx, created.id), {
        summary: mapped.summary,
        items: mapped.items,
        audienceUserCount: (created.audienceUserIds ?? []).length,
      });
    }

    return {
      ok: true,
      storyId: created?.id ?? "",
      title: created?.title ?? effectiveTitle,
      audience: audienceKey,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      storyId: "",
      title: "",
      audience: "",
      error: storiesErrorMessage(error),
    };
  }
}

/** Marks a regular story or `map:<userId>` map story as viewed/seen. */
export async function storiesMarkViewed(
  args: [string?, string?] = [],
  store: Store,
): Promise<StoryActionResult> {
  const storyId = (args[0] ?? "").trim();
  const extraIdsCsv = (args[1] ?? "").trim();

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyAction(storyId, "ログインが必要です。");
  if (!storyId) return emptyAction("", "記憶IDが指定されていません。");

  try {
    if (storyId.startsWith("map:")) {
      const key = storyKey(ctx, storyId);
      const fromArgs = extraIdsCsv
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const activityIds = fromArgs.length > 0 ? fromArgs : (mapActivityCache.get(key) ?? []);
      if (activityIds.length > 0) {
        await callAuthedUnary(store, MapStoryService.method.markMapStorySeen, {
          activityIds: activityIds.slice(0, 200),
        });
      }
      return {
        ok: true,
        storyId,
        viewed: true,
        myReaction: "",
        viewCount: 0,
        reactionCount: 0,
        message: "閲覧済みにしました。",
        error: "",
      };
    }

    await callAuthedUnary(store, StoryService.method.markStoryViewed, {
      storyId,
    });

    const cached = storyCache.get(storyKey(ctx, storyId));
    if (cached) {
      cached.summary.viewed = true;
    }

    return {
      ok: true,
      storyId,
      viewed: true,
      myReaction: cached?.summary.myReaction ?? "",
      viewCount: cached?.summary.viewCount ?? 0,
      reactionCount: cached?.summary.reactionCount ?? 0,
      message: "見たよを記録しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyAction(storyId, storiesErrorMessage(error));
  }
}

/** Adds/replaces a reaction emoji on a friend's story, or removes it when `emoji` is empty. */
export async function storiesReactStory(
  args: [string?, string?] = [],
  store: Store,
): Promise<StoryActionResult> {
  const storyId = (args[0] ?? "").trim();
  const emoji = (args[1] ?? "").trim();

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyAction(storyId, "ログインが必要です。");
  if (!storyId) return emptyAction("", "記憶IDが指定されていません。");

  try {
    if (emoji) {
      await callAuthedUnary(store, StoryService.method.reactToStory, {
        storyId,
        emoji,
      });
    } else {
      await callAuthedUnary(store, StoryService.method.removeStoryReaction, {
        storyId,
      });
    }

    const cached = storyCache.get(storyKey(ctx, storyId));
    if (cached) {
      const hadReaction = cached.summary.myReaction !== "";
      cached.summary.myReaction = emoji;
      cached.summary.viewed = true;
      if (!hadReaction && emoji) {
        cached.summary.reactionCount += 1;
      } else if (hadReaction && !emoji && cached.summary.reactionCount > 0) {
        cached.summary.reactionCount -= 1;
      }
    }

    return {
      ok: true,
      storyId,
      viewed: true,
      myReaction: emoji,
      viewCount: cached?.summary.viewCount ?? 0,
      reactionCount: cached?.summary.reactionCount ?? 0,
      message: emoji ? `${emoji} でリアクションしました。` : "リアクションを取り消しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyAction(storyId, storiesErrorMessage(error));
  }
}

/** Deletes one of the signed-in user's own stories from tray, archive, and highlights. */
export async function storiesDeleteStory(
  args: [string?] = [],
  store: Store,
): Promise<StoryActionResult> {
  const storyId = (args[0] ?? "").trim();

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyAction(storyId, "ログインが必要です。");
  if (!storyId) return emptyAction("", "記憶IDが指定されていません。");

  try {
    await callAuthedUnary(store, StoryService.method.deleteStory, {
      storyId,
    });
    const key = storyKey(ctx, storyId);
    storyCache.delete(key);
    deletedStoryKeys.add(key);

    return {
      ok: true,
      storyId,
      viewed: false,
      myReaction: "",
      viewCount: 0,
      reactionCount: 0,
      message: "記憶を削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyAction(storyId, storiesErrorMessage(error));
  }
}

/** Sends a direct-message reply referencing a friend's story via ChatService. */
export async function storiesReplyStory(
  args: [string?, string?, string?, string?] = [],
  store: Store,
): Promise<StoryActionResult> {
  const [ownerIdRaw = "", storyIdRaw = "", storyTitleRaw = "", replyTextRaw = ""] = args;
  const ownerId = ownerIdRaw.trim();
  const storyId = storyIdRaw.trim();
  const storyTitle = storyTitleRaw.trim();
  const replyText = replyTextRaw.trim();

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyAction(storyId, "ログインが必要です。");
  if (!ownerId) return emptyAction(storyId, "送信先ユーザーが見つかりませんでした。");
  if (ownerId === ctx.accountId) {
    return emptyAction(storyId, "自分の記憶には返信できません。");
  }
  if (!replyText) {
    return emptyAction(storyId, "返信メッセージを入力してください。");
  }

  try {
    const convRes = await callAuthedUnary(store, ConversationService.method.openDirect, {
      userId: ownerId,
    });
    const convId = convRes.conversation?.id ?? "";
    if (!convId) {
      return emptyAction(storyId, "ダイレクトチャットを開始できませんでした。");
    }

    const formattedText = storyTitle
      ? `記憶「${storyTitle}」への返信: ${replyText}`
      : `記憶への返信: ${replyText}`;

    await callAuthedUnary(store, MessageService.method.sendMessage, {
      conversationId: convId,
      clientId: nextIdempotencyKey(ctx.authGen),
      text: formattedText,
      stampId: "",
      attachmentAssetIds: [],
      replyToMessageId: "",
    });

    return {
      ok: true,
      storyId,
      viewed: true,
      myReaction: "",
      viewCount: 0,
      reactionCount: 0,
      message: "返信をチャットで送信しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyAction(storyId, storiesErrorMessage(error));
  }
}

/** Loads friends list for close-friends audience selection when composing a story. */
export async function storiesLoadFriends(
  args: [number?, string?] = [],
  store: Store,
): Promise<StoryFriendsResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const query = (args[1] ?? "").trim();

  if (authGen <= 0) return { friends: [], error: "" };
  const ctx = activeAuthContext(store);
  if (!ctx) return { friends: [], error: "ログインが必要です。" };

  try {
    const res = await callAuthedUnary(store, FriendService.method.listFriends, {
      query,
    });
    const friends: StoryFriendCandidate[] = [];
    for (const f of res.friends ?? []) {
      const u = f.user;
      if (!u || u.deleted || !u.id) continue;
      friends.push({
        userId: u.id,
        handle: u.handle ?? "",
        displayName: resolveDisplayName(u),
        avatarUrl: u.avatar?.url ?? "",
      });
    }
    return { friends, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { friends: [], error: storiesErrorMessage(error) };
  }
}

export const storiesHandlers = {
  storiesLoadFeed,
  storiesLoadArchive,
  storiesLoadDetail,
  storiesCreateStory,
  storiesMarkViewed,
  storiesReactStory,
  storiesDeleteStory,
  storiesReplyStory,
  storiesLoadFriends,
} as const;
