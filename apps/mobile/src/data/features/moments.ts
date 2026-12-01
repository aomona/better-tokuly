import type { Store } from "../../../app.contract.d.ts";
import type { UserSummary } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type CalendarDay,
  type Moment,
  MomentAudience,
  type MomentReaction,
  MomentReactionService,
  MomentService,
  type MomentSettings,
  type Realmoji,
  RealmojiEmoji,
} from "../../../gen/tokuly/moments/v1/moments_pb.ts";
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

const CAPTION_MAX = 100;
const RETAKES_MAX = 99;

export interface MomentItemData {
  id: string;
  authorId: string;
  authorHandle: string;
  authorDisplayName: string;
  authorAvatarUrl: string;
  dayDate: string;
  dayRegion: string;
  promptAtMs: number;
  postedAtMs: number;
  postedAtLabel: string;
  lateSeconds: number;
  lateLabel: string;
  onTime: boolean;
  retakes: number;
  backUrl: string;
  backAssetId: string;
  backColor: string;
  frontUrl: string;
  frontAssetId: string;
  frontColor: string;
  caption: string;
  hasLocation: boolean;
  lat: number;
  lng: number;
  locationRedacted: boolean;
  locationLabel: string;
  locked: boolean;
  reactionCount: number;
  reactionPreview: string;
  myReactionKey: string;
  myReactionGlyph: string;
  myReactionLabel: string;
  myReactionImageUrl: string;
  isMine: boolean;
  audience: string;
  audienceLabel: string;
}

