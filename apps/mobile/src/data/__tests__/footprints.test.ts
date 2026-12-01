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
  Activity,
  CancelImportRequestSchema,
  CancelImportResponseSchema,
  CreatePlaceRequestSchema,
  CreatePlaceResponseSchema,
  DismissPlaceSuggestionRequestSchema,
  DismissPlaceSuggestionResponseSchema,
  GetCellsRequestSchema,
  GetCellsResponseSchema,
  GetFootprintStatsRequestSchema,
  GetFootprintStatsResponseSchema,
  GetImportRequestSchema,
  GetImportResponseSchema,
  GetLeaderboardRequestSchema,
  GetLeaderboardResponseSchema,
  GetRecapRequestSchema,
  GetRecapResponseSchema,
  GetStatsRequestSchema,
  GetStatsResponseSchema,
  ImportFormat,
  ImportStatus,
  LeaderboardScope,
  ListActiveDaysResponseSchema,
  ListImportsResponseSchema,
  ListPlaceSuggestionsResponseSchema,
  ListVisitsResponseSchema,
  PlaceLabel,
  PlaceSuggestionSource,
  RegionKind,
  SetImportSharedRequestSchema,
  SetImportSharedResponseSchema,
  StartImportRequestSchema,
  StartImportResponseSchema,
  UndoImportRequestSchema,
  UndoImportResponseSchema,
} from "../../../gen/tokuly/geo/v1/geo_pb.ts";
import { CLIENT_HEADER, CLIENT_VALUE } from "../config.ts";
import { footprintsHandlers, getFootprintsRuntimeStatsForTests } from "../features/footprints.ts";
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

