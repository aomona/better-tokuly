import type { Storage, Store } from "../../../app.contract.d.ts";
import {
  Activity,
  FootprintService,
  type FriendLocation,
  type Gathering,
  GhostMode,
  LocationService,
  PlaceService,
  SafetyService,
  type Sos,
  TravelMode,
  type Trip,
  TripService,
  TripStatus,
} from "../../../gen/tokuly/geo/v1/geo_pb.ts";
import { AccountService } from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import { MomentService } from "../../../gen/tokuly/moments/v1/moments_pb.ts";
import {
  type Bump,
  type Friend,
  FriendService,
  InteractionService,
  MapReactionKind,
} from "../../../gen/tokuly/social/v1/social_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface MapFriendPosition {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  lat: number;
  lng: number;
  accuracyMeters: number;
  speedMps: number;
  activity: string;
  precision: string;
  locality: string;
  placeName: string;
  placeEmoji: string;
  batteryPercent: number;
  charging: boolean;
  online: boolean;
  sleeping: boolean;
  sharingPaused: boolean;
  tripId: string;
  statusEmoji: string;
  statusText: string;
  recordedAtMs: number;
  recordedAtLabel: string;
}

export interface MapDashboardData {
  sharing: boolean;
  ghostMode: string;
  ghostUntilMs: number;
  ownLat: number;
  ownLng: number;
  ownLocality: string;
  ownUpdatedLabel: string;
  friends: MapFriendPosition[];
  gatheringCount: number;
  tripCount: number;
  activeSosId: string;
  activeSosMessage: string;
  friendSosCount: number;
  bumpCount: number;
  error: string;
}

export interface MapActionReply {
  ok: boolean;
  itemId: string;
  message: string;
  error: string;
}

export interface MapGatheringMemberItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  arrivedAtMs: number;
  arrivedAtLabel: string;
}

export interface MapGatheringItem {
  id: string;
  placeName: string;
  lat: number;
  lng: number;
  memberCount: number;
  startedAtMs: number;
  startedAtLabel: string;
  atPrivatePlace: boolean;
  memberNamesSummary: string;
  memberIdsCsv: string;
  members: MapGatheringMemberItem[];
}

export interface MapLiveShareItem {
  id: string;
  label: string;
  url: string;
  expiresAtMs: number;
  expiresAtLabel: string;
  viewCount: number;
}

export interface MapGatheringsData {
  gatherings: MapGatheringItem[];
  liveShares: MapLiveShareItem[];
  selected: MapGatheringItem;
  found: boolean;
  error: string;
}

export interface MapTripItem {
  id: string;
  userId: string;
  userHandle: string;
  userDisplayName: string;
  destinationName: string;
  destinationKind: string;
  destinationLat: number;
  destinationLng: number;
  mode: string;
  status: string;
  startedAtMs: number;
  startedAtLabel: string;
  etaMs: number;
  etaLabel: string;
  endedAtMs: number;
  distanceRemainingMeters: number;
  notifyOnArrival: boolean;
  isMine: boolean;
}

export interface MapTripTargetOption {
  id: string;
  kind: string;
  label: string;
  subtitle: string;
}

export interface MapTripsData {
  trips: MapTripItem[];
  selected: MapTripItem;
  found: boolean;
  targets: MapTripTargetOption[];
  error: string;
}

export interface MapSosItem {
  id: string;
  userId: string;
  userHandle: string;
  userDisplayName: string;
  message: string;
  startedAtMs: number;
  startedAtLabel: string;
  lat: number;
  lng: number;
  locality: string;
  notifiedCount: number;
  isMine: boolean;
}

export interface MapSosData {
  mine: MapSosItem;
  hasMine: boolean;
  friends: MapSosItem[];
  friendTargets: MapTripTargetOption[];
  error: string;
}

