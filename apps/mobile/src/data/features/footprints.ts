import type { Storage, Store } from "../../../app.contract.d.ts";
import { Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  Activity,
  type ActivityDistance,
  FootprintService,
  type GetRecapResponse,
  type GetStatsResponse,
  HistoryService,
  type Import,
  ImportFormat,
  ImportService,
  ImportStatus,
  type LeaderboardEntry,
  LeaderboardScope,
  PlaceLabel,
  PlaceService,
  type PlaceSuggestion,
  PlaceSuggestionSource,
  type Region,
  RegionKind,
  type RegionStat,
  type Visit,
} from "../../../gen/tokuly/geo/v1/geo_pb.ts";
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

const REGION_MILESTONES = [
  0.001, 0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 35, 50, 75, 100,
] as const;

const EXPLORER_TITLES_JA: Record<string, string> = {
  beginner: "おさんぽビギナー",
  neighbour: "ご近所マスター",
  townie: "まちの探検家",
  traveller: "旅するひと",
  adventurer: "冒険家",
  legend: "伝説の開拓者",
};

const FOOTPRINTS_ERROR_MESSAGES_JA: Record<string, string> = {
  FOOTPRINTS_PRIVATE: "このあしあとは非公開に設定されています。",
  REGION_NOT_FOUND: "指定されたエリアが見つかりませんでした。",
  IMPORT_NOT_FOUND: "指定されたインポート履歴が見つかりませんでした。",
  IMPORT_RUNNING: "別のインポートが読み込み中です。完了するか中止してからやり直してください。",
  IMPORT_FINISHED:
    "このインポートはすでに終了しています。取り消す場合は「元に戻す」を使ってください。",
  ASSET_NOT_FOUND: "インポート対象のアップロードデータが見つかりません。",
  ASSET_WRONG_PURPOSE: "位置情報インポート用のアップロードファイルではありません。",
  ASSET_NOT_READY: "アップロードファイルの準備がまだ完了していません。",
  ASSET_FAILED: "アップロードファイルの処理に失敗しました。",
  UNSUPPORTED_IMPORT_FORMAT: "対応していないファイル形式です（Takeout・タイムライン・GPXに対応）。",
  ARCHIVE_TOO_LARGE: "アーカイブを展開したサイズが大きすぎます。",
  IMPORT_TOO_LARGE: "データ件数が1回の上限を超えています。",
  INVALID_BOUNDS: "マップの表示範囲が不正です。",
  INVALID_RANGE: "期間の指定が不正です。",
  HISTORY_UNAVAILABLE: "位置履歴サーバーに一時的に接続できません。",
  SUGGESTION_NOT_FOUND: "この場所の候補はすでに対応済みか見つかりません。",
};

interface FogPresetConfig {
  id: string;
  centerLat: number;
  centerLng: number;
  zoom: number;
  swLat: number;
  swLng: number;
  neLat: number;
  neLng: number;
}

const FOG_PRESETS: Record<string, FogPresetConfig> = {
  tokyo: {
    id: "tokyo",
    centerLat: 35.6595,
    centerLng: 139.7006,
    zoom: 11,
    swLat: 35.53,
    swLng: 139.56,
    neLat: 35.8,
    neLng: 139.88,
  },
  osaka: {
    id: "osaka",
    centerLat: 34.6937,
    centerLng: 135.5023,
    zoom: 11,
    swLat: 34.58,
    swLng: 135.38,
    neLat: 34.8,
    neLng: 135.65,
  },
  japan: {
    id: "japan",
    centerLat: 36.2048,
    centerLng: 138.2529,
    zoom: 5,
    swLat: 24.0,
    swLng: 122.0,
    neLat: 46.0,
    neLng: 154.0,
  },
  world: {
    id: "world",
    centerLat: 20.0,
    centerLng: 135.0,
    zoom: 2,
    swLat: -60.0,
    swLng: -170.0,
    neLat: 75.0,
    neLng: 179.0,
  },
};

interface LockedRegionTemplate {
  id: string;
  kind: string;
  kindLabel: string;
  name: string;
  countryCode: string;
  areaKm2: number;
  centerLat: number;
  centerLng: number;
}

const REFERENCE_LOCKED_REGIONS: LockedRegionTemplate[] = [
  {
    id: "JP-13",
    kind: "admin1",
    kindLabel: "都道府県",
    name: "東京都",
    countryCode: "JP",
    areaKm2: 2194,
    centerLat: 35.6895,
    centerLng: 139.6917,
  },
  {
    id: "JP-27",
    kind: "admin1",
    kindLabel: "都道府県",
    name: "大阪府",
    countryCode: "JP",
    areaKm2: 1905,
    centerLat: 34.6937,
    centerLng: 135.5023,
  },
  {
    id: "JP-01",
    kind: "admin1",
    kindLabel: "都道府県",
    name: "北海道",
    countryCode: "JP",
    areaKm2: 83424,
    centerLat: 43.0642,
    centerLng: 141.3469,
  },
  {
    id: "JP-47",
    kind: "admin1",
    kindLabel: "都道府県",
    name: "沖縄県",
    countryCode: "JP",
    areaKm2: 2282,
    centerLat: 26.2124,
    centerLng: 127.6809,
  },
  {
    id: "JP",
    kind: "country",
    kindLabel: "国",
    name: "日本",
    countryCode: "JP",
    areaKm2: 377975,
    centerLat: 36.2048,
    centerLng: 138.2529,
  },
  {
    id: "US",
    kind: "country",
    kindLabel: "国",
    name: "アメリカ",
    countryCode: "US",
    areaKm2: 9833517,
    centerLat: 39.8283,
    centerLng: -98.5795,
  },
  {
    id: "FR",
    kind: "country",
    kindLabel: "国",
    name: "フランス",
    countryCode: "FR",
    areaKm2: 551695,
    centerLat: 46.2276,
    centerLng: 2.2137,
  },
];

export interface FootprintRegionItem {
  id: string;
  kind: string;
  kindLabel: string;
  name: string;
  localName: string;
  displayName: string;
  countryCode: string;
  flagEmoji: string;
  areaKm2: number;
  centerLat: number;
  centerLng: number;
  percent: number;
  percentLabel: string;
  cellCount: number;
  exploredKm2: number;
  exploredKm2Label: string;
  friendRank: number;
  level: number;
  nextPercent: number;
  nextPercentLabel: string;
  progress: number;
  isComplete: boolean;
  discovered: boolean;
}

export interface FootprintLeaderboardRow {
  rank: number;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  percent: number;
  percentLabel: string;
  cellCount: number;
  isSelf: boolean;
}

export interface FootprintRecapData {
  hasRecap: boolean;
  sinceMs: number;
  sinceLabel: string;
  newCellCount: number;
  distanceMeters: number;
  distanceLabel: string;
  newRegionsSummary: string;
  newCellsCsv: string;
}

export interface FootprintImportItem {
  id: string;
  status: string;
  statusLabel: string;
  isRunning: boolean;
  isCompleted: boolean;
  isFailed: boolean;
  shared: boolean;
  fileName: string;
  formatsLabel: string;
  bytesRead: number;
  bytesTotal: number;
  progress: number;
  pointsRead: number;
  pointsUsed: number;
  newCellCount: number;
  newCountryCount: number;
  newAdmin1Count: number;
  suggestionCount: number;
  oldestAtMs: number;
  oldestAtLabel: string;
  newestAtMs: number;
  newestAtLabel: string;
  createdAtMs: number;
  createdAtLabel: string;
  finishedAtMs: number;
  finishedAtLabel: string;
  errorCode: string;
  errorMessage: string;
}

export interface FootprintImportSuggestionItem {
  id: string;
  importId: string;
  suggestedName: string;
  suggestedLabel: number;
  labelEmoji: string;
  visitCount: number;
  address: string;
  lat: number;
  lng: number;
}

export interface FootprintsHomeData {
  totalCellCount: number;
  countryCount: number;
  regionCount: number;
  worldPercent: number;
  worldPercentLabel: string;
  worldExploredKm2: number;
  worldExploredKm2Label: string;
  explorerLevel: number;
  explorerTitle: string;
  explorerFromCells: number;
  explorerNextCells: number;
  explorerCellsRemaining: number;
  explorerProgress: number;
  topRegionId: string;
  topRegionName: string;
  topRegionPercentLabel: string;
  historyDistanceLabel: string;
  historyVisitCount: number;
  historyPlaceCount: number;
  historyNightsAway: number;
  historyBumpCount: number;
  recap: FootprintRecapData;
  regions: FootprintRegionItem[];
  leaderboardScope: string;
  leaderboardRegionId: string;
  leaderboardRegionName: string;
  leaderboardEntries: FootprintLeaderboardRow[];
  hasSelfLeaderboard: boolean;
  selfLeaderboard: FootprintLeaderboardRow;
  globalAllowed: boolean;
  minorSafetyNotice: string;
  imports: FootprintImportItem[];
  runningImportCount: number;
  completedImportCount: number;
  error: string;
}

