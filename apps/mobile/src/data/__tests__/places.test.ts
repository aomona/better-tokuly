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
import { Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  CheckInRequestSchema,
  CheckInResponseSchema,
  CreatePlaceRequestSchema,
  CreatePlaceResponseSchema,
  DeletePlaceRequestSchema,
  DeletePlaceResponseSchema,
  DismissPlaceSuggestionRequestSchema,
  DismissPlaceSuggestionResponseSchema,
  GetMyLocationResponseSchema,
  GetPlaceRequestSchema,
  GetPlaceResponseSchema,
  ListMyPlacesResponseSchema,
  ListPlaceSuggestionsResponseSchema,
  ListSavedPlacesResponseSchema,
  ListVisitsRequestSchema,
  ListVisitsResponseSchema,
  PlaceLabel,
  PlaceSuggestionSource,
  ReverseGeocodeRequestSchema,
  ReverseGeocodeResponseSchema,
  SavePlaceRequestSchema,
  SavePlaceResponseSchema,
  SearchPlacesRequestSchema,
  SearchPlacesResponseSchema,
  UnsavePlaceRequestSchema,
  UnsavePlaceResponseSchema,
  UpdatePlaceRequestSchema,
  UpdatePlaceResponseSchema,
} from "../../../gen/tokuly/geo/v1/geo_pb.ts";
import { ListFriendsResponseSchema } from "../../../gen/tokuly/social/v1/social_pb.ts";
import { CLIENT_HEADER, CLIENT_VALUE } from "../config.ts";
import { getPlacesRuntimeStatsForTests, placesHandlers } from "../features/places.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { upsertAccountInVault, writeVault } from "../vault.ts";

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

