import type { Storage, Store } from "../../../app.contract.d.ts";
import { Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  HistoryService,
  LocationService,
  type Place,
  PlaceLabel,
  PlaceService,
  type PlaceSuggestion,
  PlaceSuggestionSource,
  type Visit,
} from "../../../gen/tokuly/geo/v1/geo_pb.ts";
import { FriendService } from "../../../gen/tokuly/social/v1/social_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface PlaceItem {
  id: string;
  ownerId: string;
  name: string;
  emoji: string;
  labelKey: string;
  labelName: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  visibilityKey: string;
  visibilityLabel: string;
  address: string;
  category: string;
  categoryLabel: string;
  autoDetected: boolean;
  myVisitCount: number;
  myLastVisitMs: number;
  myLastVisitLabel: string;
  saved: boolean;
  isMine: boolean;
  photoUrl: string;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface PlaceSuggestionItem {
  suggestionKey: string;
  id: string;
  suggestedName: string;
  labelKey: string;
  labelName: string;
  emoji: string;
  lat: number;
  lng: number;
  visitCount: number;
  totalMinutes: number;
  durationLabel: string;
  source: string;
  address: string;
}

export interface PlaceVisitItem {
  id: string;
  placeId: string;
  placeName: string;
  name: string;
  locality: string;
  arrivedAtMs: number;
  arrivedAtLabel: string;
  departedAtMs: number;
  durationSeconds: number;
  durationLabel: string;
  checkIn: boolean;
  ongoing: boolean;
  message: string;
  withNamesSummary: string;
}

export interface PlaceSearchItem {
  key: string;
  placeId: string;
  isPlace: boolean;
  name: string;
  emoji: string;
  address: string;
  category: string;
  categoryLabel: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  distanceMeters: number;
  distanceLabel: string;
  saved: boolean;
  isMine: boolean;
  myVisitCount: number;
  friendsVisitedCount: number;
  friendsVisitedSummary: string;
  withinRadius: boolean;
}

export interface PlaceCategoryOption {
  key: string;
  label: string;
  count: number;
}

export interface PlaceRegularItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  visitCount: number;
  rank: number;
}

export interface PlaceFriendSummary {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
}

export interface PlacesListData {
  myPlaces: PlaceItem[];
  savedPlaces: PlaceItem[];
  recentVisits: PlaceVisitItem[];
  popularPlaces: PlaceSearchItem[];
  suggestions: PlaceSuggestionItem[];
  searchResults: PlaceSearchItem[];
  categories: PlaceCategoryOption[];
  hasMoreSaved: boolean;
  savedNextCursor: string;
  ownLat: number;
  ownLng: number;
  ownLocality: string;
  error: string;
}

export interface PlacesNearbyData {
  anchorLat: number;
  anchorLng: number;
  areaName: string;
  radiusMeters: number;
  results: PlaceSearchItem[];
  categories: PlaceCategoryOption[];
  error: string;
}

export interface PlaceDetailData {
  found: boolean;
  place: PlaceItem;
  totalVisitCount: number;
  badges: string[];
  regulars: PlaceRegularItem[];
  friendsVisited: PlaceFriendSummary[];
  visits: PlaceVisitItem[];
  friendCandidates: PlaceFriendSummary[];
  categories: PlaceCategoryOption[];
  canEdit: boolean;
  canSave: boolean;
  error: string;
}

export interface PlacesCategoriesData {
  categories: PlaceCategoryOption[];
  ownLat: number;
  ownLng: number;
  ownLocality: string;
  error: string;
}

export interface PlaceActionReply {
  ok: boolean;
  placeId: string;
  saved: boolean;
  message: string;
  error: string;
}

export interface PlaceCheckInReply {
  ok: boolean;
  visitId: string;
  placeId: string;
  placeName: string;
  message: string;
  arrivedAtLabel: string;
  error: string;
}

export interface PlaceLookupResult {
  ok: boolean;
  name: string;
  address: string;
  lat: number;
  lng: number;
  error: string;
}

const DEFAULT_LAT = 35.6595;
const DEFAULT_LNG = 139.7005;
const MIN_RADIUS_METERS = 25;
const MAX_RADIUS_METERS = 1000;
const DEFAULT_RADIUS_METERS = 100;
const NEARBY_THRESHOLD_METERS = 300;
const MAX_NAME_LENGTH = 60;
const MAX_CHECKIN_MESSAGE_LENGTH = 200;
const MAX_TAGGED_FRIENDS = 20;

const CATEGORY_LABELS_JA: Record<string, string> = {
  cafe: "カフェ",
  food: "ごはん",
  shop: "お店",
  park: "公園",
  station: "駅",
  school: "学校",
  fun: "あそび場",
  sports: "スポーツ",
  other: "その他",
};

const CANONICAL_CATEGORIES = [
  "cafe",
  "food",
  "shop",
  "park",
  "station",
  "school",
  "fun",
  "sports",
  "other",
] as const;

const BADGE_LABELS_JA: Record<string, string> = {
  GOOD_FOR_GROUPS: "👯 みんなで集まる場所",
  BEST_FRIENDS_HANG_HERE: "💜 親友のたまり場",
  LOYAL_REGULARS: "🔁 常連さんが多い",
};

const PLACES_ERROR_MESSAGES_JA: Record<string, string> = {
  INVALID_NAME: "名前は1〜60文字で入力してください。",
  INVALID_EMOJI: "このアイコンは使えません。",
  INVALID_LOCATION: "有効な緯度・経度を指定してください。",
  INVALID_RADIUS: "広さは25〜1000mの範囲で指定してください。",
  INVALID_LABEL: "場所の種別が正しくありません。",
  INVALID_VISIBILITY: "この公開範囲は選択できません。",
  INVALID_CATEGORY: "カテゴリの指定が正しくありません。",
  LABEL_TAKEN: "この種別（おうち・学校・職場）はすでに登録されています。",
  TOO_MANY_PLACES: "登録できる場所の上限に達しています。",
  TOO_MANY_SAVED: "お気に入りに登録できる場所の上限に達しています。",
  PLACE_NOT_FOUND: "この場所は見つかりませんでした。",
  SUGGESTION_NOT_FOUND: "このおすすめ場所は見つかりませんでした。",
  QUERY_TOO_LONG: "検索ワードが長すぎます。",
  MESSAGE_TOO_LONG: "ひとことは200文字以内で入力してください。",
  MISSING_TARGET: "チェックインする場所または位置を指定してください。",
  NOT_FRIENDS: "友達のみタグ付けできます。",
  TOO_MANY_USERS: "一緒にいる友達は20人まで選択できます。",
  ASSET_NOT_FOUND: "指定された画像が見つかりませんでした。",
  ASSET_WRONG_PURPOSE: "場所用の画像を指定してください。",
  ASSET_NOT_READY: "画像の処理がまだ完了していません。",
  ASSET_FAILED: "画像の処理に失敗しました。",
  ASSET_NOT_IMAGE: "画像ファイルのみ指定できます。",
};