export interface FootprintsFogData {
  preset: string;
  centerLat: number;
  centerLng: number;
  zoom: number;
  resolution: number;
  uncoveredCellCount: number;
  truncated: boolean;
  sampleCellsCsv: string;
  newCellCount: number;
  totalCellCount: number;
  discoveredCount: number;
  lockedCount: number;
  regions: FootprintRegionItem[];
  minorProtected: boolean;
  error: string;
}

export interface FootprintActivityStat {
  activity: string;
  label: string;
  distanceMeters: number;
  distanceLabel: string;
  durationSeconds: number;
  durationLabel: string;
  sharePercent: number;
}

export interface FootprintHotspotItem {
  id: string;
  regionId: string;
  name: string;
  locality: string;
  visitCount: number;
  durationSeconds: number;
  durationLabel: string;
  lastVisitedMs: number;
  lastVisitedLabel: string;
  lat: number;
  lng: number;
  intensity: number;
  exploredPercentLabel: string;
}

export interface FootprintActiveDayItem {
  date: string;
  topLocality: string;
  distanceMeters: number;
  distanceLabel: string;
  visitCount: number;
  newCellCount: number;
}

export interface FootprintsHeatmapData {
  timeframe: string;
  metric: string;
  totalDistanceMeters: number;
  totalDistanceLabel: string;
  visitCount: number;
  placeCount: number;
  cellCount: number;
  countryCount: number;
  regionCount: number;
  maxSpeedKmhLabel: string;
  activities: FootprintActivityStat[];
  hotspots: FootprintHotspotItem[];
  activeDays: FootprintActiveDayItem[];
  minorProtected: boolean;
  error: string;
}

export interface FootprintVisitItem {
  id: string;
  name: string;
  locality: string;
  lat: number;
  lng: number;
  arrivedAtMs: number;
  arrivedAtLabel: string;
  durationSeconds: number;
  durationLabel: string;
  checkIn: boolean;
  message: string;
  friendCount: number;
}

export interface FootprintDetailData {
  found: boolean;
  mode: string;
  itemId: string;
  region: FootprintRegionItem;
  leaderboardScope: string;
  globalAllowed: boolean;
  minorSafetyNotice: string;
  leaderboardEntries: FootprintLeaderboardRow[];
  visits: FootprintVisitItem[];
  selectedImport: FootprintImportItem;
  imports: FootprintImportItem[];
  suggestions: FootprintImportSuggestionItem[];
  runningImportCount: number;
  error: string;
}

export interface FootprintsActionReply {
  ok: boolean;
  itemId: string;
  message: string;
  error: string;
}

let cachedAccountKey = "";
let cachedRegions = new Map<string, FootprintRegionItem>();
let cachedImports = new Map<string, FootprintImportItem>();
let cachedLatestEpochMs = 0;

function resetFootprintsState(): void {
  cachedAccountKey = "";
  cachedRegions = new Map();
  cachedImports = new Map();
  cachedLatestEpochMs = 0;
}

registerForget("footprints", () => {
  resetFootprintsState();
});

/** Exposes in-memory cache sizes for unit tests verifying `runForget()` cleanup. */
export function getFootprintsRuntimeStatsForTests(): {
  accountKey: string;
  cachedRegionCount: number;
  cachedImportCount: number;
  cachedLatestEpochMs: number;
} {
  return {
    accountKey: cachedAccountKey,
    cachedRegionCount: cachedRegions.size,
    cachedImportCount: cachedImports.size,
    cachedLatestEpochMs,
  };
}

function syncAccountScope(ctx: AuthContext): void {
  const key = `${ctx.serverUrl}::${ctx.accountId}`;
  if (cachedAccountKey !== key) {
    resetFootprintsState();
    cachedAccountKey = key;
  }
}

function footprintsErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = FOOTPRINTS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function failureReply(error: unknown, itemId = ""): FootprintsActionReply {
  if (isBakeError(error)) throw error;
  return {
    ok: false,
    itemId,
    message: "",
    error: footprintsErrorMessage(error),
  };
}

function unwrapSettled<T>(result: PromiseSettledResult<T>): T | null {
  if (result.status === "fulfilled") return result.value;
  if (isBakeError(result.reason)) throw result.reason;
  return null;
}

function finiteNum(value: number | undefined | null, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function epochMsToTimestamp(ms: number): { seconds: bigint; nanos: number } | undefined {
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  const wholeSeconds = Math.floor(ms / 1000);
  const nanos = Math.max(0, Math.floor((ms - wholeSeconds * 1000) * 1_000_000));
  return { seconds: BigInt(wholeSeconds), nanos };
}

function cellsForLevel(level: number): number {
  return 5 * Math.max(0, level - 1) ** 2;
}

function computeExplorerLevel(cellCount: number): {
  level: number;
  from: number;
  next: number;
  remaining: number;
  progress: number;
  title: string;
} {
  const cells = Math.max(0, Math.trunc(cellCount));
  const level = Math.floor(Math.sqrt(cells / 5)) + 1;
  const from = cellsForLevel(level);
  const next = cellsForLevel(level + 1);
  const span = Math.max(1, next - from);
  const progress = Math.min(1, Math.max(0, (cells - from) / span));
  const titleKey =
    level <= 2
      ? "beginner"
      : level <= 5
        ? "neighbour"
        : level <= 10
          ? "townie"
          : level <= 20
            ? "traveller"
            : level <= 35
              ? "adventurer"
              : "legend";
  return {
    level,
    from,
    next,
    remaining: Math.max(0, next - cells),
    progress,
    title: EXPLORER_TITLES_JA[titleKey] ?? "おさんぽビギナー",
  };
}

function computeRegionLevel(percent: number): {
  level: number;
  nextPercent: number;
  progress: number;
  isComplete: boolean;
} {
  const clean = Math.max(0, finiteNum(percent, 0));
  const reached = REGION_MILESTONES.filter((milestone) => clean >= milestone).length;
  if (reached >= REGION_MILESTONES.length) {
    return { level: reached, nextPercent: 100, progress: 1, isComplete: true };
  }
  const previous = reached === 0 ? 0 : (REGION_MILESTONES[reached - 1] ?? 0);
  const next = REGION_MILESTONES[reached] ?? 100;
  const span = Math.max(0.0001, next - previous);
  return {
    level: reached,
    nextPercent: next,
    progress: Math.min(1, Math.max(0, (clean - previous) / span)),
    isComplete: false,
  };
}

function formatPercent(percent: number): string {
  const clean = finiteNum(percent, 0);
  if (!(clean > 0)) return "0%";
  if (clean >= 99.95) return "100%";
  if (clean >= 10) return `${clean.toFixed(1)}%`;
  if (clean >= 1) return `${clean.toFixed(2)}%`;
  const decimals = Math.min(9, Math.ceil(-Math.log10(clean)) + 1);
  return `${Number(clean.toFixed(decimals))
    .toFixed(decimals)
    .replace(/0+$/, "")
    .replace(/\.$/, "")}%`;
}

function formatKm2(km2: number): string {
  const clean = Math.max(0, finiteNum(km2, 0));
  return `${clean.toFixed(clean < 100 ? 1 : 0)} km²`;
}

function formatDistanceMeters(meters: number): string {
  const clean = Math.max(0, finiteNum(meters, 0));
  if (clean >= 1000) {
    const km = clean / 1000;
    return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
  }
  return `${Math.round(clean)} m`;
}

function formatDurationSeconds(seconds: number): string {
  const total = Math.max(0, Math.trunc(seconds));
  if (total < 60) return `${total}秒`;
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return `${minutes}分`;
  const hours = Math.floor(minutes / 60);
  const remMin = minutes % 60;
  return remMin > 0 ? `${hours}時間${remMin}分` : `${hours}時間`;
}

function flagEmojiForCode(code: string): string {
  const trimmed = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(trimmed)) return "🌏";
  const c0 = trimmed.codePointAt(0) ?? 65;
  const c1 = trimmed.codePointAt(1) ?? 65;
  return String.fromCodePoint(0x1f1e6 + c0 - 65, 0x1f1e6 + c1 - 65);
}

function regionKindKey(kind: RegionKind): string {
  switch (kind) {
    case RegionKind.WORLD:
      return "world";
    case RegionKind.COUNTRY:
      return "country";
    case RegionKind.ADMIN1:
      return "admin1";
    case RegionKind.CITY:
      return "city";
    default:
      return "admin1";
  }
}