export interface MapBumpItem {
  id: string;
  partnerId: string;
  partnerHandle: string;
  partnerDisplayName: string;
  placeName: string;
  lat: number;
  lng: number;
  pairCount: number;
  friendRequestCreated: boolean;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface MapBumpsData {
  bumps: MapBumpItem[];
  error: string;
}

export interface MapBumpActionResult {
  ok: boolean;
  matched: boolean;
  bumpId: string;
  partnerName: string;
  partnerHandle: string;
  placeName: string;
  pairCount: number;
  friendRequestCreated: boolean;
  message: string;
  error: string;
}

export interface MapLayerItem {
  id: string;
  title: string;
  subtitle: string;
  enabled: boolean;
  count: number;
  routePath: string;
}

export interface MapLayersData {
  mapStyle: string;
  distanceUnit: string;
  layers: MapLayerItem[];
  error: string;
}

const DEFAULT_LAT = 35.6595;
const DEFAULT_LNG = 139.7006;
const DEFAULT_ENABLED_LAYERS = [
  "friends",
  "moments",
  "footprints",
  "gatherings",
  "trips",
  "places",
];

let localSequence = 0;
let lastOwnPosition: { lat: number; lng: number; accuracyMeters: number } | null = null;
let cachedGatherings = new Map<string, Gathering>();
let cachedBumps: MapBumpItem[] = [];
let enabledLayers = new Set<string>(DEFAULT_ENABLED_LAYERS);
let cachedMapStyle = "tokuly";
let cachedDistanceUnit = "km";

registerForget("map", () => {
  localSequence = 0;
  lastOwnPosition = null;
  cachedGatherings = new Map();
  cachedBumps = [];
  enabledLayers = new Set(DEFAULT_ENABLED_LAYERS);
  cachedMapStyle = "tokuly";
  cachedDistanceUnit = "km";
});

function nextLocalSequence(): bigint {
  localSequence += 1;
  return BigInt(localSequence);
}

function epochMsToTimestamp(ms: number): { seconds: bigint; nanos: number } | undefined {
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  const wholeSeconds = Math.floor(ms / 1000);
  const nanos = Math.max(0, Math.floor((ms - wholeSeconds * 1000) * 1_000_000));
  return { seconds: BigInt(wholeSeconds), nanos };
}

function parseCsvIds(raw: string): string[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function activityLabel(activity: Activity): string {
  switch (activity) {
    case Activity.STILL:
      return "stay";
    case Activity.WALKING:
      return "walk";
    case Activity.RUNNING:
      return "run";
    case Activity.CYCLING:
      return "bicycle";
    case Activity.DRIVING:
      return "drive";
    case Activity.TRAIN:
      return "train";
    case Activity.FLYING:
      return "flight";
    case Activity.BOAT:
      return "boat";
    default:
      return "unknown";
  }
}

function parseActivity(raw: string): Activity {
  switch (raw.trim().toLowerCase()) {
    case "still":
    case "stay":
      return Activity.STILL;
    case "walking":
    case "walk":
      return Activity.WALKING;
    case "running":
    case "run":
      return Activity.RUNNING;
    case "cycling":
    case "bicycle":
      return Activity.CYCLING;
    case "driving":
    case "drive":
      return Activity.DRIVING;
    case "train":
    case "transit":
      return Activity.TRAIN;
    case "flying":
    case "flight":
      return Activity.FLYING;
    case "boat":
      return Activity.BOAT;
    default:
      return Activity.STILL;
  }
}

function ghostModeToString(mode: GhostMode): string {
  switch (mode) {
    case GhostMode.PRECISE:
      return "precise";
    case GhostMode.BLURRED:
      return "blurred";
    case GhostMode.FROZEN:
      return "frozen";
    default:
      return "precise";
  }
}

function travelModeToString(mode: TravelMode): string {
  switch (mode) {
    case TravelMode.WALK:
      return "walk";
    case TravelMode.BICYCLE:
      return "bicycle";
    case TravelMode.DRIVE:
      return "drive";
    case TravelMode.TRANSIT:
      return "transit";
    default:
      return "walk";
  }
}

function parseTravelMode(raw: string): TravelMode {
  switch (raw.trim().toLowerCase()) {
    case "bicycle":
    case "bike":
      return TravelMode.BICYCLE;
    case "drive":
    case "car":
      return TravelMode.DRIVE;
    case "transit":
    case "train":
      return TravelMode.TRANSIT;
    default:
      return TravelMode.WALK;
  }
}

function tripStatusToString(status: TripStatus): string {
  switch (status) {
    case TripStatus.ACTIVE:
      return "active";
    case TripStatus.ARRIVED:
      return "arrived";
    case TripStatus.CANCELLED:
      return "cancelled";
    default:
      return "active";
  }
}

function friendLabel(
  friend: Friend | undefined,
  fallbackId: string,
): {
  handle: string;
  displayName: string;
  avatarUrl: string;
} {
  const handle = friend?.user?.handle ?? "";
  const displayName =
    friend?.nickname || friend?.user?.displayName || friend?.user?.handle || fallbackId;
  const avatarUrl = friend?.user?.avatar?.url ?? "";
  return { handle, displayName, avatarUrl };
}

function mapFriendLocation(
  loc: FriendLocation,
  friendsById: Map<string, Friend>,
): MapFriendPosition {
  const info = friendLabel(friendsById.get(loc.userId), loc.userId);
  const recordedAtMs = timestampToEpochMs(loc.recordedAt);
  return {
    userId: loc.userId ?? "",
    handle: info.handle,
    displayName: info.displayName,
    avatarUrl: info.avatarUrl,
    lat: Number.isFinite(loc.position?.lat) ? (loc.position?.lat ?? 0) : 0,
    lng: Number.isFinite(loc.position?.lng) ? (loc.position?.lng ?? 0) : 0,
    accuracyMeters: Number.isFinite(loc.accuracyMeters) ? loc.accuracyMeters : 0,
    speedMps: Number.isFinite(loc.speedMps) ? loc.speedMps : 0,
    activity: activityLabel(loc.activity),
    precision: loc.sharingPaused ? "paused" : ghostModeToString(loc.precision),
    locality: loc.locality ?? "",
    placeName: loc.placeName ?? "",
    placeEmoji: loc.placeEmoji ?? "",
    batteryPercent:
      typeof loc.batteryPercent === "number" && Number.isFinite(loc.batteryPercent)
        ? Math.trunc(loc.batteryPercent)
        : -1,
    charging: Boolean(loc.charging),
    online: Boolean(loc.online),
    sleeping: Boolean(loc.sleeping),
    sharingPaused: Boolean(loc.sharingPaused),
    tripId: loc.tripId ?? "",
    statusEmoji: loc.status?.emoji ?? "",
    statusText: loc.status?.text ?? "",
    recordedAtMs,
    recordedAtLabel: formatRelativeDate(recordedAtMs),
  };
}

function emptyGatheringItem(): MapGatheringItem {
  return {
    id: "",
    placeName: "",
    lat: 0,
    lng: 0,
    memberCount: 0,
    startedAtMs: 0,
    startedAtLabel: "",
    atPrivatePlace: false,
    memberNamesSummary: "",
    memberIdsCsv: "",
    members: [],
  };
}

function mapGatheringItem(g: Gathering): MapGatheringItem {
  const startedAtMs = timestampToEpochMs(g.startedAt);
  const members: MapGatheringMemberItem[] = (g.members ?? []).map((m) => {
    const arrivedAtMs = timestampToEpochMs(m.arrivedAt);
    return {
      userId: m.user?.id ?? "",
      handle: m.user?.handle ?? "",
      displayName: m.user?.displayName || m.user?.handle || m.user?.id || "",
      avatarUrl: m.user?.avatar?.url ?? "",
      arrivedAtMs,
      arrivedAtLabel: formatRelativeDate(arrivedAtMs),
    };
  });
  const memberNamesSummary = members
    .map((m) => m.displayName)
    .filter((name) => name.length > 0)
    .join("・");
  const memberIdsCsv = members
    .map((m) => m.userId)
    .filter((id) => id.length > 0)
    .join(",");
  return {
    id: g.id ?? "",
    placeName: g.placeName ?? "",
    lat: Number.isFinite(g.center?.lat) ? (g.center?.lat ?? 0) : 0,
    lng: Number.isFinite(g.center?.lng) ? (g.center?.lng ?? 0) : 0,
    memberCount: members.length,
    startedAtMs,
    startedAtLabel: formatRelativeDate(startedAtMs),
    atPrivatePlace: Boolean(g.atPrivatePlace),
    memberNamesSummary,
    memberIdsCsv,
    members,
  };
}

function emptyTripItem(): MapTripItem {
  return {
    id: "",
    userId: "",
    userHandle: "",
    userDisplayName: "",
    destinationName: "",
    destinationKind: "",
    destinationLat: 0,
    destinationLng: 0,
    mode: "walk",
    status: "active",
    startedAtMs: 0,
    startedAtLabel: "",
    etaMs: 0,
    etaLabel: "",
    endedAtMs: 0,
    distanceRemainingMeters: 0,
    notifyOnArrival: false,
    isMine: false,
  };
}

function mapTripItem(trip: Trip, myAccountId: string): MapTripItem {
  const startedAtMs = timestampToEpochMs(trip.startedAt);
  const etaMs = timestampToEpochMs(trip.eta);
  const endedAtMs = timestampToEpochMs(trip.endedAt);
  const targetCase = trip.destination?.target?.case ?? "";
  const resolvedLat = trip.destination?.resolved?.lat;
  const resolvedLng = trip.destination?.resolved?.lng;
  const pointLat =
    trip.destination?.target?.case === "position" ? trip.destination.target.value.lat : undefined;
  const pointLng =
    trip.destination?.target?.case === "position" ? trip.destination.target.value.lng : undefined;
  const destLat = Number.isFinite(resolvedLat)
    ? (resolvedLat ?? 0)
    : Number.isFinite(pointLat)
      ? (pointLat ?? 0)
      : 0;
  const destLng = Number.isFinite(resolvedLng)
    ? (resolvedLng ?? 0)
    : Number.isFinite(pointLng)
      ? (pointLng ?? 0)
      : 0;

  return {
    id: trip.id ?? "",
    userId: trip.user?.id ?? "",
    userHandle: trip.user?.handle ?? "",
    userDisplayName: trip.user?.displayName || trip.user?.handle || trip.user?.id || "",
    destinationName: trip.destination?.name ?? "",
    destinationKind:
      targetCase === "userId" ? "friend" : targetCase === "placeId" ? "place" : "point",
    destinationLat: destLat,
    destinationLng: destLng,
    mode: travelModeToString(trip.mode),
    status: tripStatusToString(trip.status),
    startedAtMs,
    startedAtLabel: formatRelativeDate(startedAtMs),
    etaMs,
    etaLabel: formatRelativeDate(etaMs),
    endedAtMs,
    distanceRemainingMeters: Number.isFinite(trip.distanceRemainingMeters)
      ? trip.distanceRemainingMeters
      : 0,
    notifyOnArrival: Boolean(trip.notifyOnArrival),
    isMine: Boolean(myAccountId) && trip.user?.id === myAccountId,
  };
}

function emptySosItem(): MapSosItem {
  return {
    id: "",
    userId: "",
    userHandle: "",
    userDisplayName: "",
    message: "",
    startedAtMs: 0,
    startedAtLabel: "",
    lat: 0,
    lng: 0,
    locality: "",
    notifiedCount: 0,
    isMine: false,
  };
}

function mapSosItem(sos: Sos, myAccountId: string): MapSosItem {
  const startedAtMs = timestampToEpochMs(sos.startedAt);
  return {
    id: sos.id ?? "",
    userId: sos.user?.id ?? "",
    userHandle: sos.user?.handle ?? "",
    userDisplayName: sos.user?.displayName || sos.user?.handle || sos.user?.id || "",
    message: sos.message ?? "",
    startedAtMs,
    startedAtLabel: formatRelativeDate(startedAtMs),
    lat: Number.isFinite(sos.location?.position?.lat) ? (sos.location?.position?.lat ?? 0) : 0,
    lng: Number.isFinite(sos.location?.position?.lng) ? (sos.location?.position?.lng ?? 0) : 0,
    locality: sos.location?.locality ?? "",
    notifiedCount: (sos.notifiedUserIds ?? []).length,
    isMine: Boolean(myAccountId) && sos.user?.id === myAccountId,
  };
}

function mapBumpItem(bump: Bump, myAccountId: string): MapBumpItem {
  const other =
    (bump.participants ?? []).find((p) => p.id !== myAccountId) ?? (bump.participants ?? [])[0];
  const createdAtMs = timestampToEpochMs(bump.createdAt);
  return {
    id: bump.id ?? "",
    partnerId: other?.id ?? "",
    partnerHandle: other?.handle ?? "",
    partnerDisplayName: other?.displayName || other?.handle || other?.id || "ユーザー",
    placeName: bump.placeName ?? "",
    lat: Number.isFinite(bump.location?.lat) ? (bump.location?.lat ?? 0) : 0,
    lng: Number.isFinite(bump.location?.lng) ? (bump.location?.lng ?? 0) : 0,
    pairCount: safeInt(bump.pairCount),
    friendRequestCreated: Boolean(bump.friendRequestCreated),
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
  };
}

function unwrapSettled<T>(result: PromiseSettledResult<T>): T | null {
  if (result.status === "fulfilled") return result.value;
  if (isBakeError(result.reason)) throw result.reason;
  return null;
}

function failureReply(error: unknown): MapActionReply {
  if (isBakeError(error)) throw error;
  return {
    ok: false,
    itemId: "",
    message: "",
    error: toUserErrorMessage(error),
  };
}

function emptyDashboard(error = ""): MapDashboardData {
  return {
    sharing: false,
    ghostMode: "precise",
    ghostUntilMs: 0,
    ownLat: 0,
    ownLng: 0,
    ownLocality: "",
    ownUpdatedLabel: "",
    friends: [],
    gatheringCount: 0,
    tripCount: 0,
    activeSosId: "",
    activeSosMessage: "",
    friendSosCount: 0,
    bumpCount: 0,
    error,
  };
}

/** Loads the live map dashboard: friend pins, own location, ghost mode, and active counts. */
export async function mapLoadDashboard(
  _args: [number?, boolean?] = [],
  store: Store,
  _storage: Storage,
): Promise<MapDashboardData> {
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return emptyDashboard("ログインが必要です。");
  }

  try {
    const [locRes, myLocRes, ghostRes, friendsRes, gatheringsRes, tripsRes, sosRes, bumpsRes] =
      await Promise.allSettled([
        callAuthedUnary(store, LocationService.method.listFriendLocations, {}),
        callAuthedUnary(store, LocationService.method.getMyLocation, {}),
        callAuthedUnary(store, LocationService.method.getGhostSettings, {}),
        callAuthedUnary(store, FriendService.method.listFriends, {
          page: { limit: 100, cursor: "" },
        }),
        callAuthedUnary(store, LocationService.method.listGatherings, {}),
        callAuthedUnary(store, TripService.method.listActiveTrips, {}),
        callAuthedUnary(store, SafetyService.method.getActiveSos, {}),
        callAuthedUnary(store, InteractionService.method.listBumps, {
          withUserId: "",
          page: { limit: 10, cursor: "" },
        }),
      ]);

    const locData = unwrapSettled(locRes);
    const myLocData = unwrapSettled(myLocRes);
    const ghostData = unwrapSettled(ghostRes);
    const friendsData = unwrapSettled(friendsRes);
    const gatheringsData = unwrapSettled(gatheringsRes);
    const tripsData = unwrapSettled(tripsRes);
    const sosData = unwrapSettled(sosRes);
    const bumpsData = unwrapSettled(bumpsRes);

    if (!locData && !myLocData && !ghostData) {
      const primaryErr =
        locRes.status === "rejected"
          ? locRes.reason
          : myLocRes.status === "rejected"
            ? myLocRes.reason
            : ghostRes.status === "rejected"
              ? ghostRes.reason
              : new RpcError("unavailable", "マップ情報の取得に失敗しました。");
      return emptyDashboard(toUserErrorMessage(primaryErr));
    }

    if (locRes.status === "rejected") {
      const reason = locRes.reason;
      if (!(reason instanceof RpcError) || reason.code !== "not_found") {
        return emptyDashboard(toUserErrorMessage(reason));
      }
    }

    const friendsById = new Map<string, Friend>();
    for (const friend of friendsData?.friends ?? []) {
      if (friend.user?.id) {
        friendsById.set(friend.user.id, friend);
      }
    }

    const friends = (locData?.locations ?? [])
      .map((loc) => mapFriendLocation(loc, friendsById))
      .sort((a, b) => b.recordedAtMs - a.recordedAtMs);

    const ownPos = myLocData?.location?.position;
    const ownLat = Number.isFinite(ownPos?.lat) ? (ownPos?.lat ?? 0) : (lastOwnPosition?.lat ?? 0);
    const ownLng = Number.isFinite(ownPos?.lng) ? (ownPos?.lng ?? 0) : (lastOwnPosition?.lng ?? 0);
    if (ownPos && Number.isFinite(ownPos.lat) && Number.isFinite(ownPos.lng)) {
      lastOwnPosition = {
        lat: ownPos.lat,
        lng: ownPos.lng,
        accuracyMeters: Number.isFinite(myLocData?.location?.accuracyMeters)
          ? (myLocData?.location?.accuracyMeters ?? 15)
          : 15,
      };
    }

    const ownRecordedMs = timestampToEpochMs(myLocData?.location?.recordedAt);
    const sharing = Boolean(myLocData?.sharing);
    const rawGhostMode = ghostData?.everyone?.mode ?? GhostMode.PRECISE;
    const ghostMode =
      myLocData && !sharing && rawGhostMode === GhostMode.PRECISE
        ? "paused"
        : ghostModeToString(rawGhostMode);

    return {
      sharing,
      ghostMode,
      ghostUntilMs: timestampToEpochMs(ghostData?.everyone?.until),
      ownLat,
      ownLng,
      ownLocality: myLocData?.location?.locality ?? "",
      ownUpdatedLabel: formatRelativeDate(ownRecordedMs),
      friends,
      gatheringCount: (gatheringsData?.gatherings ?? []).length,
      tripCount: (tripsData?.trips ?? []).length,
      activeSosId: sosData?.mine?.id ?? "",
      activeSosMessage: sosData?.mine?.message ?? "",
      friendSosCount: (sosData?.friends ?? []).length,
      bumpCount: (bumpsData?.bumps ?? []).length,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return emptyDashboard(toUserErrorMessage(error));
  }
}

/** Switches ghost/sharing mode (`precise`, `blurred`, `frozen`, or `paused`). */
export async function mapSetSharingMode(
  args: [string, number?, string?, number?],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [rawMode = "", rawDuration = 0, targetUserIdsCsv = "", nowMs = 0] = args ?? [];
  const mode = rawMode.trim().toLowerCase();

  try {
    if (mode === "paused" || mode === "stopped" || mode === "off") {
      await callAuthedUnary(store, LocationService.method.stopSharing, {
        stoppedAt: epochMsToTimestamp(nowMs),
        sequence: nextLocalSequence(),
      });
      return {
        ok: true,
        itemId: "paused",
        message: "位置情報の共有を一時停止しました。",
        error: "",
      };
    }

    let protoMode: GhostMode;
    let label: string;
    if (mode === "precise" || mode === "on" || mode === "resume") {
      protoMode = GhostMode.PRECISE;
      label = "精密な現在地を共有中に切り替えました。";
    } else if (mode === "blurred" || mode === "fuzzy") {
      protoMode = GhostMode.BLURRED;
      label = "あいまい（ぼかし）モードに切り替えました。";
    } else if (mode === "frozen") {
      protoMode = GhostMode.FROZEN;
      label = "フリーズモードに切り替えました。";
    } else {
      return {
        ok: false,
        itemId: "",
        message: "",
        error: "共有モードが正しくありません。",
      };
    }

    const durationSeconds = Number.isFinite(rawDuration)
      ? Math.max(0, Math.min(Math.trunc(rawDuration), 30 * 24 * 60 * 60))
      : 0;
    const userIds = parseCsvIds(targetUserIdsCsv);

    await callAuthedUnary(store, LocationService.method.setGhostMode, {
      userIds,
      mode: protoMode,
      durationSeconds,
    });

    return {
      ok: true,
      itemId: ghostModeToString(protoMode),
      message: label,
      error: "",
    };
  } catch (error) {
    return failureReply(error);
  }
}

/** Uploads a location sample via LocationService.ReportLocations. */
export async function mapReportLocation(
  args: [number, number, number?, string?, number?],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [lat, lng, rawAccuracy = 15, activity = "still", nowMs = 0] = args ?? [];
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return {
      ok: false,
      itemId: "",
      message: "",
      error: "有効な緯度・経度を指定してください。",
    };
  }

  const accuracyMeters =
    Number.isFinite(rawAccuracy) && rawAccuracy > 0 ? Math.min(rawAccuracy, 5000) : 15;

  try {
    const res = await callAuthedUnary(store, LocationService.method.reportLocations, {
      samples: [
        {
          position: { lat, lng },
          accuracyMeters,
          recordedAt: epochMsToTimestamp(nowMs),
          activity: parseActivity(activity),
          mocked: false,
          foreground: true,
          sequence: nextLocalSequence(),
        },
      ],
    });

    lastOwnPosition = { lat, lng, accuracyMeters };
    const accepted = safeInt(res.acceptedCount);
    return {
      ok: true,
      itemId: String(accepted),
      message: `現在地を送信しました（受付: ${accepted}件）。`,
      error: "",
    };
  } catch (error) {
    return failureReply(error);
  }
}

/** Loads active friend gatherings and live shares. */
export async function mapLoadGatherings(
  args: [number?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<MapGatheringsData> {
  const [, detailId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      gatherings: [],
      liveShares: [],
      selected: emptyGatheringItem(),
      found: false,
      error: "ログインが必要です。",
    };
  }

  try {
    const [gatherRes, shareRes] = await Promise.allSettled([
      callAuthedUnary(store, LocationService.method.listGatherings, {}),
      callAuthedUnary(store, LocationService.method.listLiveShares, {}),
    ]);

    const gatherData = unwrapSettled(gatherRes);
    const shareData = unwrapSettled(shareRes);

    if (!gatherData && gatherRes.status === "rejected") {
      return {
        gatherings: [],
        liveShares: [],
        selected: emptyGatheringItem(),
        found: false,
        error: toUserErrorMessage(gatherRes.reason),
      };
    }

    const nextCache = new Map<string, Gathering>();
    const gatherings: MapGatheringItem[] = [];
    for (const g of gatherData?.gatherings ?? []) {
      if (g.id) nextCache.set(g.id, g);
      gatherings.push(mapGatheringItem(g));
    }
    cachedGatherings = nextCache;

    const liveShares: MapLiveShareItem[] = (shareData?.shares ?? []).map((s) => {
      const expiresAtMs = timestampToEpochMs(s.expiresAt);
      return {
        id: s.id ?? "",
        label: s.label ?? "",
        url: s.url ?? "",
        expiresAtMs,
        expiresAtLabel: formatRelativeDate(expiresAtMs),
        viewCount: safeInt(s.viewCount),
      };
    });

    const trimmedId = detailId.trim();
    const matched = trimmedId ? gatherings.find((g) => g.id === trimmedId) : undefined;

    return {
      gatherings,
      liveShares,
      selected: matched ?? emptyGatheringItem(),
      found: Boolean(matched),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      gatherings: [],
      liveShares: [],
      selected: emptyGatheringItem(),
      found: false,
      error: toUserErrorMessage(error),
    };
  }
}

/** Creates a spot check-in (PlaceService.CheckIn) or time-limited live share (LocationService.CreateLiveShare). */
export async function mapCreateGathering(
  args: [string, string?, number?, number?, number?, string?],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [
    placeName = "",
    message = "",
    rawLat = 0,
    rawLng = 0,
    rawDuration = 3600,
    mode = "checkin",
  ] = args ?? [];

  const cleanPlace = placeName.trim();
  const cleanMsg = message.trim();
  if (!cleanPlace && !cleanMsg) {
    return {
      ok: false,
      itemId: "",
      message: "",
      error: "場所名またはメッセージを入力してください。",
    };
  }

  try {
    if (mode.trim().toLowerCase() === "live_share") {
      const durationSeconds = Number.isFinite(rawDuration)
        ? Math.max(300, Math.min(Math.trunc(rawDuration), 86400))
        : 3600;
      const res = await callAuthedUnary(store, LocationService.method.createLiveShare, {
        durationSeconds,
        label: cleanPlace || cleanMsg,
      });
      return {
        ok: true,
        itemId: res.share?.id ?? "",
        message: res.share?.url
          ? `ライブ共有リンクを作成しました: ${res.share.url}`
          : "ライブ共有リンクを作成しました。",
        error: "",
      };
    }

    const hasExplicitCoords =
      Number.isFinite(rawLat) &&
      Number.isFinite(rawLng) &&
      (rawLat !== 0 || rawLng !== 0) &&
      rawLat >= -90 &&
      rawLat <= 90 &&
      rawLng >= -180 &&
      rawLng <= 180;

    const lat = hasExplicitCoords ? rawLat : (lastOwnPosition?.lat ?? DEFAULT_LAT);
    const lng = hasExplicitCoords ? rawLng : (lastOwnPosition?.lng ?? DEFAULT_LNG);
    const checkInMessage =
      cleanPlace && cleanMsg ? `${cleanPlace}: ${cleanMsg}` : cleanPlace || cleanMsg;

    const res = await callAuthedUnary(store, PlaceService.method.checkIn, {
      where: {
        case: "position",
        value: { lat, lng },
      },
      message: checkInMessage,
      withUserIds: [],
    });

    return {
      ok: true,
      itemId: res.visit?.id ?? "",
      message: `「${cleanPlace || "現在地"}」にチェックインしました。`,
      error: "",
    };
  } catch (error) {
    return failureReply(error);
  }
}

/** Responds to a gathering (send map reaction, join check-in, or revoke a live share). */
export async function mapRespondGathering(
  args: [string, string?, string?, string?],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [rawId = "", rawKind = "hearts", rawEmoji = "🔥", userIdsCsv = ""] = args ?? [];
  const gatheringId = rawId.trim();
  const actionKind = rawKind.trim().toLowerCase();

  if (!gatheringId) {
    return {
      ok: false,
      itemId: "",
      message: "",
      error: "対象の集合IDが指定されていません。",
    };
  }

  try {
    if (actionKind === "revoke") {
      await callAuthedUnary(store, LocationService.method.revokeLiveShare, {
        shareId: gatheringId,
      });
      return {
        ok: true,
        itemId: gatheringId,
        message: "ライブ共有を終了しました。",
        error: "",
      };
    }

    let gathering = cachedGatherings.get(gatheringId);
    if (!gathering && (actionKind === "join" || actionKind === "checkin" || !userIdsCsv.trim())) {
      const listRes = await callAuthedUnary(store, LocationService.method.listGatherings, {});
      for (const item of listRes.gatherings ?? []) {
        if (item.id) cachedGatherings.set(item.id, item);
      }
      gathering = cachedGatherings.get(gatheringId);
    }

    if (actionKind === "join" || actionKind === "checkin") {
      const lat = gathering?.center?.lat ?? lastOwnPosition?.lat ?? DEFAULT_LAT;
      const lng = gathering?.center?.lng ?? lastOwnPosition?.lng ?? DEFAULT_LNG;
      const label = gathering?.placeName || "集合スポット";
      const res = await callAuthedUnary(store, PlaceService.method.checkIn, {
        where: { case: "position", value: { lat, lng } },
        message: `${label} に合流しました`,
        withUserIds: [],
      });
      return {
        ok: true,
        itemId: res.visit?.id ?? gatheringId,
        message: `「${label}」へチェックインしました！`,
        error: "",
      };
    }

    const ctx = activeAuthContext(store);
    const rawTargets = parseCsvIds(userIdsCsv);
    const memberIds =
      rawTargets.length > 0
        ? rawTargets
        : (gathering?.members ?? []).map((m) => m.user?.id ?? "").filter((id) => id.length > 0);

    const recipients = memberIds.filter((id) => !ctx || id !== ctx.accountId);
    if (recipients.length === 0) {
      return {
        ok: false,
        itemId: "",
        message: "",
        error: "リアクションを送信できるメンバーが見つかりませんでした。",
      };
    }

    let kind: MapReactionKind = MapReactionKind.EMOJI;
    let emoji = rawEmoji.trim() || "🔥";
    if (actionKind === "hearts") {
      kind = MapReactionKind.HEARTS;
      emoji = "";
    } else if (actionKind === "eyes") {
      kind = MapReactionKind.EYES;
      emoji = "";
    } else if (actionKind === "drinks") {
      kind = MapReactionKind.DRINKS;
      emoji = "";
    }

    await callAuthedUnary(store, InteractionService.method.sendMapReaction, {
      userIds: recipients,
      kind,
      emoji,
      stampId: "",
      intensity: 3,
    });

    return {
      ok: true,
      itemId: gatheringId,
      message: `${recipients.length}人にリアクションを送りました！`,
      error: "",
    };
  } catch (error) {
    return failureReply(error);
  }
}

/** Loads active trips, optional trip detail, and suggested place/friend destinations. */
export async function mapLoadTrips(
  args: [number?, string?] = [],
  store: Store,
  _storage: Storage,
): Promise<MapTripsData> {
  const [, detailTripId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      trips: [],
      selected: emptyTripItem(),
      found: false,
      targets: [],
      error: "ログインが必要です。",
    };
  }

  try {
    const cleanId = detailTripId.trim();
    const [tripsRes, singleRes, placesRes, friendsRes] = await Promise.allSettled([
      callAuthedUnary(store, TripService.method.listActiveTrips, {}),
      cleanId
        ? callAuthedUnary(store, TripService.method.getTrip, { tripId: cleanId })
        : Promise.resolve(null),
      callAuthedUnary(store, PlaceService.method.listMyPlaces, {}),
      callAuthedUnary(store, FriendService.method.listFriends, {
        page: { limit: 30, cursor: "" },
      }),
    ]);

    const tripsData = unwrapSettled(tripsRes);
    const singleData = unwrapSettled(singleRes);
    const placesData = unwrapSettled(placesRes);
    const friendsData = unwrapSettled(friendsRes);

    if (!tripsData && tripsRes.status === "rejected" && !singleData?.trip) {
      return {
        trips: [],
        selected: emptyTripItem(),
        found: false,
        targets: [],
        error: toUserErrorMessage(tripsRes.reason),
      };
    }

    const trips = (tripsData?.trips ?? []).map((trip) => mapTripItem(trip, ctx.accountId));
    let selected = cleanId ? trips.find((t) => t.id === cleanId) : undefined;
    if (!selected && singleData?.trip) {
      selected = mapTripItem(singleData.trip, ctx.accountId);
    }

    const targets: MapTripTargetOption[] = [];
    for (const p of (placesData?.places ?? []).slice(0, 6)) {
      if (!p.id) continue;
      targets.push({
        id: p.id,
        kind: "place",
        label: p.emoji ? `${p.emoji} ${p.name}` : p.name,
        subtitle: p.address || "登録済みの場所",
      });
    }
    for (const f of (friendsData?.friends ?? []).slice(0, 6)) {
      if (!f.user?.id) continue;
      targets.push({
        id: f.user.id,
        kind: "friend",
        label: f.nickname || f.user.displayName || f.user.handle,
        subtitle: f.user.handle ? `@${f.user.handle}` : "ともだち",
      });
    }

    return {
      trips,
      selected: selected ?? emptyTripItem(),
      found: Boolean(selected),
      targets,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      trips: [],
      selected: emptyTripItem(),
      found: false,
      targets: [],
      error: toUserErrorMessage(error),
    };
  }
}

/** Starts a live trip ("On my way") via TripService.StartTrip. */
export async function mapStartTrip(
  args: [string, string, string, string?, boolean?, string?],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [
    rawKind = "point",
    rawTarget = "",
    rawName = "",
    rawMode = "walk",
    notifyOnArrival = true,
    shareWithCsv = "",
  ] = args ?? [];

  const kind = rawKind.trim().toLowerCase();
  const targetVal = rawTarget.trim();
  const destName = rawName.trim();

  if (!destName && !targetVal) {
    return {
      ok: false,
      itemId: "",
      message: "",
      error: "行き先を入力してください。",
    };
  }

  let target:
    | { case: "userId"; value: string }
    | { case: "placeId"; value: string }
    | { case: "position"; value: { lat: number; lng: number } };

  if (kind === "friend" && targetVal) {
    target = { case: "userId", value: targetVal };
  } else if (kind === "place" && targetVal) {
    target = { case: "placeId", value: targetVal };
  } else {
    const coords = targetVal.split(",").map((s) => Number(s.trim()));
    const hasCoords =
      coords.length === 2 &&
      Number.isFinite(coords[0]) &&
      Number.isFinite(coords[1]) &&
      (coords[0] ?? 0) >= -90 &&
      (coords[0] ?? 0) <= 90 &&
      (coords[1] ?? 0) >= -180 &&
      (coords[1] ?? 0) <= 180;
    target = {
      case: "position",
      value: {
        lat: hasCoords ? (coords[0] ?? DEFAULT_LAT) : (lastOwnPosition?.lat ?? DEFAULT_LAT),
        lng: hasCoords ? (coords[1] ?? DEFAULT_LNG) : (lastOwnPosition?.lng ?? DEFAULT_LNG),
      },
    };
  }

  try {
    const res = await callAuthedUnary(store, TripService.method.startTrip, {
      destination: {
        target,
        name: destName || "目的地",
      },
      mode: parseTravelMode(rawMode),
      shareWithUserIds: parseCsvIds(shareWithCsv),
      notifyOnArrival: Boolean(notifyOnArrival),
    });

    const tripId = res.trip?.id ?? "";
    const resolvedName = res.trip?.destination?.name || destName || "目的地";
    return {
      ok: true,
      itemId: tripId,
      message: `「${resolvedName}」へのおでかけを開始しました！`,
      error: "",
    };
  } catch (error) {
    return failureReply(error);
  }
}

/** Ends an active trip via TripService.EndTrip. */
export async function mapEndTrip(
  args: [string],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [rawTripId = ""] = args ?? [];
  const tripId = rawTripId.trim();
  if (!tripId) {
    return {
      ok: false,
      itemId: "",
      message: "",
      error: "終了するおでかけIDが指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, TripService.method.endTrip, { tripId });
    return {
      ok: true,
      itemId: res.trip?.id ?? tripId,
      message: "おでかけを終了しました。",
      error: "",
    };
  } catch (error) {
    return failureReply(error);
  }
}

/** Loads active SOS state (own + friends) via SafetyService.GetActiveSos. */
export async function mapLoadSos(
  _args: [number?] = [],
  store: Store,
  _storage: Storage,
): Promise<MapSosData> {
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      mine: emptySosItem(),
      hasMine: false,
      friends: [],
      friendTargets: [],
      error: "ログインが必要です。",
    };
  }

