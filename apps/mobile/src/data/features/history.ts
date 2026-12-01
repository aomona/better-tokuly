import type { MessageInitShape } from "@bufbuild/protobuf";
import type { Storage, Store } from "../../../app.contract.d.ts";
import { type UserSummary, Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type Recap,
  RecapHighlightType,
  RecapPeriod,
  RecapService,
} from "../../../gen/tokuly/feed/v1/feed_pb.ts";
import {
  Activity,
  type ActivityDistance,
  type DaySummary,
  type GetDayResponse,
  type GetStatsResponse,
  HistoryService,
  type Night,
  type Place,
  PlaceLabel,
  PlaceService,
  type Visit,
} from "../../../gen/tokuly/geo/v1/geo_pb.ts";
import {
  AccountService,
  Audience,
  type PrivacySettings,
  type PrivacySettingsSchema,
} from "../../../gen/tokuly/identity/v1/identity_pb.ts";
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

const DEFAULT_HISTORY_TIME_ZONE = "Asia/Tokyo";
const FALLBACK_TODAY_YMD = "2026-12-01";
const MAX_MEMO_TEXT_LENGTH = 2000;
const EPOCH_2020_MS = 1_577_836_800_000;

const HISTORY_ERROR_MESSAGES_JA: Record<string, string> = {
  INVALID_RANGE: "期間を正しく指定してください。",
  INVALID_DATE: "この日付は利用できません（YYYY-MM-DD形式で指定してください）。",
  INVALID_TIME_ZONE: "タイムゾーンの設定が正しくありません。",
  TEXT_TOO_LONG: "メモは2000文字以内で入力してください。",
  TOO_MANY_PHOTOS: "写真の枚数が上限を超えています。",
  HISTORY_UNAVAILABLE: "位置履歴サーバーに一時的に接続できません。時間をおいてお試しください。",
  PERIOD_REQUIRED: "集計期間を指定してください。",
  RECAP_IN_FUTURE: "未来の期間のまとめはまだ作成できません。",
  SETTING_RESTRICTED: "18歳未満のアカウントではこの設定には変更できません。",
  RATE_LIMITED: "リクエストが多すぎます。しばらくしてからやり直してください。",
};

type PrivacyInit = MessageInitShape<typeof PrivacySettingsSchema>;

interface CachedPrivacyState {
  friendRequestsFrom: number;
  friendListVisibleTo: number;
  footprintsVisibleTo: number;
  nearbyDiscoverable: boolean;
  shareBattery: boolean;
  shareActivity: boolean;
  shareOnlineStatus: boolean;
  sharePlaceLabels: boolean;
  shareNowPlaying: boolean;
  locationHistoryDays: number;
  recordHistory: boolean;
  shareViews: boolean;
  directMessagesFrom: number;
  callsFrom: number;
  defaultNoteVisibility: number;
  birthdayVisibleTo: number;
  birthdayShowYear: boolean;
  discoverableTo: number;
}

export interface HistoryActionReply {
  ok: boolean;
  message: string;
  error: string;
}

export interface HistoryActivityItem {
  activity: string;
  label: string;
  emoji: string;
  distanceMeters: number;
  distanceLabel: string;
  durationSeconds: number;
  durationLabel: string;
  sharePercent: number;
}

export interface HistoryStatsSummary {
  distanceMeters: number;
  distanceLabel: string;
  visitCount: number;
  placeCount: number;
  countryCount: number;
  regionCount: number;
  cellCount: number;
  bumpCount: number;
  nightsAway: number;
  maxSpeedKmhLabel: string;
  countriesSummary: string;
  activities: HistoryActivityItem[];
}

export interface HistoryDaySummaryItem {
  date: string;
  dayOfMonth: number;
  distanceMeters: number;
  distanceLabel: string;
  visitCount: number;
  newCellCount: number;
  hasMemo: boolean;
  topLocality: string;
  thumbnailUrl: string;
}

export interface HistoryFriendItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
}

export interface HistoryVisitItem {
  id: string;
  name: string;
  locality: string;
  date: string;
  arrivedAtMs: number;
  arrivedAtLabel: string;
  timeRangeLabel: string;
  durationSeconds: number;
  durationLabel: string;
  checkIn: boolean;
  ongoing: boolean;
  message: string;
  placeId: string;
  withFriendsCount: number;
  withFriendsNames: string;
  lat: number;
  lng: number;
  emoji: string;
}

export interface HistoryNightItem {
  date: string;
  name: string;
  atHome: boolean;
  timeRangeLabel: string;
  withFriendsCount: number;
  withFriendsNames: string;
  placeId: string;
  lat: number;
  lng: number;
}

export interface HistoryYearLinkItem {
  year: number;
  label: string;
  visitCount: number;
}

export interface HistoryHomeData {
  recordingEnabled: boolean;
  retentionDays: number;
  retentionLabel: string;
  timeZone: string;
  todayYmd: string;
  selectedYear: number;
  selectedMonth: number;
  selectedMonthLabel: string;
  periodFilter: string;
  stats: HistoryStatsSummary;
  activeDays: HistoryDaySummaryItem[];
  monthDistanceLabel: string;
  monthVisitCount: number;
  monthActiveDayCount: number;
  visits: HistoryVisitItem[];
  nights: HistoryNightItem[];
  availableYears: HistoryYearLinkItem[];
  hasRecapTeaser: boolean;
  recapTitle: string;
  recapActivityCount: number;
  recapActiveDayCount: number;
  minorSafetyNotice: string;
  error: string;
}

export interface HistoryMemoryYearItem {
  year: number;
  yearsAgo: number;
  yearsAgoLabel: string;
  date: string;
  distanceMeters: number;
  distanceLabel: string;
  visitCount: number;
  newCellCount: number;
  topLocality: string;
  memoText: string;
  memoPhotoUrl: string;
  friendsMetCount: number;
  friendsMetNames: string;
  highlightsSummary: string;
  shareSummary: string;
  visits: HistoryVisitItem[];
}

export interface HistoryOnThisDayData {
  targetMmDd: string;
  targetLabel: string;
  todayYmd: string;
  timeZone: string;
  recordingEnabled: boolean;
  checkedYearsCount: number;
  checkedYearsSummary: string;
  memories: HistoryMemoryYearItem[];
  minorSafetyNotice: string;
  error: string;
}

export interface HistoryRecapHighlightItem {
  typeKey: string;
  emoji: string;
  text: string;
  value: number;
}

export interface HistoryRecapKindItem {
  kind: string;
  label: string;
  count: number;
  fraction: number;
}

export interface HistoryRecapFriendItem {
  userId: string;
  handle: string;
  displayName: string;
  count: number;
}

export interface HistoryRecapPlaceItem {
  placeId: string;
  name: string;
  emoji: string;
  visitCount: number;
  locality: string;
}

export interface HistoryRecapDayItem {
  date: string;
  count: number;
}

export interface HistoryRecapData {
  periodKind: string;
  title: string;
  startDate: string;
  endDate: string;
  timeZone: string;
  complete: boolean;
  activityCount: number;
  activeDayCount: number;
  bumpCount: number;
  newFriendCount: number;
  placeCount: number;
  regionCount: number;
  areaCount: number;
  busiestDayDate: string;
  busiestDayCount: number;
  busiestDayLabel: string;
  mostBumpedFriendName: string;
  mostBumpedFriendHandle: string;
  mostBumpedFriendCount: number;
  highlights: HistoryRecapHighlightItem[];
  kinds: HistoryRecapKindItem[];
  topBumpFriends: HistoryRecapFriendItem[];
  newFriends: HistoryRecapFriendItem[];
  topPlaces: HistoryRecapPlaceItem[];
  regionNames: string[];
  days: HistoryRecapDayItem[];
  distanceMeters: number;
  distanceLabel: string;
  maxSpeedKmhLabel: string;
  historyVisitCount: number;
  historyCellCount: number;
  nightsAway: number;
  activities: HistoryActivityItem[];
  prevAnchorDate: string;
  nextAnchorDate: string;
  canGoNext: boolean;
  shareText: string;
  minorSafetyNotice: string;
  error: string;
}

export interface HistoryMonthSummaryItem {
  month: number;
  label: string;
  activeDayCount: number;
  visitCount: number;
  newCellCount: number;
  distanceMeters: number;
  distanceLabel: string;
}

export interface HistoryDayDetailData {
  date: string;
  found: boolean;
  distanceMeters: number;
  distanceLabel: string;
  visitCount: number;
  newCellCount: number;
  hasMemo: boolean;
  memoText: string;
  memoPhotoCount: number;
  topLocality: string;
  maxSpeedKmhLabel: string;
  hasPolyline: boolean;
  polylinePointCount: number;
  friendsMet: HistoryFriendItem[];
  visits: HistoryVisitItem[];
}

export interface HistoryYearData {
  found: boolean;
  mode: string;
  inputParam: string;
  year: number;
  monthFilter: number;
  selectedDate: string;
  prevDate: string;
  nextDate: string;
  timeZone: string;
  recordingEnabled: boolean;
  stats: HistoryStatsSummary;
  recapTitle: string;
  recapActivityCount: number;
  recapActiveDayCount: number;
  recapHighlights: string[];
  months: HistoryMonthSummaryItem[];
  days: HistoryDaySummaryItem[];
  visits: HistoryVisitItem[];
  selectedDay: HistoryDayDetailData;
  minorSafetyNotice: string;
  error: string;
}

let cachedAccountKey = "";
let cachedTimeZone = DEFAULT_HISTORY_TIME_ZONE;
let cachedTodayYmd = "";
let cachedRecordingEnabled: boolean | null = null;
let cachedPrivacy: CachedPrivacyState | null = null;
let cachedMemoPhotoIds = new Map<string, string[]>();
let writeQueue: Promise<void> = Promise.resolve();

function resetHistoryState(): void {
  cachedAccountKey = "";
  cachedTimeZone = DEFAULT_HISTORY_TIME_ZONE;
  cachedTodayYmd = "";
  cachedRecordingEnabled = null;
  cachedPrivacy = null;
  cachedMemoPhotoIds = new Map();
  writeQueue = Promise.resolve();
}