export interface MomentReactionItem {
  id: string;
  userId: string;
  userHandle: string;
  userDisplayName: string;
  userAvatarUrl: string;
  kind: string;
  emojiKey: string;
  glyph: string;
  label: string;
  imageUrl: string;
  stampId: string;
  stampName: string;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface RealmojiSlotItem {
  emojiKey: string;
  emojiCode: number;
  glyph: string;
  label: string;
  configured: boolean;
  imageUrl: string;
}

export interface MomentCalendarDayItem {
  date: string;
  dayOfMonth: number;
  momentId: string;
  backUrl: string;
  backColor: string;
  lateSeconds: number;
  lateLabel: string;
  onTime: boolean;
}

export interface MomentRecapMonthItem {
  month: number;
  label: string;
  postedCount: number;
  onTimeCount: number;
  available: boolean;
  latestMomentId: string;
  latestDate: string;
  previewUrl: string;
}

export interface MomentsFeedResult {
  hasPrompt: boolean;
  todayDate: string;
  todayRegion: string;
  promptAtMs: number;
  promptAtLabel: string;
  onTimeUntilMs: number;
  onTimeUntilLabel: string;
  postedToday: boolean;
  unlocked: boolean;
  hasMine: boolean;
  mine: MomentItemData;
  moments: MomentItemData[];
  nextCursor: string;
  hasMore: boolean;
  defaultShareLocation: boolean;
  defaultAudience: string;
  promptsEnabled: boolean;
  streakDays: number;
  monthPostedCount: number;
  monthOnTimeCount: number;
  realmojiCount: number;
  minorSafeMode: boolean;
  error: string;
}

export interface MomentsTodayData {
  hasPrompt: boolean;
  date: string;
  region: string;
  promptAtMs: number;
  promptAtLabel: string;
  onTimeUntilMs: number;
  onTimeUntilLabel: string;
  posted: boolean;
  unlocked: boolean;
  hasMine: boolean;
  mine: MomentItemData;
  defaultShareLocation: boolean;
  defaultAudience: string;
  promptsEnabled: boolean;
  minorSafeMode: boolean;
  error: string;
}

export interface MomentsMemoriesResult {
  year: number;
  month: number;
  todayYear: number;
  todayMonth: number;
  days: MomentCalendarDayItem[];
  monthPostedCount: number;
  monthOnTimeCount: number;
  monthOnTimePercent: number;
  recapMonths: MomentRecapMonthItem[];
  yearPostedCount: number;
  yearOnTimeCount: number;
  yearActiveMonths: number;
  yearOnTimePercent: number;
  minorSafeMode: boolean;
  error: string;
}

export interface MomentsDetailResult {
  found: boolean;
  moment: MomentItemData;
  reactions: MomentReactionItem[];
  realmojis: RealmojiSlotItem[];
  nextCursor: string;
  hasMore: boolean;
  canReact: boolean;
  canDelete: boolean;
  canReport: boolean;
  minorSafeMode: boolean;
  error: string;
}

export interface MomentsPostResult {
  ok: boolean;
  momentId: string;
  audience: string;
  audienceClamped: boolean;
  postedAtMs: number;
  message: string;
  error: string;
}

export interface MomentsActionResult {
  ok: boolean;
  momentId: string;
  myReactionKey: string;
  myReactionGlyph: string;
  reactionCount: number;
  message: string;
  error: string;
}

export interface MomentsSettingsResult {
  ok: boolean;
  shareLocation: boolean;
  audience: string;
  prompts: boolean;
  audienceClamped: boolean;
  message: string;
  error: string;
}

const momentCache = new Map<string, MomentItemData>();
const deletedMomentKeys = new Set<string>();
const realmojiCache = new Map<string, RealmojiSlotItem[]>();

registerForget("moments", () => {
  momentCache.clear();
  deletedMomentKeys.clear();
  realmojiCache.clear();
});

/** Exposed for unit tests to inspect in-memory cache clearing behavior. */
export function getMomentsRuntimeStatsForTests(): {
  cachedMoments: number;
  deletedCount: number;
  cachedRealmojiProfiles: number;
} {
  return {
    cachedMoments: momentCache.size,
    deletedCount: deletedMomentKeys.size,
    cachedRealmojiProfiles: realmojiCache.size,
  };
}

const MOMENTS_ERROR_MESSAGES_JA: Record<string, string> = {
  SIGN_IN_REQUIRED: "ログインが必要です。",
  MOMENT_NOT_FOUND: "この瞬間は見つからないか、公開期限が終了しました。",
  MOMENT_LOCKED: "自分の瞬間をシェアすると、ともだちの瞬間やリアクションを見られます。",
  OWN_MOMENT: "自分の瞬間にはリアクションできません。",
  NO_PROMPT_YET: "まだ今日の合図が届いていません。合図が届くまでお待ちください。",
  ALREADY_POSTED: "今日の瞬間はすでにシェア済みです（1日1回まで）。",
  SAME_PICTURE: "外カメと内カメには別のアセットを指定してください。",
  INVALID_CAPTION: "ひとことは改行なし・100文字以内で入力してください。",
  INVALID_LOCATION: "位置情報の緯度・経度が正しくありません。",
  INVALID_RETAKES: "撮り直し回数は0〜99の範囲で指定してください。",
  INVALID_AUDIENCE: "公開範囲は「ともだち」または「親しい友達」を指定してください。",
  INVALID_MONTH: "指定された年月が正しくありません。",
  INVALID_REACTION: "リアクションの種類が正しくありません。",
  NO_REALMOJI:
    "この顔のRealMojiがライブラリに未登録です。セルフィーのアセットIDを指定してください。",
  STAMP_NOT_USABLE: "このスタンプは現在使用できません。",
  ASSET_NOT_FOUND: "指定されたメディアが見つかりませんでした。",
  ASSET_WRONG_PURPOSE: "Moments用のメディアアセットを指定してください。",
  ASSET_NOT_READY: "メディアの処理がまだ完了していません。",
  RATE_LIMITED: "リクエストが多すぎます。しばらく待ってからやり直してください。",
};

function momentsErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = MOMENTS_ERROR_MESSAGES_JA[error.tokulyCode];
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

function momentKey(ctx: AuthContext, momentId: string): string {
  return `${accountKey(ctx)}::${momentId}`;
}

function resolveDisplayName(user: UserSummary | undefined): string {
  if (!user || user.deleted) return "退会済みユーザー";
  const name = user.displayName.trim();
  if (name) return name;
  return user.handle ? `@${user.handle}` : "ともだち";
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

const REALMOJI_META: ReadonlyArray<{
  enumValue: RealmojiEmoji;
  key: string;
  glyph: string;
  label: string;
}> = [
  { enumValue: RealmojiEmoji.THUMBS_UP, key: "thumbs_up", glyph: "👍", label: "いいね" },
  { enumValue: RealmojiEmoji.SMILE, key: "smile", glyph: "😃", label: "にっこり" },
  { enumValue: RealmojiEmoji.SURPRISED, key: "surprised", glyph: "😮", label: "びっくり" },
  { enumValue: RealmojiEmoji.HEART_EYES, key: "heart_eyes", glyph: "😍", label: "大好き" },
  { enumValue: RealmojiEmoji.LAUGHING, key: "laughing", glyph: "😂", label: "爆笑" },
  { enumValue: RealmojiEmoji.INSTANT, key: "instant", glyph: "⚡", label: "いま撮る" },
];

function realmojiMetaByEnum(emoji: RealmojiEmoji) {
  return REALMOJI_META.find((m) => m.enumValue === emoji) ?? null;
}

function resolveRealmojiInput(raw: string): (typeof REALMOJI_META)[number] | null {
  const clean = raw.trim().toLowerCase();
  if (!clean) return null;
  for (const item of REALMOJI_META) {
    if (
      clean === item.key ||
      clean === item.glyph ||
      clean === String(item.enumValue) ||
      clean === item.key.replace("_", "")
    ) {
      return item;
    }
  }
  if (clean === "thumbsup" || clean === "like") return REALMOJI_META[0]!;
  if (clean === "hearteyes" || clean === "love") return REALMOJI_META[3]!;
  return null;
}

function audienceToKey(audience: MomentAudience): "friends" | "close_friends" {
  return audience === MomentAudience.CLOSE_FRIENDS ? "close_friends" : "friends";
}

function audienceToLabel(audience: MomentAudience): string {
  return audience === MomentAudience.CLOSE_FRIENDS ? "親しい友達" : "ともだち";
}

/**
 * Normalizes and clamps Moment visibility so minors (and all Moment posts)
 * can never expose content to public/discovery/strangers.
 */
export function clampMomentAudience(
  rawAudience: string,
  _isMinor: boolean,
): { proto: MomentAudience; key: "friends" | "close_friends"; clamped: boolean } {
  const normalized = rawAudience.trim().toLowerCase();
  if (
    normalized === "close_friends" ||
    normalized === "closefriends" ||
    normalized === "close" ||
    normalized === "2"
  ) {
    return {
      proto: MomentAudience.CLOSE_FRIENDS,
      key: "close_friends",
      clamped: false,
    };
  }
  if (normalized === "" || normalized === "friends" || normalized === "1") {
    return {
      proto: MomentAudience.FRIENDS,
      key: "friends",
      clamped: false,
    };
  }
  // Any non-friends/public/discovery/strangers value is clamped to FRIENDS.
  return {
    proto: MomentAudience.FRIENDS,
    key: "friends",
    clamped: true,
  };
}

function formatLatenessLabel(lateSeconds: number): string {
  if (lateSeconds <= 0) return "時間内!";
  const minutes = Math.ceil(lateSeconds / 60);
  if (minutes < 60) return `${minutes}分遅れ`;
  return `${Math.floor(minutes / 60)}時間遅れ`;
}

function cleanCaptionInput(text: string): string | null {
  const line = text.replace(/\s*\p{Cc}+\s*/gu, " ").trim();
  return [...line].length > CAPTION_MAX ? null : line;
}

function parseDateYmd(dateStr: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  return { year, month, day };
}

function formatYmdUtc(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  return `${y}-${m < 10 ? `0${m}` : m}-${day < 10 ? `0${day}` : day}`;
}

function computeStreakDays(todayDate: string, days: CalendarDay[], postedToday: boolean): number {
  const parsed = parseDateYmd(todayDate);
  if (!parsed) return postedToday ? 1 : 0;

  const postedSet = new Set<string>();
  for (const d of days) {
    if (d.date) postedSet.add(d.date);
  }
  if (postedToday) {
    postedSet.add(todayDate);
  }

  let cursorMs = Date.UTC(parsed.year, parsed.month - 1, parsed.day);
  if (!postedSet.has(todayDate)) {
    cursorMs -= 86_400_000;
  }

  let streak = 0;
  for (let i = 0; i < 366; i += 1) {
    const key = formatYmdUtc(cursorMs);
    if (!postedSet.has(key)) break;
    streak += 1;
    cursorMs -= 86_400_000;
  }
  return streak;
}

function mapReactionItem(raw: MomentReaction, index = 0): MomentReactionItem {
  const createdAtMs = timestampToEpochMs(raw.createdAt);
  const u = raw.user;
  const r = raw.reaction;
  if (r.case === "realmoji") {
    const meta = realmojiMetaByEnum(r.value.emoji);
    return {
      id: raw.id || `react_${index}`,
      userId: u?.id ?? "",
      userHandle: u?.handle ?? "",
      userDisplayName: resolveDisplayName(u),
      userAvatarUrl: u?.avatar?.url ?? "",
      kind: "realmoji",
      emojiKey: meta?.key ?? "realmoji",
      glyph: meta?.glyph ?? "😊",
      label: meta?.label ?? "RealMoji",
      imageUrl: r.value.image?.url ?? "",
      stampId: "",
      stampName: "",
      createdAtMs,
      createdAtLabel: formatRelativeDate(createdAtMs),
    };
  }
  if (r.case === "stamp") {
    return {
      id: raw.id || `react_${index}`,
      userId: u?.id ?? "",
      userHandle: u?.handle ?? "",
      userDisplayName: resolveDisplayName(u),
      userAvatarUrl: u?.avatar?.url ?? "",
      kind: "stamp",
      emojiKey: `stamp:${r.value.id}`,
      glyph: "🏷️",
      label: r.value.name || "スタンプ",
      imageUrl: r.value.imageUrl ?? "",
      stampId: r.value.id ?? "",
      stampName: r.value.name ?? "",
      createdAtMs,
      createdAtLabel: formatRelativeDate(createdAtMs),
    };
  }
  return {
    id: raw.id || `react_${index}`,
    userId: u?.id ?? "",
    userHandle: u?.handle ?? "",
    userDisplayName: resolveDisplayName(u),
    userAvatarUrl: u?.avatar?.url ?? "",
    kind: "unknown",
    emojiKey: "",
    glyph: "",
    label: "",
    imageUrl: "",
    stampId: "",
    stampName: "",
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
  };
}

function buildReactionPreview(reactions: MomentReaction[], totalCount: number): string {
  if (totalCount <= 0) return "";
  const glyphs: string[] = [];
  for (const r of reactions.slice(0, 4)) {
    if (r.reaction.case === "realmoji") {
      const meta = realmojiMetaByEnum(r.reaction.value.emoji);
      if (meta?.glyph) glyphs.push(meta.glyph);
    } else if (r.reaction.case === "stamp") {
      glyphs.push("🏷️");
    }
  }
  const head = glyphs.length > 0 ? `${glyphs.join(" ")} · ` : "";
  return `${head}リアクション ${totalCount}件`;
}

function mapMomentItem(m: Moment, myAccountId: string, isMinor: boolean): MomentItemData {
  const isMine = Boolean(m.mine) || (Boolean(myAccountId) && m.author?.id === myAccountId);
  const locked = Boolean(m.locked) && !isMine;
  const postedAtMs = timestampToEpochMs(m.postedAt);
  const promptAtMs = timestampToEpochMs(m.day?.promptAt);
  const lateSeconds = safeInt(m.lateSeconds);

  const rawLat = m.location ? Number(m.location.lat ?? 0) || 0 : 0;
  const rawLng = m.location ? Number(m.location.lng ?? 0) || 0 : 0;
  const hasRawLocation = Boolean(m.location) && !locked && (rawLat !== 0 || rawLng !== 0);
  const redactLocation = hasRawLocation && isMinor && !isMine;

  const myReactMapped = m.myReaction ? mapReactionItem(m.myReaction) : null;
  const reactionCount = locked ? 0 : safeInt(m.reactionCount);

  return {
    id: m.id ?? "",
    authorId: m.author?.id ?? "",
    authorHandle: m.author?.handle ?? "",
    authorDisplayName: isMine ? "あなた" : resolveDisplayName(m.author),
    authorAvatarUrl: m.author?.avatar?.url ?? "",
    dayDate: m.day?.date ?? "",
    dayRegion: m.day?.region ?? "",
    promptAtMs,
    postedAtMs,
    postedAtLabel: formatRelativeDate(postedAtMs),
    lateSeconds,
    lateLabel: formatLatenessLabel(lateSeconds),
    onTime: lateSeconds <= 0,
    retakes: locked ? 0 : safeInt(m.retakes),
    backUrl: locked ? "" : (m.back?.url ?? ""),
    backAssetId: locked ? "" : (m.back?.assetId ?? ""),
    backColor: m.back?.dominantColor ?? "",
    frontUrl: locked ? "" : (m.front?.url ?? ""),
    frontAssetId: locked ? "" : (m.front?.assetId ?? ""),
    frontColor: m.front?.dominantColor ?? "",
    caption: locked ? "" : (m.caption ?? ""),
    hasLocation: hasRawLocation,
    lat: redactLocation ? 0 : rawLat,
    lng: redactLocation ? 0 : rawLng,
    locationRedacted: redactLocation,
    locationLabel: !hasRawLocation
      ? ""
      : redactLocation
        ? "撮影場所あり（未成年保護により座標非表示）"
        : `撮影場所 (${rawLat.toFixed(3)}, ${rawLng.toFixed(3)})`,
    locked,
    reactionCount,
    reactionPreview: locked ? "" : buildReactionPreview(m.reactions ?? [], reactionCount),
    myReactionKey: myReactMapped?.emojiKey ?? "",
    myReactionGlyph: myReactMapped?.glyph ?? "",
    myReactionLabel: myReactMapped?.label ?? "",
    myReactionImageUrl: myReactMapped?.imageUrl ?? "",
    isMine,
    audience: audienceToKey(m.audience),
    audienceLabel: audienceToLabel(m.audience),
  };
}

function emptyMomentItem(): MomentItemData {
  return {
    id: "",
    authorId: "",
    authorHandle: "",
    authorDisplayName: "",
    authorAvatarUrl: "",
    dayDate: "",
    dayRegion: "",
    promptAtMs: 0,
    postedAtMs: 0,
    postedAtLabel: "",
    lateSeconds: 0,
    lateLabel: "",
    onTime: true,
    retakes: 0,
    backUrl: "",
    backAssetId: "",
    backColor: "",
    frontUrl: "",
    frontAssetId: "",
    frontColor: "",
    caption: "",
    hasLocation: false,
    lat: 0,
    lng: 0,
    locationRedacted: false,
    locationLabel: "",
    locked: false,
    reactionCount: 0,
    reactionPreview: "",
    myReactionKey: "",
    myReactionGlyph: "",
    myReactionLabel: "",
    myReactionImageUrl: "",
    isMine: false,
    audience: "friends",
    audienceLabel: "ともだち",
  };
}

function emptyRealmojiSlots(): RealmojiSlotItem[] {
  return REALMOJI_META.map((m) => ({
    emojiKey: m.key,
    emojiCode: m.enumValue,
    glyph: m.glyph,
    label: m.label,
    configured: false,
    imageUrl: "",
  }));
}

function mapRealmojiSlots(library: Realmoji[]): RealmojiSlotItem[] {
  const byEnum = new Map<RealmojiEmoji, Realmoji>();
  for (const r of library) {
    if (r.emoji !== RealmojiEmoji.UNSPECIFIED) {
      byEnum.set(r.emoji, r);
    }
  }
  return REALMOJI_META.map((m) => {
    const saved = byEnum.get(m.enumValue);
    return {
      emojiKey: m.key,
      emojiCode: m.enumValue,
      glyph: m.glyph,
      label: m.label,
      configured: Boolean(saved?.image?.url || saved?.image?.assetId),
      imageUrl: saved?.image?.url ?? "",
    };
  });
}

function resolveSettingsDefaults(
  settings: MomentSettings | undefined,
  isMinor: boolean,
): { shareLocation: boolean; audience: string; prompts: boolean } {
  const rawShare = Boolean(settings?.shareLocation);
  const clampedAudience = clampMomentAudience(
    settings?.audience === MomentAudience.CLOSE_FRIENDS ? "close_friends" : "friends",
    isMinor,
  );
  return {
    // Minor accounts default to location sharing disabled.
    shareLocation: isMinor ? false : rawShare,
    audience: clampedAudience.key,
    prompts: settings ? Boolean(settings.prompts) : true,
  };
}

function emptyFeedResult(isMinor: boolean, error = ""): MomentsFeedResult {
  return {
    hasPrompt: false,
    todayDate: "",
    todayRegion: "",
    promptAtMs: 0,
    promptAtLabel: "",
    onTimeUntilMs: 0,
    onTimeUntilLabel: "",
    postedToday: false,
    unlocked: false,
    hasMine: false,
    mine: emptyMomentItem(),
    moments: [],
    nextCursor: "",
    hasMore: false,
    defaultShareLocation: false,
    defaultAudience: "friends",
    promptsEnabled: true,
    streakDays: 0,
    monthPostedCount: 0,
    monthOnTimeCount: 0,
    realmojiCount: 0,
    minorSafeMode: isMinor,
    error,
  };
}

function emptyTodayData(isMinor: boolean, error = ""): MomentsTodayData {
  return {
    hasPrompt: false,
    date: "",
    region: "",
    promptAtMs: 0,
    promptAtLabel: "",
    onTimeUntilMs: 0,
    onTimeUntilLabel: "",
    posted: false,
    unlocked: false,
    hasMine: false,
    mine: emptyMomentItem(),
    defaultShareLocation: false,
    defaultAudience: "friends",
    promptsEnabled: true,
    minorSafeMode: isMinor,
    error,
  };
}

function emptyMemoriesResult(
  year: number,
  month: number,
  isMinor: boolean,
  error = "",
): MomentsMemoriesResult {
  const recapMonths: MomentRecapMonthItem[] = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    label: `${idx + 1}月`,
    postedCount: 0,
    onTimeCount: 0,
    available: false,
    latestMomentId: "",
    latestDate: "",
    previewUrl: "",
  }));
  return {
    year,
    month,
    todayYear: year,
    todayMonth: month,
    days: [],
    monthPostedCount: 0,
    monthOnTimeCount: 0,
    monthOnTimePercent: 0,
    recapMonths,
    yearPostedCount: 0,
    yearOnTimeCount: 0,
    yearActiveMonths: 0,
    yearOnTimePercent: 0,
    minorSafeMode: isMinor,
    error,
  };
}