  try {
    const [sosRes, friendsRes] = await Promise.allSettled([
      callAuthedUnary(store, SafetyService.method.getActiveSos, {}),
      callAuthedUnary(store, FriendService.method.listFriends, {
        page: { limit: 30, cursor: "" },
      }),
    ]);

    const sosData = unwrapSettled(sosRes);
    const friendsData = unwrapSettled(friendsRes);

    if (!sosData && sosRes.status === "rejected") {
      return {
        mine: emptySosItem(),
        hasMine: false,
        friends: [],
        friendTargets: [],
        error: toUserErrorMessage(sosRes.reason),
      };
    }

    const mine = sosData?.mine ? mapSosItem(sosData.mine, ctx.accountId) : emptySosItem();
    const friends = (sosData?.friends ?? []).map((item) => mapSosItem(item, ctx.accountId));
    const friendTargets: MapTripTargetOption[] = (friendsData?.friends ?? [])
      .filter((f) => Boolean(f.user?.id))
      .slice(0, 12)
      .map((f) => ({
        id: f.user?.id ?? "",
        kind: "friend",
        label: f.nickname || f.user?.displayName || f.user?.handle || "",
        subtitle: f.user?.handle ? `@${f.user.handle}` : "",
      }));

    return {
      mine,
      hasMine: Boolean(sosData?.mine?.id),
      friends,
      friendTargets,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      mine: emptySosItem(),
      hasMine: false,
      friends: [],
      friendTargets: [],
      error: toUserErrorMessage(error),
    };
  }
}