registerForget("history", () => {
  resetHistoryState();
});

/** Exposes runtime cache state for unit tests verifying `runForget()` and account isolation. */
export function getHistoryRuntimeStatsForTests(): {
  accountKey: string;
  timeZone: string;
  todayYmd: string;
  recordingEnabled: boolean | null;
  memoPhotoCacheSize: number;
} {
  return {
    accountKey: cachedAccountKey,
    timeZone: cachedTimeZone,
    todayYmd: cachedTodayYmd,
    recordingEnabled: cachedRecordingEnabled,
    memoPhotoCacheSize: cachedMemoPhotoIds.size,
  };
}

function syncAccountScope(ctx: AuthContext): void {
  const key = `${ctx.serverUrl}::${ctx.accountId}`;
  if (cachedAccountKey !== key) {
    resetHistoryState();
    cachedAccountKey = key;
  }
}

function isSameActiveContext(store: Store, ctx: AuthContext): boolean {
  const current = activeAuthContext(store);
  return (
    current !== null &&
    current.serverUrl === ctx.serverUrl &&
    current.accountId === ctx.accountId &&
    current.authGen === ctx.authGen
  );
}

function enqueueHistoryWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(task, task);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function historyErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = HISTORY_ERROR_MESSAGES_JA[error.tokulyCode];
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

function unwrapSettled<T>(result: PromiseSettledResult<T>): T | null {
  if (result.status === "fulfilled") return result.value;
  if (isBakeError(result.reason)) throw result.reason;
  return null;
}