function emptyDetailResult(isMinor: boolean, error = ""): MomentsDetailResult {
  return {
    found: false,
    moment: emptyMomentItem(),
    reactions: [],
    realmojis: emptyRealmojiSlots(),
    nextCursor: "",
    hasMore: false,
    canReact: false,
    canDelete: false,
    canReport: false,
    minorSafeMode: isMinor,
    error,
  };
}

function emptyActionResult(momentId: string, error = ""): MomentsActionResult {
  return {
    ok: false,
    momentId,
    myReactionKey: "",
    myReactionGlyph: "",
    reactionCount: 0,
    message: "",
    error,
  };
}

/**
 * Loads today's daily prompt status, own moment, streak/month stats, and friends' moments feed.
 */
export async function momentsLoadFeed(
  args: [number?, boolean?, string?] = [],
  store: Store,
): Promise<MomentsFeedResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const isMinor = args[1] === true;
  const cursor = (args[2] ?? "").trim();

  if (authGen <= 0) return emptyFeedResult(isMinor);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyFeedResult(isMinor, "ログインが必要です。");

  const [todayRes, friendsRes, realmojisRes] = await Promise.allSettled([
    callAuthedUnary(store, MomentService.method.getToday, {}),
    callAuthedUnary(store, MomentService.method.listFriendMoments, {
      page: { cursor, limit: 30 },
    }),
    callAuthedUnary(store, MomentReactionService.method.listRealmojis, {}),
  ]);

  if (todayRes.status === "rejected" && isBakeError(todayRes.reason)) throw todayRes.reason;
  if (friendsRes.status === "rejected" && isBakeError(friendsRes.reason)) throw friendsRes.reason;
  if (realmojisRes.status === "rejected" && isBakeError(realmojisRes.reason)) {
    throw realmojisRes.reason;
  }

  if (todayRes.status === "rejected" && friendsRes.status === "rejected") {
    return emptyFeedResult(isMinor, momentsErrorMessage(todayRes.reason));
  }

  let errorMsg = "";
  if (todayRes.status === "rejected") {
    errorMsg = momentsErrorMessage(todayRes.reason);
  } else if (friendsRes.status === "rejected") {
    errorMsg = momentsErrorMessage(friendsRes.reason);
  }

  const todayVal = todayRes.status === "fulfilled" ? todayRes.value : undefined;
  const friendsVal = friendsRes.status === "fulfilled" ? friendsRes.value : undefined;

  const day = todayVal?.day;
  const hasPrompt = Boolean(day?.date);
  const todayDate = day?.date ?? "";
  const todayRegion = day?.region ?? "";
  const promptAtMs = timestampToEpochMs(day?.promptAt);
  const onTimeUntilMs = timestampToEpochMs(day?.onTimeUntil);
  const postedToday = Boolean(todayVal?.posted);
  const unlocked = Boolean(todayVal?.unlocked ?? friendsVal?.unlocked);

  let mineItem = emptyMomentItem();
  let hasMine = false;
  if (todayVal?.mine?.id && !deletedMomentKeys.has(momentKey(ctx, todayVal.mine.id))) {
    mineItem = mapMomentItem(todayVal.mine, ctx.accountId, isMinor);
    hasMine = true;
    momentCache.set(momentKey(ctx, mineItem.id), mineItem);
  }

  const friendItems: MomentItemData[] = [];
  for (const raw of friendsVal?.moments ?? []) {
    const id = raw.id ?? "";
    if (!id || deletedMomentKeys.has(momentKey(ctx, id))) continue;
    if (!isUserVisibleForMinor(raw.author, ctx.accountId, isMinor)) continue;
    const mapped = mapMomentItem(raw, ctx.accountId, isMinor);
    momentCache.set(momentKey(ctx, id), mapped);
    if (mapped.isMine) {
      if (!hasMine) {
        mineItem = mapped;
        hasMine = true;
      }
      continue;
    }
    friendItems.push(mapped);
  }

  let monthPostedCount = 0;
  let monthOnTimeCount = 0;
  let streakDays = postedToday ? 1 : 0;

  const parsedToday = parseDateYmd(todayDate);
  if (parsedToday) {
    try {
      const calRes = await callAuthedUnary(store, MomentService.method.getCalendar, {
        year: parsedToday.year,
        month: parsedToday.month,
      });
      monthPostedCount = safeInt(calRes.postedCount);
      monthOnTimeCount = safeInt(calRes.onTimeCount);
      streakDays = computeStreakDays(todayDate, calRes.days ?? [], postedToday);
    } catch (calErr) {
      if (isBakeError(calErr)) throw calErr;
      if (!isOptionalRpcError(calErr)) {
        // Keep base feed usable if calendar stats fail.
        streakDays = postedToday ? 1 : 0;
      }
    }
  }

  let realmojiCount = 0;
  if (realmojisRes.status === "fulfilled") {
    const slots = mapRealmojiSlots(realmojisRes.value.realmojis ?? []);
    realmojiCache.set(accountKey(ctx), slots);
    realmojiCount = slots.filter((s) => s.configured).length;
  }

  const defaults = resolveSettingsDefaults(todayVal?.settings, isMinor);

  return {
    hasPrompt,
    todayDate,
    todayRegion,
    promptAtMs,
    promptAtLabel: formatRelativeDate(promptAtMs),
    onTimeUntilMs,
    onTimeUntilLabel: formatRelativeDate(onTimeUntilMs),
    postedToday,
    unlocked,
    hasMine,
    mine: mineItem,
    moments: friendItems,
    nextCursor: friendsVal?.page?.nextCursor ?? "",
    hasMore: Boolean(friendsVal?.page?.hasMore),
    defaultShareLocation: defaults.shareLocation,
    defaultAudience: defaults.audience,
    promptsEnabled: defaults.prompts,
    streakDays,
    monthPostedCount,
    monthOnTimeCount,
    realmojiCount,
    minorSafeMode: isMinor,
    error: errorMsg,
  };
}