/** Triggers an SOS alert via SafetyService.TriggerSos. */
export async function mapTriggerSos(
  args: [string?, string?],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [message = "", notifyUserIdsCsv = ""] = args ?? [];
  try {
    const res = await callAuthedUnary(store, SafetyService.method.triggerSos, {
      message: message.trim(),
      notifyUserIds: parseCsvIds(notifyUserIdsCsv),
    });
    return {
      ok: true,
      itemId: res.sos?.id ?? "",
      message: "緊急SOSを送信しました。選んだ友達に現在地が共有されます。",
      error: "",
    };
  } catch (error) {
    return failureReply(error);
  }
}

/** Resolves an active SOS alert via SafetyService.ResolveSos. */
export async function mapResolveSos(
  args: [string],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [rawSosId = ""] = args ?? [];
  const sosId = rawSosId.trim();
  if (!sosId) {
    return {
      ok: false,
      itemId: "",
      message: "",
      error: "解除するSOS IDが指定されていません。",
    };
  }

  try {
    await callAuthedUnary(store, SafetyService.method.resolveSos, { sosId });
    return {
      ok: true,
      itemId: sosId,
      message: "SOSを解除しました。",
      error: "",
    };
  } catch (error) {
    return failureReply(error);
  }
}

/** Loads bump history via InteractionService.ListBumps. */
export async function mapLoadBumps(
  _args: [number?] = [],
  store: Store,
  _storage: Storage,
): Promise<MapBumpsData> {
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { bumps: [], error: "ログインが必要です。" };
  }

  try {
    const res = await callAuthedUnary(store, InteractionService.method.listBumps, {
      withUserId: "",
      page: { limit: 20, cursor: "" },
    });
    const bumps = (res.bumps ?? []).map((b) => mapBumpItem(b, ctx.accountId));
    cachedBumps = bumps;
    return { bumps, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      bumps: cachedBumps,
      error: toUserErrorMessage(error),
    };
  }
}

