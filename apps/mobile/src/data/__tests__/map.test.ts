import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import {
  create,
  type DescMessage,
  fromBinary,
  type MessageInitShape,
  type MessageShape,
  toBinary,
} from "@bufbuild/protobuf";
import type { Storage, Store } from "../../../app.contract.d.ts";
import {
  Activity,
  CheckInRequestSchema,
  CheckInResponseSchema,
  CreateLiveShareRequestSchema,
  CreateLiveShareResponseSchema,
  EndTripRequestSchema,
  EndTripResponseSchema,
  GetActiveSosResponseSchema,
  GetFootprintStatsResponseSchema,
  GetGhostSettingsResponseSchema,
  GetMyLocationResponseSchema,
  GhostMode,
  ListActiveTripsResponseSchema,
  ListFriendLocationsResponseSchema,
  ListGatheringsResponseSchema,
  ListLiveSharesResponseSchema,
  ListMyPlacesResponseSchema,
  PlaceLabel,
  ReportLocationsRequestSchema,
  ReportLocationsResponseSchema,
  ResolveSosRequestSchema,
  ResolveSosResponseSchema,
  SetGhostModeRequestSchema,
  SetGhostModeResponseSchema,
  StartTripRequestSchema,
  StartTripResponseSchema,
  StopSharingRequestSchema,
  StopSharingResponseSchema,
  TravelMode,
  TriggerSosRequestSchema,
  TriggerSosResponseSchema,
  TripStatus,
} from "../../../gen/tokuly/geo/v1/geo_pb.ts";
import {
  GetSettingsResponseSchema,
  UpdateSettingsRequestSchema,
  UpdateSettingsResponseSchema,
} from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import { ListMapMomentsResponseSchema } from "../../../gen/tokuly/moments/v1/moments_pb.ts";
import {
  BumpRequestSchema,
  BumpResponseSchema,
  ListBumpsResponseSchema,
  ListFriendsResponseSchema,
  MapReactionKind,
  SendMapReactionRequestSchema,
  SendMapReactionResponseSchema,
} from "../../../gen/tokuly/social/v1/social_pb.ts";
import { CLIENT_HEADER, CLIENT_VALUE } from "../config.ts";
import { mapHandlers } from "../features/map.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { upsertAccountInVault, VAULT_SECRET_KEY, writeVault } from "../vault.ts";

function createMemoryStore(initial: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    forget: (k) => {
      map.delete(k);
    },
    has: (k) => map.has(k),
    locked: () => false,
    unlock: async (k) => map.get(k) ?? null,
    protect: async () => {},
    unprotect: async () => {},
    keepKey: async () => {},
    key: async () => null,
  };
}