function regionKindLabelJa(kind: string): string {
  switch (kind) {
    case "world":
      return "世界";
    case "country":
      return "国";
    case "admin1":
      return "都道府県・地域";
    case "city":
      return "市区町村";
    default:
      return "エリア";
  }
}

function emptyRegionItem(): FootprintRegionItem {
  return {
    id: "",
    kind: "admin1",
    kindLabel: "エリア",
    name: "",
    localName: "",
    displayName: "",
    countryCode: "",
    flagEmoji: "🌏",
    areaKm2: 0,
    centerLat: 0,
    centerLng: 0,
    percent: 0,
    percentLabel: "0%",
    cellCount: 0,
    exploredKm2: 0,
    exploredKm2Label: "0.0 km²",
    friendRank: 0,
    level: 0,
    nextPercent: 0.001,
    nextPercentLabel: "0.001%",
    progress: 0,
    isComplete: false,
    discovered: false,
  };
}

function mapRegionMeta(region: Region | undefined): {
  id: string;
  kind: string;
  kindLabel: string;
  name: string;
  localName: string;
  displayName: string;
  countryCode: string;
  flagEmoji: string;
  areaKm2: number;
  centerLat: number;
  centerLng: number;
} {
  const id = region?.id ?? "";
  const kind = regionKindKey(region?.kind ?? RegionKind.UNSPECIFIED);
  const name = region?.name ?? "";
  const localName = region?.localName ?? "";
  const displayName = localName || name || id || "エリア";
  const countryCode = region?.countryCode ?? "";
  return {
    id,
    kind,
    kindLabel: regionKindLabelJa(kind),
    name,
    localName,
    displayName,
    countryCode,
    flagEmoji: flagEmojiForCode(countryCode),
    areaKm2: finiteNum(region?.areaKm2, 0),
    centerLat: finiteNum(region?.center?.lat, 0),
    centerLng: finiteNum(region?.center?.lng, 0),
  };
}

function mapRegionStat(stat: RegionStat | undefined): FootprintRegionItem {
  if (!stat) return emptyRegionItem();
  const meta = mapRegionMeta(stat.region);
  const percent = finiteNum(stat.percent, 0);
  const cellCount = safeInt(stat.cellCount);
  const exploredKm2 = finiteNum(stat.exploredKm2, 0);
  const lvl = computeRegionLevel(percent);
  return {
    ...meta,
    percent,
    percentLabel: formatPercent(percent),
    cellCount,
    exploredKm2,
    exploredKm2Label: formatKm2(exploredKm2),
    friendRank: safeInt(stat.friendRank),
    level: lvl.level,
    nextPercent: lvl.nextPercent,
    nextPercentLabel: formatPercent(lvl.nextPercent),
    progress: lvl.progress,
    isComplete: lvl.isComplete,
    discovered: cellCount > 0 || percent > 0,
  };
}

function buildLockedTemplateRegion(tpl: LockedRegionTemplate): FootprintRegionItem {
  const lvl = computeRegionLevel(0);
  return {
    id: tpl.id,
    kind: tpl.kind,
    kindLabel: tpl.kindLabel,
    name: tpl.name,
    localName: tpl.name,
    displayName: tpl.name,
    countryCode: tpl.countryCode,
    flagEmoji: flagEmojiForCode(tpl.countryCode),
    areaKm2: tpl.areaKm2,
    centerLat: tpl.centerLat,
    centerLng: tpl.centerLng,
    percent: 0,
    percentLabel: "0%",
    cellCount: 0,
    exploredKm2: 0,
    exploredKm2Label: "0.0 km²",
    friendRank: 0,
    level: lvl.level,
    nextPercent: lvl.nextPercent,
    nextPercentLabel: formatPercent(lvl.nextPercent),
    progress: 0,
    isComplete: false,
    discovered: false,
  };
}

function emptyLeaderboardRow(): FootprintLeaderboardRow {
  return {
    rank: 0,
    userId: "",
    handle: "",
    displayName: "",
    avatarUrl: "",
    percent: 0,
    percentLabel: "0%",
    cellCount: 0,
    isSelf: false,
  };
}

function mapLeaderboardRow(entry: LeaderboardEntry, myAccountId: string): FootprintLeaderboardRow {
  const user = entry.user;
  const userId = user?.id ?? "";
  const handle = user?.handle ?? "";
  const displayName = user?.displayName || handle || userId || "ユーザー";
  const percent = finiteNum(entry.percent, 0);
  return {
    rank: safeInt(entry.rank),
    userId,
    handle,
    displayName,
    avatarUrl: user?.avatar?.url ?? "",
    percent,
    percentLabel: formatPercent(percent),
    cellCount: safeInt(entry.cellCount),
    isSelf: Boolean(myAccountId) && userId === myAccountId,
  };
}

function emptyRecap(): FootprintRecapData {
  return {
    hasRecap: false,
    sinceMs: 0,
    sinceLabel: "",
    newCellCount: 0,
    distanceMeters: 0,
    distanceLabel: "0 m",
    newRegionsSummary: "",
    newCellsCsv: "",
  };
}

function mapRecap(recap: GetRecapResponse | null): FootprintRecapData {
  if (!recap) return emptyRecap();
  const newCellCount = safeInt(recap.newCellCount);
  const sinceMs = timestampToEpochMs(recap.since);
  const distanceMeters = finiteNum(recap.distanceMeters, 0);
  const regionNames = (recap.newRegions ?? [])
    .map((r) => `${flagEmojiForCode(r.countryCode)} ${r.localName || r.name || r.id}`)
    .filter((s) => s.trim().length > 0);
  return {
    hasRecap: newCellCount > 0 || regionNames.length > 0,
    sinceMs,
    sinceLabel: formatRelativeDate(sinceMs),
    newCellCount,
    distanceMeters,
    distanceLabel: formatDistanceMeters(distanceMeters),
    newRegionsSummary: regionNames.join(" / "),
    newCellsCsv: (recap.newCells ?? []).slice(0, 12).join(", "),
  };
}

function importStatusKey(status: ImportStatus): { key: string; label: string } {
  switch (status) {
    case ImportStatus.QUEUED:
      return { key: "queued", label: "待機中" };
    case ImportStatus.READING:
      return { key: "reading", label: "読み込み中" };
    case ImportStatus.COMPLETED:
      return { key: "completed", label: "完了" };
    case ImportStatus.FAILED:
      return { key: "failed", label: "失敗" };
    case ImportStatus.CANCELLED:
      return { key: "cancelled", label: "中止" };
    case ImportStatus.UNDONE:
      return { key: "undone", label: "取消済み" };
    default:
      return { key: "queued", label: "待機中" };
  }
}

function importFormatLabel(format: ImportFormat): string {
  switch (format) {
    case ImportFormat.TAKEOUT_RECORDS:
      return "Takeout (ロケーション履歴)";
    case ImportFormat.TAKEOUT_SEMANTIC:
      return "Takeout (訪問履歴)";
    case ImportFormat.TIMELINE_ANDROID:
    case ImportFormat.TIMELINE_IOS:
      return "Googleマップのタイムライン";
    case ImportFormat.GPX:
      return "GPX";
    default:
      return "ロケーション履歴";
  }
}

function emptyImportItem(): FootprintImportItem {
  return {
    id: "",
    status: "queued",
    statusLabel: "待機中",
    isRunning: false,
    isCompleted: false,
    isFailed: false,
    shared: false,
    fileName: "",
    formatsLabel: "",
    bytesRead: 0,
    bytesTotal: 0,
    progress: 0,
    pointsRead: 0,
    pointsUsed: 0,
    newCellCount: 0,
    newCountryCount: 0,
    newAdmin1Count: 0,
    suggestionCount: 0,
    oldestAtMs: 0,
    oldestAtLabel: "",
    newestAtMs: 0,
    newestAtLabel: "",
    createdAtMs: 0,
    createdAtLabel: "",
    finishedAtMs: 0,
    finishedAtLabel: "",
    errorCode: "",
    errorMessage: "",
  };
}