/** Loads today's prompt status and default composer settings via `MomentService.getToday`. */
export async function momentsLoadToday(
  args: [number?, boolean?] = [],
  store: Store,
): Promise<MomentsTodayData> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const isMinor = args[1] === true;

  if (authGen <= 0) return emptyTodayData(isMinor);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyTodayData(isMinor, "ログインが必要です。");

  try {
    const res = await callAuthedUnary(store, MomentService.method.getToday, {});
    const day = res.day;
    const promptAtMs = timestampToEpochMs(day?.promptAt);
    const onTimeUntilMs = timestampToEpochMs(day?.onTimeUntil);
    const defaults = resolveSettingsDefaults(res.settings, isMinor);

    let mine = emptyMomentItem();
    let hasMine = false;
    if (res.mine?.id && !deletedMomentKeys.has(momentKey(ctx, res.mine.id))) {
      mine = mapMomentItem(res.mine, ctx.accountId, isMinor);
      hasMine = true;
      momentCache.set(momentKey(ctx, mine.id), mine);
    }

    return {
      hasPrompt: Boolean(day?.date),
      date: day?.date ?? "",
      region: day?.region ?? "",
      promptAtMs,
      promptAtLabel: formatRelativeDate(promptAtMs),
      onTimeUntilMs,
      onTimeUntilLabel: formatRelativeDate(onTimeUntilMs),
      posted: Boolean(res.posted),
      unlocked: Boolean(res.unlocked),
      hasMine,
      mine,
      defaultShareLocation: defaults.shareLocation,
      defaultAudience: defaults.audience,
      promptsEnabled: defaults.prompts,
      minorSafeMode: isMinor,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyTodayData(isMinor, momentsErrorMessage(error));
  }
}