function createSignedInStore(serverUrl: string): Store {
  const store = createMemoryStore();
  const vault = upsertAccountInVault(
    { version: 1, currentServer: serverUrl, servers: {} },
    serverUrl,
    {
      accountId: "u_alice",
      handle: "alice",
      displayName: "Alice",
      avatarUrl: "",
      token: "tok_alice",
      refreshToken: "ref_alice",
      sessionId: "sess_alice",
      updatedAt: 1000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function createDummyStorage(): Storage {
  return {
    fs: {} as Storage["fs"],
    sqlite: {} as Storage["sqlite"],
  };
}

function protoOk<S extends DescMessage>(schema: S, value: MessageInitShape<S>): Response {
  const bytes = toBinary(schema, create(schema, value));
  return new Response(bytes.slice(), {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}

function connectError(status: number, code: string, message: string, tokulyCode = ""): Response {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (tokulyCode) headers["x-tokuly-error"] = tokulyCode;
  return new Response(
    JSON.stringify({
      code,
      message,
      details: tokulyCode ? [{ debug: { code: tokulyCode } }] : [],
    }),
    { status, headers },
  );
}

async function decodeReq<S extends DescMessage>(req: Request, schema: S): Promise<MessageShape<S>> {
  const buf = new Uint8Array(await req.arrayBuffer());
  return fromBinary(schema, buf);
}

function assertJsonSafeNoBigIntOrUndefined(value: unknown, path = "root"): void {
  if (value === undefined) {
    throw new Error(`Found undefined at ${path}`);
  }
  if (typeof value === "bigint") {
    throw new Error(`Found bigint at ${path}`);
  }
  if (Array.isArray(value)) {
    for (let idx = 0; idx < value.length; idx += 1) {
      assertJsonSafeNoBigIntOrUndefined(value[idx], `${path}[${idx}]`);
    }
    return;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafeNoBigIntOrUndefined(v, `${path}.${k}`);
    }
  }
}

describe("map feature data handlers", () => {
  let server: ReturnType<typeof Bun.serve> | null = null;

  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  afterEach(() => {
    server?.stop(true);
    server = null;
    runForget();
  });

  it("returns clean Japanese auth errors when signed out", async () => {
    const store = createMemoryStore();
    const storage = createDummyStorage();

    const dash = await mapHandlers.mapLoadDashboard([1], store, storage);
    expect(dash.error).toContain("ログイン");
    expect(dash.friends).toEqual([]);
    assertJsonSafeNoBigIntOrUndefined(dash);

    const mode = await mapHandlers.mapSetSharingMode(["blurred"], store, storage);
    expect(mode.ok).toBe(false);
    expect(mode.error).toContain("ログイン");

    const gatherings = await mapHandlers.mapLoadGatherings([1, ""], store, storage);
    expect(gatherings.error).toContain("ログイン");

    const trips = await mapHandlers.mapLoadTrips([1, ""], store, storage);
    expect(trips.error).toContain("ログイン");

    const sos = await mapHandlers.mapLoadSos([1], store, storage);
    expect(sos.error).toContain("ログイン");

    const bumps = await mapHandlers.mapLoadBumps([1], store, storage);
    expect(bumps.error).toContain("ログイン");

    const bump = await mapHandlers.mapSendBump([35.6, 139.7], store, storage);
    expect(bump.ok).toBe(false);
    expect(bump.error).toContain("ログイン");

    const layers = await mapHandlers.mapLoadLayers([1], store, storage);
    expect(layers.error).toContain("ログイン");
  });

  it("executes Connect-RPC calls for dashboard, sharing, location reporting, gatherings, trips, SOS, bump, and layers", async () => {
    let lastGhostMode = GhostMode.PRECISE;
    let lastReportedSeq = 0n;
    let lastStoppedSeq = 0n;
    let lastReactionKind = MapReactionKind.UNSPECIFIED;
    let lastReactionUsers: string[] = [];
    let lastTripMode = TravelMode.UNSPECIFIED;
    let lastSosMessage = "";
    let resolvedSosId = "";
    let lastMapStyle = "tokuly";
    let bumpAttempts = 0;

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get(CLIENT_HEADER)).toBe(CLIENT_VALUE);
        expect(req.headers.get("authorization")).toBe("Bearer tok_alice");
        expect(req.headers.get("content-type")).toBe("application/proto");
        expect(req.headers.get("connect-protocol-version")).toBe("1");

        switch (url.pathname) {
          case "/tokuly.geo.v1.LocationService/ListFriendLocations":
            return protoOk(ListFriendLocationsResponseSchema, {
              removalSequence: 5n,
              locations: [
                {
                  userId: "u_bob",
                  position: { lat: 35.6595, lng: 139.7006 },
                  accuracyMeters: 10,
                  speedMps: 1.4,
                  headingDegrees: 90,
                  recordedAt: { seconds: 1700000100n, nanos: 0 },
                  batteryPercent: 85,
                  charging: true,
                  activity: Activity.WALKING,
                  precision: GhostMode.PRECISE,
                  placeLabel: PlaceLabel.CUSTOM,
                  placeName: "渋谷スクランブル",
                  placeEmoji: "☕",
                  locality: "渋谷区",
                  countryCode: "JP",
                  online: true,
                  sleeping: false,
                  timeZone: "Asia/Tokyo",
                  weatherIcon: "",
                  status: { emoji: "🎧", text: "散歩中" },
                  tripId: "t1",
                  sharingPaused: false,
                },
              ],
            });

          case "/tokuly.geo.v1.LocationService/GetMyLocation":
            return protoOk(GetMyLocationResponseSchema, {
              sharing: true,
              location: {
                userId: "u_alice",
                position: { lat: 35.661, lng: 139.703 },
                accuracyMeters: 8,
                recordedAt: { seconds: 1700000200n, nanos: 0 },
                locality: "渋谷区",
              },
            });

          case "/tokuly.geo.v1.LocationService/GetGhostSettings":
            return protoOk(GetGhostSettingsResponseSchema, {
              everyone: { mode: lastGhostMode },
              overrides: {},
            });

          case "/tokuly.geo.v1.LocationService/SetGhostMode": {
            const body = await decodeReq(req, SetGhostModeRequestSchema);
            lastGhostMode = body.mode;
            return protoOk(SetGhostModeResponseSchema, {
              settings: { everyone: { mode: body.mode }, overrides: {} },
            });
          }

          case "/tokuly.geo.v1.LocationService/StopSharing": {
            const body = await decodeReq(req, StopSharingRequestSchema);
            lastStoppedSeq = body.sequence;
            return protoOk(StopSharingResponseSchema, {});
          }

          case "/tokuly.geo.v1.LocationService/ReportLocations": {
            const body = await decodeReq(req, ReportLocationsRequestSchema);
            lastReportedSeq = body.samples[0]?.sequence ?? 0n;
            return protoOk(ReportLocationsResponseSchema, {
              movingIntervalSeconds: 10,
              stationaryIntervalSeconds: 60,
              acceptedCount: body.samples.length,
            });
          }

          case "/tokuly.social.v1.FriendService/ListFriends":
            return protoOk(ListFriendsResponseSchema, {
              friends: [
                {
                  user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  nickname: "ボブくん",
                  favorite: true,
                },
              ],
            });

          case "/tokuly.geo.v1.LocationService/ListGatherings":
            return protoOk(ListGatheringsResponseSchema, {
              gatherings: [
                {
                  id: "g1",
                  placeName: "代々木公園",
                  center: { lat: 35.6717, lng: 139.6949 },
                  startedAt: { seconds: 1700000050n, nanos: 0 },
                  atPrivatePlace: false,
                  members: [
                    {
                      user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                      arrivedAt: { seconds: 1700000050n, nanos: 0 },
                    },
                    {
                      user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                      arrivedAt: { seconds: 1700000080n, nanos: 0 },
                    },
                  ],
                },
              ],
            });

          case "/tokuly.geo.v1.LocationService/ListLiveShares":
            return protoOk(ListLiveSharesResponseSchema, {
              shares: [
                {
                  id: "ls1",
                  label: "駅まで",
                  url: "https://tokuly.app/s/abc",
                  expiresAt: { seconds: 1800000000n, nanos: 0 },
                  viewCount: 3,
                },
              ],
            });

          case "/tokuly.geo.v1.LocationService/CreateLiveShare": {
            const body = await decodeReq(req, CreateLiveShareRequestSchema);
            return protoOk(CreateLiveShareResponseSchema, {
              share: {
                id: "ls2",
                label: body.label,
                url: "https://tokuly.app/s/xyz",
                expiresAt: { seconds: 1800003600n, nanos: 0 },
                viewCount: 0,
              },
            });
          }

          case "/tokuly.geo.v1.LocationService/RevokeLiveShare":
            return protoOk(StopSharingResponseSchema, {});

          case "/tokuly.geo.v1.PlaceService/CheckIn": {
            const body = await decodeReq(req, CheckInRequestSchema);
            return protoOk(CheckInResponseSchema, {
              visit: {
                id: "visit_1",
                name: body.message,
                locality: "渋谷区",
              },
            });
          }

          case "/tokuly.geo.v1.PlaceService/ListMyPlaces":
            return protoOk(ListMyPlacesResponseSchema, {
              places: [
                {
                  id: "pl_home",
                  name: "おうち",
                  emoji: "🏠",
                  address: "渋谷区",
                },
              ],
            });

          case "/tokuly.social.v1.InteractionService/SendMapReaction": {
            const body = await decodeReq(req, SendMapReactionRequestSchema);
            lastReactionKind = body.kind;
            lastReactionUsers = [...body.userIds];
            return protoOk(SendMapReactionResponseSchema, {
              reactions: [{ id: "mr1", toUserId: body.userIds[0] ?? "", emoji: body.emoji }],
            });
          }

          case "/tokuly.geo.v1.TripService/ListActiveTrips":
            return protoOk(ListActiveTripsResponseSchema, {
              trips: [
                {
                  id: "t1",
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  destination: {
                    target: { case: "placeId", value: "pl_home" },
                    name: "おうち",
                    resolved: { lat: 35.65, lng: 139.7 },
                  },
                  mode: TravelMode.WALK,
                  status: TripStatus.ACTIVE,
                  startedAt: { seconds: 1700000000n, nanos: 0 },
                  eta: { seconds: 1700000900n, nanos: 0 },
                  distanceRemainingMeters: 420,
                  notifyOnArrival: true,
                },
              ],
            });

          case "/tokuly.geo.v1.TripService/StartTrip": {
            const body = await decodeReq(req, StartTripRequestSchema);
            lastTripMode = body.mode;
            return protoOk(StartTripResponseSchema, {
              trip: {
                id: "t2",
                user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                destination: body.destination,
                mode: body.mode,
                status: TripStatus.ACTIVE,
              },
            });
          }

          case "/tokuly.geo.v1.TripService/EndTrip": {
            const body = await decodeReq(req, EndTripRequestSchema);
            return protoOk(EndTripResponseSchema, {
              trip: {
                id: body.tripId,
                status: TripStatus.CANCELLED,
              },
            });
          }

          case "/tokuly.geo.v1.SafetyService/TriggerSos": {
            const body = await decodeReq(req, TriggerSosRequestSchema);
            lastSosMessage = body.message;
            return protoOk(TriggerSosResponseSchema, {
              sos: {
                id: "sos_1",
                user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                message: body.message,
                notifiedUserIds: body.notifyUserIds,
              },
            });
          }

          case "/tokuly.geo.v1.SafetyService/GetActiveSos":
            return protoOk(GetActiveSosResponseSchema, {
              mine: {
                id: "sos_1",
                user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                message: lastSosMessage || "助けて",
                startedAt: { seconds: 1700000000n, nanos: 0 },
                notifiedUserIds: ["u_bob"],
              },
              friends: [
                {
                  id: "sos_2",
                  user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  message: "バッテリー切れそう",
                  location: {
                    userId: "u_bob",
                    position: { lat: 35.66, lng: 139.7 },
                    locality: "渋谷区",
                  },
                },
              ],
            });

          case "/tokuly.geo.v1.SafetyService/ResolveSos": {
            const body = await decodeReq(req, ResolveSosRequestSchema);
            resolvedSosId = body.sosId;
            return protoOk(ResolveSosResponseSchema, {});
          }

          case "/tokuly.social.v1.InteractionService/Bump": {
            await decodeReq(req, BumpRequestSchema);
            bumpAttempts += 1;
            if (bumpAttempts === 1) {
              return protoOk(BumpResponseSchema, {
                bumps: [
                  {
                    id: "bmp_1",
                    participants: [
                      { id: "u_alice", handle: "alice", displayName: "Alice" },
                      { id: "u_bob", handle: "bob", displayName: "Bob" },
                    ],
                    location: { lat: 35.6595, lng: 139.7006 },
                    placeName: "ハチ公前",
                    pairCount: 3,
                    friendRequestCreated: false,
                    createdAt: { seconds: 1700000500n, nanos: 0 },
                  },
                ],
              });
            }
            return protoOk(BumpResponseSchema, { bumps: [] });
          }

          case "/tokuly.social.v1.InteractionService/ListBumps":
            return protoOk(ListBumpsResponseSchema, {
              bumps: [
                {
                  id: "bmp_1",
                  participants: [
                    { id: "u_alice", handle: "alice", displayName: "Alice" },
                    { id: "u_bob", handle: "bob", displayName: "Bob" },
                  ],
                  placeName: "ハチ公前",
                  pairCount: 3,
                  createdAt: { seconds: 1700000500n, nanos: 0 },
                },
              ],
            });

          case "/tokuly.identity.v1.AccountService/GetSettings":
            return protoOk(GetSettingsResponseSchema, {
              settings: {
                appearance: {
                  theme: "system",
                  mapStyle: lastMapStyle,
                  distanceUnit: "km",
                },
              },
            });

          case "/tokuly.identity.v1.AccountService/UpdateSettings": {
            const body = await decodeReq(req, UpdateSettingsRequestSchema);
            lastMapStyle = body.appearance?.mapStyle || lastMapStyle;
            return protoOk(UpdateSettingsResponseSchema, {
              settings: body.appearance ? { appearance: body.appearance } : undefined,
            });
          }

          case "/tokuly.moments.v1.MomentService/ListMapMoments":
            return protoOk(ListMapMomentsResponseSchema, {
              unlocked: true,
              moments: [{ id: "m1" }],
            });

          case "/tokuly.geo.v1.FootprintService/GetStats":
            return protoOk(GetFootprintStatsResponseSchema, {
              totalCellCount: 42n,
              countryCount: 2,
            });

          default:
            return connectError(404, "not_found", `Unhandled ${url.pathname}`);
        }
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = createSignedInStore(origin);
    const storage = createDummyStorage();

    // 1. Dashboard
    const dash = await mapHandlers.mapLoadDashboard([1, false], store, storage);
    expect(dash.error).toBe("");
    expect(dash.sharing).toBe(true);
    expect(dash.friends).toHaveLength(1);
    expect(dash.friends[0]?.displayName).toBe("ボブくん");
    expect(dash.friends[0]?.batteryPercent).toBe(85);
    expect(dash.gatheringCount).toBe(1);
    expect(dash.tripCount).toBe(1);
    expect(dash.activeSosId).toBe("sos_1");
    expect(dash.friendSosCount).toBe(1);
    expect(dash.bumpCount).toBe(1);
    assertJsonSafeNoBigIntOrUndefined(dash);

    // 2. Sharing modes + location report + sequence counter
    const blurred = await mapHandlers.mapSetSharingMode(["blurred", 3600, ""], store, storage);
    expect(blurred.ok).toBe(true);
    expect(lastGhostMode).toBe(GhostMode.BLURRED);

    const reported = await mapHandlers.mapReportLocation(
      [35.68, 139.76, 12, "walking", 1700000000000],
      store,
      storage,
    );
    expect(reported.ok).toBe(true);
    expect(reported.itemId).toBe("1");
    expect(lastReportedSeq).toBe(1n);

    const paused = await mapHandlers.mapSetSharingMode(
      ["paused", 0, "", 1700000005000],
      store,
      storage,
    );
    expect(paused.ok).toBe(true);
    expect(lastStoppedSeq).toBe(2n);

    const badCoords = await mapHandlers.mapReportLocation([120, 139], store, storage);
    expect(badCoords.ok).toBe(false);

    // 3. Gatherings + live share + reaction (filters out caller u_alice)
    const gatherings = await mapHandlers.mapLoadGatherings([1, "g1"], store, storage);
    expect(gatherings.error).toBe("");
    expect(gatherings.found).toBe(true);
    expect(gatherings.selected.id).toBe("g1");
    expect(gatherings.liveShares).toHaveLength(1);
    assertJsonSafeNoBigIntOrUndefined(gatherings);

    const checkIn = await mapHandlers.mapCreateGathering(
      ["渋谷カフェ", "コーヒー中", 35.66, 139.7, 0, "checkin"],
      store,
      storage,
    );
    expect(checkIn.ok).toBe(true);
    expect(checkIn.itemId).toBe("visit_1");

    const liveShare = await mapHandlers.mapCreateGathering(
      ["駅まで", "", 0, 0, 1800, "live_share"],
      store,
      storage,
    );
    expect(liveShare.ok).toBe(true);
    expect(liveShare.message).toContain("https://tokuly.app/s/xyz");

    const reacted = await mapHandlers.mapRespondGathering(
      ["g1", "emoji", "🔥", ""],
      store,
      storage,
    );
    expect(reacted.ok).toBe(true);
    expect(lastReactionKind).toBe(MapReactionKind.EMOJI);
    expect(lastReactionUsers).toEqual(["u_bob"]);

    const revoked = await mapHandlers.mapRespondGathering(["ls1", "revoke"], store, storage);
    expect(revoked.ok).toBe(true);

    // 4. Trips
    const trips = await mapHandlers.mapLoadTrips([1, "t1"], store, storage);
    expect(trips.error).toBe("");
    expect(trips.found).toBe(true);
    expect(trips.selected.isMine).toBe(true);
    expect(trips.targets.length).toBeGreaterThanOrEqual(2);
    assertJsonSafeNoBigIntOrUndefined(trips);

    const startedTrip = await mapHandlers.mapStartTrip(
      ["friend", "u_bob", "ボブ", "bicycle", true, ""],
      store,
      storage,
    );
    expect(startedTrip.ok).toBe(true);
    expect(startedTrip.itemId).toBe("t2");
    expect(lastTripMode).toBe(TravelMode.BICYCLE);

    const endedTrip = await mapHandlers.mapEndTrip(["t1"], store, storage);
    expect(endedTrip.ok).toBe(true);

    // 5. SOS
    const triggeredSos = await mapHandlers.mapTriggerSos(
      ["迷子になりました", "u_bob"],
      store,
      storage,
    );
    expect(triggeredSos.ok).toBe(true);
    expect(triggeredSos.itemId).toBe("sos_1");
    expect(lastSosMessage).toBe("迷子になりました");

    const sosData = await mapHandlers.mapLoadSos([1], store, storage);
    expect(sosData.hasMine).toBe(true);
    expect(sosData.friends).toHaveLength(1);
    assertJsonSafeNoBigIntOrUndefined(sosData);

    const resolvedSos = await mapHandlers.mapResolveSos(["sos_1"], store, storage);
    expect(resolvedSos.ok).toBe(true);
    expect(resolvedSosId).toBe("sos_1");

    // 6. Bump
    const bumpMatch = await mapHandlers.mapSendBump(
      [35.6595, 139.7006, 10, 1.9, 1700000500000],
      store,
      storage,
    );
    expect(bumpMatch.ok).toBe(true);
    expect(bumpMatch.matched).toBe(true);
    expect(bumpMatch.partnerHandle).toBe("bob");
    expect(bumpMatch.pairCount).toBe(3);

    const bumpMiss = await mapHandlers.mapSendBump([0, 0, 10, 1.5], store, storage);
    expect(bumpMiss.ok).toBe(true);
    expect(bumpMiss.matched).toBe(false);

    const bumpList = await mapHandlers.mapLoadBumps([1], store, storage);
    expect(bumpList.bumps).toHaveLength(1);
    assertJsonSafeNoBigIntOrUndefined(bumpList);

    // 7. Layers + runForget() reset
    const layers = await mapHandlers.mapLoadLayers([1], store, storage);
    expect(layers.error).toBe("");
    expect(layers.mapStyle).toBe("tokuly");
    const footprintsLayer = layers.layers.find((l) => l.id === "footprints");
    expect(footprintsLayer?.count).toBe(42);
    assertJsonSafeNoBigIntOrUndefined(layers);

    await mapHandlers.mapSetLayer(["toggle", "moments"], store, storage);
    await mapHandlers.mapSetLayer(["style", "dark"], store, storage);
    const updatedLayers = await mapHandlers.mapLoadLayers([1], store, storage);
    expect(updatedLayers.mapStyle).toBe("dark");
    expect(updatedLayers.layers.find((l) => l.id === "moments")?.enabled).toBe(false);

    // Reset runtime cache via runForget() and verify sequence & layer toggles reset cleanly
    runForget();
    lastMapStyle = "tokuly";
    const afterForgetLayers = await mapHandlers.mapLoadLayers([1], store, storage);
    expect(afterForgetLayers.layers.find((l) => l.id === "moments")?.enabled).toBe(true);

    await mapHandlers.mapReportLocation([35.66, 139.7], store, storage);
    expect(lastReportedSeq).toBe(1n);
  });

  it("maps Connect-RPC server failures to clean Japanese error messages without crashing", async () => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch() {
        return connectError(429, "resource_exhausted", "", "RATE_LIMITED");
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = createSignedInStore(origin);
    const storage = createDummyStorage();

    // Ensure vault key exists
    expect(store.has(VAULT_SECRET_KEY)).toBe(true);

    const dash = await mapHandlers.mapLoadDashboard([1], store, storage);
    expect(dash.friends).toEqual([]);
    expect(dash.error).toContain("リクエストが多すぎます");

    const bump = await mapHandlers.mapSendBump([35.66, 139.7], store, storage);
    expect(bump.ok).toBe(false);
    expect(bump.error).toContain("リクエストが多すぎます");

    const sos = await mapHandlers.mapTriggerSos(["test"], store, storage);
    expect(sos.ok).toBe(false);
    expect(sos.error).toContain("リクエストが多すぎます");
  });

  it("validates inputs locally before making RPC calls and supports gathering join/hearts", async () => {
    let checkInCalled = false;
    let reactionKind = MapReactionKind.UNSPECIFIED;

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.geo.v1.LocationService/ListGatherings") {
          return protoOk(ListGatheringsResponseSchema, {
            gatherings: [
              {
                id: "g_yoyogi",
                placeName: "代々木公園",
                center: { lat: 35.67, lng: 139.69 },
                members: [{ user: { id: "u_bob", handle: "bob", displayName: "Bob" } }],
              },
            ],
          });
        }
        if (url.pathname === "/tokuly.geo.v1.PlaceService/CheckIn") {
          checkInCalled = true;
          return protoOk(CheckInResponseSchema, { visit: { id: "v_join" } });
        }
        if (url.pathname === "/tokuly.social.v1.InteractionService/SendMapReaction") {
          const body = await decodeReq(req, SendMapReactionRequestSchema);
          reactionKind = body.kind;
          return protoOk(SendMapReactionResponseSchema, { reactions: [] });
        }
        return connectError(404, "not_found", "not found");
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = createSignedInStore(origin);
    const storage = createDummyStorage();

    expect((await mapHandlers.mapSetSharingMode(["invalid"], store, storage)).ok).toBe(false);
    expect((await mapHandlers.mapCreateGathering(["", ""], store, storage)).ok).toBe(false);
    expect((await mapHandlers.mapRespondGathering(["", "hearts"], store, storage)).ok).toBe(false);
    expect(
      (await mapHandlers.mapStartTrip(["point", "", "", "walk", true], store, storage)).ok,
    ).toBe(false);
    expect((await mapHandlers.mapEndTrip([""], store, storage)).ok).toBe(false);
    expect((await mapHandlers.mapResolveSos([""], store, storage)).ok).toBe(false);
    expect((await mapHandlers.mapSetLayer(["style", "unknown"], store, storage)).ok).toBe(false);

    const joined = await mapHandlers.mapRespondGathering(["g_yoyogi", "join"], store, storage);
    expect(joined.ok).toBe(true);
    expect(checkInCalled).toBe(true);

    const hearts = await mapHandlers.mapRespondGathering(["g_yoyogi", "hearts"], store, storage);
    expect(hearts.ok).toBe(true);
    expect(reactionKind).toBe(MapReactionKind.HEARTS);
  });
});