function finiteNum(value: number | undefined | null, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function parseYmdParts(raw: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function parseYearString(raw: string): number | null {
  const m = /^(\d{4})$/.exec(raw.trim());
  if (!m) return null;
  const year = Number(m[1]);
  if (year < 1970 || year > 2100) return null;
  return year;
}

function parseMonthDayParam(raw: string): { month: number; day: number; mmDd: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const ymd = parseYmdParts(trimmed);
  if (ymd) {
    return { month: ymd.month, day: ymd.day, mmDd: `${pad2(ymd.month)}-${pad2(ymd.day)}` };
  }
  const m = /^(\d{1,2})[-/](\d{1,2})$/.exec(trimmed);
  if (!m) return null;
  const month = Number(m[1]);
  const day = Number(m[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(2024, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return { month, day, mmDd: `${pad2(month)}-${pad2(day)}` };
}

function shiftYmd(ymd: string, deltaDays: number): string {
  const p = parseYmdParts(ymd);
  if (!p) return "";
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + deltaDays));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function shiftYearMonth(
  year: number,
  month: number,
  deltaMonths: number,
): { year: number; month: number } {
  const total = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12;
  return {
    year: Math.min(2100, Math.max(1970, nextYear)),
    month: nextMonth + 1,
  };
}

function zonedDateParts(
  epochMs: number,
  timeZone: string,
): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const d = new Date(epochMs);
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    const parts = fmt.formatToParts(d);
    const val = (t: string): number => Number(parts.find((p) => p.type === t)?.value ?? "0");
    const year = val("year");
    const month = val("month");
    const day = val("day");
    if (year > 0 && month >= 1 && day >= 1) {
      return {
        year,
        month,
        day,
        hour: val("hour") % 24,
        minute: val("minute") % 60,
        second: val("second") % 60,
      };
    }
  } catch {
    // Fallback to UTC when host/runtime has a non-standard time zone.
  }
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

function epochMsToYmd(epochMs: number, timeZone = DEFAULT_HISTORY_TIME_ZONE): string {
  if (!Number.isFinite(epochMs) || epochMs <= 0) return "";
  const p = zonedDateParts(epochMs, timeZone);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}

function epochMsToHm(epochMs: number, timeZone = DEFAULT_HISTORY_TIME_ZONE): string {
  if (!Number.isFinite(epochMs) || epochMs <= 0) return "";
  const p = zonedDateParts(epochMs, timeZone);
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}

function zonedMidnightMs(ymd: string, timeZone = DEFAULT_HISTORY_TIME_ZONE): number | null {
  const p = parseYmdParts(ymd);
  if (!p) return null;
  let guess = Date.UTC(p.year, p.month - 1, p.day, 0, 0, 0);
  for (let i = 0; i < 2; i += 1) {
    const local = zonedDateParts(guess, timeZone);
    const localUtc = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    );
    const targetUtc = Date.UTC(p.year, p.month - 1, p.day, 0, 0, 0);
    const diff = localUtc - targetUtc;
    if (diff === 0) break;
    guess -= diff;
  }
  return guess;
}

function epochMsToTimestamp(ms: number): { seconds: bigint; nanos: number } | undefined {
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  const wholeSeconds = Math.floor(ms / 1000);
  const nanos = Math.max(0, Math.floor((ms - wholeSeconds * 1000) * 1_000_000));
  return { seconds: BigInt(wholeSeconds), nanos };
}

function dayRangeTimestamps(
  ymd: string,
  timeZone: string,
): { from: { seconds: bigint; nanos: number }; to: { seconds: bigint; nanos: number } } | null {
  const fromMs = zonedMidnightMs(ymd, timeZone);
  const next = shiftYmd(ymd, 1);
  const toMs = next ? zonedMidnightMs(next, timeZone) : null;
  if (fromMs === null || toMs === null || !(fromMs < toMs)) return null;
  const from = epochMsToTimestamp(fromMs);
  const to = epochMsToTimestamp(toMs);
  if (!from || !to) return null;
  return { from, to };
}

function rangeTimestamps(
  fromYmd: string,
  toYmdInclusive: string,
  timeZone: string,
): { from: { seconds: bigint; nanos: number }; to: { seconds: bigint; nanos: number } } | null {
  const fromMs = zonedMidnightMs(fromYmd, timeZone);
  const next = shiftYmd(toYmdInclusive, 1);
  const toMs = next ? zonedMidnightMs(next, timeZone) : null;
  if (fromMs === null || toMs === null || !(fromMs < toMs)) return null;
  const from = epochMsToTimestamp(fromMs);
  const to = epochMsToTimestamp(toMs);
  if (!from || !to) return null;
  return { from, to };
}

function yearRangeTimestamps(
  year: number,
  timeZone: string,
): { from: { seconds: bigint; nanos: number }; to: { seconds: bigint; nanos: number } } | null {
  const fromMs = zonedMidnightMs(`${year}-01-01`, timeZone);
  const toMs = zonedMidnightMs(`${year + 1}-01-01`, timeZone);
  if (fromMs === null || toMs === null || !(fromMs < toMs)) return null;
  const from = epochMsToTimestamp(fromMs);
  const to = epochMsToTimestamp(toMs);
  if (!from || !to) return null;
  return { from, to };
}

function formatDistanceMeters(meters: number): string {
  const clean = Math.max(0, finiteNum(meters, 0));
  if (clean < 1000) {
    return `${Math.round(clean / 10) * 10} m`;
  }
  const km = clean / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString("en-US")} km`;
}

function formatDurationSeconds(seconds: number): string {
  const total = Math.max(0, Math.trunc(seconds));
  if (total < 60) return `${total}秒`;
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return `${minutes}分`;
  const hours = Math.floor(minutes / 60);
  const remMin = minutes % 60;
  if (hours < 48) {
    return remMin > 0 ? `${hours}時間${remMin}分` : `${hours}時間`;
  }
  return `${Math.floor(hours / 24)}日`;
}

function formatSpeedKmh(mps: number): string {
  const clean = Math.max(0, finiteNum(mps, 0));
  if (clean <= 0.5) return "0 km/h";
  return `${Math.round(clean * 3.6)} km/h`;
}

function flagEmojiForCode(code: string): string {
  const trimmed = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(trimmed)) return "🌏";
  const c0 = trimmed.codePointAt(0) ?? 65;
  const c1 = trimmed.codePointAt(1) ?? 65;
  return String.fromCodePoint(0x1f1e6 + c0 - 65, 0x1f1e6 + c1 - 65);
}

function retentionDaysLabel(days: number): string {
  if (days <= 0) return "ずっと保存";
  return `${days}日間保存`;
}

function placeLabelEmoji(label: PlaceLabel): string {
  switch (label) {
    case PlaceLabel.HOME:
      return "🏠";
    case PlaceLabel.WORK:
      return "💼";
    case PlaceLabel.SCHOOL:
      return "🏫";
    default:
      return "📍";
  }
}

function activityMeta(act: Activity): { key: string; label: string; emoji: string } {
  switch (act) {
    case Activity.STILL:
      return { key: "still", label: "滞在", emoji: "📍" };
    case Activity.WALKING:
      return { key: "walking", label: "徒歩", emoji: "🚶" };
    case Activity.RUNNING:
      return { key: "running", label: "ランニング", emoji: "🏃" };
    case Activity.CYCLING:
      return { key: "cycling", label: "自転車", emoji: "🚲" };
    case Activity.DRIVING:
      return { key: "driving", label: "車", emoji: "🚗" };
    case Activity.TRAIN:
      return { key: "train", label: "電車", emoji: "🚃" };
    case Activity.FLYING:
      return { key: "flying", label: "飛行機", emoji: "✈️" };
    case Activity.BOAT:
      return { key: "boat", label: "船", emoji: "⛴️" };
    default:
      return { key: "moving", label: "移動", emoji: "🧭" };
  }
}

function isUserAllowed(user: UserSummary | undefined, isMinor: boolean): boolean {
  if (!user) return false;
  if (user.deleted) return false;
  if (isMinor && user.bot) return false;
  return true;
}

function mapFriendList(users: UserSummary[], isMinor: boolean): HistoryFriendItem[] {
  const out: HistoryFriendItem[] = [];
  for (const u of users) {
    if (!isUserAllowed(u, isMinor)) continue;
    const userId = u.id ?? "";
    const handle = u.handle ?? "";
    const displayName = (u.displayName ?? "").trim() || (handle ? `@${handle}` : "ともだち");
    out.push({
      userId,
      handle,
      displayName,
      avatarUrl: u.avatar?.url ?? "",
    });
  }
  return out;
}

function mapActivityDistances(items: ActivityDistance[]): HistoryActivityItem[] {
  const filtered = (items ?? []).filter(
    (a) => finiteNum(a.distanceMeters, 0) > 0 || safeInt(a.durationSeconds) > 0,
  );
  const totalDist = Math.max(
    1,
    filtered.reduce((sum, a) => sum + Math.max(0, finiteNum(a.distanceMeters, 0)), 0),
  );
  return filtered
    .map((a) => {
      const meta = activityMeta(a.activity);
      const dist = Math.max(0, finiteNum(a.distanceMeters, 0));
      const sec = safeInt(a.durationSeconds);
      return {
        activity: meta.key,
        label: meta.label,
        emoji: meta.emoji,
        distanceMeters: dist,
        distanceLabel: formatDistanceMeters(dist),
        durationSeconds: sec,
        durationLabel: formatDurationSeconds(sec),
        sharePercent: Math.min(100, Math.round((dist / totalDist) * 100)),
      };
    })
    .sort((a, b) => b.distanceMeters - a.distanceMeters);
}

function emptyStatsSummary(): HistoryStatsSummary {
  return {
    distanceMeters: 0,
    distanceLabel: "0 m",
    visitCount: 0,
    placeCount: 0,
    countryCount: 0,
    regionCount: 0,
    cellCount: 0,
    bumpCount: 0,
    nightsAway: 0,
    maxSpeedKmhLabel: "0 km/h",
    countriesSummary: "",
    activities: [],
  };
}

function mapStatsSummary(stats: GetStatsResponse | null | undefined): HistoryStatsSummary {
  if (!stats) return emptyStatsSummary();
  const distanceMeters = Math.max(0, finiteNum(stats.distanceMeters, 0));
  const flags = (stats.countryCodes ?? []).map(flagEmojiForCode).filter(Boolean);
  return {
    distanceMeters,
    distanceLabel: formatDistanceMeters(distanceMeters),
    visitCount: safeInt(stats.visitCount),
    placeCount: safeInt(stats.placeCount),
    countryCount: safeInt(stats.countryCount),
    regionCount: safeInt(stats.regionCount),
    cellCount: safeInt(stats.cellCount),
    bumpCount: safeInt(stats.bumpCount),
    nightsAway: safeInt(stats.nightsAway),
    maxSpeedKmhLabel: formatSpeedKmh(stats.maxSpeedMps),
    countriesSummary: flags.join(" "),
    activities: mapActivityDistances(stats.byActivity ?? []),
  };
}

function mapDaySummary(day: DaySummary): HistoryDaySummaryItem {
  const date = day.date ?? "";
  const parts = parseYmdParts(date);
  const distanceMeters = Math.max(0, finiteNum(day.distanceMeters, 0));
  return {
    date,
    dayOfMonth: parts?.day ?? 0,
    distanceMeters,
    distanceLabel: formatDistanceMeters(distanceMeters),
    visitCount: safeInt(day.visitCount),
    newCellCount: safeInt(day.newCellCount),
    hasMemo: Boolean(day.hasMemo),
    topLocality: day.topLocality ?? "",
    thumbnailUrl: day.thumbnail?.url ?? "",
  };
}

function mapVisitItem(visit: Visit, timeZone: string, isMinor: boolean): HistoryVisitItem {
  const arrivedAtMs = timestampToEpochMs(visit.arrivedAt);
  const departedAtMs = timestampToEpochMs(visit.departedAt);
  const durationSeconds = safeInt(visit.durationSeconds);
  const date = arrivedAtMs > 0 ? epochMsToYmd(arrivedAtMs, timeZone) : "";
  const arrivedHm = arrivedAtMs > 0 ? epochMsToHm(arrivedAtMs, timeZone) : "";
  const departedHm = departedAtMs > 0 ? epochMsToHm(departedAtMs, timeZone) : "";
  const ongoing = arrivedAtMs > 0 && departedAtMs <= 0 && !visit.checkIn;
  const timeRangeLabel = arrivedHm
    ? ongoing
      ? `${arrivedHm}〜 いまここ`
      : departedHm
        ? `${arrivedHm}〜${departedHm}`
        : arrivedHm
    : "";
  const friends = mapFriendList(visit.withFriends ?? [], isMinor);
  const placeEmoji = visit.place?.emoji || placeLabelEmoji(visit.place?.label ?? PlaceLabel.CUSTOM);
  const name =
    (visit.name ?? "").trim() ||
    (visit.place?.name ?? "").trim() ||
    (visit.locality ?? "").trim() ||
    "おでかけスポット";
  return {
    id: visit.id ?? "",
    name,
    locality: visit.locality ?? "",
    date,
    arrivedAtMs,
    arrivedAtLabel: formatRelativeDate(arrivedAtMs),
    timeRangeLabel,
    durationSeconds,
    durationLabel: formatDurationSeconds(durationSeconds),
    checkIn: Boolean(visit.checkIn),
    ongoing,
    message: visit.message ?? "",
    placeId: visit.place?.id ?? "",
    withFriendsCount: friends.length,
    withFriendsNames: friends.map((f) => f.displayName).join("、"),
    lat: finiteNum(visit.center?.lat ?? visit.place?.center?.lat, 0),
    lng: finiteNum(visit.center?.lng ?? visit.place?.center?.lng, 0),
    emoji: visit.checkIn ? "✅" : placeEmoji,
  };
}

function mapNightItem(night: Night, timeZone: string, isMinor: boolean): HistoryNightItem {
  const fromMs = timestampToEpochMs(night.from);
  const toMs = timestampToEpochMs(night.to);
  const fromHm = fromMs > 0 ? epochMsToHm(fromMs, timeZone) : "";
  const toHm = toMs > 0 ? epochMsToHm(toMs, timeZone) : "";
  const timeRangeLabel = fromHm && toHm ? `${fromHm}〜${toHm}` : fromHm || toHm || "";
  const friends = mapFriendList(night.withFriends ?? [], isMinor);
  const atHome = Boolean(night.atHome);
  const name =
    (night.name ?? "").trim() ||
    (night.place?.name ?? "").trim() ||
    (atHome ? "おうち" : "どこかの夜");
  return {
    date: night.date ?? "",
    name,
    atHome,
    timeRangeLabel,
    withFriendsCount: friends.length,
    withFriendsNames: friends.map((f) => f.displayName).join("、"),
    placeId: night.place?.id ?? "",
    lat: finiteNum(night.center?.lat ?? night.place?.center?.lat, 0),
    lng: finiteNum(night.center?.lng ?? night.place?.center?.lng, 0),
  };
}

function countEncodedPolylinePoints(encoded: string): number {
  const clean = encoded.trim();
  if (!clean) return 0;
  let index = 0;
  let count = 0;
  const len = clean.length;
  while (index < len) {
    for (let coord = 0; coord < 2; coord += 1) {
      let shift = 0;
      let b = 0;
      do {
        if (index >= len) return count;
        b = clean.charCodeAt(index++) - 63;
        shift += 5;
      } while (b >= 0x20 && shift < 35);
    }
    count += 1;
  }
  return count;
}

function defaultPrivacyState(minor: boolean): CachedPrivacyState {
  return {
    friendRequestsFrom: minor ? Audience.FRIENDS_OF_FRIENDS : Audience.EVERYONE,
    discoverableTo: minor ? Audience.FRIENDS_OF_FRIENDS : Audience.EVERYONE,
    friendListVisibleTo: Audience.FRIENDS,
    footprintsVisibleTo: Audience.FRIENDS,
    directMessagesFrom: Audience.FRIENDS,
    callsFrom: Audience.FRIENDS,
    defaultNoteVisibility: minor ? Visibility.FOLLOWERS : Visibility.PUBLIC,
    birthdayVisibleTo: Audience.NOBODY,
    birthdayShowYear: false,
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
}

function normalizePrivacy(p: PrivacySettings | undefined, minor: boolean): CachedPrivacyState {
  const def = defaultPrivacyState(minor);
  if (!p) return def;
  const pickAudience = (val: number | undefined, fallback: number): number =>
    val && val !== Audience.UNSPECIFIED ? val : fallback;
  const noteVis =
    p.defaultNoteVisibility !== Visibility.UNSPECIFIED
      ? p.defaultNoteVisibility
      : def.defaultNoteVisibility;
  const days = safeInt(p.locationHistoryDays);
  return {
    friendRequestsFrom: pickAudience(p.friendRequestsFrom, def.friendRequestsFrom),
    discoverableTo: pickAudience(p.discoverableTo, def.discoverableTo),
    friendListVisibleTo: pickAudience(p.friendListVisibleTo, def.friendListVisibleTo),
    footprintsVisibleTo: pickAudience(p.footprintsVisibleTo, def.footprintsVisibleTo),
    directMessagesFrom: pickAudience(p.directMessagesFrom, def.directMessagesFrom),
    callsFrom: pickAudience(p.callsFrom, def.callsFrom),
    defaultNoteVisibility: noteVis,
    birthdayVisibleTo: pickAudience(p.birthdayVisibleTo, def.birthdayVisibleTo),
    birthdayShowYear: Boolean(p.birthdayShowYear),
    nearbyDiscoverable: Boolean(p.nearbyDiscoverable),
    shareBattery: p.shareBattery ?? def.shareBattery,
    shareActivity: p.shareActivity ?? def.shareActivity,
    shareOnlineStatus: p.shareOnlineStatus ?? def.shareOnlineStatus,
    sharePlaceLabels: p.sharePlaceLabels ?? def.sharePlaceLabels,
    shareNowPlaying: p.shareNowPlaying ?? def.shareNowPlaying,
    recordHistory: p.recordHistory ?? def.recordHistory,
    locationHistoryDays: days >= 0 ? days : def.locationHistoryDays,
    shareViews: p.shareViews ?? def.shareViews,
  };
}

function toPrivacyProtoInit(p: CachedPrivacyState): PrivacyInit {
  return {
    friendRequestsFrom: p.friendRequestsFrom,
    friendListVisibleTo: p.friendListVisibleTo,
    footprintsVisibleTo: p.footprintsVisibleTo,
    nearbyDiscoverable: p.nearbyDiscoverable,
    shareBattery: p.shareBattery,
    shareActivity: p.shareActivity,
    shareOnlineStatus: p.shareOnlineStatus,
    sharePlaceLabels: p.sharePlaceLabels,
    shareNowPlaying: p.shareNowPlaying,
    locationHistoryDays: p.locationHistoryDays,
    recordHistory: p.recordHistory,
    shareViews: p.shareViews,
    directMessagesFrom: p.directMessagesFrom,
    callsFrom: p.callsFrom,
    defaultNoteVisibility: p.defaultNoteVisibility,
    birthdayVisibleTo: p.birthdayVisibleTo,
    birthdayShowYear: p.birthdayShowYear,
    discoverableTo: p.discoverableTo,
  };
}

function resolveAnchorYmd(candidates: Array<string | undefined | null>): string {
  let latest = cachedTodayYmd;
  for (const raw of candidates) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (parseYmdParts(trimmed) && (!latest || trimmed > latest)) {
      latest = trimmed;
    }
  }
  if (latest) {
    cachedTodayYmd = latest;
    return latest;
  }
  return FALLBACK_TODAY_YMD;
}

function minorSafetyBannerText(isMinor: boolean): string {
  return isMinor
    ? "18歳未満保護モード: 位置履歴とあしあとの共有範囲はともだちまたは自分のみに制限されています。"
    : "";
}

function emptyHomeData(
  selectedYear = 0,
  selectedMonth = 0,
  periodFilter = "all",
  error = "",
): HistoryHomeData {
  return {
    recordingEnabled: cachedRecordingEnabled ?? true,
    retentionDays: 30,
    retentionLabel: "30日間保存",
    timeZone: cachedTimeZone || DEFAULT_HISTORY_TIME_ZONE,
    todayYmd: cachedTodayYmd || "",
    selectedYear,
    selectedMonth,
    selectedMonthLabel:
      selectedYear > 0 && selectedMonth > 0 ? `${selectedYear}年${selectedMonth}月` : "",
    periodFilter,
    stats: emptyStatsSummary(),
    activeDays: [],
    monthDistanceLabel: "0 m",
    monthVisitCount: 0,
    monthActiveDayCount: 0,
    visits: [],
    nights: [],
    availableYears: [],
    hasRecapTeaser: false,
    recapTitle: "",
    recapActivityCount: 0,
    recapActiveDayCount: 0,
    minorSafetyNotice: "",
    error,
  };
}

/** Loads `/history` overview: recording status, calendar month days, visits, nights, and stats. */
export async function historyLoadHome(
  args: [number?, boolean?, number?, number?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<HistoryHomeData> {
  const [authGen = 0, isMinor = false, rawYear = 0, rawMonth = 0, rawPeriodFilter = "all"] =
    args ?? [];
  const periodFilter = ["all", "7d", "30d", "month"].includes(rawPeriodFilter.trim().toLowerCase())
    ? rawPeriodFilter.trim().toLowerCase()
    : "all";

  if (authGen <= 0) {
    return emptyHomeData(0, 0, periodFilter, "");
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyHomeData(0, 0, periodFilter, "ログインが必要です。");
  }
  syncAccountScope(ctx);

  const reqYear = Math.trunc(finiteNum(rawYear, 0));
  const reqMonth = Math.trunc(finiteNum(rawMonth, 0));

  try {
    const [meRes, settingsRes, statsRes, visitsRes, nightsRes, monthRecapRes] =
      await Promise.allSettled([
        callAuthedUnary(store, AccountService.method.getMe, {}),
        callAuthedUnary(store, AccountService.method.getSettings, {}),
        callAuthedUnary(store, HistoryService.method.getStats, {}),
        callAuthedUnary(store, HistoryService.method.listVisits, {
          placeId: "",
          page: { limit: 100, cursor: "" },
        }),
        callAuthedUnary(store, HistoryService.method.listNights, {
          page: { limit: 50, cursor: "" },
        }),
        callAuthedUnary(store, RecapService.method.getRecap, {
          period: RecapPeriod.MONTH,
          anchorDate: "",
        }),
      ]);

    const meData = unwrapSettled(meRes);
    const settingsData = unwrapSettled(settingsRes);
    const statsData = unwrapSettled(statsRes);
    const visitsData = unwrapSettled(visitsRes);
    const nightsData = unwrapSettled(nightsRes);
    const recapData = unwrapSettled(monthRecapRes);

    if (!statsData && !visitsData && !nightsData && !recapData) {
      const primaryErr =
        statsRes.status === "rejected"
          ? statsRes.reason
          : visitsRes.status === "rejected"
            ? visitsRes.reason
            : new RpcError("unavailable", "履歴データの読み込みに失敗しました。");
      return emptyHomeData(reqYear, reqMonth, periodFilter, historyErrorMessage(primaryErr));
    }

    const effectiveMinor = Boolean(isMinor) || Boolean(meData?.me?.minor);
    const timeZone =
      (meData?.me?.timeZone ?? "").trim() ||
      (recapData?.recap?.timeZone ?? "").trim() ||
      cachedTimeZone ||
      DEFAULT_HISTORY_TIME_ZONE;
    cachedTimeZone = timeZone;

    const privacy = normalizePrivacy(settingsData?.settings?.privacy, effectiveMinor);
    cachedPrivacy = privacy;
    cachedRecordingEnabled = privacy.recordHistory;

    const mappedVisits = (visitsData?.visits ?? []).map((v) =>
      mapVisitItem(v, timeZone, effectiveMinor),
    );
    const mappedNights = (nightsData?.nights ?? []).map((n) =>
      mapNightItem(n, timeZone, effectiveMinor),
    );

    const recap = recapData?.recap;
    const recapGenMs = timestampToEpochMs(recap?.generatedAt);
    const todayYmd = resolveAnchorYmd([
      recap?.endDate,
      recap?.startDate,
      recapGenMs > EPOCH_2020_MS ? epochMsToYmd(recapGenMs, timeZone) : "",
      mappedVisits[0]?.date,
      mappedNights[0]?.date,
    ]);

    const todayParts = parseYmdParts(todayYmd) ?? { year: 2026, month: 12, day: 1 };
    const selectedYear = reqYear >= 1970 && reqYear <= 2100 ? reqYear : todayParts.year;
    const selectedMonth = reqMonth >= 1 && reqMonth <= 12 ? reqMonth : todayParts.month;

    let activeDays: HistoryDaySummaryItem[] = [];
    try {
      const daysRes = await callAuthedUnary(store, HistoryService.method.listActiveDays, {
        year: selectedYear,
        month: selectedMonth,
        timeZone,
      });
      activeDays = (daysRes.days ?? [])
        .map(mapDaySummary)
        .filter((d) => d.date !== "")
        .sort((a, b) => b.date.localeCompare(a.date));
      const newestDay = activeDays[0]?.date;
      if (newestDay && newestDay > todayYmd && reqYear === 0 && reqMonth === 0) {
        cachedTodayYmd = newestDay;
      }
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (!isOptionalRpcError(error) && !statsData && !visitsData) {
        return emptyHomeData(selectedYear, selectedMonth, periodFilter, historyErrorMessage(error));
      }
    }

    const monthDistMeters = activeDays.reduce((sum, d) => sum + d.distanceMeters, 0);
    const monthVisitCount = activeDays.reduce((sum, d) => sum + d.visitCount, 0);

    let filteredVisits = mappedVisits;
    if (periodFilter === "7d") {
      const cutoff = shiftYmd(todayYmd, -6);
      filteredVisits = mappedVisits.filter((v) => !v.date || v.date >= cutoff);
    } else if (periodFilter === "30d") {
      const cutoff = shiftYmd(todayYmd, -29);
      filteredVisits = mappedVisits.filter((v) => !v.date || v.date >= cutoff);
    } else if (periodFilter === "month") {
      const prefix = `${selectedYear}-${pad2(selectedMonth)}`;
      filteredVisits = mappedVisits.filter((v) => v.date.startsWith(prefix));
    }

    const yearVisitCounts = new Map<number, number>();
    yearVisitCounts.set(selectedYear, yearVisitCounts.get(selectedYear) ?? 0);
    yearVisitCounts.set(todayParts.year, yearVisitCounts.get(todayParts.year) ?? 0);
    for (const v of mappedVisits) {
      const p = parseYmdParts(v.date);
      if (p) {
        yearVisitCounts.set(p.year, (yearVisitCounts.get(p.year) ?? 0) + 1);
      }
    }
    for (const n of mappedNights) {
      const p = parseYmdParts(n.date);
      if (p) {
        yearVisitCounts.set(p.year, yearVisitCounts.get(p.year) ?? 0);
      }
    }
    const availableYears: HistoryYearLinkItem[] = [...yearVisitCounts.entries()]
      .sort((a, b) => b[0] - a[0])
      .slice(0, 6)
      .map(([y, count]) => ({
        year: y,
        label: `${y}年`,
        visitCount: count,
      }));

    return {
      recordingEnabled: privacy.recordHistory,
      retentionDays: privacy.locationHistoryDays,
      retentionLabel: retentionDaysLabel(privacy.locationHistoryDays),
      timeZone,
      todayYmd,
      selectedYear,
      selectedMonth,
      selectedMonthLabel: `${selectedYear}年${selectedMonth}月`,
      periodFilter,
      stats: mapStatsSummary(statsData),
      activeDays,
      monthDistanceLabel: formatDistanceMeters(monthDistMeters),
      monthVisitCount,
      monthActiveDayCount: activeDays.length,
      visits: filteredVisits,
      nights: mappedNights,
      availableYears,
      hasRecapTeaser: Boolean(recap && (recap.activityCount > 0 || recap.title)),
      recapTitle: recap?.title ?? "",
      recapActivityCount: safeInt(recap?.activityCount),
      recapActiveDayCount: safeInt(recap?.activeDayCount),
      minorSafetyNotice: minorSafetyBannerText(effectiveMinor),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyHomeData(reqYear, reqMonth, periodFilter, historyErrorMessage(error));
  }
}

/** Toggles `PrivacySettings.recordHistory` via `AccountService.UpdateSettings`. */
export async function historyToggleRecording(
  args: [boolean?, boolean?] = [],
  store: Store,
  _storage: Storage,
): Promise<HistoryActionReply> {
  const [enabled = true, argMinor = false] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, message: "", error: "ログインが必要です。" };
  }

  return enqueueHistoryWrite(async () => {
    if (!isSameActiveContext(store, ctx)) {
      return { ok: false, message: "", error: "アカウントが切り替わりました。" };
    }
    syncAccountScope(ctx);
    const minor = Boolean(argMinor);

    let base = cachedPrivacy;
    if (!base) {
      try {
        const current = await callAuthedUnary(store, AccountService.method.getSettings, {});
        base = normalizePrivacy(current.settings?.privacy, minor);
      } catch (error) {
        if (isBakeError(error)) throw error;
        if (!isOptionalRpcError(error)) {
          return { ok: false, message: "", error: historyErrorMessage(error) };
        }
        base = defaultPrivacyState(minor);
      }
    }

    const nextPrivacy: CachedPrivacyState = {
      ...base,
      recordHistory: Boolean(enabled),
    };

    try {
      const res = await callAuthedUnary(store, AccountService.method.updateSettings, {
        privacy: toPrivacyProtoInit(nextPrivacy),
      });
      if (isSameActiveContext(store, ctx)) {
        const applied = res.settings?.privacy
          ? normalizePrivacy(res.settings.privacy, minor)
          : nextPrivacy;
        cachedPrivacy = applied;
        cachedRecordingEnabled = applied.recordHistory;
      }
      return {
        ok: true,
        message: enabled
          ? "位置・滞在履歴の記録をオンにしました。"
          : "位置・滞在履歴の記録をオフにしました。",
        error: "",
      };
    } catch (error) {
      if (isBakeError(error)) throw error;
      return { ok: false, message: "", error: historyErrorMessage(error) };
    }
  });
}

function emptyOnThisDay(targetMmDd = "", error = ""): HistoryOnThisDayData {
  return {
    targetMmDd,
    targetLabel: targetMmDd
      ? `${Number(targetMmDd.slice(0, 2))}月${Number(targetMmDd.slice(3, 5))}日`
      : "",
    todayYmd: cachedTodayYmd || "",
    timeZone: cachedTimeZone || DEFAULT_HISTORY_TIME_ZONE,
    recordingEnabled: cachedRecordingEnabled ?? true,
    checkedYearsCount: 0,
    checkedYearsSummary: "",
    memories: [],
    minorSafetyNotice: "",
    error,
  };
}

/** Loads "この日の思い出" across previous years using `HistoryService` and `RecapService`. */
export async function historyLoadOnThisDay(
  args: [number?, boolean?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<HistoryOnThisDayData> {
  const [authGen = 0, isMinor = false, rawTargetMmDd = ""] = args ?? [];
  if (authGen <= 0) {
    return emptyOnThisDay("", "");
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyOnThisDay("", "ログインが必要です。");
  }
  syncAccountScope(ctx);

  const trimmedTarget = rawTargetMmDd.trim();
  let parsedTarget: { month: number; day: number; mmDd: string } | null = null;
  if (trimmedTarget !== "") {
    parsedTarget = parseMonthDayParam(trimmedTarget);
    if (!parsedTarget) {
      return emptyOnThisDay(
        trimmedTarget,
        "日付は MM-DD（例: 12-01）または YYYY-MM-DD 形式で指定してください。",
      );
    }
  }

  try {
    const [meRes, settingsRes, monthRecapRes, visitsRes, nightsRes] = await Promise.allSettled([
      callAuthedUnary(store, AccountService.method.getMe, {}),
      callAuthedUnary(store, AccountService.method.getSettings, {}),
      callAuthedUnary(store, RecapService.method.getRecap, {
        period: RecapPeriod.MONTH,
        anchorDate: "",
      }),
      callAuthedUnary(store, HistoryService.method.listVisits, {
        placeId: "",
        page: { limit: 100, cursor: "" },
      }),
      callAuthedUnary(store, HistoryService.method.listNights, {
        page: { limit: 100, cursor: "" },
      }),
    ]);

    const meData = unwrapSettled(meRes);
    const settingsData = unwrapSettled(settingsRes);
    const recapData = unwrapSettled(monthRecapRes);
    const visitsData = unwrapSettled(visitsRes);
    const nightsData = unwrapSettled(nightsRes);

    if (!meData && !recapData && !visitsData && !nightsData && !settingsData) {
      const primaryErr =
        visitsRes.status === "rejected"
          ? visitsRes.reason
          : monthRecapRes.status === "rejected"
            ? monthRecapRes.reason
            : new RpcError("unavailable", "思い出の読み込みに失敗しました。");
      return emptyOnThisDay(parsedTarget?.mmDd ?? "", historyErrorMessage(primaryErr));
    }

    const effectiveMinor = Boolean(isMinor) || Boolean(meData?.me?.minor);
    const timeZone =
      (meData?.me?.timeZone ?? "").trim() ||
      (recapData?.recap?.timeZone ?? "").trim() ||
      cachedTimeZone ||
      DEFAULT_HISTORY_TIME_ZONE;
    cachedTimeZone = timeZone;

    const privacy = normalizePrivacy(settingsData?.settings?.privacy, effectiveMinor);
    cachedPrivacy = privacy;
    cachedRecordingEnabled = privacy.recordHistory;

    const mappedVisits = (visitsData?.visits ?? []).map((v) =>
      mapVisitItem(v, timeZone, effectiveMinor),
    );
    const mappedNights = (nightsData?.nights ?? []).map((n) =>
      mapNightItem(n, timeZone, effectiveMinor),
    );

    const recapGenMs = timestampToEpochMs(recapData?.recap?.generatedAt);
    const todayYmd = resolveAnchorYmd([
      recapData?.recap?.endDate,
      recapData?.recap?.startDate,
      recapGenMs > EPOCH_2020_MS ? epochMsToYmd(recapGenMs, timeZone) : "",
      mappedVisits[0]?.date,
      mappedNights[0]?.date,
    ]);
    const todayParts = parseYmdParts(todayYmd) ?? { year: 2026, month: 12, day: 1 };
    const targetMonth = parsedTarget?.month ?? todayParts.month;
    const targetDay = parsedTarget?.day ?? todayParts.day;
    const targetMmDd = parsedTarget?.mmDd ?? `${pad2(targetMonth)}-${pad2(targetDay)}`;
    const targetLabel = `${targetMonth}月${targetDay}日`;

    const candidateYearsSet = new Set<number>();
    for (let offset = 1; offset <= 4; offset += 1) {
      if (todayParts.year - offset >= 1970) {
        candidateYearsSet.add(todayParts.year - offset);
      }
    }
    for (const v of mappedVisits) {
      const p = parseYmdParts(v.date);
      if (p && p.year < todayParts.year) candidateYearsSet.add(p.year);
    }
    for (const n of mappedNights) {
      const p = parseYmdParts(n.date);
      if (p && p.year < todayParts.year) candidateYearsSet.add(p.year);
    }
    const candidateYears = [...candidateYearsSet].sort((a, b) => b - a).slice(0, 6);

    const activeDaySettled = await Promise.allSettled(
      candidateYears.map(async (y) => {
        const res = await callAuthedUnary(store, HistoryService.method.listActiveDays, {
          year: y,
          month: targetMonth,
          timeZone,
        });
        return { year: y, days: res.days ?? [] };
      }),
    );

    const matchingYearDates: Array<{ year: number; date: string; summary?: DaySummary }> = [];
    for (let i = 0; i < candidateYears.length; i += 1) {
      const y = candidateYears[i]!;
      const targetDate = `${y}-${targetMmDd}`;
      if (!parseYmdParts(targetDate)) continue;
      const settled = activeDaySettled[i];
      const dayList = settled?.status === "fulfilled" ? settled.value.days : [];
      const foundDay = dayList.find((d) => d.date === targetDate);
      const hasVisitMatch = mappedVisits.some((v) => v.date === targetDate);
      const hasNightMatch = mappedNights.some((n) => n.date === targetDate);
      if (foundDay || hasVisitMatch || hasNightMatch) {
        matchingYearDates.push({ year: y, date: targetDate, summary: foundDay });
      }
    }

    const detailSettled = await Promise.allSettled(
      matchingYearDates.map(async (entry) => {
        const [dayRes, yearRecapRes] = await Promise.allSettled([
          callAuthedUnary(store, HistoryService.method.getDay, {
            date: entry.date,
            timeZone,
          }),
          callAuthedUnary(store, RecapService.method.getRecap, {
            period: RecapPeriod.YEAR,
            anchorDate: entry.date,
          }),
        ]);
        const day = unwrapSettled(dayRes);
        const yearRecap = unwrapSettled(yearRecapRes);
        return { entry, day, yearRecap: yearRecap?.recap };
      }),
    );

    const memories: HistoryMemoryYearItem[] = [];
    for (const item of detailSettled) {
      const resolved = unwrapSettled(item);
      if (!resolved) continue;
      const { entry, day, yearRecap } = resolved;
      const sum = day?.summary ?? entry.summary;
      const dayVisits = (day?.visits ?? []).map((v) => mapVisitItem(v, timeZone, effectiveMinor));
      const fallbackVisits = mappedVisits.filter((v) => v.date === entry.date);
      const visits = dayVisits.length > 0 ? dayVisits : fallbackVisits;
      const friends = mapFriendList(day?.friendsMet ?? [], effectiveMinor);
      const distanceMeters = Math.max(0, finiteNum(sum?.distanceMeters, 0));
      const visitCount = Math.max(safeInt(sum?.visitCount), visits.length);
      const newCellCount = safeInt(sum?.newCellCount);
      const memoText = day?.memo?.text ?? "";
      const memoPhotoUrl = day?.memo?.photos?.[0]?.url ?? sum?.thumbnail?.url ?? "";
      const topLocality = sum?.topLocality || visits[0]?.locality || "";
      const yearsAgo = Math.max(1, todayParts.year - entry.year);
      const yearsAgoLabel = `${yearsAgo}年前 (${entry.year}年)`;

      const highlightParts: string[] = [];
      if (topLocality) highlightParts.push(`${topLocality}周辺`);
      if (visits[0]?.name) highlightParts.push(`${visits[0].name}などに立ち寄り`);
      if (friends.length > 0) highlightParts.push(`${friends.length}人のともだちと再会`);
      const yearHighlight = yearRecap?.highlights?.[0]?.text ?? "";
      if (yearHighlight) highlightParts.push(yearHighlight);

      const shareLines = [
        `${yearsAgoLabel}の${targetLabel} (${entry.date})`,
        `移動距離 ${formatDistanceMeters(distanceMeters)} / 立ち寄り ${visitCount}か所`,
      ];
      if (topLocality) shareLines.push(`主なエリア: ${topLocality}`);
      if (memoText) shareLines.push(`メモ: ${memoText}`);
      if (!effectiveMinor && yearHighlight) shareLines.push(yearHighlight);
      shareLines.push("#Tokuly");

      memories.push({
        year: entry.year,
        yearsAgo,
        yearsAgoLabel,
        date: entry.date,
        distanceMeters,
        distanceLabel: formatDistanceMeters(distanceMeters),
        visitCount,
        newCellCount,
        topLocality,
        memoText,
        memoPhotoUrl,
        friendsMetCount: friends.length,
        friendsMetNames: friends.map((f) => f.displayName).join("、"),
        highlightsSummary: highlightParts.join(" · "),
        shareSummary: shareLines.join("\n"),
        visits: visits.slice(0, 6),
      });
    }

    memories.sort((a, b) => b.year - a.year);

    return {
      targetMmDd,
      targetLabel,
      todayYmd,
      timeZone,
      recordingEnabled: privacy.recordHistory,
      checkedYearsCount: candidateYears.length,
      checkedYearsSummary: candidateYears.map((y) => `${y}年`).join("・"),
      memories,
      minorSafetyNotice: minorSafetyBannerText(effectiveMinor),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyOnThisDay(parsedTarget?.mmDd ?? "", historyErrorMessage(error));
  }
}

function highlightMeta(type: RecapHighlightType): { key: string; emoji: string } {
  switch (type) {
    case RecapHighlightType.TOTAL_ACTIVITY:
      return { key: "total_activity", emoji: "📚" };
    case RecapHighlightType.TOP_KIND:
      return { key: "top_kind", emoji: "🏆" };
    case RecapHighlightType.MOST_BUMPED_FRIEND:
      return { key: "most_bumped_friend", emoji: "🤜" };
    case RecapHighlightType.NEW_FRIENDS:
      return { key: "new_friends", emoji: "🤝" };
    case RecapHighlightType.PLACES:
      return { key: "places", emoji: "📍" };
    case RecapHighlightType.REGIONS:
      return { key: "regions", emoji: "🗺️" };
    case RecapHighlightType.BUSIEST_DAY:
      return { key: "busiest_day", emoji: "🔥" };
    default:
      return { key: "highlight", emoji: "✨" };
  }
}

function normalizeRecapAnchor(rawAnchor: string, periodKind: string): string {
  const trimmed = rawAnchor.trim();
  if (!trimmed) return "";
  if (parseYmdParts(trimmed)) return trimmed;
  const ymMatch = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (ymMatch) {
    const candidate = `${ymMatch[1]}-${ymMatch[2]}-01`;
    if (parseYmdParts(candidate)) return candidate;
  }
  const y = parseYearString(trimmed);
  if (y !== null) {
    return periodKind === "month" ? `${y}-01-01` : `${y}-01-01`;
  }
  return trimmed;
}

function emptyRecapData(periodKind = "year", error = ""): HistoryRecapData {
  return {
    periodKind,
    title: "",
    startDate: "",
    endDate: "",
    timeZone: cachedTimeZone || DEFAULT_HISTORY_TIME_ZONE,
    complete: false,
    activityCount: 0,
    activeDayCount: 0,
    bumpCount: 0,
    newFriendCount: 0,
    placeCount: 0,
    regionCount: 0,
    areaCount: 0,
    busiestDayDate: "",
    busiestDayCount: 0,
    busiestDayLabel: "",
    mostBumpedFriendName: "",
    mostBumpedFriendHandle: "",
    mostBumpedFriendCount: 0,
    highlights: [],
    kinds: [],
    topBumpFriends: [],
    newFriends: [],
    topPlaces: [],
    regionNames: [],
    days: [],
    distanceMeters: 0,
    distanceLabel: "0 m",
    maxSpeedKmhLabel: "0 km/h",
    historyVisitCount: 0,
    historyCellCount: 0,
    nightsAway: 0,
    activities: [],
    prevAnchorDate: "",
    nextAnchorDate: "",
    canGoNext: false,
    shareText: "",
    minorSafetyNotice: "",
    error,
  };
}

function buildRecapPlaces(recap: Recap | undefined, myPlaces: Place[]): HistoryRecapPlaceItem[] {
  const byName = new Map<string, Place>();
  for (const p of myPlaces) {
    if (p.name) byName.set(p.name, p);
  }
  const items: HistoryRecapPlaceItem[] = [];
  const seenNames = new Set<string>();
  for (const name of recap?.placeNames ?? []) {
    const clean = name.trim();
    if (!clean || seenNames.has(clean)) continue;
    seenNames.add(clean);
    const matched = byName.get(clean);
    items.push({
      placeId: matched?.id ?? "",
      name: clean,
      emoji: matched?.emoji || placeLabelEmoji(matched?.label ?? PlaceLabel.CUSTOM),
      visitCount: safeInt(matched?.myVisitCount),
      locality: matched?.address ?? "",
    });
  }
  const sortedMyPlaces = [...myPlaces]
    .filter((p) => p.name && !seenNames.has(p.name) && safeInt(p.myVisitCount) > 0)
    .sort((a, b) => safeInt(b.myVisitCount) - safeInt(a.myVisitCount));
  for (const p of sortedMyPlaces) {
    if (items.length >= 10) break;
    items.push({
      placeId: p.id ?? "",
      name: p.name,
      emoji: p.emoji || placeLabelEmoji(p.label),
      visitCount: safeInt(p.myVisitCount),
      locality: p.address ?? "",
    });
  }
  return items.slice(0, 10);
}

/** Loads monthly or annual recap from `RecapService`, enriched with `HistoryService` & `PlaceService`. */
export async function historyLoadRecap(
  args: [number?, boolean?, string?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<HistoryRecapData> {
  const [authGen = 0, isMinor = false, rawPeriodKind = "year", rawAnchor = ""] = args ?? [];
  const periodKind = rawPeriodKind.trim().toLowerCase() === "month" ? "month" : "year";
  if (authGen <= 0) {
    return emptyRecapData(periodKind, "");
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyRecapData(periodKind, "ログインが必要です。");
  }
  syncAccountScope(ctx);

  const normalizedAnchor = normalizeRecapAnchor(rawAnchor, periodKind);
  if (normalizedAnchor !== "" && !parseYmdParts(normalizedAnchor)) {
    return emptyRecapData(
      periodKind,
      "基準日の形式が正しくありません（YYYY-MM-DD形式で指定してください）。",
    );
  }

  const periodEnum = periodKind === "month" ? RecapPeriod.MONTH : RecapPeriod.YEAR;

  try {
    const [meRes, recapRes, placesRes] = await Promise.allSettled([
      callAuthedUnary(store, AccountService.method.getMe, {}),
      callAuthedUnary(store, RecapService.method.getRecap, {
        period: periodEnum,
        anchorDate: normalizedAnchor,
      }),
      callAuthedUnary(store, PlaceService.method.listMyPlaces, {}),
    ]);

    const meData = unwrapSettled(meRes);
    if (recapRes.status === "rejected") {
      if (isBakeError(recapRes.reason)) throw recapRes.reason;
      return emptyRecapData(periodKind, historyErrorMessage(recapRes.reason));
    }

    const recap = recapRes.value.recap;
    const placesData = unwrapSettled(placesRes);
    const effectiveMinor = Boolean(isMinor) || Boolean(meData?.me?.minor);
    const timeZone =
      (recap?.timeZone ?? "").trim() ||
      (meData?.me?.timeZone ?? "").trim() ||
      cachedTimeZone ||
      DEFAULT_HISTORY_TIME_ZONE;
    cachedTimeZone = timeZone;

    const startDate =
      (recap?.startDate ?? "").trim() || normalizedAnchor || cachedTodayYmd || FALLBACK_TODAY_YMD;
    const endDate = (recap?.endDate ?? "").trim() || startDate;

    if (!normalizedAnchor && parseYmdParts(endDate)) {
      resolveAnchorYmd([endDate]);
    }

    let statsData: GetStatsResponse | null = null;
    const statsRange = rangeTimestamps(startDate, endDate, timeZone);
    try {
      statsData = await callAuthedUnary(
        store,
        HistoryService.method.getStats,
        statsRange ? { from: statsRange.from, to: statsRange.to } : {},
      );
    } catch (error) {
      if (isBakeError(error)) throw error;
    }

    const mappedStats = mapStatsSummary(statsData);
    const maxKindCount = Math.max(1, ...(recap?.kinds ?? []).map((k) => safeInt(k.count)));
    const kinds: HistoryRecapKindItem[] = (recap?.kinds ?? []).map((k) => {
      const count = safeInt(k.count);
      return {
        kind: k.kind ?? "",
        label: k.label || k.kind || "アクティビティ",
        count,
        fraction: Math.min(1, Math.max(0, count / maxKindCount)),
      };
    });

    const highlights: HistoryRecapHighlightItem[] = (recap?.highlights ?? []).map((h) => {
      const meta = highlightMeta(h.type);
      return {
        typeKey: meta.key,
        emoji: meta.emoji,
        text: h.text ?? "",
        value: safeInt(h.value),
      };
    });

    const mapRecapFriend = (
      user: UserSummary | undefined,
      count: number,
    ): HistoryRecapFriendItem | null => {
      if (!isUserAllowed(user, effectiveMinor)) return null;
      const handle = user?.handle ?? "";
      return {
        userId: user?.id ?? "",
        handle,
        displayName: (user?.displayName ?? "").trim() || (handle ? `@${handle}` : "ともだち"),
        count,
      };
    };

    const topBumpFriends: HistoryRecapFriendItem[] = [];
    for (const f of recap?.topBumpFriends ?? []) {
      const mapped = mapRecapFriend(f.user, safeInt(f.count));
      if (mapped) topBumpFriends.push(mapped);
    }

    const newFriends: HistoryRecapFriendItem[] = [];
    for (const u of recap?.newFriends ?? []) {
      const mapped = mapRecapFriend(u, 1);
      if (mapped) newFriends.push(mapped);
    }

    const mostBumped = mapRecapFriend(
      recap?.mostBumpedFriend?.user,
      safeInt(recap?.mostBumpedFriend?.count),
    );

    const startParts = parseYmdParts(startDate) ?? { year: 2026, month: 1, day: 1 };
    let prevAnchorDate = "";
    let nextAnchorDate = "";
    if (periodKind === "year") {
      prevAnchorDate = `${Math.max(1970, startParts.year - 1)}-01-01`;
      nextAnchorDate = `${Math.min(2100, startParts.year + 1)}-01-01`;
    } else {
      const prevYm = shiftYearMonth(startParts.year, startParts.month, -1);
      const nextYm = shiftYearMonth(startParts.year, startParts.month, 1);
      prevAnchorDate = `${prevYm.year}-${pad2(prevYm.month)}-01`;
      nextAnchorDate = `${nextYm.year}-${pad2(nextYm.month)}-01`;
    }

    const todayParts = cachedTodayYmd ? parseYmdParts(cachedTodayYmd) : null;
    const isComplete = Boolean(recap?.complete);
    const canGoNext =
      isComplete ||
      Boolean(
        todayParts &&
          (periodKind === "year"
            ? startParts.year < todayParts.year
            : `${startParts.year}-${pad2(startParts.month)}` <
              `${todayParts.year}-${pad2(todayParts.month)}`),
      );

    const topPlaces = buildRecapPlaces(recap, placesData?.places ?? []);
    const busiestDate = recap?.busiestDay?.date ?? "";
    const busiestCount = safeInt(recap?.busiestDay?.count);

    const shareLines = [
      recap?.title ||
        (periodKind === "year"
          ? `${startParts.year}年のまとめ`
          : `${startParts.year}年${startParts.month}月のまとめ`),
      `移動距離: ${mappedStats.distanceLabel} / アクティビティ: ${safeInt(recap?.activityCount)}件`,
    ];
    for (const h of highlights.slice(0, 3)) {
      if (h.text) shareLines.push(`${h.emoji} ${h.text}`);
    }
    shareLines.push("#Tokuly");

    return {
      periodKind,
      title:
        recap?.title ||
        (periodKind === "year"
          ? `${startParts.year}年のまとめ`
          : `${startParts.year}年${startParts.month}月のまとめ`),
      startDate,
      endDate,
      timeZone,
      complete: isComplete,
      activityCount: safeInt(recap?.activityCount),
      activeDayCount: safeInt(recap?.activeDayCount),
      bumpCount: Math.max(safeInt(recap?.bumpCount), mappedStats.bumpCount),
      newFriendCount: safeInt(recap?.newFriendCount),
      placeCount: Math.max(safeInt(recap?.placeCount), mappedStats.placeCount),
      regionCount: Math.max(safeInt(recap?.regionCount), mappedStats.regionCount),
      areaCount: safeInt(recap?.areaCount),
      busiestDayDate: busiestDate,
      busiestDayCount: busiestCount,
      busiestDayLabel: busiestDate ? `${busiestDate} (${busiestCount}件)` : "",
      mostBumpedFriendName: mostBumped?.displayName ?? "",
      mostBumpedFriendHandle: mostBumped?.handle ?? "",
      mostBumpedFriendCount: mostBumped?.count ?? 0,
      highlights,
      kinds,
      topBumpFriends,
      newFriends,
      topPlaces,
      regionNames: (recap?.regionNames ?? []).filter(Boolean),
      days: (recap?.days ?? []).map((d) => ({
        date: d.date ?? "",
        count: safeInt(d.count),
      })),
      distanceMeters: mappedStats.distanceMeters,
      distanceLabel: mappedStats.distanceLabel,
      maxSpeedKmhLabel: mappedStats.maxSpeedKmhLabel,
      historyVisitCount: mappedStats.visitCount,
      historyCellCount: mappedStats.cellCount,
      nightsAway: mappedStats.nightsAway,
      activities: mappedStats.activities,
      prevAnchorDate,
      nextAnchorDate,
      canGoNext,
      shareText: shareLines.join("\n"),
      minorSafetyNotice: minorSafetyBannerText(effectiveMinor),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyRecapData(periodKind, historyErrorMessage(error));
  }
}

function emptyDayDetail(date = ""): HistoryDayDetailData {
  return {
    date,
    found: false,
    distanceMeters: 0,
    distanceLabel: "0 m",
    visitCount: 0,
    newCellCount: 0,
    hasMemo: false,
    memoText: "",
    memoPhotoCount: 0,
    topLocality: "",
    maxSpeedKmhLabel: "0 km/h",
    hasPolyline: false,
    polylinePointCount: 0,
    friendsMet: [],
    visits: [],
  };
}

function emptyYearData(inputParam = "", mode = "year", error = ""): HistoryYearData {
  return {
    found: false,
    mode,
    inputParam,
    year: 0,
    monthFilter: 0,
    selectedDate: "",
    prevDate: "",
    nextDate: "",
    timeZone: cachedTimeZone || DEFAULT_HISTORY_TIME_ZONE,
    recordingEnabled: cachedRecordingEnabled ?? true,
    stats: emptyStatsSummary(),
    recapTitle: "",
    recapActivityCount: 0,
    recapActiveDayCount: 0,
    recapHighlights: [],
    months: [],
    days: [],
    visits: [],
    selectedDay: emptyDayDetail(),
    minorSafetyNotice: "",
    error,
  };
}

function mapDayDetail(
  date: string,
  dayRes: GetDayResponse | null,
  timeZone: string,
  isMinor: boolean,
): HistoryDayDetailData {
  if (!dayRes) return emptyDayDetail(date);
  const sum = dayRes.summary;
  const visits = (dayRes.visits ?? []).map((v) => mapVisitItem(v, timeZone, isMinor));
  const friendsMet = mapFriendList(dayRes.friendsMet ?? [], isMinor);
  const memoText = dayRes.memo?.text ?? "";
  const memoPhotos = dayRes.memo?.photos ?? [];
  cachedMemoPhotoIds.set(date, memoPhotos.map((p) => p.assetId).filter(Boolean));
  const polyline = (dayRes.pathPolyline ?? "").trim();
  const distanceMeters = Math.max(0, finiteNum(sum?.distanceMeters, 0));
  const visitCount = Math.max(safeInt(sum?.visitCount), visits.length);
  const hasAny =
    Boolean(sum) ||
    visits.length > 0 ||
    Boolean(memoText) ||
    memoPhotos.length > 0 ||
    Boolean(polyline);

  return {
    date,
    found: hasAny || parseYmdParts(date) !== null,
    distanceMeters,
    distanceLabel: formatDistanceMeters(distanceMeters),
    visitCount,
    newCellCount: safeInt(sum?.newCellCount),
    hasMemo: Boolean(sum?.hasMemo) || Boolean(memoText) || memoPhotos.length > 0,
    memoText,
    memoPhotoCount: memoPhotos.length,
    topLocality: sum?.topLocality || visits[0]?.locality || "",
    maxSpeedKmhLabel: formatSpeedKmh(dayRes.maxSpeedMps),
    hasPolyline: Boolean(polyline),
    polylinePointCount: countEncodedPolylinePoints(polyline),
    friendsMet,
    visits,
  };
}

/**
 * Loads `/history/:year` supporting both `YYYY` (year summary + monthly/day timeline)
 * and `YYYY-MM-DD` (single day timeline, friends met, and diary memo).
 */
export async function historyLoadYear(
  args: [string?, number?, boolean?, number?] = [],
  store: Store,
  _storage: Storage,
): Promise<HistoryYearData> {
  const [rawParam = "", authGen = 0, isMinor = false, rawMonthFilter = 0] = args ?? [];
  const trimmed = rawParam.trim();
  const ymdParts = parseYmdParts(trimmed);
  const yearOnly = parseYearString(trimmed);
  const cleanMonthFilter = Math.trunc(finiteNum(rawMonthFilter, 0));
  const monthFilter = cleanMonthFilter >= 1 && cleanMonthFilter <= 12 ? cleanMonthFilter : 0;

  if (authGen <= 0) {
    return emptyYearData(trimmed, ymdParts ? "day" : "year", "");
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyYearData(trimmed, ymdParts ? "day" : "year", "ログインが必要です。");
  }
  syncAccountScope(ctx);

  if (!ymdParts && yearOnly === null) {
    return emptyYearData(
      trimmed,
      "invalid",
      "年（例: 2026）または日付（例: 2026-12-01）を正しく指定してください。",
    );
  }

  try {
    const [meRes, settingsRes] = await Promise.allSettled([
      callAuthedUnary(store, AccountService.method.getMe, {}),
      callAuthedUnary(store, AccountService.method.getSettings, {}),
    ]);
    const meData = unwrapSettled(meRes);
    const settingsData = unwrapSettled(settingsRes);
    const effectiveMinor = Boolean(isMinor) || Boolean(meData?.me?.minor);
    const timeZone =
      (meData?.me?.timeZone ?? "").trim() || cachedTimeZone || DEFAULT_HISTORY_TIME_ZONE;
    cachedTimeZone = timeZone;

    const privacy = normalizePrivacy(settingsData?.settings?.privacy, effectiveMinor);
    cachedPrivacy = privacy;
    cachedRecordingEnabled = privacy.recordHistory;

    if (ymdParts) {
      const [dayRes, activeMonthRes] = await Promise.allSettled([
        callAuthedUnary(store, HistoryService.method.getDay, {
          date: trimmed,
          timeZone,
        }),
        callAuthedUnary(store, HistoryService.method.listActiveDays, {
          year: ymdParts.year,
          month: ymdParts.month,
          timeZone,
        }),
      ]);

      if (dayRes.status === "rejected") {
        if (isBakeError(dayRes.reason)) throw dayRes.reason;
        return emptyYearData(trimmed, "day", historyErrorMessage(dayRes.reason));
      }

      const selectedDay = mapDayDetail(trimmed, dayRes.value, timeZone, effectiveMinor);
      const activeDaysData = unwrapSettled(activeMonthRes);
      const monthDays = (activeDaysData?.days ?? [])
        .map(mapDaySummary)
        .filter((d) => d.date !== "")
        .sort((a, b) => b.date.localeCompare(a.date));

      return {
        found: true,
        mode: "day",
        inputParam: trimmed,
        year: ymdParts.year,
        monthFilter: ymdParts.month,
        selectedDate: trimmed,
        prevDate: shiftYmd(trimmed, -1),
        nextDate: shiftYmd(trimmed, 1),
        timeZone,
        recordingEnabled: privacy.recordHistory,
        stats: {
          ...emptyStatsSummary(),
          distanceMeters: selectedDay.distanceMeters,
          distanceLabel: selectedDay.distanceLabel,
          visitCount: selectedDay.visitCount,
          cellCount: selectedDay.newCellCount,
          maxSpeedKmhLabel: selectedDay.maxSpeedKmhLabel,
        },
        recapTitle: "",
        recapActivityCount: 0,
        recapActiveDayCount: 0,
        recapHighlights: [],
        months: [],
        days: monthDays,
        visits: selectedDay.visits,
        selectedDay,
        minorSafetyNotice: minorSafetyBannerText(effectiveMinor),
        error: "",
      };
    }

    const targetYear = yearOnly!;
    const yrRange = yearRangeTimestamps(targetYear, timeZone);
    const monthsToQuery = monthFilter > 0 ? [monthFilter] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

    const [statsRes, visitsRes, recapRes, daysSettled] = await Promise.all([
      callAuthedUnary(
        store,
        HistoryService.method.getStats,
        yrRange ? { from: yrRange.from, to: yrRange.to } : {},
      ).then(
        (v) => ({ ok: true as const, value: v }),
        (e) => {
          if (isBakeError(e)) throw e;
          return { ok: false as const, error: e };
        },
      ),
      callAuthedUnary(store, HistoryService.method.listVisits, {
        from: yrRange?.from,
        to: yrRange?.to,
        placeId: "",
        page: { limit: 100, cursor: "" },
      }).then(
        (v) => ({ ok: true as const, value: v }),
        (e) => {
          if (isBakeError(e)) throw e;
          return { ok: false as const, error: e };
        },
      ),
      callAuthedUnary(store, RecapService.method.getRecap, {
        period: RecapPeriod.YEAR,
        anchorDate: `${targetYear}-01-01`,
      }).then(
        (v) => ({ ok: true as const, value: v }),
        (e) => {
          if (isBakeError(e)) throw e;
          return { ok: false as const, error: e };
        },
      ),
      Promise.allSettled(
        monthsToQuery.map((m) =>
          callAuthedUnary(store, HistoryService.method.listActiveDays, {
            year: targetYear,
            month: m,
            timeZone,
          }),
        ),
      ),
    ]);

    const allDaySummaries: HistoryDaySummaryItem[] = [];
    const seenDates = new Set<string>();
    let anyDaySucceeded = false;
    for (const res of daysSettled) {
      const val = unwrapSettled(res);
      if (!val) continue;
      anyDaySucceeded = true;
      for (const rawDay of val.days ?? []) {
        const mapped = mapDaySummary(rawDay);
        if (!mapped.date || seenDates.has(mapped.date)) continue;
        seenDates.add(mapped.date);
        allDaySummaries.push(mapped);
      }
    }

    if (!statsRes.ok && !visitsRes.ok && !recapRes.ok && !anyDaySucceeded) {
      return emptyYearData(trimmed, "year", historyErrorMessage(statsRes.error));
    }

    allDaySummaries.sort((a, b) => b.date.localeCompare(a.date));

    const allYearVisits = (visitsRes.ok ? visitsRes.value.visits : [])
      .map((v) => mapVisitItem(v, timeZone, effectiveMinor))
      .filter((v) => !v.date || v.date.startsWith(`${targetYear}-`));

    const filteredVisits =
      monthFilter > 0
        ? allYearVisits.filter((v) => v.date.startsWith(`${targetYear}-${pad2(monthFilter)}`))
        : allYearVisits;

    const monthAgg = new Map<
      number,
      { activeDayCount: number; visitCount: number; newCellCount: number; distanceMeters: number }
    >();
    for (const d of allDaySummaries) {
      const p = parseYmdParts(d.date);
      if (!p || p.year !== targetYear) continue;
      const cur = monthAgg.get(p.month) ?? {
        activeDayCount: 0,
        visitCount: 0,
        newCellCount: 0,
        distanceMeters: 0,
      };
      cur.activeDayCount += 1;
      cur.visitCount += d.visitCount;
      cur.newCellCount += d.newCellCount;
      cur.distanceMeters += d.distanceMeters;
      monthAgg.set(p.month, cur);
    }

    const months: HistoryMonthSummaryItem[] = [...monthAgg.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([m, agg]) => ({
        month: m,
        label: `${m}月`,
        activeDayCount: agg.activeDayCount,
        visitCount: agg.visitCount,
        newCellCount: agg.newCellCount,
        distanceMeters: agg.distanceMeters,
        distanceLabel: formatDistanceMeters(agg.distanceMeters),
      }));

    const recap = recapRes.ok ? recapRes.value.recap : undefined;

    return {
      found: true,
      mode: "year",
      inputParam: trimmed,
      year: targetYear,
      monthFilter,
      selectedDate: "",
      prevDate: "",
      nextDate: "",
      timeZone,
      recordingEnabled: privacy.recordHistory,
      stats: mapStatsSummary(statsRes.ok ? statsRes.value : null),
      recapTitle: recap?.title ?? `${targetYear}年のりれき`,
      recapActivityCount: safeInt(recap?.activityCount),
      recapActiveDayCount: safeInt(recap?.activeDayCount),
      recapHighlights: (recap?.highlights ?? []).map((h) => h.text).filter(Boolean),
      months,
      days: allDaySummaries,
      visits: filteredVisits,
      selectedDay: emptyDayDetail(),
      minorSafetyNotice: minorSafetyBannerText(effectiveMinor),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyYearData(trimmed, ymdParts ? "day" : "year", historyErrorMessage(error));
  }
}

/** Saves or clears a day's diary memo while preserving any web-uploaded photo assets. */
export async function historySaveDayMemo(
  args: [string?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<HistoryActionReply> {
  const [rawDate = "", rawText = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  const date = rawDate.trim();
  if (!parseYmdParts(date)) {
    return { ok: false, message: "", error: "有効な日付（YYYY-MM-DD）を指定してください。" };
  }
  const text = rawText.trim();
  if (text.length > MAX_MEMO_TEXT_LENGTH) {
    return {
      ok: false,
      message: "",
      error: HISTORY_ERROR_MESSAGES_JA.TEXT_TOO_LONG ?? "メモは2000文字以内で入力してください。",
    };
  }

  const photoAssetIds = cachedMemoPhotoIds.get(date) ?? [];

  try {
    const res = await callAuthedUnary(store, HistoryService.method.setDayMemo, {
      date,
      text,
      photoAssetIds,
    });
    const updatedPhotos = (res.memo?.photos ?? []).map((p) => p.assetId).filter(Boolean);
    cachedMemoPhotoIds.set(date, updatedPhotos);
    const hasContent = Boolean(res.memo?.text?.trim()) || updatedPhotos.length > 0;
    return {
      ok: true,
      message: hasContent ? "この日のメモを保存しました。" : "この日のメモを削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: historyErrorMessage(error) };
  }
}

/** Permanently deletes raw history, visits, and optionally footprints for a day, range, year, or all time. */
export async function historyDeleteHistory(
  args: [string?, string?, string?, boolean?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<HistoryActionReply> {
  const [rawScope = "day", rawFrom = "", rawTo = "", includeFootprints = false, rawTimeZone = ""] =
    args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  const scope = rawScope.trim().toLowerCase();
  const timeZone = rawTimeZone.trim() || cachedTimeZone || DEFAULT_HISTORY_TIME_ZONE;
  let range: {
    from?: { seconds: bigint; nanos: number };
    to?: { seconds: bigint; nanos: number };
  } | null = null;

  if (scope === "all") {
    range = {};
  } else if (scope === "year") {
    const y = parseYearString(rawFrom);
    if (y === null) {
      return { ok: false, message: "", error: "削除する年（YYYY）を正しく指定してください。" };
    }
    range = yearRangeTimestamps(y, timeZone);
  } else if (scope === "day") {
    const clean = rawFrom.trim();
    range = dayRangeTimestamps(clean, timeZone);
  } else if (scope === "range") {
    const fromClean = rawFrom.trim();
    const toClean = rawTo.trim() || fromClean;
    if (!parseYmdParts(fromClean) || !parseYmdParts(toClean) || fromClean > toClean) {
      return {
        ok: false,
        message: "",
        error: "開始日と終了日を YYYY-MM-DD 形式で正しく指定してください。",
      };
    }
    range = rangeTimestamps(fromClean, toClean, timeZone);
  } else {
    return { ok: false, message: "", error: "削除範囲の指定が不正です。" };
  }

  if (!range) {
    return { ok: false, message: "", error: "削除する期間を正しく指定してください。" };
  }

  try {
    await callAuthedUnary(store, HistoryService.method.deleteHistory, {
      from: range.from,
      to: range.to,
      includeFootprints: Boolean(includeFootprints),
    });
    cachedMemoPhotoIds.clear();
    return {
      ok: true,
      message:
        scope === "all" ? "すべての位置履歴を削除しました。" : "指定した期間の履歴を削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, message: "", error: historyErrorMessage(error) };
  }
}

export const historyHandlers = {
  historyLoadHome,
  historyToggleRecording,
  historyLoadOnThisDay,
  historyLoadRecap,
  historyLoadYear,
  historySaveDayMemo,
  historyDeleteHistory,
} as const;