function mapCalendarDay(raw: CalendarDay): MomentCalendarDayItem {
  const lateSeconds = safeInt(raw.lateSeconds);
  const parsed = parseDateYmd(raw.date ?? "");
  return {
    date: raw.date ?? "",
    dayOfMonth: parsed?.day ?? 0,
    momentId: raw.momentId ?? "",
    backUrl: raw.back?.url ?? "",
    backColor: raw.back?.dominantColor ?? "",
    lateSeconds,
    lateLabel: formatLatenessLabel(lateSeconds),
    onTime: lateSeconds <= 0,
  };
}

/**
 * Loads the caller's monthly memories calendar and annual recap stats via `MomentService.getCalendar`.
 */
export async function momentsLoadMemories(
  args: [number?, number?, number?, boolean?] = [],
  store: Store,
): Promise<MomentsMemoriesResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const reqYear = safeInt(args[1]);
  const reqMonth = safeInt(args[2]);
  const isMinor = args[3] === true;

  if (authGen <= 0) {
    return emptyMemoriesResult(reqYear > 0 ? reqYear : 2026, reqMonth > 0 ? reqMonth : 1, isMinor);
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyMemoriesResult(
      reqYear > 0 ? reqYear : 2026,
      reqMonth > 0 ? reqMonth : 1,
      isMinor,
      "ログインが必要です。",
    );
  }

  let todayYear = 0;
  let todayMonth = 0;
  try {
    const todayRes = await callAuthedUnary(store, MomentService.method.getToday, {});
    const parsedDay = parseDateYmd(todayRes.day?.date ?? "");
    if (parsedDay) {
      todayYear = parsedDay.year;
      todayMonth = parsedDay.month;
    } else if (todayRes.mine?.postedAt) {
      const ms = timestampToEpochMs(todayRes.mine.postedAt);
      if (ms > 0) {
        const dt = new Date(ms);
        todayYear = dt.getUTCFullYear();
        todayMonth = dt.getUTCMonth() + 1;
      }
    }
  } catch (todayErr) {
    if (isBakeError(todayErr)) throw todayErr;
  }

  const targetYear =
    reqYear >= 1970 && reqYear <= 9999 ? reqYear : todayYear > 0 ? todayYear : 2026;
  const targetMonth = reqMonth >= 1 && reqMonth <= 12 ? reqMonth : todayMonth > 0 ? todayMonth : 1;
  if (todayYear <= 0) todayYear = targetYear;
  if (todayMonth <= 0) todayMonth = targetMonth;

  const maxRecapMonth =
    targetYear < todayYear ? 12 : targetYear === todayYear ? Math.max(todayMonth, targetMonth) : 0;

  const monthsToFetch = new Set<number>([targetMonth]);
  for (let m = 1; m <= maxRecapMonth; m += 1) {
    monthsToFetch.add(m);
  }

  const orderedMonths = Array.from(monthsToFetch).sort((a, b) => a - b);
  const results = await Promise.allSettled(
    orderedMonths.map((month) =>
      callAuthedUnary(store, MomentService.method.getCalendar, {
        year: targetYear,
        month,
      }),
    ),
  );

  for (const r of results) {
    if (r.status === "rejected" && isBakeError(r.reason)) {
      throw r.reason;
    }
  }

  const responseByMonth = new Map<
    number,
    { days: MomentCalendarDayItem[]; postedCount: number; onTimeCount: number }
  >();
  let primaryError = "";

  for (let i = 0; i < orderedMonths.length; i += 1) {
    const m = orderedMonths[i]!;
    const settled = results[i]!;
    if (settled.status === "fulfilled") {
      const days = (settled.value.days ?? [])
        .filter((d) => !d.momentId || !deletedMomentKeys.has(momentKey(ctx, d.momentId)))
        .map(mapCalendarDay)
        .sort((a, b) => a.date.localeCompare(b.date));
      responseByMonth.set(m, {
        days,
        postedCount: safeInt(settled.value.postedCount),
        onTimeCount: safeInt(settled.value.onTimeCount),
      });
    } else if (m === targetMonth) {
      primaryError = momentsErrorMessage(settled.reason);
    }
  }

  const selected = responseByMonth.get(targetMonth);
  const selectedDays = selected?.days ?? [];
  const monthPostedCount = selected?.postedCount ?? 0;
  const monthOnTimeCount = selected?.onTimeCount ?? 0;
  const monthOnTimePercent =
    monthPostedCount > 0 ? Math.round((monthOnTimeCount / monthPostedCount) * 100) : 0;

  let yearPostedCount = 0;
  let yearOnTimeCount = 0;
  let yearActiveMonths = 0;

  const recapMonths: MomentRecapMonthItem[] = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const available = m <= maxRecapMonth;
    const entry = responseByMonth.get(m);
    const postedCount = entry?.postedCount ?? 0;
    const onTimeCount = entry?.onTimeCount ?? 0;
    if (available && entry) {
      yearPostedCount += postedCount;
      yearOnTimeCount += onTimeCount;
      if (postedCount > 0) yearActiveMonths += 1;
    }
    const days = entry?.days ?? [];
    const latest = days.length > 0 ? days[days.length - 1] : undefined;
    const previewDay = [...days].reverse().find((d) => d.backUrl !== "");

    return {
      month: m,
      label: `${m}月`,
      postedCount,
      onTimeCount,
      available,
      latestMomentId: latest?.momentId ?? "",
      latestDate: latest?.date ?? "",
      previewUrl: previewDay?.backUrl ?? "",
    };
  });

  const yearOnTimePercent =
    yearPostedCount > 0 ? Math.round((yearOnTimeCount / yearPostedCount) * 100) : 0;

  return {
    year: targetYear,
    month: targetMonth,
    todayYear,
    todayMonth,
    days: selectedDays,
    monthPostedCount,
    monthOnTimeCount,
    monthOnTimePercent,
    recapMonths,
    yearPostedCount,
    yearOnTimeCount,
    yearActiveMonths,
    yearOnTimePercent,
    minorSafeMode: isMinor,
    error: primaryError,
  };
}