function createSignedInStore(serverUrl: string, accountId = "u_alice", handle = "alice"): Store {
  const store = createMemoryStore();
  const vault = upsertAccountInVault(
    { version: 1, currentServer: serverUrl, servers: {} },
    serverUrl,
    {
      accountId,
      handle,
      displayName: handle === "alice" ? "Alice" : "Bob",
      avatarUrl: "",
      token: `tok_${handle}`,
      refreshToken: `ref_${handle}`,
      sessionId: `sess_${handle}`,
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

describe("footprints feature data handlers", () => {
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

    const home = await footprintsHandlers.footprintsLoadHome([1, false], store, storage);
    expect(home.error).toContain("ログイン");
    expect(home.regions).toEqual([]);
    assertJsonSafeNoBigIntOrUndefined(home);

    const recap = await footprintsHandlers.footprintsMarkRecapSeen([], store, storage);
    expect(recap.ok).toBe(false);
    expect(recap.error).toContain("ログイン");

    const fog = await footprintsHandlers.footprintsLoadFog([1, false, "tokyo"], store, storage);
    expect(fog.error).toContain("ログイン");
    assertJsonSafeNoBigIntOrUndefined(fog);

    const heatmap = await footprintsHandlers.footprintsLoadHeatmap(
      [1, false, "all", "visits"],
      store,
      storage,
    );
    expect(heatmap.error).toContain("ログイン");
    assertJsonSafeNoBigIntOrUndefined(heatmap);

    const detail = await footprintsHandlers.footprintsLoadDetail(
      ["JP-13", 1, false],
      store,
      storage,
    );
    expect(detail.error).toContain("ログイン");
    expect(detail.found).toBe(false);
    assertJsonSafeNoBigIntOrUndefined(detail);

    const started = await footprintsHandlers.footprintsStartImport(
      ["ast_1", false],
      store,
      storage,
    );
    expect(started.ok).toBe(false);
    expect(started.error).toContain("ログイン");
  });

  it("loads home, fog, heatmap, region detail, and manages full import lifecycle over Connect-RPC", async () => {
    const leaderboardScopesSeen: LeaderboardScope[] = [];
    const recapMarkSeenCalls: boolean[] = [];
    const heatmapStatRanges: Array<{ hasFrom: boolean; hasTo: boolean }> = [];
    let importStatus = ImportStatus.READING;
    let importShared = false;
    let acceptedSuggestionPlaceName = "";
    let dismissedSuggestionId = "";

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get(CLIENT_HEADER)).toBe(CLIENT_VALUE);
        expect(req.headers.get("authorization")).toMatch(/^Bearer tok_/);
        expect(req.headers.get("content-type")).toBe("application/proto");
        expect(req.headers.get("connect-protocol-version")).toBe("1");

        switch (url.pathname) {
          case "/tokuly.geo.v1.FootprintService/GetStats": {
            await decodeReq(req, GetFootprintStatsRequestSchema);
            return protoOk(GetFootprintStatsResponseSchema, {
              totalCellCount: 25n,
              countryCount: 2,
              world: {
                region: {
                  id: "world",
                  kind: RegionKind.WORLD,
                  name: "World",
                  localName: "世界",
                  countryCode: "",
                  areaKm2: 510072000,
                },
                percent: 0.0024,
                cellCount: 25n,
                exploredKm2: 12.4,
                friendRank: 2,
              },
              regions: [
                {
                  region: {
                    id: "JP-13",
                    kind: RegionKind.ADMIN1,
                    name: "Tokyo",
                    localName: "東京都",
                    countryCode: "JP",
                    areaKm2: 2194,
                    center: { lat: 35.6895, lng: 139.6917 },
                  },
                  percent: 1.42,
                  cellCount: 20n,
                  exploredKm2: 10.2,
                  friendRank: 1,
                },
                {
                  region: {
                    id: "JP",
                    kind: RegionKind.COUNTRY,
                    name: "Japan",
                    localName: "日本",
                    countryCode: "JP",
                    areaKm2: 377975,
                    center: { lat: 36.2048, lng: 138.2529 },
                  },
                  percent: 0.032,
                  cellCount: 25n,
                  exploredKm2: 12.4,
                  friendRank: 2,
                },
              ],
            });
          }

          case "/tokuly.geo.v1.FootprintService/GetRecap": {
            const body = await decodeReq(req, GetRecapRequestSchema);
            recapMarkSeenCalls.push(body.markSeen);
            return protoOk(GetRecapResponseSchema, {
              since: { seconds: 1700000000n, nanos: 0 },
              newCellCount: body.markSeen ? 0n : 6n,
              newCells: body.markSeen ? [] : ["892f5a301abcdef", "892f5a302abcdef"],
              distanceMeters: 4200,
              newRegions: body.markSeen
                ? []
                : [
                    {
                      id: "JP-14",
                      kind: RegionKind.ADMIN1,
                      name: "Kanagawa",
                      localName: "神奈川県",
                      countryCode: "JP",
                    },
                  ],
            });
          }

          case "/tokuly.geo.v1.FootprintService/GetCells": {
            const body = await decodeReq(req, GetCellsRequestSchema);
            expect(body.zoom).toBeGreaterThan(0);
            return protoOk(GetCellsResponseSchema, {
              cells: ["892f5a301abcdef", "892f5a302abcdef", "892f5a303abcdef"],
              resolution: 9,
              truncated: false,
            });
          }

          case "/tokuly.geo.v1.FootprintService/GetLeaderboard": {
            const body = await decodeReq(req, GetLeaderboardRequestSchema);
            if (body.regionId && body.regionId !== "JP-13" && body.regionId !== "JP") {
              return connectError(404, "not_found", "region not found", "REGION_NOT_FOUND");
            }
            leaderboardScopesSeen.push(body.scope);
            return protoOk(GetLeaderboardResponseSchema, {
              region: {
                id: body.regionId || "world",
                kind: body.regionId ? RegionKind.ADMIN1 : RegionKind.WORLD,
                name: body.regionId || "World",
                localName: body.regionId === "JP-13" ? "東京都" : "世界",
              },
              entries: [
                {
                  rank: 1,
                  user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  percent: 3.5,
                  cellCount: 55n,
                },
                {
                  rank: 2,
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  percent: 1.42,
                  cellCount: 25n,
                },
              ],
              me: {
                rank: 2,
                user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                percent: 1.42,
                cellCount: 25n,
              },
            });
          }

          case "/tokuly.geo.v1.HistoryService/GetStats": {
            const body = await decodeReq(req, GetStatsRequestSchema);
            heatmapStatRanges.push({
              hasFrom: Boolean(body.from),
              hasTo: Boolean(body.to),
            });
            const isWindowed = Boolean(body.from && body.to);
            return protoOk(GetStatsResponseSchema, {
              distanceMeters: isWindowed ? 8400 : 28400,
              visitCount: isWindowed ? 3 : 12,
              placeCount: 4,
              countryCount: 2,
              regionCount: 2,
              cellCount: 25n,
              bumpCount: 5,
              nightsAway: 2,
              maxSpeedMps: 22.5,
              byActivity: [
                {
                  activity: Activity.WALKING,
                  distanceMeters: isWindowed ? 3400 : 10400,
                  durationSeconds: 3600n,
                },
                {
                  activity: Activity.TRAIN,
                  distanceMeters: isWindowed ? 5000 : 18000,
                  durationSeconds: 2400n,
                },
              ],
              countryCodes: ["JP", "KR"],
            });
          }

          case "/tokuly.geo.v1.HistoryService/ListVisits":
            return protoOk(ListVisitsResponseSchema, {
              visits: [
                {
                  id: "v_shibuya",
                  name: "渋谷スクランブル",
                  locality: "東京都渋谷区",
                  center: { lat: 35.6595, lng: 139.7006 },
                  arrivedAt: { seconds: 1700001000n, nanos: 0 },
                  durationSeconds: 5400n,
                  checkIn: true,
                  message: "友達とカフェ",
                  withFriends: [{ id: "u_bob", handle: "bob", displayName: "Bob" }],
                },
                {
                  id: "v_sapporo",
                  name: "大通公園",
                  locality: "北海道札幌市",
                  center: { lat: 43.0604, lng: 141.3511 },
                  arrivedAt: { seconds: 1698000000n, nanos: 0 },
                  durationSeconds: 1800n,
                  checkIn: false,
                },
              ],
            });

          case "/tokuly.geo.v1.HistoryService/ListActiveDays":
            return protoOk(ListActiveDaysResponseSchema, {
              days: [
                {
                  date: "2023-11-14",
                  distanceMeters: 6200,
                  visitCount: 2,
                  newCellCount: 4,
                  topLocality: "東京都渋谷区",
                },
              ],
            });

          case "/tokuly.geo.v1.ImportService/ListImports":
            return protoOk(ListImportsResponseSchema, {
              imports: [
                {
                  id: "imp_1",
                  status: importStatus,
                  formats: [ImportFormat.TIMELINE_IOS],
                  shared: importShared,
                  fileName: "location-history.json",
                  bytesRead: importStatus === ImportStatus.COMPLETED ? 1000n : 600n,
                  bytesTotal: 1000n,
                  pointsRead: 320n,
                  pointsUsed: 290n,
                  newCellCount: 18n,
                  newCountryCount: 1,
                  newAdmin1Count: 2,
                  suggestionCount: 1,
                  oldestAt: { seconds: 1600000000n, nanos: 0 },
                  newestAt: { seconds: 1700000000n, nanos: 0 },
                  createdAt: { seconds: 1700002000n, nanos: 0 },
                },
              ],
            });

          case "/tokuly.geo.v1.ImportService/GetImport": {
            const body = await decodeReq(req, GetImportRequestSchema);
            if (body.importId !== "imp_1" && body.importId !== "imp_2") {
              return connectError(404, "not_found", "missing", "IMPORT_NOT_FOUND");
            }
            importStatus = ImportStatus.COMPLETED;
            return protoOk(GetImportResponseSchema, {
              import: {
                id: body.importId,
                status: importStatus,
                formats: [ImportFormat.GPX],
                shared: importShared,
                fileName: body.importId === "imp_2" ? "trail.gpx" : "location-history.json",
                bytesRead: 1000n,
                bytesTotal: 1000n,
                pointsRead: 320n,
                pointsUsed: 290n,
                newCellCount: 18n,
                newCountryCount: 1,
                newAdmin1Count: 2,
                suggestionCount: 1,
                createdAt: { seconds: 1700002000n, nanos: 0 },
              },
            });
          }

          case "/tokuly.geo.v1.ImportService/StartImport": {
            const body = await decodeReq(req, StartImportRequestSchema);
            expect(body.assetId).toBe("ast_gpx_9");
            importShared = body.shared;
            return protoOk(StartImportResponseSchema, {
              import: {
                id: "imp_2",
                status: ImportStatus.QUEUED,
                formats: [ImportFormat.GPX],
                shared: body.shared,
                fileName: "trail.gpx",
                bytesRead: 0n,
                bytesTotal: 2048n,
                createdAt: { seconds: 1700003000n, nanos: 0 },
              },
            });
          }

          case "/tokuly.geo.v1.ImportService/SetImportShared": {
            const body = await decodeReq(req, SetImportSharedRequestSchema);
            importShared = body.shared;
            return protoOk(SetImportSharedResponseSchema, {
              import: {
                id: body.importId,
                status: ImportStatus.COMPLETED,
                shared: body.shared,
                fileName: "location-history.json",
              },
            });
          }

          case "/tokuly.geo.v1.ImportService/CancelImport": {
            const body = await decodeReq(req, CancelImportRequestSchema);
            importStatus = ImportStatus.CANCELLED;
            return protoOk(CancelImportResponseSchema, {
              import: {
                id: body.importId,
                status: ImportStatus.CANCELLED,
                fileName: "location-history.json",
              },
            });
          }

          case "/tokuly.geo.v1.ImportService/UndoImport": {
            const body = await decodeReq(req, UndoImportRequestSchema);
            importStatus = ImportStatus.UNDONE;
            return protoOk(UndoImportResponseSchema, {
              import: {
                id: body.importId,
                status: ImportStatus.UNDONE,
                fileName: "location-history.json",
              },
            });
          }

          case "/tokuly.geo.v1.PlaceService/ListPlaceSuggestions":
            return protoOk(ListPlaceSuggestionsResponseSchema, {
              suggestions: [
                {
                  id: "sug_1",
                  importId: "imp_1",
                  source: PlaceSuggestionSource.IMPORT,
                  suggestedName: "お気に入りの珈琲店",
                  suggestedLabel: PlaceLabel.CUSTOM,
                  visitCount: 7,
                  address: "東京都渋谷区神南",
                  center: { lat: 35.662, lng: 139.699 },
                },
              ],
            });

          case "/tokuly.geo.v1.PlaceService/CreatePlace": {
            const body = await decodeReq(req, CreatePlaceRequestSchema);
            expect(body.visibility).toBe(Visibility.PRIVATE);
            expect(body.suggestionId).toBe("sug_1");
            acceptedSuggestionPlaceName = body.name;
            return protoOk(CreatePlaceResponseSchema, {
              place: { id: "pl_99", name: body.name },
            });
          }

          case "/tokuly.geo.v1.PlaceService/DismissPlaceSuggestion": {
            const body = await decodeReq(req, DismissPlaceSuggestionRequestSchema);
            dismissedSuggestionId = body.suggestionId;
            return protoOk(DismissPlaceSuggestionResponseSchema, {});
          }

          default:
            return connectError(404, "not_found", `Unhandled ${url.pathname}`);
        }
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = createSignedInStore(origin);
    const storage = createDummyStorage();

    // 1. Home dashboard + explorer level math
    const home = await footprintsHandlers.footprintsLoadHome(
      [1, false, "global", "world"],
      store,
      storage,
    );
    expect(home.error).toBe("");
    expect(home.totalCellCount).toBe(25);
    expect(home.explorerLevel).toBe(3); // sqrt(25/5)+1 = 3
    expect(home.explorerNextCells).toBe(45); // 5 * 3^2 = 45
    expect(home.explorerCellsRemaining).toBe(20);
    expect(home.topRegionId).toBe("JP-13");
    expect(home.recap.hasRecap).toBe(true);
    expect(home.recap.newCellCount).toBe(6);
    expect(home.recap.newRegionsSummary).toContain("神奈川県");
    expect(home.leaderboardScope).toBe("global");
    expect(leaderboardScopesSeen).toContain(LeaderboardScope.GLOBAL);
    expect(home.runningImportCount).toBe(1);
    assertJsonSafeNoBigIntOrUndefined(home);

    // 2. Minor protection: global scope must be blocked & coerced to FRIENDS
    leaderboardScopesSeen.length = 0;
    const minorHome = await footprintsHandlers.footprintsLoadHome(
      [1, true, "global", "world"],
      store,
      storage,
    );
    expect(minorHome.globalAllowed).toBe(false);
    expect(minorHome.leaderboardScope).toBe("friends");
    expect(minorHome.minorSafetyNotice).toContain("18歳未満");
    expect(leaderboardScopesSeen).toEqual([LeaderboardScope.FRIENDS]);
    assertJsonSafeNoBigIntOrUndefined(minorHome);

    // 3. Recap markSeen
    const seenRes = await footprintsHandlers.footprintsMarkRecapSeen([], store, storage);
    expect(seenRes.ok).toBe(true);
    expect(recapMarkSeenCalls).toContain(true);

    // 4. Fog-of-war screen: uncovered cells + discovered/locked regions
    const fog = await footprintsHandlers.footprintsLoadFog([1, false, "osaka"], store, storage);
    expect(fog.error).toBe("");
    expect(fog.preset).toBe("osaka");
    expect(fog.uncoveredCellCount).toBe(3);
    expect(fog.resolution).toBe(9);
    expect(fog.discoveredCount).toBe(2); // JP-13, JP
    expect(fog.lockedCount).toBeGreaterThanOrEqual(4); // JP-27, JP-01, JP-47, US, FR
    expect(fog.regions.some((r) => r.id === "JP-27" && !r.discovered)).toBe(true);
    assertJsonSafeNoBigIntOrUndefined(fog);

    // 5. Heatmap screen: all-time & 7d windowed stats + metrics
    const heatAll = await footprintsHandlers.footprintsLoadHeatmap(
      [1, false, "all", "visits"],
      store,
      storage,
    );
    expect(heatAll.error).toBe("");
    expect(heatAll.totalDistanceMeters).toBe(28400);
    expect(heatAll.activities).toHaveLength(2);
    expect(heatAll.hotspots.length).toBeGreaterThanOrEqual(2);
    expect(heatAll.activeDays).toHaveLength(1);
    assertJsonSafeNoBigIntOrUndefined(heatAll);

    const heat7d = await footprintsHandlers.footprintsLoadHeatmap(
      [1, false, "7d", "distance"],
      store,
      storage,
    );
    expect(heat7d.error).toBe("");
    expect(heat7d.timeframe).toBe("7d");
    expect(heat7d.totalDistanceMeters).toBe(8400);
    expect(heatmapStatRanges.some((r) => r.hasFrom && r.hasTo)).toBe(true);
    assertJsonSafeNoBigIntOrUndefined(heat7d);

    // 6. Detail: Region detail filters visits to Tokyo (excludes Sapporo!) & enforces minor leaderboard guard
    leaderboardScopesSeen.length = 0;
    const regionDetail = await footprintsHandlers.footprintsLoadDetail(
      ["JP-13", 1, true, "global"],
      store,
      storage,
    );
    expect(regionDetail.found).toBe(true);
    expect(regionDetail.mode).toBe("region_detail");
    expect(regionDetail.globalAllowed).toBe(false);
    expect(leaderboardScopesSeen).toEqual([LeaderboardScope.FRIENDS]);
    expect(regionDetail.visits.some((v) => v.id === "v_shibuya")).toBe(true);
    expect(regionDetail.visits.some((v) => v.id === "v_sapporo")).toBe(false);
    assertJsonSafeNoBigIntOrUndefined(regionDetail);

    // 7. Detail: Import hub + specific import job + create/refresh/share/cancel/undo + place suggestions
    const importHub = await footprintsHandlers.footprintsLoadDetail(
      ["import", 1, false],
      store,
      storage,
    );
    expect(importHub.found).toBe(true);
    expect(importHub.mode).toBe("import_hub");
    expect(importHub.imports).toHaveLength(1);
    expect(importHub.suggestions).toHaveLength(1);
    assertJsonSafeNoBigIntOrUndefined(importHub);

    const badStart = await footprintsHandlers.footprintsStartImport(["   ", false], store, storage);
    expect(badStart.ok).toBe(false);

    const started = await footprintsHandlers.footprintsStartImport(
      ["ast_gpx_9", true, true],
      store,
      storage,
    );
    expect(started.ok).toBe(true);
    expect(started.itemId).toBe("imp_2");
    expect(started.message).toContain("18歳未満");

    const refreshed = await footprintsHandlers.footprintsRefreshImport(["imp_1"], store, storage);
    expect(refreshed.ok).toBe(true);
    expect(refreshed.message).toContain("完了");

    const impDetail = await footprintsHandlers.footprintsLoadDetail(
      ["imp_1", 1, false],
      store,
      storage,
    );
    expect(impDetail.found).toBe(true);
    expect(impDetail.mode).toBe("import_detail");
    expect(impDetail.selectedImport.id).toBe("imp_1");
    expect(impDetail.suggestions).toHaveLength(1);
    assertJsonSafeNoBigIntOrUndefined(impDetail);

    const sharedOn = await footprintsHandlers.footprintsSetImportShared(
      ["imp_1", true],
      store,
      storage,
    );
    expect(sharedOn.ok).toBe(true);
    expect(importShared).toBe(true);

    const acceptSug = await footprintsHandlers.footprintsAcceptImportSuggestion(
      ["sug_1", "お気に入りの珈琲店", PlaceLabel.CUSTOM, 35.662, 139.699],
      store,
      storage,
    );
    expect(acceptSug.ok).toBe(true);
    expect(acceptedSuggestionPlaceName).toBe("お気に入りの珈琲店");

    const dismissSug = await footprintsHandlers.footprintsDismissImportSuggestion(
      ["sug_1"],
      store,
      storage,
    );
    expect(dismissSug.ok).toBe(true);
    expect(dismissedSuggestionId).toBe("sug_1");

    const cancelled = await footprintsHandlers.footprintsCancelImport(["imp_1"], store, storage);
    expect(cancelled.ok).toBe(true);
    expect(importStatus).toBe(ImportStatus.CANCELLED);

    const undone = await footprintsHandlers.footprintsUndoImport(["imp_1"], store, storage);
    expect(undone.ok).toBe(true);
    expect(importStatus).toBe(ImportStatus.UNDONE);

    // 8. Not found itemId
    const missing = await footprintsHandlers.footprintsLoadDetail(
      ["unknown_region_999", 1, false],
      store,
      storage,
    );
    expect(missing.found).toBe(false);
    expect(missing.mode).toBe("not_found");
    assertJsonSafeNoBigIntOrUndefined(missing);

    // 9. runForget() resets in-memory caches cleanly
    const beforeForget = getFootprintsRuntimeStatsForTests();
    expect(beforeForget.cachedRegionCount).toBeGreaterThan(0);
    expect(beforeForget.cachedImportCount).toBeGreaterThan(0);
    runForget();
    const afterForget = getFootprintsRuntimeStatsForTests();
    expect(afterForget).toEqual({
      accountKey: "",
      cachedRegionCount: 0,
      cachedImportCount: 0,
      cachedLatestEpochMs: 0,
    });
  });

  it("maps Connect-RPC and domain error codes to clean Japanese messages without crashing", async () => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.geo.v1.ImportService/StartImport") {
          return connectError(409, "failed_precondition", "", "IMPORT_RUNNING");
        }
        if (url.pathname === "/tokuly.geo.v1.FootprintService/GetCells") {
          return connectError(403, "permission_denied", "", "FOOTPRINTS_PRIVATE");
        }
        return connectError(429, "resource_exhausted", "", "RATE_LIMITED");
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = createSignedInStore(origin);
    const storage = createDummyStorage();
    expect(store.has(VAULT_SECRET_KEY)).toBe(true);

    const home = await footprintsHandlers.footprintsLoadHome([1, false], store, storage);
    expect(home.error).toContain("リクエストが多すぎます");
    assertJsonSafeNoBigIntOrUndefined(home);

    const fog = await footprintsHandlers.footprintsLoadFog([1, false, "tokyo"], store, storage);
    expect(fog.error).toContain("非公開");
    assertJsonSafeNoBigIntOrUndefined(fog);

    const startRes = await footprintsHandlers.footprintsStartImport(
      ["ast_x", false],
      store,
      storage,
    );
    expect(startRes.ok).toBe(false);
    expect(startRes.error).toContain("別のインポートが読み込み中");
  });
});