/** Sends a bump shake attempt via InteractionService.Bump. */
export async function mapSendBump(
  args: [number?, number?, number?, number?, number?],
  store: Store,
  _storage: Storage,
): Promise<MapBumpActionResult> {
  const [rawLat = 0, rawLng = 0, rawAccuracy = 10, rawIntensity = 1.6, nowMs = 0] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      matched: false,
      bumpId: "",
      partnerName: "",
      partnerHandle: "",
      placeName: "",
      pairCount: 0,
      friendRequestCreated: false,
      message: "",
      error: "ログインが必要です。",
    };
  }

  let lat = Number.isFinite(rawLat) ? rawLat : 0;
  let lng = Number.isFinite(rawLng) ? rawLng : 0;
  let accuracyMeters =
    Number.isFinite(rawAccuracy) && rawAccuracy > 0 ? Math.min(rawAccuracy, 500) : 10;

  try {
    if (lat === 0 && lng === 0) {
      if (lastOwnPosition) {
        lat = lastOwnPosition.lat;
        lng = lastOwnPosition.lng;
        accuracyMeters = lastOwnPosition.accuracyMeters;
      } else {
        const myLoc = await callAuthedUnary(store, LocationService.method.getMyLocation, {}).catch(
          (err) => {
            if (isBakeError(err)) throw err;
            return null;
          },
        );
        if (myLoc?.location?.position) {
          lat = myLoc.location.position.lat;
          lng = myLoc.location.position.lng;
          accuracyMeters = myLoc.location.accuracyMeters || 10;
        } else {
          lat = DEFAULT_LAT;
          lng = DEFAULT_LNG;
        }
      }
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return {
        ok: false,
        matched: false,
        bumpId: "",
        partnerName: "",
        partnerHandle: "",
        placeName: "",
        pairCount: 0,
        friendRequestCreated: false,
        message: "",
        error: "有効な位置座標を指定してください。",
      };
    }

    const intensity = Number.isFinite(rawIntensity) && rawIntensity > 0 ? rawIntensity : 1.6;
    const res = await callAuthedUnary(store, InteractionService.method.bump, {
      location: { lat, lng },
      accuracyMeters,
      shakenAt: epochMsToTimestamp(nowMs),
      intensity,
    });

    const first = res.bumps[0];
    if (!first) {
      return {
        ok: true,
        matched: false,
        bumpId: "",
        partnerName: "",
        partnerHandle: "",
        placeName: "",
        pairCount: 0,
        friendRequestCreated: false,
        message: "近くに同時にシェイクした友達が見つかりませんでした。もう一度お試しください。",
        error: "",
      };
    }

    const mapped = mapBumpItem(first, ctx.accountId);
    cachedBumps = [mapped, ...cachedBumps.filter((b) => b.id !== mapped.id)].slice(0, 20);
    const text = mapped.friendRequestCreated
      ? `${mapped.partnerDisplayName} に友達リクエストを送信しました！`
      : `${mapped.partnerDisplayName} とバンプしました！（${mapped.pairCount}回目）`;

    return {
      ok: true,
      matched: true,
      bumpId: mapped.id,
      partnerName: mapped.partnerDisplayName,
      partnerHandle: mapped.partnerHandle,
      placeName: mapped.placeName,
      pairCount: mapped.pairCount,
      friendRequestCreated: mapped.friendRequestCreated,
      message: text,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      matched: false,
      bumpId: "",
      partnerName: "",
      partnerHandle: "",
      placeName: "",
      pairCount: 0,
      friendRequestCreated: false,
      message: "",
      error: toUserErrorMessage(error),
    };
  }
}