/**
 * Loads a single moment (`MomentService.getMoment`), reactions (`MomentReactionService.listReactions`),
 * and the caller's RealMoji library (`MomentReactionService.listRealmojis`).
 */
export async function momentsLoadDetail(
  args: [number?, string?, boolean?] = [],
  store: Store,
): Promise<MomentsDetailResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const momentId = (args[1] ?? "").trim();
  const isMinor = args[2] === true;

  if (authGen <= 0) return emptyDetailResult(isMinor);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyDetailResult(isMinor, "ログインが必要です。");
  if (!momentId) return emptyDetailResult(isMinor, "瞬間IDが指定されていません。");

  if (deletedMomentKeys.has(momentKey(ctx, momentId))) {
    return emptyDetailResult(isMinor, "この瞬間は削除されました。");
  }

  try {
    const res = await callAuthedUnary(store, MomentService.method.getMoment, {
      momentId,
    });
    const raw = res.moment;
    if (!raw?.id) {
      return emptyDetailResult(isMinor, "この瞬間は見つかりませんでした。");
    }

    if (!isUserVisibleForMinor(raw.author, ctx.accountId, isMinor)) {
      return emptyDetailResult(isMinor, "未成年保護モードではこの瞬間を表示できません。");
    }

    const mappedMoment = mapMomentItem(raw, ctx.accountId, isMinor);
    momentCache.set(momentKey(ctx, mappedMoment.id), mappedMoment);

    let reactions: MomentReactionItem[] = [];
    let nextCursor = "";
    let hasMore = false;
    let realmojis = realmojiCache.get(accountKey(ctx)) ?? emptyRealmojiSlots();

    if (!mappedMoment.locked) {
      const [reactionsRes, realmojisRes] = await Promise.allSettled([
        callAuthedUnary(store, MomentReactionService.method.listReactions, {
          momentId: mappedMoment.id,
          page: { cursor: "", limit: 50 },
        }),
        mappedMoment.isMine
          ? Promise.resolve({ realmojis: [] as Realmoji[] })
          : callAuthedUnary(store, MomentReactionService.method.listRealmojis, {}),
      ]);

      if (reactionsRes.status === "rejected" && isBakeError(reactionsRes.reason)) {
        throw reactionsRes.reason;
      }
      if (realmojisRes.status === "rejected" && isBakeError(realmojisRes.reason)) {
        throw realmojisRes.reason;
      }

      if (reactionsRes.status === "fulfilled") {
        const list = reactionsRes.value.reactions ?? [];
        reactions = list
          .filter((r) => isUserVisibleForMinor(r.user, ctx.accountId, isMinor))
          .map((r, idx) => mapReactionItem(r, idx));
        nextCursor = reactionsRes.value.page?.nextCursor ?? "";
        hasMore = Boolean(reactionsRes.value.page?.hasMore);
      } else {
        reactions = (raw.reactions ?? [])
          .filter((r) => isUserVisibleForMinor(r.user, ctx.accountId, isMinor))
          .map((r, idx) => mapReactionItem(r, idx));
      }

      if (realmojisRes.status === "fulfilled" && !mappedMoment.isMine) {
        realmojis = mapRealmojiSlots(realmojisRes.value.realmojis ?? []);
        realmojiCache.set(accountKey(ctx), realmojis);
      }
    }

    return {
      found: true,
      moment: mappedMoment,
      reactions,
      realmojis,
      nextCursor,
      hasMore,
      canReact: !mappedMoment.isMine && !mappedMoment.locked,
      canDelete: mappedMoment.isMine,
      canReport: !mappedMoment.isMine && !mappedMoment.locked,
      minorSafeMode: isMinor,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDetailResult(isMinor, momentsErrorMessage(error));
  }
}