function mapImportItem(imp: Import | undefined): FootprintImportItem {
  if (!imp) return emptyImportItem();
  const statusInfo = importStatusKey(imp.status);
  const bytesRead = safeInt(imp.bytesRead);
  const bytesTotal = safeInt(imp.bytesTotal);
  const progress =
    bytesTotal > 0
      ? Math.min(1, Math.max(0, bytesRead / bytesTotal))
      : imp.status === ImportStatus.COMPLETED
        ? 1
        : 0;
  const oldestAtMs = timestampToEpochMs(imp.oldestAt);
  const newestAtMs = timestampToEpochMs(imp.newestAt);
  const createdAtMs = timestampToEpochMs(imp.createdAt);
  const finishedAtMs = timestampToEpochMs(imp.finishedAt);
  const formatLabels = [...new Set((imp.formats ?? []).map(importFormatLabel))];
  const rawErr = (imp.error ?? "").trim();
  const mappedErr = rawErr ? (FOOTPRINTS_ERROR_MESSAGES_JA[rawErr] ?? rawErr) : "";

  return {
    id: imp.id ?? "",
    status: statusInfo.key,
    statusLabel: statusInfo.label,
    isRunning: imp.status === ImportStatus.QUEUED || imp.status === ImportStatus.READING,
    isCompleted: imp.status === ImportStatus.COMPLETED,
    isFailed: imp.status === ImportStatus.FAILED,
    shared: Boolean(imp.shared),
    fileName: imp.fileName || "location-history",
    formatsLabel: formatLabels.join("・") || "ロケーション履歴",
    bytesRead,
    bytesTotal,
    progress,
    pointsRead: safeInt(imp.pointsRead),
    pointsUsed: safeInt(imp.pointsUsed),
    newCellCount: safeInt(imp.newCellCount),
    newCountryCount: safeInt(imp.newCountryCount),
    newAdmin1Count: safeInt(imp.newAdmin1Count),
    suggestionCount: safeInt(imp.suggestionCount),
    oldestAtMs,
    oldestAtLabel: formatRelativeDate(oldestAtMs),
    newestAtMs,
    newestAtLabel: formatRelativeDate(newestAtMs),
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    finishedAtMs,
    finishedAtLabel: formatRelativeDate(finishedAtMs),
    errorCode: rawErr,
    errorMessage: mappedErr,
  };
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

function placeLabelFallbackName(label: PlaceLabel): string {
  switch (label) {
    case PlaceLabel.HOME:
      return "自宅";
    case PlaceLabel.WORK:
      return "職場";
    case PlaceLabel.SCHOOL:
      return "学校";
    default:
      return "スポット";
  }
}

function mapImportSuggestion(s: PlaceSuggestion): FootprintImportSuggestionItem {
  return {
    id: s.id ?? "",
    importId: s.importId ?? "",
    suggestedName: s.suggestedName || placeLabelFallbackName(s.suggestedLabel),
    suggestedLabel: Number(s.suggestedLabel) || PlaceLabel.CUSTOM,
    labelEmoji: placeLabelEmoji(s.suggestedLabel),
    visitCount: safeInt(s.visitCount),
    address: s.address ?? "",
    lat: finiteNum(s.center?.lat, 0),
    lng: finiteNum(s.center?.lng, 0),
  };
}

function activityKeyLabel(act: Activity): { key: string; label: string } {
  switch (act) {
    case Activity.STILL:
      return { key: "stay", label: "滞在" };
    case Activity.WALKING:
      return { key: "walk", label: "徒歩" };
    case Activity.RUNNING:
      return { key: "run", label: "ランニング" };
    case Activity.CYCLING:
      return { key: "cycling", label: "自転車" };
    case Activity.DRIVING:
      return { key: "drive", label: "車" };
    case Activity.TRAIN:
      return { key: "train", label: "電車・鉄道" };
    case Activity.FLYING:
      return { key: "flight", label: "飛行機" };
    case Activity.BOAT:
      return { key: "boat", label: "船" };
    default:
      return { key: "other", label: "その他" };
  }
}

function mapVisitItem(visit: Visit): FootprintVisitItem {
  const arrivedAtMs = timestampToEpochMs(visit.arrivedAt);
  const durationSeconds = safeInt(visit.durationSeconds);
  const name = visit.name || visit.place?.name || visit.locality || "スポット";
  const lat = finiteNum(visit.center?.lat ?? visit.place?.center?.lat, 0);
  const lng = finiteNum(visit.center?.lng ?? visit.place?.center?.lng, 0);
  return {
    id: visit.id ?? "",
    name,
    locality: visit.locality ?? "",
    lat,
    lng,
    arrivedAtMs,
    arrivedAtLabel: formatRelativeDate(arrivedAtMs),
    durationSeconds,
    durationLabel: formatDurationSeconds(durationSeconds),
    checkIn: Boolean(visit.checkIn),
    message: visit.message ?? "",
    friendCount: (visit.withFriends ?? []).length,
  };
}

function updateCachedLatestEpoch(ms: number): void {
  if (Number.isFinite(ms) && ms > cachedLatestEpochMs) {
    cachedLatestEpochMs = ms;
  }
}

function cacheRegions(items: FootprintRegionItem[]): void {
  for (const item of items) {
    if (item.id) {
      cachedRegions.set(item.id, item);
    }
  }
}

function cacheImports(items: FootprintImportItem[]): void {
  for (const item of items) {
    if (item.id) {
      cachedImports.set(item.id, item);
    }
  }
}

function emptyHome(error = ""): FootprintsHomeData {
  const exp = computeExplorerLevel(0);
  return {
    totalCellCount: 0,
    countryCount: 0,
    regionCount: 0,
    worldPercent: 0,
    worldPercentLabel: "0%",
    worldExploredKm2: 0,
    worldExploredKm2Label: "0.0 km²",
    explorerLevel: exp.level,
    explorerTitle: exp.title,
    explorerFromCells: exp.from,
    explorerNextCells: exp.next,
    explorerCellsRemaining: exp.remaining,
    explorerProgress: exp.progress,
    topRegionId: "",
    topRegionName: "",
    topRegionPercentLabel: "0%",
    historyDistanceLabel: "0 m",
    historyVisitCount: 0,
    historyPlaceCount: 0,
    historyNightsAway: 0,
    historyBumpCount: 0,
    recap: emptyRecap(),
    regions: [],
    leaderboardScope: "friends",
    leaderboardRegionId: "world",
    leaderboardRegionName: "世界",
    leaderboardEntries: [],
    hasSelfLeaderboard: false,
    selfLeaderboard: emptyLeaderboardRow(),
    globalAllowed: true,
    minorSafetyNotice: "",
    imports: [],
    runningImportCount: 0,
    completedImportCount: 0,
    error,
  };
}

/** Loads footprints home dashboard: explorer progress, recap, regions, leaderboard, and recent imports. */
export async function footprintsLoadHome(
  args: [number?, boolean?, string?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsHomeData> {
  const [_authGen = 0, isMinor = false, rawScope = "friends", rawBoardRegion = "world"] =
    args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyHome("ログインが必要です。");
  }
  syncAccountScope(ctx);

  const requestedGlobal = rawScope.trim().toLowerCase() === "global";
  const globalAllowed = !isMinor;
  const effectiveScope = requestedGlobal && globalAllowed ? "global" : "friends";
  const minorSafetyNotice =
    isMinor && requestedGlobal
      ? "18歳未満のアカウントでは「みんな」ランキングへの閲覧・参加が制限され、ともだちランキングのみ表示されます。"
      : isMinor
        ? "未成年保護モード: 公開ランキングを制限し、ともだち範囲のみ表示しています。"
        : "";
  const effectiveBoardRegion = rawBoardRegion.trim() || "world";
  const protoRegionId = effectiveBoardRegion === "world" ? "" : effectiveBoardRegion;

  try {
    const [statsRes, recapRes, historyRes, boardRes, importsRes] = await Promise.allSettled([
      callAuthedUnary(store, FootprintService.method.getStats, { userId: "" }),
      callAuthedUnary(store, FootprintService.method.getRecap, { markSeen: false }),
      callAuthedUnary(store, HistoryService.method.getStats, {}),
      callAuthedUnary(store, FootprintService.method.getLeaderboard, {
        regionId: protoRegionId,
        scope: effectiveScope === "global" ? LeaderboardScope.GLOBAL : LeaderboardScope.FRIENDS,
        limit: 20,
      }),
      callAuthedUnary(store, ImportService.method.listImports, {
        page: { limit: 20, cursor: "" },
      }),
    ]);

    const statsData = unwrapSettled(statsRes);
    const recapData = unwrapSettled(recapRes);
    const historyData = unwrapSettled(historyRes);
    const boardData = unwrapSettled(boardRes);
    const importsData = unwrapSettled(importsRes);

    if (!statsData && !historyData && !recapData && !boardData && !importsData) {
      const primaryErr =
        statsRes.status === "rejected"
          ? statsRes.reason
          : historyRes.status === "rejected"
            ? historyRes.reason
            : new RpcError("unavailable", "あしあとデータの取得に失敗しました。");
      return emptyHome(footprintsErrorMessage(primaryErr));
    }

    if (
      statsRes.status === "rejected" &&
      !(statsRes.reason instanceof RpcError && statsRes.reason.code === "not_found")
    ) {
      return emptyHome(footprintsErrorMessage(statsRes.reason));
    }

    const totalCellCount = Math.max(
      safeInt(statsData?.totalCellCount),
      safeInt(historyData?.cellCount),
    );
    const exp = computeExplorerLevel(totalCellCount);
    const regions = (statsData?.regions ?? [])
      .map((r) => mapRegionStat(r))
      .filter((r) => r.id !== "");
    if (statsData?.world) {
      const worldItem = mapRegionStat(statsData.world);
      if (worldItem.id) {
        cachedRegions.set(worldItem.id, worldItem);
      }
      cachedRegions.set("world", {
        ...worldItem,
        id: "world",
        kind: "world",
        kindLabel: "世界",
        displayName: worldItem.displayName || "世界",
      });
    }
    cacheRegions(regions);

    const topRegion = regions.find((r) => r.kind === "admin1") ?? regions[0];
    const worldPercent = finiteNum(statsData?.world?.percent, 0);
    const worldKm2 = finiteNum(statsData?.world?.exploredKm2, 0);

    const recap = mapRecap(recapData);
    updateCachedLatestEpoch(recap.sinceMs);

    const leaderboardEntries = (boardData?.entries ?? []).map((e) =>
      mapLeaderboardRow(e, ctx.accountId),
    );
    const selfLeaderboard = boardData?.me
      ? mapLeaderboardRow(boardData.me, ctx.accountId)
      : emptyLeaderboardRow();
    const hasSelfLeaderboard = Boolean(
      boardData?.me?.user?.id &&
        !leaderboardEntries.some((e) => e.userId === boardData.me?.user?.id),
    );
    const boardRegionName =
      effectiveBoardRegion === "world"
        ? "世界"
        : boardData?.region?.localName ||
          boardData?.region?.name ||
          cachedRegions.get(effectiveBoardRegion)?.displayName ||
          effectiveBoardRegion;

    const imports = (importsData?.imports ?? [])
      .map((imp) => mapImportItem(imp))
      .filter((imp) => imp.id !== "");
    cacheImports(imports);
    for (const imp of imports) {
      updateCachedLatestEpoch(imp.createdAtMs);
      updateCachedLatestEpoch(imp.newestAtMs);
    }

    return {
      totalCellCount,
      countryCount: safeInt(statsData?.countryCount ?? historyData?.countryCount),
      regionCount: Math.max(regions.length, safeInt(historyData?.regionCount)),
      worldPercent,
      worldPercentLabel: formatPercent(worldPercent),
      worldExploredKm2: worldKm2,
      worldExploredKm2Label: formatKm2(worldKm2),
      explorerLevel: exp.level,
      explorerTitle: exp.title,
      explorerFromCells: exp.from,
      explorerNextCells: exp.next,
      explorerCellsRemaining: exp.remaining,
      explorerProgress: exp.progress,
      topRegionId: topRegion?.id ?? "",
      topRegionName: topRegion?.displayName ?? "",
      topRegionPercentLabel: topRegion?.percentLabel ?? "0%",
      historyDistanceLabel: formatDistanceMeters(historyData?.distanceMeters ?? 0),
      historyVisitCount: safeInt(historyData?.visitCount),
      historyPlaceCount: safeInt(historyData?.placeCount),
      historyNightsAway: safeInt(historyData?.nightsAway),
      historyBumpCount: safeInt(historyData?.bumpCount),
      recap,
      regions,
      leaderboardScope: effectiveScope,
      leaderboardRegionId: effectiveBoardRegion,
      leaderboardRegionName: boardRegionName,
      leaderboardEntries,
      hasSelfLeaderboard,
      selfLeaderboard,
      globalAllowed,
      minorSafetyNotice,
      imports,
      runningImportCount: imports.filter((imp) => imp.isRunning).length,
      completedImportCount: imports.filter((imp) => imp.isCompleted).length,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyHome(footprintsErrorMessage(error));
  }
}

/** Marks the newly uncovered footprint recap as seen so the next recap starts from now. */
export async function footprintsMarkRecapSeen(
  _args: [] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsActionReply> {
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, itemId: "recap", message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  try {
    await callAuthedUnary(store, FootprintService.method.getRecap, { markSeen: true });
    return {
      ok: true,
      itemId: "recap",
      message: "あしあとレポートを確認済みにしました。",
      error: "",
    };
  } catch (error) {
    return failureReply(error, "recap");
  }
}

function emptyFog(preset = "tokyo", isMinor = false, error = ""): FootprintsFogData {
  const cfg = FOG_PRESETS[preset] ?? FOG_PRESETS.tokyo!;
  return {
    preset: cfg.id,
    centerLat: cfg.centerLat,
    centerLng: cfg.centerLng,
    zoom: cfg.zoom,
    resolution: 0,
    uncoveredCellCount: 0,
    truncated: false,
    sampleCellsCsv: "",
    newCellCount: 0,
    totalCellCount: 0,
    discoveredCount: 0,
    lockedCount: 0,
    regions: [],
    minorProtected: Boolean(isMinor),
    error,
  };
}

/** Loads fog-of-war cells for a viewport preset plus discovered & locked regions. */
export async function footprintsLoadFog(
  args: [number?, boolean?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsFogData> {
  const [_authGen = 0, isMinor = false, rawPreset = "tokyo"] = args ?? [];
  const presetKey = rawPreset.trim().toLowerCase();
  const cfg = FOG_PRESETS[presetKey] ?? FOG_PRESETS.tokyo!;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyFog(cfg.id, isMinor, "ログインが必要です。");
  }
  syncAccountScope(ctx);

  try {
    const [cellsRes, statsRes, recapRes] = await Promise.allSettled([
      callAuthedUnary(store, FootprintService.method.getCells, {
        userId: "",
        bounds: {
          southWest: { lat: cfg.swLat, lng: cfg.swLng },
          northEast: { lat: cfg.neLat, lng: cfg.neLng },
        },
        zoom: cfg.zoom,
      }),
      callAuthedUnary(store, FootprintService.method.getStats, { userId: "" }),
      callAuthedUnary(store, FootprintService.method.getRecap, { markSeen: false }),
    ]);

    const cellsData = unwrapSettled(cellsRes);
    const statsData = unwrapSettled(statsRes);
    const recapData = unwrapSettled(recapRes);

    if (!cellsData && !statsData) {
      const primaryErr =
        cellsRes.status === "rejected"
          ? cellsRes.reason
          : statsRes.status === "rejected"
            ? statsRes.reason
            : new RpcError("unavailable", "フォグマップ情報の取得に失敗しました。");
      return emptyFog(cfg.id, isMinor, footprintsErrorMessage(primaryErr));
    }

    const serverRegions = (statsData?.regions ?? [])
      .map((r) => mapRegionStat(r))
      .filter((r) => r.id !== "");
    const existingIds = new Set(serverRegions.map((r) => r.id));

    const supplemented: FootprintRegionItem[] = [...serverRegions];
    for (const tpl of REFERENCE_LOCKED_REGIONS) {
      if (!existingIds.has(tpl.id)) {
        supplemented.push(buildLockedTemplateRegion(tpl));
      }
    }
    cacheRegions(supplemented);

    const discoveredCount = supplemented.filter((r) => r.discovered).length;
    const lockedCount = supplemented.filter((r) => !r.discovered).length;
    const cells = cellsData?.cells ?? [];

    return {
      preset: cfg.id,
      centerLat: cfg.centerLat,
      centerLng: cfg.centerLng,
      zoom: cfg.zoom,
      resolution: safeInt(cellsData?.resolution),
      uncoveredCellCount: cells.length,
      truncated: Boolean(cellsData?.truncated),
      sampleCellsCsv: cells.slice(0, 8).join(", "),
      newCellCount: safeInt(recapData?.newCellCount),
      totalCellCount: safeInt(statsData?.totalCellCount),
      discoveredCount,
      lockedCount,
      regions: supplemented,
      minorProtected: Boolean(isMinor),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyFog(cfg.id, isMinor, footprintsErrorMessage(error));
  }
}

function emptyHeatmap(
  timeframe = "all",
  metric = "visits",
  isMinor = false,
  error = "",
): FootprintsHeatmapData {
  return {
    timeframe,
    metric,
    totalDistanceMeters: 0,
    totalDistanceLabel: "0 m",
    visitCount: 0,
    placeCount: 0,
    cellCount: 0,
    countryCount: 0,
    regionCount: 0,
    maxSpeedKmhLabel: "0 km/h",
    activities: [],
    hotspots: [],
    activeDays: [],
    minorProtected: Boolean(isMinor),
    error,
  };
}

function parseYmdUtcMs(ymd: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return 0;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return 0;
  return Date.UTC(year, month - 1, day, 12, 0, 0);
}

function buildHotspots(
  visits: FootprintVisitItem[],
  regions: FootprintRegionItem[],
  metric: string,
): FootprintHotspotItem[] {
  const grouped = new Map<
    string,
    {
      name: string;
      locality: string;
      visitCount: number;
      durationSeconds: number;
      lastVisitedMs: number;
      lat: number;
      lng: number;
    }
  >();

  for (const v of visits) {
    const label = v.locality.trim() || v.name.trim() || "不明なスポット";
    const existing = grouped.get(label);
    if (existing) {
      existing.visitCount += 1;
      existing.durationSeconds += v.durationSeconds;
      if (v.arrivedAtMs > existing.lastVisitedMs) {
        existing.lastVisitedMs = v.arrivedAtMs;
      }
    } else {
      grouped.set(label, {
        name: v.name || label,
        locality: label,
        visitCount: 1,
        durationSeconds: v.durationSeconds,
        lastVisitedMs: v.arrivedAtMs,
        lat: v.lat,
        lng: v.lng,
      });
    }
  }

  const list: FootprintHotspotItem[] = [];
  for (const [key, item] of grouped.entries()) {
    const matchedRegion = regions.find(
      (r) =>
        item.locality.includes(r.displayName) ||
        r.displayName.includes(item.locality) ||
        item.name.includes(r.displayName),
    );
    list.push({
      id: matchedRegion?.id || `loc_${key}`,
      regionId: matchedRegion?.id || "",
      name: item.name,
      locality: item.locality,
      visitCount: item.visitCount,
      durationSeconds: item.durationSeconds,
      durationLabel: formatDurationSeconds(item.durationSeconds),
      lastVisitedMs: item.lastVisitedMs,
      lastVisitedLabel: formatRelativeDate(item.lastVisitedMs),
      lat: item.lat,
      lng: item.lng,
      intensity: 0,
      exploredPercentLabel: matchedRegion?.percentLabel ?? "",
    });
  }

  if (list.length === 0 && regions.length > 0) {
    for (const r of regions.slice(0, 10)) {
      list.push({
        id: r.id,
        regionId: r.id,
        name: r.displayName,
        locality: r.kindLabel,
        visitCount: Math.max(1, Math.round(r.cellCount / 5)),
        durationSeconds: 0,
        durationLabel: r.exploredKm2Label,
        lastVisitedMs: 0,
        lastVisitedLabel: "",
        lat: r.centerLat,
        lng: r.centerLng,
        intensity: Math.min(1, Math.max(0.05, r.percent / 100)),
        exploredPercentLabel: r.percentLabel,
      });
    }
  }

  const maxVisits = Math.max(1, ...list.map((h) => h.visitCount));
  const maxDuration = Math.max(1, ...list.map((h) => h.durationSeconds));

  for (const h of list) {
    if (metric === "distance") {
      h.intensity = Math.min(1, Math.max(0.1, h.durationSeconds / maxDuration));
    } else if (metric === "cells") {
      const regionMatch = regions.find((r) => r.id === h.regionId);
      const maxCells = Math.max(1, ...regions.map((r) => r.cellCount));
      h.intensity = regionMatch
        ? Math.min(1, Math.max(0.1, regionMatch.cellCount / maxCells))
        : Math.min(1, Math.max(0.1, h.visitCount / maxVisits));
    } else {
      h.intensity = Math.min(1, Math.max(0.1, h.visitCount / maxVisits));
    }
  }

  list.sort((a, b) => {
    if (metric === "cells") {
      const ra = regions.find((r) => r.id === a.regionId)?.cellCount ?? 0;
      const rb = regions.find((r) => r.id === b.regionId)?.cellCount ?? 0;
      if (rb !== ra) return rb - ra;
    }
    if (metric === "distance" && b.durationSeconds !== a.durationSeconds) {
      return b.durationSeconds - a.durationSeconds;
    }
    if (b.visitCount !== a.visitCount) return b.visitCount - a.visitCount;
    return b.lastVisitedMs - a.lastVisitedMs;
  });

  return list;
}

/** Loads movement heatmap metrics, activity breakdown, active calendar days, and hotspot regions. */
export async function footprintsLoadHeatmap(
  args: [number?, boolean?, string?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsHeatmapData> {
  const [_authGen = 0, isMinor = false, rawTimeframe = "all", rawMetric = "visits"] = args ?? [];
  const tf = ["all", "7d", "30d", "90d"].includes(rawTimeframe.trim().toLowerCase())
    ? rawTimeframe.trim().toLowerCase()
    : "all";
  const metric = ["visits", "distance", "cells"].includes(rawMetric.trim().toLowerCase())
    ? rawMetric.trim().toLowerCase()
    : "visits";

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyHeatmap(tf, metric, isMinor, "ログインが必要です。");
  }
  syncAccountScope(ctx);

  try {
    const [visitsRes, allStatsRes, daysRes, footprintRes] = await Promise.allSettled([
      callAuthedUnary(store, HistoryService.method.listVisits, {
        placeId: "",
        page: { limit: 100, cursor: "" },
      }),
      callAuthedUnary(store, HistoryService.method.getStats, {}),
      callAuthedUnary(store, HistoryService.method.listActiveDays, {
        year: 0,
        month: 0,
        timeZone: "",
      }),
      callAuthedUnary(store, FootprintService.method.getStats, { userId: "" }),
    ]);

    const visitsData = unwrapSettled(visitsRes);
    const allStatsData = unwrapSettled(allStatsRes);
    const daysData = unwrapSettled(daysRes);
    const footprintData = unwrapSettled(footprintRes);

    if (!visitsData && !allStatsData && !daysData && !footprintData) {
      const primaryErr =
        allStatsRes.status === "rejected"
          ? allStatsRes.reason
          : visitsRes.status === "rejected"
            ? visitsRes.reason
            : new RpcError("unavailable", "ヒートマップ情報の取得に失敗しました。");
      return emptyHeatmap(tf, metric, isMinor, footprintsErrorMessage(primaryErr));
    }

    const mappedVisits = (visitsData?.visits ?? []).map(mapVisitItem);
    let anchorMs = cachedLatestEpochMs;
    for (const v of mappedVisits) {
      if (v.arrivedAtMs > anchorMs) anchorMs = v.arrivedAtMs;
    }
    for (const d of daysData?.days ?? []) {
      const parsed = parseYmdUtcMs(d.date);
      if (parsed > anchorMs) anchorMs = parsed;
    }
    updateCachedLatestEpoch(anchorMs);

    let scopedStats: GetStatsResponse | null = allStatsData;
    let filteredVisits = mappedVisits;
    let filteredDays = daysData?.days ?? [];

    if (tf !== "all" && anchorMs > 0) {
      const days = tf === "7d" ? 7 : tf === "30d" ? 30 : 90;
      const fromMs = Math.max(1000, anchorMs - days * 86_400_000);
      const rangedRes = await callAuthedUnary(store, HistoryService.method.getStats, {
        from: epochMsToTimestamp(fromMs),
        to: epochMsToTimestamp(anchorMs),
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        return null;
      });
      if (rangedRes) {
        scopedStats = rangedRes;
      }
      filteredVisits = mappedVisits.filter(
        (v) => v.arrivedAtMs === 0 || (v.arrivedAtMs >= fromMs && v.arrivedAtMs <= anchorMs),
      );
      filteredDays = filteredDays.filter((d) => {
        const ms = parseYmdUtcMs(d.date);
        return ms === 0 || (ms >= fromMs && ms <= anchorMs);
      });
    }

    const regions = (footprintData?.regions ?? [])
      .map((r) => mapRegionStat(r))
      .filter((r) => r.id !== "");
    cacheRegions(regions);

    const totalDistanceMeters = finiteNum(scopedStats?.distanceMeters, 0);
    const byActivity: ActivityDistance[] = scopedStats?.byActivity ?? [];
    const totalActivityDist = Math.max(
      1,
      byActivity.reduce((acc, a) => acc + Math.max(0, finiteNum(a.distanceMeters, 0)), 0),
    );
    const activities: FootprintActivityStat[] = byActivity
      .map((a) => {
        const info = activityKeyLabel(a.activity);
        const dist = Math.max(0, finiteNum(a.distanceMeters, 0));
        const dur = safeInt(a.durationSeconds);
        return {
          activity: info.key,
          label: info.label,
          distanceMeters: dist,
          distanceLabel: formatDistanceMeters(dist),
          durationSeconds: dur,
          durationLabel: formatDurationSeconds(dur),
          sharePercent: Math.round((dist / totalActivityDist) * 100),
        };
      })
      .sort((a, b) => b.distanceMeters - a.distanceMeters);

    const hotspots = buildHotspots(filteredVisits, regions, metric);
    const activeDays: FootprintActiveDayItem[] = filteredDays
      .map((d) => ({
        date: d.date ?? "",
        topLocality: d.topLocality ?? "",
        distanceMeters: finiteNum(d.distanceMeters, 0),
        distanceLabel: formatDistanceMeters(d.distanceMeters),
        visitCount: safeInt(d.visitCount),
        newCellCount: safeInt(d.newCellCount),
      }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 14);

    const maxKmh = Math.round(finiteNum(scopedStats?.maxSpeedMps, 0) * 3.6);

    return {
      timeframe: tf,
      metric,
      totalDistanceMeters,
      totalDistanceLabel: formatDistanceMeters(totalDistanceMeters),
      visitCount: safeInt(scopedStats?.visitCount ?? filteredVisits.length),
      placeCount: safeInt(scopedStats?.placeCount),
      cellCount: Math.max(safeInt(scopedStats?.cellCount), safeInt(footprintData?.totalCellCount)),
      countryCount: safeInt(scopedStats?.countryCount ?? footprintData?.countryCount),
      regionCount: Math.max(safeInt(scopedStats?.regionCount), regions.length),
      maxSpeedKmhLabel: `${maxKmh} km/h`,
      activities,
      hotspots,
      activeDays,
      minorProtected: Boolean(isMinor),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyHeatmap(tf, metric, isMinor, footprintsErrorMessage(error));
  }
}

function emptyDetail(
  itemId: string,
  mode = "not_found",
  isMinor = false,
  error = "",
): FootprintDetailData {
  return {
    found: mode !== "not_found",
    mode,
    itemId,
    region: emptyRegionItem(),
    leaderboardScope: "friends",
    globalAllowed: !isMinor,
    minorSafetyNotice: isMinor
      ? "未成年保護モード: 公開ランキングを制限し、ともだち範囲のみ表示しています。"
      : "",
    leaderboardEntries: [],
    visits: [],
    selectedImport: emptyImportItem(),
    imports: [],
    suggestions: [],
    runningImportCount: 0,
    error,
  };
}

/** Loads detail for `/footprints/:id` — handles `import` hub, specific import jobs, or explored/locked regions. */
export async function footprintsLoadDetail(
  args: [string?, number?, boolean?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintDetailData> {
  const [rawItemId = "", _authGen = 0, isMinor = false, rawScope = "friends"] = args ?? [];
  const itemId = rawItemId.trim();
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyDetail(itemId, "not_found", isMinor, "ログインが必要です。");
  }
  syncAccountScope(ctx);

  const requestedGlobal = rawScope.trim().toLowerCase() === "global";
  const globalAllowed = !isMinor;
  const effectiveScope = requestedGlobal && globalAllowed ? "global" : "friends";
  const minorSafetyNotice =
    isMinor && requestedGlobal
      ? "18歳未満のアカウントでは「みんな」ランキングへの閲覧が制限されています。"
      : isMinor
        ? "未成年保護モードが有効です。"
        : "";

  const isImportHubAlias =
    itemId === "" || itemId === "import" || itemId === "imports" || itemId === "new";

  try {
    if (isImportHubAlias) {
      const [importsRes, suggestionsRes] = await Promise.allSettled([
        callAuthedUnary(store, ImportService.method.listImports, {
          page: { limit: 30, cursor: "" },
        }),
        callAuthedUnary(store, PlaceService.method.listPlaceSuggestions, {}),
      ]);
      const importsData = unwrapSettled(importsRes);
      const suggestionsData = unwrapSettled(suggestionsRes);
      if (!importsData && importsRes.status === "rejected") {
        return emptyDetail(
          itemId,
          "import_hub",
          isMinor,
          footprintsErrorMessage(importsRes.reason),
        );
      }
      const imports = (importsData?.imports ?? []).map(mapImportItem).filter((i) => i.id !== "");
      cacheImports(imports);
      const suggestions = (suggestionsData?.suggestions ?? [])
        .filter((s) => s.source === PlaceSuggestionSource.IMPORT)
        .map(mapImportSuggestion);
      return {
        ...emptyDetail("import", "import_hub", isMinor, ""),
        found: true,
        imports,
        selectedImport: imports[0] ?? emptyImportItem(),
        suggestions,
        runningImportCount: imports.filter((i) => i.isRunning).length,
      };
    }

    const [importsRes, statsRes] = await Promise.allSettled([
      callAuthedUnary(store, ImportService.method.listImports, {
        page: { limit: 30, cursor: "" },
      }),
      callAuthedUnary(store, FootprintService.method.getStats, { userId: "" }),
    ]);

    const importsData = unwrapSettled(importsRes);
    const statsData = unwrapSettled(statsRes);

    const imports = (importsData?.imports ?? []).map(mapImportItem).filter((i) => i.id !== "");
    cacheImports(imports);

    let matchedImport = imports.find((i) => i.id === itemId);

    const serverRegions = (statsData?.regions ?? [])
      .map((r) => mapRegionStat(r))
      .filter((r) => r.id !== "");
    cacheRegions(serverRegions);
    if (statsData?.world) {
      const worldItem = mapRegionStat(statsData.world);
      cachedRegions.set("world", {
        ...worldItem,
        id: "world",
        kind: "world",
        kindLabel: "世界",
        displayName: worldItem.displayName || "世界",
      });
    }

    let matchedRegion =
      serverRegions.find((r) => r.id === itemId) ??
      (itemId === "world" ? cachedRegions.get("world") : cachedRegions.get(itemId));
    if (!matchedRegion) {
      const tpl = REFERENCE_LOCKED_REGIONS.find((t) => t.id === itemId);
      if (tpl) {
        matchedRegion = buildLockedTemplateRegion(tpl);
        cachedRegions.set(matchedRegion.id, matchedRegion);
      }
    }

    if (!matchedImport && !matchedRegion) {
      const directImportRes = await callAuthedUnary(store, ImportService.method.getImport, {
        importId: itemId,
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        return null;
      });
      if (directImportRes?.import?.id) {
        matchedImport = mapImportItem(directImportRes.import);
        cacheImports([matchedImport]);
      }
    }

    if (matchedImport) {
      const suggestionsData = await callAuthedUnary(
        store,
        PlaceService.method.listPlaceSuggestions,
        {},
      ).catch((err) => {
        if (isBakeError(err)) throw err;
        return null;
      });
      const suggestions = (suggestionsData?.suggestions ?? [])
        .filter((s) => s.source === PlaceSuggestionSource.IMPORT && s.importId === matchedImport.id)
        .map(mapImportSuggestion);
      const mergedImports = imports.some((i) => i.id === matchedImport.id)
        ? imports
        : [matchedImport, ...imports];

      return {
        ...emptyDetail(itemId, "import_detail", isMinor, ""),
        found: true,
        selectedImport: matchedImport,
        imports: mergedImports,
        suggestions,
        runningImportCount: mergedImports.filter((i) => i.isRunning).length,
      };
    }

    const [boardRes, visitsRes] = await Promise.allSettled([
      callAuthedUnary(store, FootprintService.method.getLeaderboard, {
        regionId: itemId === "world" ? "" : itemId,
        scope: effectiveScope === "global" ? LeaderboardScope.GLOBAL : LeaderboardScope.FRIENDS,
        limit: 20,
      }),
      callAuthedUnary(store, HistoryService.method.listVisits, {
        placeId: "",
        page: { limit: 50, cursor: "" },
      }),
    ]);

    const boardData = unwrapSettled(boardRes);
    const visitsData = unwrapSettled(visitsRes);

    if (!matchedRegion && boardData?.region?.id) {
      const meta = mapRegionMeta(boardData.region);
      matchedRegion = {
        ...emptyRegionItem(),
        ...meta,
      };
    }

    if (!matchedRegion) {
      if (statsRes.status === "rejected") {
        return emptyDetail(itemId, "not_found", isMinor, footprintsErrorMessage(statsRes.reason));
      }
      return emptyDetail(itemId, "not_found", isMinor, "");
    }

    const allVisits = (visitsData?.visits ?? []).map(mapVisitItem);
    const needle = matchedRegion.displayName;
    const cleanNeedle = needle.replace(/[都道府県]$/, "");
    const regionVisits =
      matchedRegion.kind === "world" || matchedRegion.kind === "country"
        ? allVisits
        : allVisits.filter((v) => {
            if (
              (v.locality !== "" &&
                (v.locality.includes(needle) ||
                  needle.includes(v.locality) ||
                  (cleanNeedle !== "" && v.locality.includes(cleanNeedle)))) ||
              (v.name !== "" &&
                (v.name.includes(needle) || (cleanNeedle !== "" && v.name.includes(cleanNeedle))))
            ) {
              return true;
            }
            if (
              matchedRegion.centerLat !== 0 &&
              matchedRegion.centerLng !== 0 &&
              (v.lat !== 0 || v.lng !== 0)
            ) {
              return (
                Math.abs(v.lat - matchedRegion.centerLat) <= 1.2 &&
                Math.abs(v.lng - matchedRegion.centerLng) <= 1.2
              );
            }
            return false;
          });

    const leaderboardEntries = (boardData?.entries ?? []).map((e) =>
      mapLeaderboardRow(e, ctx.accountId),
    );

    return {
      found: true,
      mode: "region_detail",
      itemId,
      region: matchedRegion,
      leaderboardScope: effectiveScope,
      globalAllowed,
      minorSafetyNotice,
      leaderboardEntries,
      visits: regionVisits.slice(0, 20),
      selectedImport: emptyImportItem(),
      imports,
      suggestions: [],
      runningImportCount: imports.filter((i) => i.isRunning).length,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDetail(itemId, "not_found", isMinor, footprintsErrorMessage(error));
  }
}

/** Starts a new location history import job (`ImportService.StartImport`). */
export async function footprintsStartImport(
  args: [string?, boolean?, boolean?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsActionReply> {
  const [rawAssetId = "", shared = false, isMinor = false] = args ?? [];
  const assetId = rawAssetId.trim();
  if (!assetId) {
    return {
      ok: false,
      itemId: "",
      message: "",
      error: "アップロード済みのアセットIDを入力してください。",
    };
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, itemId: "", message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  try {
    const res = await callAuthedUnary(store, ImportService.method.startImport, {
      assetId,
      shared: Boolean(shared),
    });
    const mapped = mapImportItem(res.import);
    if (mapped.id) {
      cacheImports([mapped]);
    }
    const minorSuffix =
      isMinor && shared ? "（18歳未満の安全設定により共有範囲はともだちまでに制限されます）" : "";
    return {
      ok: true,
      itemId: mapped.id || assetId,
      message: `インポートを開始しました（${mapped.statusLabel}）${minorSuffix}`,
      error: "",
    };
  } catch (error) {
    return failureReply(error, assetId);
  }
}

/** Refreshes a single import job's progress and status (`ImportService.GetImport`). */
export async function footprintsRefreshImport(
  args: [string?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsActionReply> {
  const [rawImportId = ""] = args ?? [];
  const importId = rawImportId.trim();
  if (!importId) {
    return { ok: false, itemId: "", message: "", error: "インポートIDを指定してください。" };
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, itemId: importId, message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  try {
    const res = await callAuthedUnary(store, ImportService.method.getImport, { importId });
    const mapped = mapImportItem(res.import);
    if (mapped.id) {
      cacheImports([mapped]);
    }
    const pct = Math.round(mapped.progress * 100);
    return {
      ok: true,
      itemId: mapped.id || importId,
      message: `状態を更新しました: ${mapped.statusLabel}${mapped.isRunning ? ` (${pct}%)` : ""}`,
      error: "",
    };
  } catch (error) {
    return failureReply(error, importId);
  }
}

/** Updates whether an import's cells are shared according to footprints privacy (`SetImportShared`). */
export async function footprintsSetImportShared(
  args: [string?, boolean?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsActionReply> {
  const [rawImportId = "", shared = false] = args ?? [];
  const importId = rawImportId.trim();
  if (!importId) {
    return { ok: false, itemId: "", message: "", error: "インポートIDを指定してください。" };
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, itemId: importId, message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  try {
    const res = await callAuthedUnary(store, ImportService.method.setImportShared, {
      importId,
      shared: Boolean(shared),
    });
    const mapped = mapImportItem(res.import);
    if (mapped.id) {
      cacheImports([mapped]);
    }
    return {
      ok: true,
      itemId: mapped.id || importId,
      message: mapped.shared
        ? "このインポートのあしあとを友だちに共有する設定にしました。"
        : "このインポートのあしあとを自分だけの表示にしました。",
      error: "",
    };
  } catch (error) {
    return failureReply(error, importId);
  }
}

/** Cancels a queued or running import job (`ImportService.CancelImport`). */
export async function footprintsCancelImport(
  args: [string?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsActionReply> {
  const [rawImportId = ""] = args ?? [];
  const importId = rawImportId.trim();
  if (!importId) {
    return { ok: false, itemId: "", message: "", error: "インポートIDを指定してください。" };
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, itemId: importId, message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  try {
    const res = await callAuthedUnary(store, ImportService.method.cancelImport, { importId });
    const mapped = mapImportItem(res.import);
    if (mapped.id) {
      cacheImports([mapped]);
    }
    return {
      ok: true,
      itemId: mapped.id || importId,
      message: "インポートを中止しました。",
      error: "",
    };
  } catch (error) {
    return failureReply(error, importId);
  }
}

/** Undoes a completed import (`ImportService.UndoImport`). */
export async function footprintsUndoImport(
  args: [string?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsActionReply> {
  const [rawImportId = ""] = args ?? [];
  const importId = rawImportId.trim();
  if (!importId) {
    return { ok: false, itemId: "", message: "", error: "インポートIDを指定してください。" };
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, itemId: importId, message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  try {
    const res = await callAuthedUnary(store, ImportService.method.undoImport, { importId });
    const mapped = mapImportItem(res.import);
    if (mapped.id) {
      cacheImports([mapped]);
    }
    return {
      ok: true,
      itemId: mapped.id || importId,
      message: "インポートで追加されたマスと未登録の候補を取り消しました。",
      error: "",
    };
  } catch (error) {
    return failureReply(error, importId);
  }
}

/** Accepts an import place suggestion as a private place (`PlaceService.CreatePlace`). */
export async function footprintsAcceptImportSuggestion(
  args: [string?, string?, number?, number?, number?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsActionReply> {
  const [rawSuggestionId = "", rawName = "", rawLabel = PlaceLabel.CUSTOM, lat = 0, lng = 0] =
    args ?? [];
  const suggestionId = rawSuggestionId.trim();
  const name = rawName.trim();
  if (!suggestionId || !name) {
    return {
      ok: false,
      itemId: suggestionId,
      message: "",
      error: "場所の名前と候補IDを指定してください。",
    };
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, itemId: suggestionId, message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  try {
    const res = await callAuthedUnary(store, PlaceService.method.createPlace, {
      name,
      emoji: "",
      label: rawLabel || PlaceLabel.CUSTOM,
      center: { lat: finiteNum(lat, 0), lng: finiteNum(lng, 0) },
      radiusMeters: 0,
      visibility: Visibility.PRIVATE,
      category: "",
      photoAssetId: "",
      suggestionId,
    });
    return {
      ok: true,
      itemId: res.place?.id ?? suggestionId,
      message: `「${res.place?.name || name}」をマイプレイスに登録しました。`,
      error: "",
    };
  } catch (error) {
    return failureReply(error, suggestionId);
  }
}

/** Dismisses an import place suggestion so it is not offered again (`DismissPlaceSuggestion`). */
export async function footprintsDismissImportSuggestion(
  args: [string?] = [],
  store: Store,
  _storage: Storage,
): Promise<FootprintsActionReply> {
  const [rawSuggestionId = ""] = args ?? [];
  const suggestionId = rawSuggestionId.trim();
  if (!suggestionId) {
    return { ok: false, itemId: "", message: "", error: "候補IDを指定してください。" };
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, itemId: suggestionId, message: "", error: "ログインが必要です。" };
  }
  syncAccountScope(ctx);

  try {
    await callAuthedUnary(store, PlaceService.method.dismissPlaceSuggestion, { suggestionId });
    return {
      ok: true,
      itemId: suggestionId,
      message: "場所の候補を非表示にしました。",
      error: "",
    };
  } catch (error) {
    return failureReply(error, suggestionId);
  }
}

export const footprintsHandlers = {
  footprintsLoadHome,
  footprintsMarkRecapSeen,
  footprintsLoadFog,
  footprintsLoadHeatmap,
  footprintsLoadDetail,
  footprintsStartImport,
  footprintsRefreshImport,
  footprintsSetImportShared,
  footprintsCancelImport,
  footprintsUndoImport,
  footprintsAcceptImportSuggestion,
  footprintsDismissImportSuggestion,
} as const;