/** Loads map layer visibility, live counts, and map style/unit settings. */
export async function mapLoadLayers(
  _args: [number?] = [],
  store: Store,
  _storage: Storage,
): Promise<MapLayersData> {
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      mapStyle: cachedMapStyle,
      distanceUnit: cachedDistanceUnit,
      layers: [],
      error: "ログインが必要です。",
    };
  }

  try {
    const [settingsRes, locRes, momentsRes, footprintRes, gatherRes, tripRes, placeRes] =
      await Promise.allSettled([
        callAuthedUnary(store, AccountService.method.getSettings, {}),
        callAuthedUnary(store, LocationService.method.listFriendLocations, {}),
        callAuthedUnary(store, MomentService.method.listMapMoments, {}),
        callAuthedUnary(store, FootprintService.method.getStats, { userId: "" }),
        callAuthedUnary(store, LocationService.method.listGatherings, {}),
        callAuthedUnary(store, TripService.method.listActiveTrips, {}),
        callAuthedUnary(store, PlaceService.method.listMyPlaces, {}),
      ]);

    const settingsData = unwrapSettled(settingsRes);
    const locData = unwrapSettled(locRes);
    const momentsData = unwrapSettled(momentsRes);
    const footprintData = unwrapSettled(footprintRes);
    const gatherData = unwrapSettled(gatherRes);
    const tripData = unwrapSettled(tripRes);
    const placeData = unwrapSettled(placeRes);

    const anySucceeded = Boolean(
      settingsData ||
        locData ||
        momentsData ||
        footprintData ||
        gatherData ||
        tripData ||
        placeData,
    );
    if (!anySucceeded) {
      const errReason =
        locRes.status === "rejected"
          ? locRes.reason
          : settingsRes.status === "rejected"
            ? settingsRes.reason
            : new RpcError("unavailable", "レイヤー情報の取得に失敗しました。");
      return {
        mapStyle: cachedMapStyle,
        distanceUnit: cachedDistanceUnit,
        layers: [],
        error: toUserErrorMessage(errReason),
      };
    }

    if (settingsData?.settings?.appearance?.mapStyle) {
      cachedMapStyle = settingsData.settings.appearance.mapStyle;
    }
    if (settingsData?.settings?.appearance?.distanceUnit) {
      cachedDistanceUnit = settingsData.settings.appearance.distanceUnit;
    }

    const layers: MapLayerItem[] = [
      {
        id: "friends",
        title: "ともだちピン",
        subtitle: "リアルタイム位置共有中のフレンド",
        enabled: enabledLayers.has("friends"),
        count: (locData?.locations ?? []).length,
        routePath: "/",
      },
      {
        id: "moments",
        title: "いまの瞬間",
        subtitle: "今日のフレンドのモーメントを地図に表示",
        enabled: enabledLayers.has("moments"),
        count: (momentsData?.moments ?? []).length,
        routePath: "/moments",
      },
      {
        id: "footprints",
        title: "あしあと・霧の晴れたエリア",
        subtitle: "探索済みセルと進捗率",
        enabled: enabledLayers.has("footprints"),
        count: safeInt(footprintData?.totalCellCount),
        routePath: "/footprints",
      },
      {
        id: "gatherings",
        title: "集合中スポット",
        subtitle: "同じ場所に集まっている友達グループ",
        enabled: enabledLayers.has("gatherings"),
        count: (gatherData?.gatherings ?? []).length,
        routePath: "/map/gatherings",
      },
      {
        id: "trips",
        title: "おでかけルート",
        subtitle: "移動中の友達のルートと到着予定時刻",
        enabled: enabledLayers.has("trips"),
        count: (tripData?.trips ?? []).length,
        routePath: "/map/trips",
      },
      {
        id: "places",
        title: "マイプレイス",
        subtitle: "自宅・学校・よく行くスポット",
        enabled: enabledLayers.has("places"),
        count: (placeData?.places ?? []).length,
        routePath: "/places",
      },
    ];

    return {
      mapStyle: cachedMapStyle,
      distanceUnit: cachedDistanceUnit,
      layers,
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      mapStyle: cachedMapStyle,
      distanceUnit: cachedDistanceUnit,
      layers: [],
      error: toUserErrorMessage(error),
    };
  }
}