/**
 * Posts the caller's daily moment (`MomentService.postMoment`), clamping visibility
 * so minor accounts can never expose moments to public strangers or discovery.
 */
export async function momentsPostMoment(
  args: [
    string?,
    string?,
    string?,
    string?,
    boolean?,
    number?,
    number?,
    number?,
    boolean?,
    number?,
  ] = [],
  store: Store,
): Promise<MomentsPostResult> {
  const [
    rawBackAssetId = "",
    rawFrontAssetId = "",
    rawCaption = "",
    rawAudience = "friends",
    includeLocation = false,
    rawLat = 0,
    rawLng = 0,
    rawRetakes = 0,
    isMinorArg = false,
    rawNowMs = 0,
  ] = args;

  const isMinor = isMinorArg === true;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      momentId: "",
      audience: "",
      audienceClamped: false,
      postedAtMs: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }

  const backAssetId = rawBackAssetId.trim();
  const frontAssetId = rawFrontAssetId.trim();
  if (!backAssetId || !frontAssetId) {
    return {
      ok: false,
      momentId: "",
      audience: "",
      audienceClamped: false,
      postedAtMs: 0,
      message: "",
      error: "外カメと内カメの両方のメディアアセットIDを入力してください。",
    };
  }

  if (backAssetId === frontAssetId) {
    return {
      ok: false,
      momentId: "",
      audience: "",
      audienceClamped: false,
      postedAtMs: 0,
      message: "",
      error: "外カメと内カメに同じメディアは指定できません。",
    };
  }

  const cleanedCaption = cleanCaptionInput(rawCaption);
  if (cleanedCaption === null) {
    return {
      ok: false,
      momentId: "",
      audience: "",
      audienceClamped: false,
      postedAtMs: 0,
      message: "",
      error: "ひとことは100文字以内で入力してください。",
    };
  }

  const retakes = Math.max(0, Math.min(RETAKES_MAX, Math.trunc(safeInt(rawRetakes))));
  const clamped = clampMomentAudience(rawAudience, isMinor);

  let location: { lat: number; lng: number } | undefined;
  if (includeLocation === true) {
    const lat = Number(rawLat);
    const lng = Number(rawLng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return {
        ok: false,
        momentId: "",
        audience: "",
        audienceClamped: false,
        postedAtMs: 0,
        message: "",
        error: "位置情報の緯度・経度が正しくありません。",
      };
    }
    if (lat !== 0 || lng !== 0) {
      location = { lat, lng };
    }
  }

  try {
    const res = await callAuthedUnary(store, MomentService.method.postMoment, {
      backAssetId,
      frontAssetId,
      caption: cleanedCaption,
      location,
      retakes,
      audience: clamped.proto,
    });

    const created = res.moment;
    const momentId = created?.id ?? "";
    if (created && momentId) {
      const key = momentKey(ctx, momentId);
      deletedMomentKeys.delete(key);
      momentCache.set(key, mapMomentItem(created, ctx.accountId, isMinor));
    }

    const postedAtMs =
      timestampToEpochMs(created?.postedAt) ||
      (Number.isFinite(rawNowMs) && rawNowMs > 0 ? Math.round(rawNowMs) : 0);

    return {
      ok: true,
      momentId,
      audience: clamped.key,
      audienceClamped: clamped.clamped,
      postedAtMs,
      message: clamped.clamped
        ? "保護設定により公開範囲を「ともだち」に調整してシェアしました！"
        : "今日の瞬間をシェアしました！",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      momentId: "",
      audience: "",
      audienceClamped: clamped.clamped,
      postedAtMs: 0,
      message: "",
      error: momentsErrorMessage(error),
    };
  }
}

/**
 * Reacts to an unlocked friend's moment with a RealMoji or Stamp (`MomentReactionService.react`),
 * or removes the reaction (`MomentReactionService.removeReaction`) when kind is `"remove"` or value is empty.
 */