let cachedPlaces = new Map<string, Place>();
let dismissedSuggestionKeys = new Set<string>();
let deletedPlaceIds = new Set<string>();
let lastOwnPosition: { lat: number; lng: number; locality: string } | null = null;

registerForget("places", () => {
  cachedPlaces = new Map();
  dismissedSuggestionKeys = new Set();
  deletedPlaceIds = new Set();
  lastOwnPosition = null;
});

/** Exposed for unit tests to verify `registerForget("places", ...)` resets in-memory caches. */
export function getPlacesRuntimeStatsForTests(): {
  cachedPlaces: number;
  dismissedSuggestions: number;
  deletedPlaceIds: number;
  hasLastPosition: boolean;
} {
  return {
    cachedPlaces: cachedPlaces.size,
    dismissedSuggestions: dismissedSuggestionKeys.size,
    deletedPlaceIds: deletedPlaceIds.size,
    hasLastPosition: lastOwnPosition !== null,
  };
}

function placesErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = PLACES_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function unwrapSettled<T>(result: PromiseSettledResult<T>): T | null {
  if (result.status === "fulfilled") return result.value;
  if (isBakeError(result.reason)) throw result.reason;
  return null;
}

function opaqueHash(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function labelMeta(label: PlaceLabel): { key: string; name: string; emoji: string } {
  switch (label) {
    case PlaceLabel.HOME:
      return { key: "home", name: "おうち", emoji: "🏠" };
    case PlaceLabel.SCHOOL:
      return { key: "school", name: "学校", emoji: "🏫" };
    case PlaceLabel.WORK:
      return { key: "work", name: "職場・バイト先", emoji: "💼" };
    default:
      return { key: "custom", name: "スポット", emoji: "📍" };
  }
}

function parsePlaceLabel(raw: string): PlaceLabel {
  switch (raw.trim().toLowerCase()) {
    case "home":
      return PlaceLabel.HOME;
    case "school":
      return PlaceLabel.SCHOOL;
    case "work":
      return PlaceLabel.WORK;
    default:
      return PlaceLabel.CUSTOM;
  }
}

function visibilityMeta(visibility: Visibility): { key: string; label: string } {
  switch (visibility) {
    case Visibility.PUBLIC:
      return { key: "public", label: "みんな" };
    case Visibility.FRIENDS:
      return { key: "friends", label: "ともだち" };
    default:
      return { key: "private", label: "じぶんだけ" };
  }
}

function parseVisibility(raw: string, label: PlaceLabel, isMinor: boolean): Visibility {
  if (label !== PlaceLabel.CUSTOM && label !== PlaceLabel.UNSPECIFIED) {
    return Visibility.PRIVATE;
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === "public") {
    return isMinor ? Visibility.FRIENDS : Visibility.PUBLIC;
  }
  if (normalized === "friends") {
    return Visibility.FRIENDS;
  }
  return Visibility.PRIVATE;
}

function categoryLabelOf(category: string): string {
  const clean = category.trim().toLowerCase();
  if (!clean) return "";
  return CATEGORY_LABELS_JA[clean] ?? category.trim();
}

function formatDurationJa(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${Math.max(1, mins)}分`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours}時間${remMins}分` : `${hours}時間`;
}

function formatDistanceJa(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return "";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(6_371_000 * c);
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function parseCsvIds(raw: string): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const id = part.trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique;
}

function emptyPlaceItem(): PlaceItem {
  return {
    id: "",
    ownerId: "",
    name: "",
    emoji: "📍",
    labelKey: "custom",
    labelName: "スポット",
    lat: 0,
    lng: 0,
    radiusMeters: DEFAULT_RADIUS_METERS,
    visibilityKey: "private",
    visibilityLabel: "じぶんだけ",
    address: "",
    category: "",
    categoryLabel: "",
    autoDetected: false,
    myVisitCount: 0,
    myLastVisitMs: 0,
    myLastVisitLabel: "",
    saved: false,
    isMine: false,
    photoUrl: "",
    createdAtMs: 0,
    createdAtLabel: "",
  };
}

function mapPlaceItem(place: Place, myAccountId: string): PlaceItem {
  const lMeta = labelMeta(place.label);
  const vMeta = visibilityMeta(place.visibility);
  const myLastVisitMs = timestampToEpochMs(place.myLastVisitAt);
  const createdAtMs = timestampToEpochMs(place.createdAt);
  const lat = Number.isFinite(place.center?.lat) ? (place.center?.lat ?? 0) : 0;
  const lng = Number.isFinite(place.center?.lng) ? (place.center?.lng ?? 0) : 0;
  const radius =
    Number.isFinite(place.radiusMeters) && place.radiusMeters > 0
      ? Math.round(place.radiusMeters)
      : DEFAULT_RADIUS_METERS;
  const category = (place.category ?? "").trim().toLowerCase();

  return {
    id: place.id ?? "",
    ownerId: place.ownerId ?? "",
    name: place.name ?? "",
    emoji: place.emoji || lMeta.emoji,
    labelKey: lMeta.key,
    labelName: lMeta.name,
    lat,
    lng,
    radiusMeters: radius,
    visibilityKey: vMeta.key,
    visibilityLabel: vMeta.label,
    address: place.address ?? "",
    category,
    categoryLabel: categoryLabelOf(category),
    autoDetected: Boolean(place.autoDetected),
    myVisitCount: safeInt(place.myVisitCount),
    myLastVisitMs,
    myLastVisitLabel: formatRelativeDate(myLastVisitMs),
    saved: Boolean(place.saved),
    isMine: Boolean(myAccountId) && place.ownerId === myAccountId,
    photoUrl: place.photo?.url ?? "",
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
  };
}

function mapSuggestionItem(s: PlaceSuggestion, accountId: string): PlaceSuggestionItem | null {
  if (!s.center || !isValidLatLng(s.center.lat, s.center.lng)) {
    return null;
  }
  const lMeta = labelMeta(s.suggestedLabel);
  const totalSeconds = safeInt(s.totalSeconds);
  const totalMinutes = Math.max(0, Math.round(totalSeconds / 60));
  const suggestionKey =
    s.id || opaqueHash(`${accountId}|${s.center.lat.toFixed(3)},${s.center.lng.toFixed(3)}`);
  return {
    suggestionKey,
    id: s.id ?? "",
    suggestedName: s.suggestedName || lMeta.name,
    labelKey: lMeta.key,
    labelName: lMeta.name,
    emoji: lMeta.emoji,
    lat: s.center.lat,
    lng: s.center.lng,
    visitCount: safeInt(s.visitCount),
    totalMinutes,
    durationLabel: formatDurationJa(totalSeconds),
    source: s.source === PlaceSuggestionSource.IMPORT ? "import" : "stays",
    address: s.address ?? "",
  };
}

function mapVisitItem(visit: Visit, isMinor: boolean, index: number): PlaceVisitItem {
  const arrivedAtMs = timestampToEpochMs(visit.arrivedAt);
  const departedAtMs = timestampToEpochMs(visit.departedAt);
  const durationSeconds = safeInt(visit.durationSeconds);
  const ongoing = Boolean(visit.arrivedAt && !visit.departedAt && !visit.checkIn);
  const durationLabel = visit.departedAt
    ? formatDurationJa(durationSeconds)
    : visit.checkIn && durationSeconds === 0
      ? "チェックイン"
      : "いまここ";
  const friends = (visit.withFriends ?? [])
    .filter((u) => !(isMinor && u.bot))
    .map((u) => u.displayName || u.handle || u.id)
    .filter((name) => name.length > 0);
  const placeName = visit.place?.name || visit.name || visit.locality || "スポット";

  return {
    id: visit.id || `visit-${index}-${arrivedAtMs}`,
    placeId: visit.place?.id ?? "",
    placeName,
    name: visit.name ?? "",
    locality: visit.locality ?? "",
    arrivedAtMs,
    arrivedAtLabel: formatRelativeDate(arrivedAtMs),
    departedAtMs,
    durationSeconds,
    durationLabel,
    checkIn: Boolean(visit.checkIn),
    ongoing,
    message: visit.message ?? "",
    withNamesSummary: friends.join("・"),
  };
}

function mapSearchItem(
  place: Place | undefined,
  rawName: string,
  rawAddress: string,
  posLat: number,
  posLng: number,
  rawDistanceMeters: number | undefined,
  friendsVisitedRaw: ReadonlyArray<{
    id: string;
    handle: string;
    displayName: string;
    bot: boolean;
  }>,
  anchorLat: number,
  anchorLng: number,
  hasAnchor: boolean,
  myAccountId: string,
  isMinor: boolean,
  fallbackIndex: number,
): PlaceSearchItem {
  const lMeta = place ? labelMeta(place.label) : labelMeta(PlaceLabel.CUSTOM);
  const lat = Number.isFinite(place?.center?.lat)
    ? (place?.center?.lat ?? 0)
    : Number.isFinite(posLat)
      ? posLat
      : 0;
  const lng = Number.isFinite(place?.center?.lng)
    ? (place?.center?.lng ?? 0)
    : Number.isFinite(posLng)
      ? posLng
      : 0;
  const radiusMeters =
    place && Number.isFinite(place.radiusMeters) && place.radiusMeters > 0
      ? Math.round(place.radiusMeters)
      : DEFAULT_RADIUS_METERS;
  const computedDist =
    typeof rawDistanceMeters === "number" && Number.isFinite(rawDistanceMeters)
      ? Math.round(rawDistanceMeters)
      : hasAnchor && (lat !== 0 || lng !== 0)
        ? haversineMeters(anchorLat, anchorLng, lat, lng)
        : 0;
  const visibleFriends = friendsVisitedRaw.filter((u) => !(isMinor && u.bot));
  const friendsNames = visibleFriends
    .map((u) => u.displayName || u.handle || u.id)
    .filter((name) => name.length > 0);
  const category = (place?.category ?? "").trim().toLowerCase();
  const id = place?.id ?? "";
  const name = place?.name || rawName || "スポット";
  const address = rawAddress || place?.address || "";

  return {
    key: id || `geo-${fallbackIndex}-${opaqueHash(`${name}|${lat}|${lng}`)}`,
    placeId: id,
    isPlace: Boolean(id),
    name,
    emoji: place ? place.emoji || lMeta.emoji : "🗾",
    address,
    category,
    categoryLabel: categoryLabelOf(category),
    lat,
    lng,
    radiusMeters,
    distanceMeters: computedDist,
    distanceLabel: computedDist > 0 || hasAnchor ? formatDistanceJa(computedDist) : "",
    saved: Boolean(place?.saved),
    isMine: Boolean(myAccountId && place?.ownerId === myAccountId),
    myVisitCount: safeInt(place?.myVisitCount),
    friendsVisitedCount: visibleFriends.length,
    friendsVisitedSummary:
      friendsNames.length > 0 ? `${friendsNames.slice(0, 3).join("・")}が訪問` : "",
    withinRadius: hasAnchor && computedDist <= Math.max(NEARBY_THRESHOLD_METERS, radiusMeters),
  };
}

function buildCategories(places: ReadonlyArray<{ category: string }>): PlaceCategoryOption[] {
  const counts = new Map<string, number>();
  for (const p of places) {
    const key = p.category.trim().toLowerCase();
    if (key) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const options: PlaceCategoryOption[] = CANONICAL_CATEGORIES.map((key) => ({
    key,
    label: categoryLabelOf(key),
    count: counts.get(key) ?? 0,
  }));
  for (const [key, count] of counts.entries()) {
    if (!CANONICAL_CATEGORIES.includes(key as (typeof CANONICAL_CATEGORIES)[number])) {
      options.push({ key, label: categoryLabelOf(key), count });
    }
  }
  return options;
}

function matchesCategory(itemCategory: string, selectedCategory: string): boolean {
  const cleanFilter = selectedCategory.trim().toLowerCase();
  if (!cleanFilter || cleanFilter === "all") return true;
  return itemCategory.trim().toLowerCase() === cleanFilter;
}

function emptyListData(error = ""): PlacesListData {
  return {
    myPlaces: [],
    savedPlaces: [],
    recentVisits: [],
    popularPlaces: [],
    suggestions: [],
    searchResults: [],
    categories: buildCategories([]),
    hasMoreSaved: false,
    savedNextCursor: "",
    ownLat: lastOwnPosition?.lat ?? DEFAULT_LAT,
    ownLng: lastOwnPosition?.lng ?? DEFAULT_LNG,
    ownLocality: lastOwnPosition?.locality ?? "",
    error,
  };
}

function emptyNearbyData(radiusMeters = 500, error = ""): PlacesNearbyData {
  return {
    anchorLat: lastOwnPosition?.lat ?? DEFAULT_LAT,
    anchorLng: lastOwnPosition?.lng ?? DEFAULT_LNG,
    areaName: lastOwnPosition?.locality ?? "",
    radiusMeters,
    results: [],
    categories: buildCategories([]),
    error,
  };
}

function emptyDetailData(error = ""): PlaceDetailData {
  return {
    found: false,
    place: emptyPlaceItem(),
    totalVisitCount: 0,
    badges: [],
    regulars: [],
    friendsVisited: [],
    visits: [],
    friendCandidates: [],
    categories: buildCategories([]),
    canEdit: false,
    canSave: false,
    error,
  };
}

async function resolveOwnPosition(
  store: Store,
): Promise<{ lat: number; lng: number; locality: string }> {
  try {
    const res = await callAuthedUnary(store, LocationService.method.getMyLocation, {});
    const pos = res.location?.position;
    if (pos && isValidLatLng(pos.lat, pos.lng) && (pos.lat !== 0 || pos.lng !== 0)) {
      lastOwnPosition = {
        lat: pos.lat,
        lng: pos.lng,
        locality: res.location?.locality ?? "",
      };
      return lastOwnPosition;
    }
  } catch (err) {
    if (isBakeError(err)) throw err;
  }
  if (lastOwnPosition) return lastOwnPosition;
  return { lat: DEFAULT_LAT, lng: DEFAULT_LNG, locality: "" };
}

/** Loads saved, personal, recent, popular, suggested, and searched places with category counts. */
export async function placesLoadList(
  args: [number?, string?, string?, string?, boolean?] = [],
  store: Store,
  _storage: Storage,
): Promise<PlacesListData> {
  const [, _tab = "mine", rawQuery = "", rawCategory = "all", isMinor = false] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyListData("ログインが必要です。");
  }

  const cleanQuery = rawQuery.trim();
  const cleanCategory = rawCategory.trim().toLowerCase();

  try {
    const [myRes, savedRes, sugRes, visitsRes, myLocRes, textSearchRes] = await Promise.allSettled([
      callAuthedUnary(store, PlaceService.method.listMyPlaces, {}),
      callAuthedUnary(store, PlaceService.method.listSavedPlaces, {
        page: { limit: 30, cursor: "" },
      }),
      callAuthedUnary(store, PlaceService.method.listPlaceSuggestions, {}),
      callAuthedUnary(store, HistoryService.method.listVisits, {
        placeId: "",
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, LocationService.method.getMyLocation, {}),
      cleanQuery
        ? callAuthedUnary(store, PlaceService.method.searchPlaces, {
            query: cleanQuery,
            limit: 20,
          })
        : Promise.resolve(null),
    ]);

    const myData = unwrapSettled(myRes);
    const savedData = unwrapSettled(savedRes);
    const sugData = unwrapSettled(sugRes);
    const visitsData = unwrapSettled(visitsRes);
    const myLocData = unwrapSettled(myLocRes);
    const textSearchData = unwrapSettled(textSearchRes);

    if (!myData && !savedData && !visitsData) {
      const errReason =
        myRes.status === "rejected"
          ? myRes.reason
          : savedRes.status === "rejected"
            ? savedRes.reason
            : visitsRes.status === "rejected"
              ? visitsRes.reason
              : new RpcError("unavailable", "場所情報の取得に失敗しました。");
      return emptyListData(placesErrorMessage(errReason));
    }

    const locPos = myLocData?.location?.position;
    if (locPos && isValidLatLng(locPos.lat, locPos.lng) && (locPos.lat !== 0 || locPos.lng !== 0)) {
      lastOwnPosition = {
        lat: locPos.lat,
        lng: locPos.lng,
        locality: myLocData?.location?.locality ?? "",
      };
    }

    const ownLat = lastOwnPosition?.lat ?? DEFAULT_LAT;
    const ownLng = lastOwnPosition?.lng ?? DEFAULT_LNG;
    const ownLocality = lastOwnPosition?.locality ?? "";

    const nearRes = await callAuthedUnary(store, PlaceService.method.searchPlaces, {
      query: "",
      near: { lat: ownLat, lng: ownLng },
      limit: 20,
    }).catch((err) => {
      if (isBakeError(err)) throw err;
      return null;
    });

    const allMyPlaces: PlaceItem[] = [];
    for (const p of myData?.places ?? []) {
      if (!p.id || deletedPlaceIds.has(p.id)) continue;
      cachedPlaces.set(p.id, p);
      allMyPlaces.push(mapPlaceItem(p, ctx.accountId));
    }

    const allSavedPlaces: PlaceItem[] = [];
    for (const p of savedData?.places ?? []) {
      if (!p.id || deletedPlaceIds.has(p.id)) continue;
      cachedPlaces.set(p.id, p);
      allSavedPlaces.push(mapPlaceItem(p, ctx.accountId));
    }

    const categories = buildCategories([...allMyPlaces, ...allSavedPlaces]);

    const myPlaces = allMyPlaces.filter((p) => matchesCategory(p.category, cleanCategory));
    const savedPlaces = allSavedPlaces.filter((p) => matchesCategory(p.category, cleanCategory));

    const recentVisits = (visitsData?.visits ?? [])
      .filter((v) => !(v.place?.id && deletedPlaceIds.has(v.place.id)))
      .map((v, visitIdx) => mapVisitItem(v, Boolean(isMinor), visitIdx));

    const popularMap = new Map<string, PlaceSearchItem>();
    let idx = 0;
    for (const r of nearRes?.results ?? []) {
      const rp = r.place;
      if (!rp?.id || deletedPlaceIds.has(rp.id)) continue;
      cachedPlaces.set(rp.id, rp);
      if (
        rp.label === PlaceLabel.HOME ||
        rp.label === PlaceLabel.SCHOOL ||
        rp.label === PlaceLabel.WORK
      ) {
        continue;
      }
      const item = mapSearchItem(
        r.place,
        r.name,
        r.address,
        r.position?.lat ?? 0,
        r.position?.lng ?? 0,
        r.distanceMeters,
        r.friendsVisited ?? [],
        ownLat,
        ownLng,
        true,
        ctx.accountId,
        Boolean(isMinor),
        idx,
      );
      idx += 1;
      if (matchesCategory(item.category, cleanCategory)) {
        popularMap.set(item.placeId, item);
      }
    }
    for (const p of [...allSavedPlaces, ...allMyPlaces]) {
      if (!p.id || popularMap.has(p.id) || p.labelKey !== "custom") continue;
      if (!matchesCategory(p.category, cleanCategory)) continue;
      const dist = p.lat !== 0 || p.lng !== 0 ? haversineMeters(ownLat, ownLng, p.lat, p.lng) : 0;
      popularMap.set(p.id, {
        key: p.id,
        placeId: p.id,
        isPlace: true,
        name: p.name,
        emoji: p.emoji,
        address: p.address,
        category: p.category,
        categoryLabel: p.categoryLabel,
        lat: p.lat,
        lng: p.lng,
        radiusMeters: p.radiusMeters,
        distanceMeters: dist,
        distanceLabel: formatDistanceJa(dist),
        saved: p.saved,
        isMine: p.isMine,
        myVisitCount: p.myVisitCount,
        friendsVisitedCount: 0,
        friendsVisitedSummary: "",
        withinRadius: dist <= Math.max(NEARBY_THRESHOLD_METERS, p.radiusMeters),
      });
    }
    const popularPlaces = [...popularMap.values()].sort(
      (a, b) =>
        b.friendsVisitedCount * 10 + b.myVisitCount - (a.friendsVisitedCount * 10 + a.myVisitCount),
    );

    const suggestions: PlaceSuggestionItem[] = [];
    const seenSuggestionKeys = new Set<string>();
    for (const rawSug of sugData?.suggestions ?? []) {
      const mapped = mapSuggestionItem(rawSug, ctx.accountId);
      if (!mapped) continue;
      if (dismissedSuggestionKeys.has(mapped.suggestionKey)) continue;
      if (seenSuggestionKeys.has(mapped.suggestionKey)) continue;
      seenSuggestionKeys.add(mapped.suggestionKey);
      suggestions.push(mapped);
    }

    const searchResults: PlaceSearchItem[] = [];
    if (textSearchData) {
      let sIdx = 0;
      for (const r of textSearchData.results ?? []) {
        if (r.place?.id && deletedPlaceIds.has(r.place.id)) continue;
        if (r.place?.id) cachedPlaces.set(r.place.id, r.place);
        const mapped = mapSearchItem(
          r.place,
          r.name,
          r.address,
          r.position?.lat ?? 0,
          r.position?.lng ?? 0,
          r.distanceMeters,
          r.friendsVisited ?? [],
          ownLat,
          ownLng,
          false,
          ctx.accountId,
          Boolean(isMinor),
          sIdx,
        );
        sIdx += 1;
        if (matchesCategory(mapped.category, cleanCategory)) {
          searchResults.push(mapped);
        }
      }
    }

    return {
      myPlaces,
      savedPlaces,
      recentVisits,
      popularPlaces,
      suggestions,
      searchResults,
      categories,
      hasMoreSaved: Boolean(savedData?.page?.hasMore),
      savedNextCursor: savedData?.page?.nextCursor ?? "",
      ownLat,
      ownLng,
      ownLocality,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyListData(placesErrorMessage(error));
  }
}

/** Discovers nearby spots and places around the device or chosen coordinates with radius and category filters. */
export async function placesLoadNearby(
  args: [number?, string?, number?, number?, number?, string?, boolean?] = [],
  store: Store,
  _storage: Storage,
): Promise<PlacesNearbyData> {
  const [
    ,
    rawQuery = "",
    rawRadius = 500,
    rawLat = 0,
    rawLng = 0,
    rawCategory = "all",
    isMinor = false,
  ] = args ?? [];

  const radiusFilter = Number.isFinite(rawRadius) && rawRadius >= 0 ? Math.round(rawRadius) : 500;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyNearbyData(radiusFilter, "ログインが必要です。");
  }

  try {
    const hasCustomAnchor = (rawLat !== 0 || rawLng !== 0) && isValidLatLng(rawLat, rawLng);
    const resolved = hasCustomAnchor
      ? { lat: rawLat, lng: rawLng, locality: "" }
      : await resolveOwnPosition(store);

    const anchorLat = resolved.lat;
    const anchorLng = resolved.lng;
    const cleanQuery = rawQuery.trim();
    const cleanCategory = rawCategory.trim().toLowerCase();

    const [searchRes, geocodeRes, myRes] = await Promise.allSettled([
      callAuthedUnary(store, PlaceService.method.searchPlaces, {
        query: cleanQuery,
        near: { lat: anchorLat, lng: anchorLng },
        limit: 30,
      }),
      callAuthedUnary(store, PlaceService.method.reverseGeocode, {
        position: { lat: anchorLat, lng: anchorLng },
        language: "ja",
      }),
      callAuthedUnary(store, PlaceService.method.listMyPlaces, {}),
    ]);

    const searchData = unwrapSettled(searchRes);
    const geocodeData = unwrapSettled(geocodeRes);
    const myData = unwrapSettled(myRes);

    if (!searchData && !myData && searchRes.status === "rejected") {
      return emptyNearbyData(radiusFilter, placesErrorMessage(searchRes.reason));
    }

    const items: PlaceSearchItem[] = [];
    const seenPlaceIds = new Set<string>();
    let idx = 0;

    for (const r of searchData?.results ?? []) {
      if (r.place?.id && deletedPlaceIds.has(r.place.id)) continue;
      if (r.place?.id) {
        cachedPlaces.set(r.place.id, r.place);
        seenPlaceIds.add(r.place.id);
      }
      const mapped = mapSearchItem(
        r.place,
        r.name,
        r.address,
        r.position?.lat ?? 0,
        r.position?.lng ?? 0,
        r.distanceMeters,
        r.friendsVisited ?? [],
        anchorLat,
        anchorLng,
        true,
        ctx.accountId,
        Boolean(isMinor),
        idx,
      );
      idx += 1;
      items.push(mapped);
    }

    for (const p of myData?.places ?? []) {
      if (!p.id || deletedPlaceIds.has(p.id) || seenPlaceIds.has(p.id)) continue;
      cachedPlaces.set(p.id, p);
      const pLat = Number.isFinite(p.center?.lat) ? (p.center?.lat ?? 0) : 0;
      const pLng = Number.isFinite(p.center?.lng) ? (p.center?.lng ?? 0) : 0;
      if (cleanQuery) {
        const hay = `${p.name} ${p.address} ${p.category}`.toLowerCase();
        if (!hay.includes(cleanQuery.toLowerCase())) continue;
      }
      items.push(
        mapSearchItem(
          p,
          p.name,
          p.address,
          pLat,
          pLng,
          undefined,
          [],
          anchorLat,
          anchorLng,
          true,
          ctx.accountId,
          Boolean(isMinor),
          idx,
        ),
      );
      idx += 1;
    }

    const categories = buildCategories(items);

    const filtered = items
      .filter((item) => matchesCategory(item.category, cleanCategory))
      .filter((item) => radiusFilter <= 0 || item.distanceMeters <= radiusFilter)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    const areaParts = [
      geocodeData?.result?.name,
      geocodeData?.result?.locality,
      geocodeData?.result?.region,
    ].filter((part, i, arr): part is string => Boolean(part) && arr.indexOf(part) === i);
    const areaName = areaParts.join("・") || resolved.locality;

    return {
      anchorLat,
      anchorLng,
      areaName,
      radiusMeters: radiusFilter,
      results: filtered,
      categories,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyNearbyData(radiusFilter, placesErrorMessage(error));
  }
}

/** Loads a single place card, visit history, regulars, friend candidates, and category options. */
export async function placesLoadDetail(
  args: [number?, string?, boolean?] = [],
  store: Store,
  _storage: Storage,
): Promise<PlaceDetailData> {
  const [, rawPlaceId = "", isMinor = false] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyDetailData("ログインが必要です。");
  }

  const placeId = rawPlaceId.trim();
  if (!placeId) {
    return emptyDetailData("場所IDが指定されていません。");
  }
  if (deletedPlaceIds.has(placeId)) {
    return emptyDetailData("");
  }

  try {
    const [placeRes, visitsRes, friendsRes] = await Promise.allSettled([
      callAuthedUnary(store, PlaceService.method.getPlace, { placeId }),
      callAuthedUnary(store, HistoryService.method.listVisits, {
        placeId,
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, FriendService.method.listFriends, {
        page: { limit: 50, cursor: "" },
      }),
    ]);

    if (placeRes.status === "rejected") {
      if (isBakeError(placeRes.reason)) throw placeRes.reason;
      if (placeRes.reason instanceof RpcError && placeRes.reason.code === "not_found") {
        return emptyDetailData("");
      }
      return emptyDetailData(placesErrorMessage(placeRes.reason));
    }

    const placeData = placeRes.value;
    const rawPlace = placeData.place;
    if (!rawPlace?.id) {
      return emptyDetailData("");
    }

    cachedPlaces.set(rawPlace.id, rawPlace);
    const mappedPlace = mapPlaceItem(rawPlace, ctx.accountId);

    const visitsData = unwrapSettled(visitsRes);
    const friendsData = unwrapSettled(friendsRes);

    const badges = (placeData.badges ?? [])
      .map((code) => BADGE_LABELS_JA[code] ?? "")
      .filter((label) => label.length > 0);

    const regulars: PlaceRegularItem[] = [];
    for (const reg of placeData.regulars ?? []) {
      if (!reg.user) continue;
      if (isMinor && reg.user.bot && reg.user.id !== ctx.accountId) continue;
      regulars.push({
        userId: reg.user.id ?? "",
        handle: reg.user.handle ?? "",
        displayName: reg.user.displayName || reg.user.handle || reg.user.id || "ユーザー",
        avatarUrl: reg.user.avatar?.url ?? "",
        visitCount: safeInt(reg.visitCount),
        rank: safeInt(reg.rank),
      });
    }

    const friendsVisited: PlaceFriendSummary[] = [];
    for (const u of placeData.friendsVisited ?? []) {
      if (isMinor && u.bot && u.id !== ctx.accountId) continue;
      friendsVisited.push({
        userId: u.id ?? "",
        handle: u.handle ?? "",
        displayName: u.displayName || u.handle || u.id || "友達",
        avatarUrl: u.avatar?.url ?? "",
      });
    }

    const visits = (visitsData?.visits ?? []).map((v, visitIdx) =>
      mapVisitItem(v, Boolean(isMinor), visitIdx),
    );

    const friendCandidates: PlaceFriendSummary[] = [];
    for (const f of friendsData?.friends ?? []) {
      const fu = f.user;
      if (!fu?.id) continue;
      if (isMinor && fu.bot) continue;
      friendCandidates.push({
        userId: fu.id,
        handle: fu.handle ?? "",
        displayName: f.nickname || fu.displayName || fu.handle || fu.id,
        avatarUrl: fu.avatar?.url ?? "",
      });
    }

    return {
      found: true,
      place: mappedPlace,
      totalVisitCount: safeInt(placeData.totalVisitCount),
      badges,
      regulars,
      friendsVisited,
      visits,
      friendCandidates,
      categories: buildCategories([mappedPlace]),
      canEdit: mappedPlace.isMine,
      canSave: !mappedPlace.isMine,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDetailData(placesErrorMessage(error));
  }
}

/** Loads available place categories and the user's anchor coordinates for place creation. */
export async function placesLoadCategories(
  _args: [number?] = [],
  store: Store,
  _storage: Storage,
): Promise<PlacesCategoriesData> {
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      categories: buildCategories([]),
      ownLat: DEFAULT_LAT,
      ownLng: DEFAULT_LNG,
      ownLocality: "",
      error: "ログインが必要です。",
    };
  }

  try {
    const [myRes, savedRes, myLocRes] = await Promise.allSettled([
      callAuthedUnary(store, PlaceService.method.listMyPlaces, {}),
      callAuthedUnary(store, PlaceService.method.listSavedPlaces, {
        page: { limit: 30, cursor: "" },
      }),
      callAuthedUnary(store, LocationService.method.getMyLocation, {}),
    ]);

    const myData = unwrapSettled(myRes);
    const savedData = unwrapSettled(savedRes);
    const myLocData = unwrapSettled(myLocRes);

    const allPlaces = [...(myData?.places ?? []), ...(savedData?.places ?? [])].map((p) =>
      mapPlaceItem(p, ctx.accountId),
    );
    const pos = myLocData?.location?.position;
    if (pos && isValidLatLng(pos.lat, pos.lng) && (pos.lat !== 0 || pos.lng !== 0)) {
      lastOwnPosition = {
        lat: pos.lat,
        lng: pos.lng,
        locality: myLocData?.location?.locality ?? "",
      };
    }

    return {
      categories: buildCategories(allPlaces),
      ownLat: lastOwnPosition?.lat ?? DEFAULT_LAT,
      ownLng: lastOwnPosition?.lng ?? DEFAULT_LNG,
      ownLocality: lastOwnPosition?.locality ?? "",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      categories: buildCategories([]),
      ownLat: lastOwnPosition?.lat ?? DEFAULT_LAT,
      ownLng: lastOwnPosition?.lng ?? DEFAULT_LNG,
      ownLocality: lastOwnPosition?.locality ?? "",
      error: placesErrorMessage(error),
    };
  }
}

/** Creates a new place via PlaceService.CreatePlace. */
export async function placesCreate(
  args: [
    string,
    string?,
    string?,
    string?,
    number?,
    number?,
    number?,
    string?,
    string?,
    string?,
    boolean?,
  ],
  store: Store,
  _storage: Storage,
): Promise<PlaceActionReply> {
  const [
    rawName = "",
    rawEmoji = "",
    rawLabelKey = "custom",
    rawCategory = "",
    rawLat = 0,
    rawLng = 0,
    rawRadius = DEFAULT_RADIUS_METERS,
    rawVisibilityKey = "private",
    rawPhotoAssetId = "",
    rawSuggestionId = "",
    isMinor = false,
  ] = args ?? [];

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, placeId: "", saved: false, message: "", error: "ログインが必要です。" };
  }

  const name = rawName.trim();
  if (!name || name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      placeId: "",
      saved: false,
      message: "",
      error: "名前は1〜60文字で入力してください。",
    };
  }

  const label = parsePlaceLabel(rawLabelKey);
  const emoji = rawEmoji.trim() || labelMeta(label).emoji;
  const category = rawCategory.trim().toLowerCase();
  const radius =
    typeof rawRadius === "number" && Number.isFinite(rawRadius) && rawRadius > 0
      ? Math.round(rawRadius)
      : DEFAULT_RADIUS_METERS;
  if (radius < MIN_RADIUS_METERS || radius > MAX_RADIUS_METERS) {
    return {
      ok: false,
      placeId: "",
      saved: false,
      message: "",
      error: "広さは25〜1000mの範囲で指定してください。",
    };
  }

  let lat = typeof rawLat === "number" && Number.isFinite(rawLat) ? rawLat : Number.NaN;
  let lng = typeof rawLng === "number" && Number.isFinite(rawLng) ? rawLng : Number.NaN;
  if (lat === 0 && lng === 0) {
    const pos = await resolveOwnPosition(store);
    lat = pos.lat;
    lng = pos.lng;
  }
  if (!isValidLatLng(lat, lng)) {
    return {
      ok: false,
      placeId: "",
      saved: false,
      message: "",
      error: "有効な緯度・経度を指定してください。",
    };
  }

  const visibility = parseVisibility(rawVisibilityKey, label, Boolean(isMinor));
  const suggestionId = rawSuggestionId.trim();

  try {
    const res = await callAuthedUnary(store, PlaceService.method.createPlace, {
      name,
      emoji,
      label,
      center: { lat, lng },
      radiusMeters: radius,
      visibility,
      category,
      photoAssetId: rawPhotoAssetId.trim(),
      suggestionId,
    });

    const created = res.place;
    if (created?.id) {
      deletedPlaceIds.delete(created.id);
      cachedPlaces.set(created.id, created);
    }
    const sugHash = opaqueHash(`${ctx.accountId}|${lat.toFixed(3)},${lng.toFixed(3)}`);
    dismissedSuggestionKeys.add(sugHash);
    if (suggestionId) {
      dismissedSuggestionKeys.add(suggestionId);
    }

    return {
      ok: true,
      placeId: created?.id ?? "",
      saved: Boolean(created?.saved),
      message: `「${created?.name || name}」を登録しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      placeId: "",
      saved: false,
      message: "",
      error: placesErrorMessage(error),
    };
  }
}

/** Updates an existing place via PlaceService.UpdatePlace. */
export async function placesUpdate(
  args: [string, string, string?, string?, string?, number?, number?, number?, string?, boolean?],
  store: Store,
  _storage: Storage,
): Promise<PlaceActionReply> {
  const [
    rawPlaceId = "",
    rawName = "",
    rawEmoji = "",
    rawLabelKey = "custom",
    rawCategory = "",
    rawLat = 0,
    rawLng = 0,
    rawRadius = DEFAULT_RADIUS_METERS,
    rawVisibilityKey = "private",
    isMinor = false,
  ] = args ?? [];

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, placeId: "", saved: false, message: "", error: "ログインが必要です。" };
  }

  const placeId = rawPlaceId.trim();
  if (!placeId) {
    return {
      ok: false,
      placeId: "",
      saved: false,
      message: "",
      error: "場所IDが指定されていません。",
    };
  }

  const name = rawName.trim();
  if (!name || name.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      placeId,
      saved: false,
      message: "",
      error: "名前は1〜60文字で入力してください。",
    };
  }

  const label = parsePlaceLabel(rawLabelKey);
  const emoji = rawEmoji.trim() || labelMeta(label).emoji;
  const category = rawCategory.trim().toLowerCase();
  const radius =
    typeof rawRadius === "number" && Number.isFinite(rawRadius) && rawRadius > 0
      ? Math.round(rawRadius)
      : DEFAULT_RADIUS_METERS;
  if (radius < MIN_RADIUS_METERS || radius > MAX_RADIUS_METERS) {
    return {
      ok: false,
      placeId,
      saved: false,
      message: "",
      error: "広さは25〜1000mの範囲で指定してください。",
    };
  }

  const hasCoords =
    typeof rawLat === "number" && typeof rawLng === "number" && (rawLat !== 0 || rawLng !== 0);
  if (hasCoords && !isValidLatLng(rawLat, rawLng)) {
    return {
      ok: false,
      placeId,
      saved: false,
      message: "",
      error: "有効な緯度・経度を指定してください。",
    };
  }

  const visibility = parseVisibility(rawVisibilityKey, label, Boolean(isMinor));

  try {
    const res = await callAuthedUnary(store, PlaceService.method.updatePlace, {
      placeId,
      name,
      emoji,
      label,
      center: hasCoords ? { lat: rawLat, lng: rawLng } : undefined,
      radiusMeters: radius,
      visibility,
      category,
    });

    if (res.place?.id) {
      cachedPlaces.set(res.place.id, res.place);
    }

    return {
      ok: true,
      placeId: res.place?.id || placeId,
      saved: Boolean(res.place?.saved),
      message: `「${res.place?.name || name}」を保存しました。`,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      placeId,
      saved: false,
      message: "",
      error: placesErrorMessage(error),
    };
  }
}

/** Deletes a place owned by the user via PlaceService.DeletePlace. */
export async function placesDelete(
  args: [string],
  store: Store,
  _storage: Storage,
): Promise<PlaceActionReply> {
  const [rawPlaceId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, placeId: "", saved: false, message: "", error: "ログインが必要です。" };
  }

  const placeId = rawPlaceId.trim();
  if (!placeId) {
    return {
      ok: false,
      placeId: "",
      saved: false,
      message: "",
      error: "削除する場所IDが指定されていません。",
    };
  }

  try {
    await callAuthedUnary(store, PlaceService.method.deletePlace, { placeId });
    deletedPlaceIds.add(placeId);
    cachedPlaces.delete(placeId);
    return {
      ok: true,
      placeId,
      saved: false,
      message: "場所を削除しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      placeId,
      saved: false,
      message: "",
      error: placesErrorMessage(error),
    };
  }
}

/** Toggles saved/favorite state via PlaceService.SavePlace / UnsavePlace. */
export async function placesToggleSave(
  args: [string, boolean],
  store: Store,
  _storage: Storage,
): Promise<PlaceActionReply> {
  const [rawPlaceId = "", nextSaved = true] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, placeId: "", saved: false, message: "", error: "ログインが必要です。" };
  }

  const placeId = rawPlaceId.trim();
  if (!placeId) {
    return {
      ok: false,
      placeId: "",
      saved: false,
      message: "",
      error: "場所IDが指定されていません。",
    };
  }

  try {
    if (nextSaved) {
      await callAuthedUnary(store, PlaceService.method.savePlace, { placeId });
    } else {
      await callAuthedUnary(store, PlaceService.method.unsavePlace, { placeId });
    }

    const existing = cachedPlaces.get(placeId);
    if (existing) {
      cachedPlaces.set(placeId, { ...existing, saved: Boolean(nextSaved) });
    }

    return {
      ok: true,
      placeId,
      saved: Boolean(nextSaved),
      message: nextSaved ? "お気に入りに追加しました。" : "お気に入りから外しました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      placeId,
      saved: !nextSaved,
      message: "",
      error: placesErrorMessage(error),
    };
  }
}

/** Checks in at a place ID or coordinates via PlaceService.CheckIn. */
export async function placesCheckIn(
  args: [string?, number?, number?, string?, string?, number?],
  store: Store,
  _storage: Storage,
): Promise<PlaceCheckInReply> {
  const [rawPlaceId = "", rawLat = 0, rawLng = 0, rawMessage = "", withUserIdsCsv = "", nowMs = 0] =
    args ?? [];

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      visitId: "",
      placeId: "",
      placeName: "",
      message: "",
      arrivedAtLabel: "",
      error: "ログインが必要です。",
    };
  }

  const cleanMessage = rawMessage.trim();
  if (cleanMessage.length > MAX_CHECKIN_MESSAGE_LENGTH) {
    return {
      ok: false,
      visitId: "",
      placeId: rawPlaceId.trim(),
      placeName: "",
      message: "",
      arrivedAtLabel: "",
      error: "ひとことは200文字以内で入力してください。",
    };
  }

  const withUserIds = parseCsvIds(withUserIdsCsv);
  if (withUserIds.length > MAX_TAGGED_FRIENDS) {
    return {
      ok: false,
      visitId: "",
      placeId: rawPlaceId.trim(),
      placeName: "",
      message: "",
      arrivedAtLabel: "",
      error: "一緒にいる友達は20人まで選択できます。",
    };
  }

  const placeId = rawPlaceId.trim();

  try {
    let where:
      | { case: "placeId"; value: string }
      | { case: "position"; value: { lat: number; lng: number } };

    if (placeId) {
      where = { case: "placeId", value: placeId };
    } else {
      let lat = typeof rawLat === "number" && Number.isFinite(rawLat) ? rawLat : Number.NaN;
      let lng = typeof rawLng === "number" && Number.isFinite(rawLng) ? rawLng : Number.NaN;
      if (lat === 0 && lng === 0) {
        const pos = await resolveOwnPosition(store);
        lat = pos.lat;
        lng = pos.lng;
      }
      if (!isValidLatLng(lat, lng)) {
        return {
          ok: false,
          visitId: "",
          placeId: "",
          placeName: "",
          message: "",
          arrivedAtLabel: "",
          error: "有効な緯度・経度を指定してください。",
        };
      }
      where = { case: "position", value: { lat, lng } };
    }

    const res = await callAuthedUnary(store, PlaceService.method.checkIn, {
      where,
      message: cleanMessage,
      withUserIds,
    });

    const visit = res.visit;
    const arrivedMs =
      timestampToEpochMs(visit?.arrivedAt) ||
      (typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs > 0 ? nowMs : 0);
    const resolvedPlaceName = visit?.place?.name || visit?.name || visit?.locality || "現在地";
    const resolvedPlaceId = visit?.place?.id || placeId;

    return {
      ok: true,
      visitId: visit?.id ?? "",
      placeId: resolvedPlaceId,
      placeName: resolvedPlaceName,
      message: `「${resolvedPlaceName}」にチェックインしました！`,
      arrivedAtLabel: formatRelativeDate(arrivedMs),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      visitId: "",
      placeId,
      placeName: "",
      message: "",
      arrivedAtLabel: "",
      error: placesErrorMessage(error),
    };
  }
}

/** Dismisses a frequent-stay or import place suggestion. */
export async function placesDismissSuggestion(
  args: [string?, string?],
  store: Store,
  _storage: Storage,
): Promise<PlaceActionReply> {
  const [rawSuggestionId = "", rawSuggestionKey = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, placeId: "", saved: false, message: "", error: "ログインが必要です。" };
  }

  const suggestionId = rawSuggestionId.trim();
  const suggestionKey = rawSuggestionKey.trim();

  try {
    if (suggestionId) {
      await callAuthedUnary(store, PlaceService.method.dismissPlaceSuggestion, { suggestionId });
      dismissedSuggestionKeys.add(suggestionId);
    }
    if (suggestionKey) {
      dismissedSuggestionKeys.add(suggestionKey);
    }
    return {
      ok: true,
      placeId: "",
      saved: false,
      message: "おすすめを非表示にしました。",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      placeId: "",
      saved: false,
      message: "",
      error: placesErrorMessage(error),
    };
  }
}

/** Looks up coordinates from an address/spot query or reverse-geocodes coordinates into an area name. */
export async function placesLookupSpot(
  args: [string?, number?, number?],
  store: Store,
  _storage: Storage,
): Promise<PlaceLookupResult> {
  const [rawQuery = "", rawLat = 0, rawLng = 0] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      name: "",
      address: "",
      lat: DEFAULT_LAT,
      lng: DEFAULT_LNG,
      error: "ログインが必要です。",
    };
  }

  const query = rawQuery.trim();

  try {
    if (query) {
      const res = await callAuthedUnary(store, PlaceService.method.searchPlaces, {
        query,
        limit: 5,
      });
      const first = (res.results ?? []).find(
        (r) =>
          (r.place?.center && isValidLatLng(r.place.center.lat, r.place.center.lng)) ||
          (r.position && isValidLatLng(r.position.lat, r.position.lng)),
      );
      if (!first) {
        return {
          ok: false,
          name: "",
          address: "",
          lat: rawLat || DEFAULT_LAT,
          lng: rawLng || DEFAULT_LNG,
          error: "該当する場所や住所が見つかりませんでした。",
        };
      }
      const pos = first.place?.center ?? first.position;
      return {
        ok: true,
        name: first.place?.name || first.name || query,
        address: first.address || first.place?.address || "",
        lat: pos?.lat ?? DEFAULT_LAT,
        lng: pos?.lng ?? DEFAULT_LNG,
        error: "",
      };
    }

    const pos =
      (rawLat !== 0 || rawLng !== 0) && isValidLatLng(rawLat, rawLng)
        ? { lat: rawLat, lng: rawLng }
        : await resolveOwnPosition(store);

    const geoRes = await callAuthedUnary(store, PlaceService.method.reverseGeocode, {
      position: { lat: pos.lat, lng: pos.lng },
      language: "ja",
    });
    const parts = [geoRes.result?.name, geoRes.result?.locality, geoRes.result?.region].filter(
      (part, i, arr): part is string => Boolean(part) && arr.indexOf(part) === i,
    );
    const area = parts.join("・");

    return {
      ok: true,
      name: geoRes.result?.name ?? "",
      address: area,
      lat: pos.lat,
      lng: pos.lng,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      name: "",
      address: "",
      lat: rawLat || DEFAULT_LAT,
      lng: rawLng || DEFAULT_LNG,
      error: placesErrorMessage(error),
    };
  }
}

export const placesHandlers = {
  placesLoadList,
  placesLoadNearby,
  placesLoadDetail,
  placesLoadCategories,
  placesCreate,
  placesUpdate,
  placesDelete,
  placesToggleSave,
  placesCheckIn,
  placesDismissSuggestion,
  placesLookupSpot,
} as const;