describe("places feature data handlers", () => {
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

    const list = await placesHandlers.placesLoadList([1], store, storage);
    expect(list.error).toContain("ログイン");
    expect(list.myPlaces).toEqual([]);
    assertJsonSafeNoBigIntOrUndefined(list);

    const nearby = await placesHandlers.placesLoadNearby([1], store, storage);
    expect(nearby.error).toContain("ログイン");
    expect(nearby.results).toEqual([]);
    assertJsonSafeNoBigIntOrUndefined(nearby);

    const detail = await placesHandlers.placesLoadDetail([1, "p1"], store, storage);
    expect(detail.found).toBe(false);
    expect(detail.error).toContain("ログイン");
    assertJsonSafeNoBigIntOrUndefined(detail);

    const cats = await placesHandlers.placesLoadCategories([1], store, storage);
    expect(cats.error).toContain("ログイン");
    assertJsonSafeNoBigIntOrUndefined(cats);

    const created = await placesHandlers.placesCreate(["カフェ"], store, storage);
    expect(created.ok).toBe(false);
    expect(created.error).toContain("ログイン");
    assertJsonSafeNoBigIntOrUndefined(created);

    const updated = await placesHandlers.placesUpdate(["p1", "カフェ"], store, storage);
    expect(updated.ok).toBe(false);
    expect(updated.error).toContain("ログイン");

    const deleted = await placesHandlers.placesDelete(["p1"], store, storage);
    expect(deleted.ok).toBe(false);
    expect(deleted.error).toContain("ログイン");

    const saved = await placesHandlers.placesToggleSave(["p1", true], store, storage);
    expect(saved.ok).toBe(false);
    expect(saved.error).toContain("ログイン");

    const checkin = await placesHandlers.placesCheckIn(["p1"], store, storage);
    expect(checkin.ok).toBe(false);
    expect(checkin.error).toContain("ログイン");

    const dismiss = await placesHandlers.placesDismissSuggestion(["s1", "k1"], store, storage);
    expect(dismiss.ok).toBe(false);
    expect(dismiss.error).toContain("ログイン");

    const lookup = await placesHandlers.placesLookupSpot(["渋谷"], store, storage);
    expect(lookup.ok).toBe(false);
    expect(lookup.error).toContain("ログイン");
  });

  it("loads personal, saved, recent, popular, and searched places with category filters", async () => {
    const searchCalls: Array<{ query: string; hasNear: boolean }> = [];

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get(CLIENT_HEADER)).toBe(CLIENT_VALUE);
        expect(req.headers.get("authorization")).toBe("Bearer tok_alice");

        switch (url.pathname) {
          case "/tokuly.geo.v1.PlaceService/ListMyPlaces":
            return protoOk(ListMyPlacesResponseSchema, {
              places: [
                {
                  id: "p_home",
                  ownerId: "u_alice",
                  name: "おうち",
                  emoji: "🏠",
                  label: PlaceLabel.HOME,
                  center: { lat: 35.6595, lng: 139.7005 },
                  radiusMeters: 100,
                  visibility: Visibility.PRIVATE,
                  address: "東京都渋谷区",
                  category: "",
                  myVisitCount: 42,
                  myLastVisitAt: { seconds: 1700000100n, nanos: 0 },
                },
                {
                  id: "p_cafe",
                  ownerId: "u_alice",
                  name: "いつものカフェ",
                  emoji: "☕",
                  label: PlaceLabel.CUSTOM,
                  center: { lat: 35.661, lng: 139.702 },
                  radiusMeters: 50,
                  visibility: Visibility.FRIENDS,
                  address: "渋谷区宇田川町",
                  category: "cafe",
                  myVisitCount: 15,
                  myLastVisitAt: { seconds: 1700000200n, nanos: 0 },
                },
              ],
            });

          case "/tokuly.geo.v1.PlaceService/ListSavedPlaces":
            return protoOk(ListSavedPlacesResponseSchema, {
              places: [
                {
                  id: "p_park",
                  ownerId: "u_bob",
                  name: "代々木公園",
                  emoji: "🌳",
                  label: PlaceLabel.CUSTOM,
                  center: { lat: 35.6717, lng: 139.6949 },
                  radiusMeters: 300,
                  visibility: Visibility.PUBLIC,
                  address: "渋谷区代々木神園町",
                  category: "park",
                  saved: true,
                  myVisitCount: 4,
                },
              ],
              page: { nextCursor: "", hasMore: false },
            });

          case "/tokuly.geo.v1.PlaceService/ListPlaceSuggestions":
            return protoOk(ListPlaceSuggestionsResponseSchema, {
              suggestions: [
                {
                  id: "",
                  center: { lat: 35.665, lng: 139.71 },
                  suggestedName: "表参道ベーカリー",
                  suggestedLabel: PlaceLabel.CUSTOM,
                  visitCount: 6,
                  totalSeconds: 7200n,
                  source: PlaceSuggestionSource.STAYS,
                  address: "港区北青山",
                },
                {
                  id: "imp_sug_1",
                  center: { lat: 35.6812, lng: 139.7671 },
                  suggestedName: "東京駅",
                  suggestedLabel: PlaceLabel.CUSTOM,
                  visitCount: 12,
                  totalSeconds: 3600n,
                  source: PlaceSuggestionSource.IMPORT,
                  address: "千代田区丸の内",
                },
              ],
            });

          case "/tokuly.geo.v1.HistoryService/ListVisits":
            return protoOk(ListVisitsResponseSchema, {
              visits: [
                {
                  id: "v_1",
                  place: {
                    id: "p_cafe",
                    ownerId: "u_alice",
                    name: "いつものカフェ",
                    emoji: "☕",
                    label: PlaceLabel.CUSTOM,
                  },
                  name: "いつものカフェ",
                  arrivedAt: { seconds: 1700000200n, nanos: 0 },
                  departedAt: { seconds: 1700003800n, nanos: 0 },
                  durationSeconds: 3600n,
                  checkIn: true,
                  message: "作業中！",
                  locality: "渋谷区",
                  withFriends: [{ id: "u_bob", handle: "bob", displayName: "ボブ", bot: false }],
                },
              ],
              page: { nextCursor: "", hasMore: false },
            });

          case "/tokuly.geo.v1.LocationService/GetMyLocation":
            return protoOk(GetMyLocationResponseSchema, {
              sharing: true,
              location: {
                userId: "u_alice",
                position: { lat: 35.6598, lng: 139.7009 },
                locality: "渋谷区道玄坂",
              },
            });

          case "/tokuly.geo.v1.PlaceService/SearchPlaces": {
            const body = await decodeReq(req, SearchPlacesRequestSchema);
            searchCalls.push({ query: body.query, hasNear: Boolean(body.near) });
            if (body.query) {
              return protoOk(SearchPlacesResponseSchema, {
                results: [
                  {
                    place: {
                      id: "p_cafe",
                      ownerId: "u_alice",
                      name: "いつものカフェ",
                      emoji: "☕",
                      category: "cafe",
                      center: { lat: 35.661, lng: 139.702 },
                      radiusMeters: 50,
                      myVisitCount: 15,
                    },
                    name: "いつものカフェ",
                    address: "渋谷区宇田川町",
                    friendsVisited: [
                      { id: "u_bob", handle: "bob", displayName: "ボブ", bot: false },
                    ],
                  },
                  {
                    name: "渋谷スクランブル交差点",
                    address: "東京都渋谷区",
                    position: { lat: 35.6595, lng: 139.7004 },
                  },
                ],
              });
            }
            return protoOk(SearchPlacesResponseSchema, {
              results: [
                {
                  place: {
                    id: "p_popular",
                    ownerId: "u_carol",
                    name: "人気ロースタリー",
                    emoji: "☕",
                    category: "cafe",
                    center: { lat: 35.6602, lng: 139.701 },
                    radiusMeters: 60,
                    saved: false,
                    myVisitCount: 2,
                  },
                  name: "人気ロースタリー",
                  address: "渋谷区神南",
                  distanceMeters: 80,
                  friendsVisited: [
                    { id: "u_bob", handle: "bob", displayName: "ボブ", bot: false },
                    { id: "u_dan", handle: "dan", displayName: "ダン", bot: false },
                  ],
                },
              ],
            });
          }

          case "/tokuly.geo.v1.PlaceService/DismissPlaceSuggestion": {
            const body = await decodeReq(req, DismissPlaceSuggestionRequestSchema);
            expect(body.suggestionId).toBe("imp_sug_1");
            return protoOk(DismissPlaceSuggestionResponseSchema, {});
          }

          default:
            return connectError(404, "unimplemented", `Unhandled: ${url.pathname}`);
        }
      },
    });

    const store = createSignedInStore(server.url.toString());
    const storage = createDummyStorage();

    // Load unfiltered list with text search
    const full = await placesHandlers.placesLoadList(
      [1, "search", "渋谷カフェ", "all", false],
      store,
      storage,
    );
    expect(full.error).toBe("");
    expect(full.myPlaces.length).toBe(2);
    expect(full.savedPlaces.length).toBe(1);
    expect(full.recentVisits.length).toBe(1);
    expect(full.recentVisits[0]?.durationSeconds).toBe(3600);
    expect(full.recentVisits[0]?.withNamesSummary).toBe("ボブ");
    expect(full.suggestions.length).toBe(2);
    expect(full.suggestions[0]?.totalMinutes).toBe(120);
    expect(full.popularPlaces[0]?.placeId).toBe("p_popular");
    expect(full.searchResults.length).toBe(2);
    expect(full.searchResults[0]?.isPlace).toBe(true);
    expect(full.searchResults[1]?.isPlace).toBe(false);
    expect(full.ownLocality).toBe("渋谷区道玄坂");
    assertJsonSafeNoBigIntOrUndefined(full);

    // Text search omits `near` for location privacy, while popular discovery uses `near`
    expect(searchCalls).toContainEqual({ query: "渋谷カフェ", hasNear: false });
    expect(searchCalls).toContainEqual({ query: "", hasNear: true });

    // Category filter filters lists while keeping category summary counts
    const cafeOnly = await placesHandlers.placesLoadList(
      [1, "mine", "", "cafe", false],
      store,
      storage,
    );
    expect(cafeOnly.myPlaces.map((p) => p.id)).toEqual(["p_cafe"]);
    expect(cafeOnly.savedPlaces.length).toBe(0);
    expect(cafeOnly.categories.find((c) => c.key === "cafe")?.count).toBe(1);
    expect(cafeOnly.categories.find((c) => c.key === "park")?.count).toBe(1);

    // Dismissing both stay and import suggestions hides them on reload
    const staySug = full.suggestions.find((s) => s.source === "stays")!;
    const impSug = full.suggestions.find((s) => s.source === "import")!;
    const d1 = await placesHandlers.placesDismissSuggestion(
      [staySug.id, staySug.suggestionKey],
      store,
      storage,
    );
    const d2 = await placesHandlers.placesDismissSuggestion(
      [impSug.id, impSug.suggestionKey],
      store,
      storage,
    );
    expect(d1.ok).toBe(true);
    expect(d2.ok).toBe(true);

    const afterDismiss = await placesHandlers.placesLoadList(
      [1, "mine", "", "all", false],
      store,
      storage,
    );
    expect(afterDismiss.suggestions.length).toBe(0);
  });

  it("discovers nearby places with radius and category filters", async () => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        switch (url.pathname) {
          case "/tokuly.geo.v1.LocationService/GetMyLocation":
            return protoOk(GetMyLocationResponseSchema, {
              sharing: true,
              location: {
                position: { lat: 35.6595, lng: 139.7005 },
                locality: "渋谷区",
              },
            });

          case "/tokuly.geo.v1.PlaceService/ReverseGeocode": {
            const body = await decodeReq(req, ReverseGeocodeRequestSchema);
            expect(body.position?.lat).toBeCloseTo(35.6595, 3);
            return protoOk(ReverseGeocodeResponseSchema, {
              result: { name: "道玄坂", locality: "渋谷区", region: "東京都" },
            });
          }

          case "/tokuly.geo.v1.PlaceService/SearchPlaces":
            return protoOk(SearchPlacesResponseSchema, {
              results: [
                {
                  place: {
                    id: "p_near_cafe",
                    ownerId: "u_bob",
                    name: "近所カフェ",
                    emoji: "☕",
                    category: "cafe",
                    center: { lat: 35.6602, lng: 139.7008 },
                    radiusMeters: 80,
                    saved: false,
                  },
                  name: "近所カフェ",
                  address: "渋谷区道玄坂",
                  friendsVisited: [{ id: "u_bob", handle: "bob", displayName: "ボブ", bot: false }],
                },
                {
                  place: {
                    id: "p_far_park",
                    ownerId: "u_bob",
                    name: "遠い公園",
                    emoji: "🌳",
                    category: "park",
                    center: { lat: 35.68, lng: 139.72 },
                    radiusMeters: 200,
                  },
                  name: "遠い公園",
                  address: "新宿区",
                  distanceMeters: 2850,
                },
              ],
            });

          case "/tokuly.geo.v1.PlaceService/ListMyPlaces":
            return protoOk(ListMyPlacesResponseSchema, {
              places: [
                {
                  id: "p_mine_station",
                  ownerId: "u_alice",
                  name: "渋谷駅ハチ公前",
                  emoji: "🚉",
                  category: "station",
                  center: { lat: 35.659, lng: 139.7006 },
                  radiusMeters: 100,
                },
              ],
            });

          default:
            return connectError(404, "unimplemented", `Unhandled: ${url.pathname}`);
        }
      },
    });

    const store = createSignedInStore(server.url.toString());
    const storage = createDummyStorage();

    // Within 500m excludes p_far_park (2850m)
    const within500 = await placesHandlers.placesLoadNearby(
      [1, "", 500, 0, 0, "all", false],
      store,
      storage,
    );
    expect(within500.error).toBe("");
    expect(within500.areaName).toBe("道玄坂・渋谷区・東京都");
    expect(within500.results.map((r) => r.placeId)).toEqual(["p_mine_station", "p_near_cafe"]);
    expect(within500.results[0]?.withinRadius).toBe(true);
    assertJsonSafeNoBigIntOrUndefined(within500);

    // Radius 0 shows all, category "park" shows p_far_park
    const parkAll = await placesHandlers.placesLoadNearby(
      [1, "", 0, 0, 0, "park", false],
      store,
      storage,
    );
    expect(parkAll.results.map((r) => r.placeId)).toEqual(["p_far_park"]);
  });

  it("loads place detail with visits, regulars, minor bot filtering, and handles not_found", async () => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        switch (url.pathname) {
          case "/tokuly.geo.v1.PlaceService/GetPlace": {
            const body = await decodeReq(req, GetPlaceRequestSchema);
            if (body.placeId === "missing_place") {
              return connectError(404, "not_found", "missing", "PLACE_NOT_FOUND");
            }
            return protoOk(GetPlaceResponseSchema, {
              place: {
                id: body.placeId,
                ownerId: "u_bob",
                name: "渋谷ブルースタンド",
                emoji: "☕",
                label: PlaceLabel.CUSTOM,
                center: { lat: 35.661, lng: 139.702 },
                radiusMeters: 120,
                visibility: Visibility.PUBLIC,
                address: "渋谷区宇田川町",
                category: "cafe",
                myVisitCount: 3,
                myLastVisitAt: { seconds: 1700000500n, nanos: 0 },
                saved: true,
              },
              totalVisitCount: 25,
              badges: ["GOOD_FOR_GROUPS", "LOYAL_REGULARS"],
              regulars: [
                {
                  user: { id: "u_bob", handle: "bob", displayName: "ボブ", bot: false },
                  visitCount: 12,
                  rank: 1,
                },
                {
                  user: { id: "u_bot", handle: "bot", displayName: "案内Bot", bot: true },
                  visitCount: 99,
                  rank: 2,
                },
              ],
              friendsVisited: [
                { id: "u_carol", handle: "carol", displayName: "キャロル", bot: false },
                { id: "u_bot", handle: "bot", displayName: "案内Bot", bot: true },
              ],
            });
          }

          case "/tokuly.geo.v1.HistoryService/ListVisits": {
            const body = await decodeReq(req, ListVisitsRequestSchema);
            if (body.placeId === "missing_place") {
              return protoOk(ListVisitsResponseSchema, { visits: [] });
            }
            expect(body.placeId).toBe("p_cafe");
            return protoOk(ListVisitsResponseSchema, {
              visits: [
                {
                  id: "v_10",
                  name: "渋谷ブルースタンド",
                  arrivedAt: { seconds: 1700000500n, nanos: 0 },
                  durationSeconds: 0n,
                  checkIn: true,
                  message: "コーヒーおいしい",
                  withFriends: [
                    { id: "u_bob", handle: "bob", displayName: "ボブ", bot: false },
                    { id: "u_bot", handle: "bot", displayName: "案内Bot", bot: true },
                  ],
                },
              ],
            });
          }

          case "/tokuly.social.v1.FriendService/ListFriends":
            return protoOk(ListFriendsResponseSchema, {
              friends: [
                {
                  user: { id: "u_bob", handle: "bob", displayName: "Bob", bot: false },
                  nickname: "ボブ",
                },
                { user: { id: "u_bot", handle: "bot", displayName: "Bot", bot: true } },
              ],
            });

          case "/tokuly.geo.v1.PlaceService/ListMyPlaces":
            return protoOk(ListMyPlacesResponseSchema, { places: [] });

          case "/tokuly.geo.v1.PlaceService/ListSavedPlaces":
            return protoOk(ListSavedPlacesResponseSchema, { places: [] });

          case "/tokuly.geo.v1.LocationService/GetMyLocation":
            return protoOk(GetMyLocationResponseSchema, { sharing: false });

          default:
            return connectError(404, "unimplemented", `Unhandled: ${url.pathname}`);
        }
      },
    });

    const store = createSignedInStore(server.url.toString());
    const storage = createDummyStorage();

    // Minor user sees bots filtered out
    const minorDetail = await placesHandlers.placesLoadDetail([1, "p_cafe", true], store, storage);
    expect(minorDetail.found).toBe(true);
    expect(minorDetail.error).toBe("");
    expect(minorDetail.canEdit).toBe(false);
    expect(minorDetail.canSave).toBe(true);
    expect(minorDetail.badges).toEqual(["👯 みんなで集まる場所", "🔁 常連さんが多い"]);
    expect(minorDetail.regulars.map((r) => r.userId)).toEqual(["u_bob"]);
    expect(minorDetail.friendsVisited.map((f) => f.userId)).toEqual(["u_carol"]);
    expect(minorDetail.friendCandidates.map((f) => f.userId)).toEqual(["u_bob"]);
    expect(minorDetail.visits[0]?.withNamesSummary).toBe("ボブ");
    assertJsonSafeNoBigIntOrUndefined(minorDetail);

    // Not found returns clean found=false with empty error
    const missing = await placesHandlers.placesLoadDetail(
      [1, "missing_place", false],
      store,
      storage,
    );
    expect(missing.found).toBe(false);
    expect(missing.error).toBe("");

    const cats = await placesHandlers.placesLoadCategories([1], store, storage);
    expect(cats.categories.length).toBeGreaterThanOrEqual(9);
    assertJsonSafeNoBigIntOrUndefined(cats);
  });

  it("handles create, update, delete, save toggle, check-in, lookup, and minor visibility guards", async () => {
    let lastCreateVis = Visibility.UNSPECIFIED;
    let lastUpdateVis = Visibility.UNSPECIFIED;
    let savedFlag = false;
    let lastCheckInCase = "";
    let lastCheckInMsg = "";
    let deletedId = "";

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        switch (url.pathname) {
          case "/tokuly.geo.v1.PlaceService/CreatePlace": {
            const body = await decodeReq(req, CreatePlaceRequestSchema);
            lastCreateVis = body.visibility;
            if (body.label === PlaceLabel.WORK) {
              return connectError(409, "already_exists", "label taken", "LABEL_TAKEN");
            }
            return protoOk(CreatePlaceResponseSchema, {
              place: {
                id: "p_created_1",
                ownerId: "u_alice",
                name: body.name,
                emoji: body.emoji,
                label: body.label,
                center: body.center,
                radiusMeters: body.radiusMeters,
                visibility: body.visibility,
                category: body.category,
              },
            });
          }

          case "/tokuly.geo.v1.PlaceService/UpdatePlace": {
            const body = await decodeReq(req, UpdatePlaceRequestSchema);
            lastUpdateVis = body.visibility ?? Visibility.UNSPECIFIED;
            return protoOk(UpdatePlaceResponseSchema, {
              place: {
                id: body.placeId,
                ownerId: "u_alice",
                name: body.name ?? "",
                emoji: body.emoji ?? "📍",
                label: body.label ?? PlaceLabel.CUSTOM,
                center: body.center,
                radiusMeters: body.radiusMeters ?? 100,
                visibility: body.visibility ?? Visibility.PRIVATE,
                category: body.category ?? "",
              },
            });
          }

          case "/tokuly.geo.v1.PlaceService/DeletePlace": {
            const body = await decodeReq(req, DeletePlaceRequestSchema);
            deletedId = body.placeId;
            return protoOk(DeletePlaceResponseSchema, {});
          }

          case "/tokuly.geo.v1.PlaceService/SavePlace": {
            await decodeReq(req, SavePlaceRequestSchema);
            savedFlag = true;
            return protoOk(SavePlaceResponseSchema, {});
          }

          case "/tokuly.geo.v1.PlaceService/UnsavePlace": {
            await decodeReq(req, UnsavePlaceRequestSchema);
            savedFlag = false;
            return protoOk(UnsavePlaceResponseSchema, {});
          }

          case "/tokuly.geo.v1.PlaceService/CheckIn": {
            const body = await decodeReq(req, CheckInRequestSchema);
            lastCheckInCase = body.where.case ?? "";
            lastCheckInMsg = body.message;
            return protoOk(CheckInResponseSchema, {
              visit: {
                id: "visit_created_1",
                place:
                  body.where.case === "placeId"
                    ? { id: body.where.value, name: "渋谷カフェ" }
                    : undefined,
                name: body.where.case === "position" ? "渋谷区道玄坂" : "渋谷カフェ",
                durationSeconds: 0n,
                checkIn: true,
                message: body.message,
              },
            });
          }

          case "/tokuly.geo.v1.PlaceService/SearchPlaces":
            return protoOk(SearchPlacesResponseSchema, {
              results: [
                {
                  name: "渋谷駅",
                  address: "東京都渋谷区道玄坂2丁目",
                  position: { lat: 35.658, lng: 139.7016 },
                },
              ],
            });

          case "/tokuly.geo.v1.PlaceService/ReverseGeocode":
            return protoOk(ReverseGeocodeResponseSchema, {
              result: { name: "宇田川町", locality: "渋谷区", region: "東京都" },
            });

          default:
            return connectError(404, "unimplemented", `Unhandled: ${url.pathname}`);
        }
      },
    });

    const store = createSignedInStore(server.url.toString());
    const storage = createDummyStorage();

    // Validation errors
    const badName = await placesHandlers.placesCreate(["   "], store, storage);
    expect(badName.ok).toBe(false);
    expect(badName.error).toContain("1〜60文字");

    const badRadius = await placesHandlers.placesCreate(
      ["テスト", "📍", "custom", "", 35.6, 139.7, 5],
      store,
      storage,
    );
    expect(badRadius.ok).toBe(false);
    expect(badRadius.error).toContain("25〜1000m");

    const badCoords = await placesHandlers.placesCreate(
      ["テスト", "📍", "custom", "", 95, 139.7, 100],
      store,
      storage,
    );
    expect(badCoords.ok).toBe(false);
    expect(badCoords.error).toContain("緯度・経度");

    // Home forces PRIVATE even when "public" passed
    const createHome = await placesHandlers.placesCreate(
      ["実家", "🏠", "home", "", 35.6595, 139.7005, 150, "public", "", "", false],
      store,
      storage,
    );
    expect(createHome.ok).toBe(true);
    expect(createHome.placeId).toBe("p_created_1");
    expect(lastCreateVis).toBe(Visibility.PRIVATE);

    // Minor clamps PUBLIC -> FRIENDS on custom place
    const createMinorCustom = await placesHandlers.placesCreate(
      ["放課後カフェ", "☕", "custom", "cafe", 35.66, 139.7, 100, "public", "", "", true],
      store,
      storage,
    );
    expect(createMinorCustom.ok).toBe(true);
    expect(lastCreateVis).toBe(Visibility.FRIENDS);

    // Server tokulyCode mapping (LABEL_TAKEN)
    const labelTaken = await placesHandlers.placesCreate(
      ["会社", "💼", "work", "", 35.66, 139.7, 100, "private"],
      store,
      storage,
    );
    expect(labelTaken.ok).toBe(false);
    expect(labelTaken.error).toContain("すでに登録されています");

    // Update also clamps PUBLIC -> FRIENDS for minor
    const upd = await placesHandlers.placesUpdate(
      ["p_created_1", "更新カフェ", "☕", "custom", "cafe", 35.661, 139.701, 200, "public", true],
      store,
      storage,
    );
    expect(upd.ok).toBe(true);
    expect(lastUpdateVis).toBe(Visibility.FRIENDS);

    // Toggle save on/off
    const favOn = await placesHandlers.placesToggleSave(["p_created_1", true], store, storage);
    expect(favOn.ok).toBe(true);
    expect(favOn.saved).toBe(true);
    expect(savedFlag).toBe(true);

    const favOff = await placesHandlers.placesToggleSave(["p_created_1", false], store, storage);
    expect(favOff.ok).toBe(true);
    expect(favOff.saved).toBe(false);
    expect(savedFlag).toBe(false);

    // Check-in by placeId
    const ciPlace = await placesHandlers.placesCheckIn(
      ["p_created_1", 0, 0, "いま来た", "u_bob,u_carol", 1700000500000],
      store,
      storage,
    );
    expect(ciPlace.ok).toBe(true);
    expect(lastCheckInCase).toBe("placeId");
    expect(lastCheckInMsg).toBe("いま来た");
    expect(ciPlace.arrivedAtLabel).toBe("2023-11-14 22:21");
    assertJsonSafeNoBigIntOrUndefined(ciPlace);

    // Check-in by position
    const ciPos = await placesHandlers.placesCheckIn(
      ["", 35.66, 139.701, "道玄坂なう", "", 1700000600000],
      store,
      storage,
    );
    expect(ciPos.ok).toBe(true);
    expect(lastCheckInCase).toBe("position");

    // Lookup by query and by coordinates
    const byName = await placesHandlers.placesLookupSpot(["渋谷駅", 0, 0], store, storage);
    expect(byName.ok).toBe(true);
    expect(byName.lat).toBeCloseTo(35.658, 3);
    const byCoords = await placesHandlers.placesLookupSpot(["", 35.661, 139.702], store, storage);
    expect(byCoords.ok).toBe(true);
    expect(byCoords.address).toBe("宇田川町・渋谷区・東京都");

    // Delete marks place deleted and hides it immediately from detail
    const del = await placesHandlers.placesDelete(["p_created_1"], store, storage);
    expect(del.ok).toBe(true);
    expect(deletedId).toBe("p_created_1");
    const afterDel = await placesHandlers.placesLoadDetail([1, "p_created_1"], store, storage);
    expect(afterDel.found).toBe(false);
    expect(afterDel.error).toBe("");

    // runForget clears all cached state
    expect(getPlacesRuntimeStatsForTests().deletedPlaceIds).toBeGreaterThan(0);
    runForget();
    expect(getPlacesRuntimeStatsForTests()).toEqual({
      cachedPlaces: 0,
      dismissedSuggestions: 0,
      deletedPlaceIds: 0,
      hasLastPosition: false,
    });
  });
});