export async function momentsReact(
  args: [string?, string?, string?, string?] = [],
  store: Store,
): Promise<MomentsActionResult> {
  const momentId = (args[0] ?? "").trim();
  const kind = (args[1] ?? "realmoji").trim().toLowerCase();
  const value = (args[2] ?? "").trim();
  const assetId = (args[3] ?? "").trim();

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyActionResult(momentId, "ログインが必要です。");
  if (!momentId) return emptyActionResult("", "瞬間IDが指定されていません。");

  if (kind === "remove" || value === "") {
    return momentsRemoveReaction([momentId], store);
  }

  try {
    let myReactionKey = "";
    let myReactionGlyph = "";
    let successMsg = "リアクションを送信しました。";

    if (kind === "stamp") {
      const res = await callAuthedUnary(store, MomentReactionService.method.react, {
        momentId,
        reaction: { case: "stampId", value },
        assetId: "",
      });
      const mapped = res.reaction ? mapReactionItem(res.reaction) : null;
      myReactionKey = mapped?.emojiKey || `stamp:${value}`;
      myReactionGlyph = mapped?.glyph || "🏷️";
      successMsg = "スタンプでリアクションしました。";
    } else {
      const meta = resolveRealmojiInput(value);
      if (!meta) {
        return emptyActionResult(momentId, "リアクションの種類が正しくありません。");
      }
      if (meta.enumValue === RealmojiEmoji.INSTANT && !assetId) {
        return emptyActionResult(
          momentId,
          "「いま撮る」リアクションにはセルフィーのアセットIDを入力してください。",
        );
      }

      if (meta.enumValue !== RealmojiEmoji.INSTANT && assetId) {
        await callAuthedUnary(store, MomentReactionService.method.setRealmoji, {
          emoji: meta.enumValue,
          assetId,
        });
      }

      await callAuthedUnary(store, MomentReactionService.method.react, {
        momentId,
        reaction: { case: "realmoji", value: meta.enumValue },
        assetId: meta.enumValue === RealmojiEmoji.INSTANT ? assetId : "",
      });

      myReactionKey = meta.key;
      myReactionGlyph = meta.glyph;
      successMsg = `${meta.glyph} ${meta.label} でリアクションしました。`;
    }

    const cached = momentCache.get(momentKey(ctx, momentId));
    if (cached) {
      const hadReaction = cached.myReactionKey !== "";
      cached.myReactionKey = myReactionKey;
      cached.myReactionGlyph = myReactionGlyph;
      if (!hadReaction) {
        cached.reactionCount += 1;
      }
    }

    return {
      ok: true,
      momentId,
      myReactionKey,
      myReactionGlyph,
      reactionCount: cached?.reactionCount ?? 1,
      message: successMsg,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyActionResult(momentId, momentsErrorMessage(error));
  }
}

/** Removes the caller's reaction from a moment via `MomentReactionService.removeReaction`. */
export async function momentsRemoveReaction(
  args: [string?] = [],
  store: Store,
): Promise<MomentsActionResult> {
  const momentId = (args[0] ?? "").trim();

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyActionResult(momentId, "ログインが必要です。");
  if (!momentId) return emptyActionResult("", "瞬間IDが指定されていません。");

  try {
    await callAuthedUnary(store, MomentReactionService.method.removeReaction, {
      momentId,
    });

    const cached = momentCache.get(momentKey(ctx, momentId));
    if (cached) {
      const hadReaction = cached.myReactionKey !== "";
      cached.myReactionKey = "";
      cached.myReactionGlyph = "";
      cached.myReactionLabel = "";
      cached.myReactionImageUrl = "";
      if (hadReaction && cached.reactionCount > 0) {
        cached.reactionCount -= 1;
      }
    }

    return {
      ok: true,
      momentId,
      myReactionKey: "",
      myReactionGlyph: "",
      reactionCount: cached?.reactionCount ?? 0,
      message: "リアクションを取り消しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyActionResult(momentId, momentsErrorMessage(error));
  }
}

/** Saves or deletes a selfie in the caller's RealMoji library (`setRealmoji` / `deleteRealmoji`). */
export async function momentsSetRealmoji(
  args: [string?, string?] = [],
  store: Store,
): Promise<MomentsActionResult> {
  const emojiRaw = (args[0] ?? "").trim();
  const assetId = (args[1] ?? "").trim();

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyActionResult("", "ログインが必要です。");

  const meta = resolveRealmojiInput(emojiRaw);
  if (!meta || meta.enumValue === RealmojiEmoji.INSTANT) {
    return emptyActionResult("", "登録するRealMojiの表情を選択してください。");
  }

  try {
    if (assetId) {
      await callAuthedUnary(store, MomentReactionService.method.setRealmoji, {
        emoji: meta.enumValue,
        assetId,
      });
      return {
        ok: true,
        momentId: "",
        myReactionKey: meta.key,
        myReactionGlyph: meta.glyph,
        reactionCount: 0,
        message: `${meta.glyph} ${meta.label} のRealMojiを保存しました。`,
        error: "",
      };
    }

    await callAuthedUnary(store, MomentReactionService.method.deleteRealmoji, {
      emoji: meta.enumValue,
    });
    return {
      ok: true,
      momentId: "",
      myReactionKey: meta.key,
      myReactionGlyph: meta.glyph,
      reactionCount: 0,
      message: `${meta.glyph} ${meta.label} のRealMojiを削除しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyActionResult("", momentsErrorMessage(error));
  }
}

/** Deletes one of the caller's own moments via `MomentService.deleteMoment`. */
export async function momentsDeleteMoment(
  args: [string?] = [],
  store: Store,
): Promise<MomentsActionResult> {
  const momentId = (args[0] ?? "").trim();

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyActionResult(momentId, "ログインが必要です。");
  if (!momentId) return emptyActionResult("", "瞬間IDが指定されていません。");

  try {
    await callAuthedUnary(store, MomentService.method.deleteMoment, {
      momentId,
    });

    const key = momentKey(ctx, momentId);
    momentCache.delete(key);
    deletedMomentKeys.add(key);

    return {
      ok: true,
      momentId,
      myReactionKey: "",
      myReactionGlyph: "",
      reactionCount: 0,
      message: "この瞬間を削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyActionResult(momentId, momentsErrorMessage(error));
  }
}

/** Updates Moment defaults (`MomentService.updateMomentSettings`), clamping minor visibility. */
export async function momentsUpdateSettings(
  args: [boolean?, string?, boolean?, boolean?] = [],
  store: Store,
): Promise<MomentsSettingsResult> {
  const shareLocation = args[0] === true;
  const rawAudience = args[1] ?? "friends";
  const prompts = args[2] !== false;
  const isMinor = args[3] === true;

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      shareLocation: false,
      audience: "friends",
      prompts: true,
      audienceClamped: false,
      message: "",
      error: "ログインが必要です。",
    };
  }

  const clamped = clampMomentAudience(rawAudience, isMinor);
  try {
    const res = await callAuthedUnary(store, MomentService.method.updateMomentSettings, {
      shareLocation: isMinor ? false : shareLocation,
      audience: clamped.proto,
      prompts,
    });
    const updated = res.settings;
    const defaults = resolveSettingsDefaults(updated, isMinor);
    return {
      ok: true,
      shareLocation: defaults.shareLocation,
      audience: defaults.audience,
      prompts: defaults.prompts,
      audienceClamped: clamped.clamped,
      message: "設定を保存しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      shareLocation: false,
      audience: clamped.key,
      prompts: true,
      audienceClamped: clamped.clamped,
      message: "",
      error: momentsErrorMessage(error),
    };
  }
}

export const momentsHandlers = {
  momentsLoadFeed,
  momentsLoadToday,
  momentsLoadMemories,
  momentsLoadDetail,
  momentsPostMoment,
  momentsReact,
  momentsRemoveReaction,
  momentsSetRealmoji,
  momentsDeleteMoment,
  momentsUpdateSettings,
} as const;
