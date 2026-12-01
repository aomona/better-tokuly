import type { Store } from "../../../app.contract.d.ts";
import {
  SubjectType,
  type UserSummary,
  Visibility,
} from "../../../gen/tokuly/common/v1/common_pb.ts";
import { ReactionKind, ReactionService } from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  type FeedItem,
  FeedReason,
  ShareTarget,
  type Short,
  ShortFeedService,
  ShortService,
  ShortStatus,
} from "../../../gen/tokuly/shorts/v1/shorts_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface ShortItemData {
  id: string;
  shortId: string;
  title: string;
  caption: string;
  hashtags: string[];
  channelId: string;
  channelHandle: string;
  channelName: string;
  channelVerified: boolean;
  coverUrl: string;
  videoUrl: string;
  hlsUrl: string;
  previewUrl: string;
  assetId: string;
  soundId: string;
  soundTitle: string;
  soundArtist: string;
  durationSeconds: number;
  durationLabel: string;
  width: number;
  height: number;
  visibility: number;
  visibilityLabel: string;
  status: number;
  statusLabel: string;
  reason: string;
  reasonLabel: string;
  friendHandle: string;
  friendDisplayName: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  saveCount: number;
  liked: boolean;
  saved: boolean;
  isOwner: boolean;
  commentsEnabled: boolean;
  allowRemix: boolean;
  allowDuet: boolean;
  pinned: boolean;
  shareUrl: string;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface ShortsFeedResult {
  items: ShortItemData[];
  feedKind: string;
  nextCursor: string;
  hasMore: boolean;
  error: string;
}

export interface ShortDetailResult {
  found: boolean;
  short: ShortItemData;
  error: string;
}

export interface ShortCreateResult {
  ok: boolean;
  shortId: string;
  short: ShortItemData;
  error: string;
}

export interface ShortReactResult {
  ok: boolean;
  shortId: string;
  action: string;
  liked: boolean;
  saved: boolean;
  likeCount: number;
  saveCount: number;
  shareCount: number;
  shareUrl: string;
  error: string;
}

export interface ShortDeleteResult {
  ok: boolean;
  shortId: string;
  error: string;
}

export interface ShortsRuntimeSnapshot {
  ownerKey: string;
  cachedIds: string[];
  lastFeedKind: string;
}

let cachedOwnerKey = "";
let lastFeedKind = "for_you";
const shortCache = new Map<string, ShortItemData>();

function resetShortsState(): void {
  cachedOwnerKey = "";
  lastFeedKind = "for_you";
  shortCache.clear();
}

registerForget("shorts", resetShortsState);

function ownerKeyFromStore(store: Store): string {
  const ctx = activeAuthContext(store);
  return ctx ? `${ctx.serverUrl}::${ctx.accountId}::${ctx.authGen}` : "";
}

function syncOwnerCache(store: Store): string {
  const key = ownerKeyFromStore(store);
  if (key !== cachedOwnerKey) {
    resetShortsState();
    cachedOwnerKey = key;
  }
  return key;
}

export function getShortsRuntimeSnapshotForTests(): ShortsRuntimeSnapshot {
  return {
    ownerKey: cachedOwnerKey,
    cachedIds: [...shortCache.keys()],
    lastFeedKind,
  };
}

const SHORTS_ERROR_MESSAGES_JA: Record<string, string> = {
  CHANNEL_REQUIRED: "ショートを投稿するには先にチャンネルを作成してください。",
  CHANNEL_NOT_FOUND: "チャンネルが見つかりませんでした。",
  ASSET_NOT_FOUND: "指定された動画アセットが見つかりませんでした。",
  ASSET_WRONG_PURPOSE: "ショート動画用のアセットを指定してください。",
  ASSET_NOT_READY: "動画のアップロードまたは処理がまだ完了していません。",
  ASSET_FAILED: "動画の処理に失敗しました。別の動画をお試しください。",
  ASSET_ALREADY_USED: "この動画アセットはすでに使われています。",
  SHORT_TOO_LONG: "動画の長さが上限（180秒）を超えています。",
  SHORT_NOT_VERTICAL: "ショート動画は縦長または正方形に近い動画を指定してください。",
  CAPTION_TOO_LONG: "キャプションは500文字以内で入力してください。",
  VISIBILITY_INVALID: "公開範囲の指定が正しくありません。",
  COVER_OFFSET_INVALID: "カバー画像の指定が正しくありません。",
  ASSET_NOT_IMAGE: "カバーには画像アセットを指定してください。",
  SOUND_NOT_FOUND: "指定されたサウンドが見つかりませんでした。",
  SOUND_NOT_REUSABLE: "このサウンドは再利用が許可されていません。",
  SOUND_TITLE_INVALID: "サウンド名・タイトルは100文字以内で入力してください。",
  SHORT_NOT_FOUND: "ショート動画が見つかりませんでした。",
  SHORT_NOT_PUBLISHED: "このショート動画はまだ公開されていません。",
  SAVE_LIMIT_REACHED: "保存できる件数の上限に達しています。",
  PIN_LIMIT_REACHED: "ピン留めは最大3件までです。",
  SHARE_TARGET_INVALID: "共有先の指定が正しくありません。",
  INVALID_ID: "IDの形式が正しくありません。",
  INVALID_CURSOR: "ページ情報の形式が正しくありません。",
  SUBJECT_NOT_FOUND: "対象のショート動画が見つかりませんでした。",
  INTERACTIONS_DISABLED: "このショート動画ではリアクションがオフになっています。",
};

function shortsErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = SHORTS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

export function emptyShortItem(): ShortItemData {
  return {
    id: "",
    shortId: "",
    title: "",
    caption: "",
    hashtags: [],
    channelId: "",
    channelHandle: "",
    channelName: "",
    channelVerified: false,
    coverUrl: "",
    videoUrl: "",
    hlsUrl: "",
    previewUrl: "",
    assetId: "",
    soundId: "",
    soundTitle: "",
    soundArtist: "",
    durationSeconds: 0,
    durationLabel: "0:00",
    width: 0,
    height: 0,
    visibility: Visibility.FRIENDS,
    visibilityLabel: "ともだち",
    status: ShortStatus.UNSPECIFIED,
    statusLabel: "",
    reason: "",
    reasonLabel: "",
    friendHandle: "",
    friendDisplayName: "",
    viewCount: 0,
    likeCount: 0,
    commentCount: 0,
    shareCount: 0,
    saveCount: 0,
    liked: false,
    saved: false,
    isOwner: false,
    commentsEnabled: true,
    allowRemix: true,
    allowDuet: true,
    pinned: false,
    shareUrl: "",
    createdAtMs: 0,
    createdAtLabel: "",
  };
}

function visibilityLabel(visibility: Visibility): string {
  switch (visibility) {
    case Visibility.PUBLIC:
      return "公開";
    case Visibility.NO_FEED:
      return "フィード非表示";
    case Visibility.UNLISTED:
      return "リンク限定";
    case Visibility.FRIENDS:
      return "ともだち";
    case Visibility.PRIVATE:
      return "じぶんだけ";
    case Visibility.FOLLOWERS:
      return "フォロワー";
    case Visibility.CLOSE_FRIENDS:
      return "親しいともだち";
    case Visibility.CIRCLE:
      return "サークル";
    default:
      return "ともだち";
  }
}

function statusLabel(status: ShortStatus): string {
  switch (status) {
    case ShortStatus.PROCESSING:
      return "処理中";
    case ShortStatus.PUBLISHED:
      return "公開中";
    case ShortStatus.FAILED:
      return "処理失敗";
    case ShortStatus.WITHDRAWN:
      return "取り下げ";
    default:
      return "";
  }
}

function reasonCode(reason: FeedReason): string {
  switch (reason) {
    case FeedReason.FRIEND:
      return "friend";
    case FeedReason.FOLLOWING:
      return "following";
    case FeedReason.HASHTAG:
      return "hashtag";
    case FeedReason.TRENDING:
      return "trending";
    case FeedReason.NEW:
      return "new";
    default:
      return "";
  }
}