/** Toggles a map layer or updates the map style preference. */
export async function mapSetLayer(
  args: [string, string],
  store: Store,
  _storage: Storage,
): Promise<MapActionReply> {
  const [rawKind = "", rawValue = ""] = args ?? [];
  const kind = rawKind.trim().toLowerCase();
  const value = rawValue.trim();

  if (!value) {
    return {
      ok: false,
      itemId: "",
      message: "",
      error: "変更するレイヤーまたはスタイルを指定してください。",
    };
  }

  if (kind === "toggle") {
    if (enabledLayers.has(value)) {
      enabledLayers.delete(value);
      return {
        ok: true,
        itemId: value,
        message: "レイヤーを非表示にしました。",
        error: "",
      };
    }
    enabledLayers.add(value);
    return {
      ok: true,
      itemId: value,
      message: "レイヤーを表示にしました。",
      error: "",
    };
  }

  if (kind === "style") {
    const validStyles = new Set(["tokuly", "light", "dark", "mono", "satellite"]);
    if (!validStyles.has(value)) {
      return {
        ok: false,
        itemId: "",
        message: "",
        error: "サポートされていないマップスタイルです。",
      };
    }

    try {
      const current = await callAuthedUnary(store, AccountService.method.getSettings, {}).catch(
        (err) => {
          if (isBakeError(err)) throw err;
          return null;
        },
      );
      const appearance = current?.settings?.appearance;
      await callAuthedUnary(store, AccountService.method.updateSettings, {
        appearance: {
          theme: appearance?.theme || "system",
          mapStyle: value,
          accentColor: appearance?.accentColor || "#633ee8",
          dopamineLevel: appearance?.dopamineLevel ?? 3,
          sounds: appearance?.sounds ?? true,
          haptics: appearance?.haptics ?? true,
          distanceUnit: appearance?.distanceUnit || cachedDistanceUnit,
          autoplay: appearance?.autoplay ?? true,
        },
      });
      cachedMapStyle = value;
      return {
        ok: true,
        itemId: value,
        message: `マップスタイルを「${value}」に変更しました。`,
        error: "",
      };
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (error instanceof RpcError && error.code === "not_found") {
        cachedMapStyle = value;
        return {
          ok: true,
          itemId: value,
          message: `マップスタイルを「${value}」に切り替えました。`,
          error: "",
        };
      }
      return failureReply(error);
    }
  }

  return {
    ok: false,
    itemId: "",
    message: "",
    error: "不明なレイヤー操作です。",
  };
}

export const mapHandlers = {
  mapLoadDashboard,
  mapSetSharingMode,
  mapReportLocation,
  mapLoadGatherings,
  mapCreateGathering,
  mapRespondGathering,
  mapLoadTrips,
  mapStartTrip,
  mapEndTrip,
  mapTriggerSos,
  mapSendBump,
  mapLoadLayers,
  mapLoadSos,
  mapResolveSos,
  mapLoadBumps,
  mapSetLayer,
} as const;