function reasonLabel(reason: FeedReason, hashtag: string): string {
  switch (reason) {
    case FeedReason.FRIEND:
      return "ともだち";
    case FeedReason.FOLLOWING:
      return "フォロー中";
    case FeedReason.HASHTAG:
      return hashtag ? `#${hashtag}` : "おすすめタグ";
    case FeedReason.TRENDING:
      return "トレンド";
    case FeedReason.NEW:
      return "新着";
    default:
      return "";
  }
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const rounded = Math.round(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs < 10 ? `0${secs}` : String(secs)}`;
}

function deriveShortTitle(short: Short, fallbackTitle = ""): string {
  const soundTitle = (short.sound?.title ?? "").trim();
  if (soundTitle) return soundTitle;
  const captionFirstLine = (short.caption ?? "").split(/\r?\n/)[0]?.trim() ?? "";
  if (captionFirstLine) return captionFirstLine;
  if (fallbackTitle.trim()) return fallbackTitle.trim();
  const channelName = (short.channel?.name ?? "").trim();
  if (channelName) return channelName;
  return "ショート動画";
}

function mapShort(
  short: Short,
  extra?: { reason?: FeedReason; hashtag?: string; friend?: UserSummary; fallbackTitle?: string },
): ShortItemData {
  const durationRaw =
    Number.isFinite(short.durationSeconds) && short.durationSeconds > 0
      ? short.durationSeconds
      : Number.isFinite(short.playback?.durationSeconds)
        ? (short.playback?.durationSeconds ?? 0)
        : 0;
  const createdAtMs = timestampToEpochMs(short.publishedAt ?? short.createdAt);
  const reason = extra?.reason ?? FeedReason.UNSPECIFIED;
  const hashtag = extra?.hashtag ?? "";

  return {
    id: short.id ?? "",
    shortId: short.shortId ?? "",
    title: deriveShortTitle(short, extra?.fallbackTitle ?? ""),
    caption: short.caption ?? "",
    hashtags: Array.isArray(short.hashtags) ? short.hashtags.map((h) => String(h)) : [],
    channelId: short.channel?.id ?? "",
    channelHandle: short.channel?.handle ?? "",
    channelName: short.channel?.name ?? "",
    channelVerified: Boolean(short.channel?.verified),
    coverUrl: short.cover?.url || short.playback?.poster?.url || "",
    videoUrl: short.playback?.mp4Url || short.playback?.hlsUrl || short.playback?.previewUrl || "",
    hlsUrl: short.playback?.hlsUrl ?? "",
    previewUrl: short.playback?.previewUrl ?? "",
    assetId: short.studio?.assetId ?? "",
    soundId: short.sound?.id ?? "",
    soundTitle: short.sound?.title ?? "",
    soundArtist: short.sound?.artist ?? "",
    durationSeconds: Number.isFinite(durationRaw) ? durationRaw : 0,
    durationLabel: formatDuration(durationRaw),
    width: safeInt(short.width || short.playback?.width),
    height: safeInt(short.height || short.playback?.height),
    visibility: safeInt(short.visibility),
    visibilityLabel: visibilityLabel(short.visibility),
    status: safeInt(short.status),
    statusLabel: statusLabel(short.status),
    reason: reasonCode(reason),
    reasonLabel: reasonLabel(reason, hashtag),
    friendHandle: extra?.friend?.handle ?? "",
    friendDisplayName: extra?.friend?.displayName ?? "",
    viewCount: safeInt(short.viewCount),
    likeCount: safeInt(short.likeCount),
    commentCount: safeInt(short.commentCount),
    shareCount: safeInt(short.shareCount),
    saveCount: safeInt(short.saveCount),
    liked: Boolean(short.viewer?.liked),
    saved: Boolean(short.viewer?.saved),
    isOwner: Boolean(short.viewer?.isOwner),
    commentsEnabled: Boolean(short.commentsEnabled),
    allowRemix: Boolean(short.allowRemix),
    allowDuet: Boolean(short.allowDuet),
    pinned: Boolean(short.pinned),
    shareUrl: short.shareUrl ?? "",
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
  };
}

function cacheShortItem(item: ShortItemData): void {
  if (item.id) shortCache.set(item.id, item);
  if (item.shortId && item.shortId !== item.id) shortCache.set(item.shortId, item);
}

function uncacheShortItem(shortId: string): void {
  const existing = shortCache.get(shortId);
  shortCache.delete(shortId);
  if (existing) {
    if (existing.id) shortCache.delete(existing.id);
    if (existing.shortId) shortCache.delete(existing.shortId);
  }
}

function normalizeFeedKind(raw: unknown): string {
  const v = typeof raw === "string" ? raw.trim() : "";
  switch (v) {
    case "following":
    case "friends":
    case "mine":
    case "saved":
    case "liked":
    case "for_you":
      return v;
    default:
      return "for_you";
  }
}

function normalizeVisibility(raw: unknown, isMinor: boolean): Visibility {
  const n = typeof raw === "number" && Number.isFinite(raw) ? Math.trunc(raw) : Visibility.FRIENDS;
  if (isMinor) {
    if (n === Visibility.PRIVATE || n === Visibility.FOLLOWERS || n === Visibility.FRIENDS) {
      return n;
    }
    return Visibility.FRIENDS;
  }
  switch (n) {
    case Visibility.PUBLIC:
    case Visibility.NO_FEED:
    case Visibility.UNLISTED:
    case Visibility.FRIENDS:
    case Visibility.PRIVATE:
    case Visibility.FOLLOWERS:
    case Visibility.CLOSE_FRIENDS:
      return n;
    default:
      return Visibility.FRIENDS;
  }
}

/** Loads a page of shorts for the selected feed kind (`for_you`, `following`, `friends`, `mine`, `saved`, `liked`). */
export async function shortsLoadFeed(
  args: [string, string, boolean, number] | unknown[],
  store: Store,
): Promise<ShortsFeedResult> {
  const feedKind = normalizeFeedKind(args[0]);
  const cursor = typeof args[1] === "string" ? args[1].trim() : "";
  const isMinor = args[2] === true;
  syncOwnerCache(store);
  lastFeedKind = feedKind;

  try {
    const entries: ShortItemData[] = [];
    let nextCursor = "";
    let hasMore = false;

    const mapFeedItems = (items: FeedItem[]) => {
      for (const fi of items) {
        if (!fi.short) continue;
        const mapped = mapShort(fi.short, {
          reason: fi.reason,
          hashtag: fi.hashtag,
          friend: fi.friend,
        });
        if (mapped.status === ShortStatus.WITHDRAWN || mapped.status === ShortStatus.FAILED) {
          continue;
        }
        cacheShortItem(mapped);
        entries.push(mapped);
      }
    };

    const mapShortList = (list: Short[], includeNonPublished: boolean) => {
      for (const s of list) {
        const mapped = mapShort(s);
        if (
          !includeNonPublished &&
          (mapped.status === ShortStatus.WITHDRAWN || mapped.status === ShortStatus.FAILED)
        ) {
          continue;
        }
        cacheShortItem(mapped);
        entries.push(mapped);
      }
    };

    if (feedKind === "following") {
      const res = await callAuthedUnary(store, ShortFeedService.method.getFollowingFeed, {
        page: { limit: 20, cursor },
        skipSeen: false,
      });
      mapFeedItems(res.items ?? []);
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    } else if (feedKind === "friends") {
      const res = await callAuthedUnary(store, ShortFeedService.method.getFriendsFeed, {
        page: { limit: 20, cursor },
        skipSeen: false,
      });
      mapFeedItems(res.items ?? []);
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    } else if (feedKind === "mine") {
      const res = await callAuthedUnary(store, ShortService.method.listMyShorts, {
        channelId: "",
        status: ShortStatus.UNSPECIFIED,
        page: { limit: 24, cursor },
      });
      mapShortList(res.shorts ?? [], true);
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    } else if (feedKind === "saved") {
      const res = await callAuthedUnary(store, ShortService.method.listSavedShorts, {
        page: { limit: 24, cursor },
      });
      mapShortList(res.shorts ?? [], false);
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    } else if (feedKind === "liked") {
      const res = await callAuthedUnary(store, ShortService.method.listLikedShorts, {
        page: { limit: 24, cursor },
      });
      mapShortList(res.shorts ?? [], false);
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    } else {
      const res = await callAuthedUnary(store, ShortFeedService.method.getForYouFeed, {
        page: { limit: 20, cursor },
      });
      mapFeedItems(res.items ?? []);
      nextCursor = res.page?.nextCursor ?? "";
      hasMore = Boolean(res.page?.hasMore);
    }

    // Extra safety hygiene for minor feeds: exclude non-published entries outside own studio tab.
    const safeEntries =
      isMinor && feedKind !== "mine"
        ? entries.filter(
            (item) =>
              item.status === ShortStatus.PUBLISHED || item.status === ShortStatus.UNSPECIFIED,
          )
        : entries;

    return {
      items: safeEntries,
      feedKind,
      nextCursor,
      hasMore,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      items: [],
      feedKind,
      nextCursor: "",
      hasMore: false,
      error: shortsErrorMessage(error),
    };
  }
}

/** Loads one short's full details by UUID or short ID. */
export async function shortsLoadDetail(
  args: [string, boolean, number] | unknown[],
  store: Store,
): Promise<ShortDetailResult> {
  const itemId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);

  if (!itemId) {
    return {
      found: false,
      short: emptyShortItem(),
      error: "ショート動画のIDが指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, ShortService.method.getShort, {
      shortId: itemId,
    });
    if (!res.short) {
      return {
        found: false,
        short: emptyShortItem(),
        error: "ショート動画が見つかりませんでした。",
      };
    }
    const mapped = mapShort(res.short);
    cacheShortItem(mapped);
    return {
      found: true,
      short: mapped,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      found: false,
      short: emptyShortItem(),
      error: shortsErrorMessage(error),
    };
  }
}

/** Publishes a new short from a title, caption, media asset reference, and privacy settings. */
export async function shortsCreate(
  args: [string, string, string, number, boolean, boolean, boolean, boolean] | unknown[],
  store: Store,
): Promise<ShortCreateResult> {
  const title = typeof args[0] === "string" ? args[0].trim() : "";
  const caption = typeof args[1] === "string" ? args[1].trim() : "";
  const mediaRef = typeof args[2] === "string" ? args[2].trim() : "";
  const isMinor = args[7] === true;
  const visibility = normalizeVisibility(args[3], isMinor);
  const commentsEnabled = args[4] !== false;
  const allowRemix = args[5] !== false;
  const allowDuet = args[6] !== false;

  syncOwnerCache(store);

  if (!mediaRef) {
    return {
      ok: false,
      shortId: "",
      short: emptyShortItem(),
      error: "動画のアセットIDまたはメディア参照を入力してください。",
    };
  }
  if (title.length > 100) {
    return {
      ok: false,
      shortId: "",
      short: emptyShortItem(),
      error: "タイトルは100文字以内で入力してください。",
    };
  }
  if (caption.length > 500) {
    return {
      ok: false,
      shortId: "",
      short: emptyShortItem(),
      error: "キャプションは500文字以内で入力してください。",
    };
  }

  try {
    const effectiveCaption = caption || title;
    const res = await callAuthedUnary(store, ShortService.method.createShort, {
      channelId: "",
      assetId: mediaRef,
      caption: effectiveCaption,
      visibility,
      commentsEnabled,
      allowRemix,
      allowDuet,
      notifySubscribers: true,
      circleId: "",
      ...(title ? { sound: { sound: { case: "originalTitle", value: title } } } : {}),
    });

    if (!res.short) {
      return {
        ok: false,
        shortId: "",
        short: emptyShortItem(),
        error: "ショート動画の作成結果を取得できませんでした。",
      };
    }

    const mapped = mapShort(res.short, { fallbackTitle: title });
    cacheShortItem(mapped);
    return {
      ok: true,
      shortId: mapped.id || mapped.shortId,
      short: mapped,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      shortId: "",
      short: emptyShortItem(),
      error: shortsErrorMessage(error),
    };
  }
}

function normalizeReactionAction(rawAction: unknown, activeArg: unknown): string {
  const action = typeof rawAction === "string" ? rawAction.trim().toLowerCase() : "";
  if (action === "like") return activeArg === false ? "unlike" : "like";
  if (action === "unlike") return "unlike";
  if (action === "save" || action === "bookmark") {
    return activeArg === false ? "unsave" : "save";
  }
  if (action === "unsave" || action === "unbookmark") return "unsave";
  if (action === "share") return "share";
  if (action === "not_interested") return "not_interested";
  return "";
}

/** Likes/unlikes, bookmarks/unbookmarks, shares, or dismisses a short. */
export async function shortsReact(
  args: [string, string, boolean] | unknown[],
  store: Store,
): Promise<ShortReactResult> {
  const shortId = typeof args[0] === "string" ? args[0].trim() : "";
  const action = normalizeReactionAction(args[1], args[2]);
  syncOwnerCache(store);

  const prev = shortId ? shortCache.get(shortId) : undefined;
  const baseLiked = prev?.liked ?? false;
  const baseSaved = prev?.saved ?? false;
  const baseLikeCount = prev?.likeCount ?? 0;
  const baseSaveCount = prev?.saveCount ?? 0;
  const baseShareCount = prev?.shareCount ?? 0;
  const baseShareUrl = prev?.shareUrl ?? "";

  if (!shortId) {
    return {
      ok: false,
      shortId: "",
      action,
      liked: false,
      saved: false,
      likeCount: 0,
      saveCount: 0,
      shareCount: 0,
      shareUrl: "",
      error: "ショート動画のIDが指定されていません。",
    };
  }

  if (!action) {
    return {
      ok: false,
      shortId,
      action: "",
      liked: baseLiked,
      saved: baseSaved,
      likeCount: baseLikeCount,
      saveCount: baseSaveCount,
      shareCount: baseShareCount,
      shareUrl: baseShareUrl,
      error: "未対応の操作です。",
    };
  }

  try {
    if (action === "like" || action === "unlike") {
      const targetSubject = { type: SubjectType.SHORT, id: shortId };
      const targetReaction = { kind: ReactionKind.LIKE, emoji: "" };
      const res =
        action === "like"
          ? await callAuthedUnary(store, ReactionService.method.setReaction, {
              subject: targetSubject,
              reaction: targetReaction,
            })
          : await callAuthedUnary(store, ReactionService.method.removeReaction, {
              subject: targetSubject,
              reaction: targetReaction,
            });
      const nextLiked =
        action === "like"
          ? res.reactions?.viewerReaction
            ? res.reactions.viewerReaction.kind === ReactionKind.LIKE
            : true
          : false;
      const nextLikeCount =
        res.reactions !== undefined
          ? safeInt(res.reactions.likeCount)
          : Math.max(0, baseLikeCount + (action === "like" ? 1 : -1));
      if (prev) {
        cacheShortItem({ ...prev, liked: nextLiked, likeCount: nextLikeCount });
      }
      return {
        ok: true,
        shortId,
        action,
        liked: nextLiked,
        saved: baseSaved,
        likeCount: nextLikeCount,
        saveCount: baseSaveCount,
        shareCount: baseShareCount,
        shareUrl: baseShareUrl,
        error: "",
      };
    }

    if (action === "save" || action === "unsave") {
      const res =
        action === "save"
          ? await callAuthedUnary(store, ShortService.method.saveShort, { shortId })
          : await callAuthedUnary(store, ShortService.method.unsaveShort, { shortId });
      const nextSaved = action === "save";
      const nextSaveCount = safeInt(res.saveCount);
      if (prev) {
        cacheShortItem({ ...prev, saved: nextSaved, saveCount: nextSaveCount });
      }
      return {
        ok: true,
        shortId,
        action,
        liked: baseLiked,
        saved: nextSaved,
        likeCount: baseLikeCount,
        saveCount: nextSaveCount,
        shareCount: baseShareCount,
        shareUrl: baseShareUrl,
        error: "",
      };
    }

    if (action === "share") {
      const res = await callAuthedUnary(store, ShortService.method.shareShort, {
        shortId,
        target: ShareTarget.COPY_LINK,
      });
      const nextShareCount = safeInt(res.shareCount);
      const nextShareUrl = res.url ?? baseShareUrl;
      if (prev) {
        cacheShortItem({ ...prev, shareCount: nextShareCount, shareUrl: nextShareUrl });
      }
      return {
        ok: true,
        shortId,
        action,
        liked: baseLiked,
        saved: baseSaved,
        likeCount: baseLikeCount,
        saveCount: baseSaveCount,
        shareCount: nextShareCount,
        shareUrl: nextShareUrl,
        error: "",
      };
    }

    await callAuthedUnary(store, ShortFeedService.method.markNotInterested, { shortId });
    uncacheShortItem(shortId);
    return {
      ok: true,
      shortId,
      action,
      liked: false,
      saved: false,
      likeCount: baseLikeCount,
      saveCount: baseSaveCount,
      shareCount: baseShareCount,
      shareUrl: baseShareUrl,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      shortId,
      action,
      liked: baseLiked,
      saved: baseSaved,
      likeCount: baseLikeCount,
      saveCount: baseSaveCount,
      shareCount: baseShareCount,
      shareUrl: baseShareUrl,
      error: shortsErrorMessage(error),
    };
  }
}

/** Deletes one of the caller's own shorts. */
export async function shortsDelete(
  args: [string] | unknown[],
  store: Store,
): Promise<ShortDeleteResult> {
  const shortId = typeof args[0] === "string" ? args[0].trim() : "";
  syncOwnerCache(store);

  if (!shortId) {
    return {
      ok: false,
      shortId: "",
      error: "削除するショート動画のIDが指定されていません。",
    };
  }

  try {
    await callAuthedUnary(store, ShortService.method.deleteShort, { shortId });
    uncacheShortItem(shortId);
    return {
      ok: true,
      shortId,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      shortId,
      error: shortsErrorMessage(error),
    };
  }
}

export const shortsHandlers = {
  shortsLoadFeed,
  shortsLoadDetail,
  shortsCreate,
  shortsReact,
  shortsDelete,
} as const;
