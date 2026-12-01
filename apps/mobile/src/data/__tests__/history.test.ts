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
  GetRecapRequestSchema as FeedGetRecapRequestSchema,
  GetRecapResponseSchema as FeedGetRecapResponseSchema,
  RecapHighlightType,
  RecapPeriod,
} from "../../../gen/tokuly/feed/v1/feed_pb.ts";
import {
  Activity,
  DeleteHistoryRequestSchema,
  DeleteHistoryResponseSchema,
  GetDayRequestSchema,
  GetDayResponseSchema,
  GetStatsRequestSchema,
  GetStatsResponseSchema,
  ListActiveDaysRequestSchema,
  ListActiveDaysResponseSchema,
  ListMyPlacesResponseSchema,
  ListNightsResponseSchema,
  ListVisitsRequestSchema,
  ListVisitsResponseSchema,
  PlaceLabel,
  SetDayMemoRequestSchema,
  SetDayMemoResponseSchema,
} from "../../../gen/tokuly/geo/v1/geo_pb.ts";
import {
  Audience,
  GetMeResponseSchema,
  GetSettingsResponseSchema,
  UpdateSettingsRequestSchema,
  UpdateSettingsResponseSchema,
} from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import { CLIENT_HEADER, CLIENT_VALUE } from "../config.ts";
import { getHistoryRuntimeStatsForTests, historyHandlers } from "../features/history.ts";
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

describe("history feature data handlers", () => {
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

  it("handles authGen <= 0 and signed-out state cleanly without throwing", async () => {
    const store = createMemoryStore();
    const storage = createDummyStorage();

    const idleHome = await historyHandlers.historyLoadHome([0, false], store, storage);
    expect(idleHome.error).toBe("");
    expect(idleHome.activeDays).toEqual([]);
    assertJsonSafeNoBigIntOrUndefined(idleHome);

    const home = await historyHandlers.historyLoadHome([1, false], store, storage);
    expect(home.error).toContain("ログイン");
    assertJsonSafeNoBigIntOrUndefined(home);

    const toggle = await historyHandlers.historyToggleRecording([false, false], store, storage);
    expect(toggle.ok).toBe(false);
    expect(toggle.error).toContain("ログイン");
    assertJsonSafeNoBigIntOrUndefined(toggle);

    const otd = await historyHandlers.historyLoadOnThisDay([1, false, ""], store, storage);
    expect(otd.error).toContain("ログイン");
    expect(otd.memories).toEqual([]);
    assertJsonSafeNoBigIntOrUndefined(otd);

    const recap = await historyHandlers.historyLoadRecap([1, false, "year", ""], store, storage);
    expect(recap.error).toContain("ログイン");
    assertJsonSafeNoBigIntOrUndefined(recap);

    const yr = await historyHandlers.historyLoadYear(["2026", 1, false, 0], store, storage);
    expect(yr.error).toContain("ログイン");
    expect(yr.found).toBe(false);
    assertJsonSafeNoBigIntOrUndefined(yr);

    const memo = await historyHandlers.historySaveDayMemo(["2026-12-01", "hi"], store, storage);
    expect(memo.ok).toBe(false);
    expect(memo.error).toContain("ログイン");

    const del = await historyHandlers.historyDeleteHistory(
      ["day", "2026-12-01", "", false],
      store,
      storage,
    );
    expect(del.ok).toBe(false);
    expect(del.error).toContain("ログイン");
  });

  it("loads home, toggles recording, loads on-this-day, recap, year/day, saves memo, and deletes history", async () => {
    let recordHistory = true;
    const savedLocationHistoryDays = 30;
    const savedFootprintsVis = Audience.FRIENDS;
    const activeDayQueries: Array<{ year: number; month: number; timeZone: string }> = [];
    const memoWrites: Array<{ date: string; text: string; photoAssetIds: string[] }> = [];
    const deleteCalls: Array<{ fromSec: number; toSec: number; includeFootprints: boolean }> = [];
    const recapCalls: Array<{ period: RecapPeriod; anchorDate: string }> = [];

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
          case "/tokuly.identity.v1.AccountService/GetMe":
            return protoOk(GetMeResponseSchema, {
              me: {
                user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                locale: "ja",
                timeZone: "Asia/Tokyo",
                minor: false,
              },
            });

          case "/tokuly.identity.v1.AccountService/GetSettings":
            return protoOk(GetSettingsResponseSchema, {
              settings: {
                privacy: {
                  recordHistory,
                  locationHistoryDays: savedLocationHistoryDays,
                  footprintsVisibleTo: savedFootprintsVis,
                  shareBattery: true,
                },
              },
            });

          case "/tokuly.identity.v1.AccountService/UpdateSettings": {
            const body = await decodeReq(req, UpdateSettingsRequestSchema);
            expect(body.privacy?.locationHistoryDays).toBe(30);
            expect(body.privacy?.footprintsVisibleTo).toBe(Audience.FRIENDS);
            recordHistory = Boolean(body.privacy?.recordHistory);
            return protoOk(UpdateSettingsResponseSchema, {
              settings: {
                privacy: {
                  recordHistory,
                  locationHistoryDays: savedLocationHistoryDays,
                  footprintsVisibleTo: savedFootprintsVis,
                  shareBattery: true,
                },
              },
            });
          }

          case "/tokuly.geo.v1.HistoryService/GetStats": {
            const body = await decodeReq(req, GetStatsRequestSchema);
            const fromSec = body.from ? Number(body.from.seconds) : 0;
            const is2025Range = fromSec >= 1735600000 && fromSec < 1767200000;
            return protoOk(GetStatsResponseSchema, {
              distanceMeters: is2025Range ? 42000 : 128500,
              visitCount: is2025Range ? 18 : 64,
              placeCount: is2025Range ? 7 : 15,
              countryCount: 2,
              regionCount: 4,
              cellCount: is2025Range ? 85n : 240n,
              bumpCount: is2025Range ? 4 : 19,
              nightsAway: is2025Range ? 2 : 6,
              maxSpeedMps: 24.5,
              countryCodes: ["JP", "KR"],
              byActivity: [
                { activity: Activity.WALKING, distanceMeters: 48500, durationSeconds: 36000n },
                { activity: Activity.TRAIN, distanceMeters: 80000, durationSeconds: 10800n },
              ],
            });
          }

          case "/tokuly.geo.v1.HistoryService/ListVisits": {
            const body = await decodeReq(req, ListVisitsRequestSchema);
            const fromSec = body.from ? Number(body.from.seconds) : 0;
            const allVisits = [
              {
                id: "v_today",
                name: "渋谷スクランブル",
                locality: "東京都渋谷区",
                arrivedAt: { seconds: BigInt(Date.UTC(2026, 11, 1, 3, 0, 0) / 1000), nanos: 0 },
                departedAt: { seconds: BigInt(Date.UTC(2026, 11, 1, 4, 30, 0) / 1000), nanos: 0 },
                durationSeconds: 5400n,
                checkIn: true,
                message: "お昼の集合！",
                place: { id: "p_shibuya", name: "渋谷駅", emoji: "🚉", label: PlaceLabel.CUSTOM },
                withFriends: [
                  { id: "u_bob", handle: "bob", displayName: "Bob" },
                  { id: "u_bot", handle: "tokubot", displayName: "TokulyBot", bot: true },
                ],
              },
              {
                id: "v_nov",
                name: "代々木公園",
                locality: "東京都渋谷区",
                arrivedAt: { seconds: BigInt(Date.UTC(2026, 10, 10, 2, 0, 0) / 1000), nanos: 0 },
                durationSeconds: 3600n,
                checkIn: false,
                message: "",
              },
              {
                id: "v_2025",
                name: "東京タワー",
                locality: "東京都港区",
                arrivedAt: { seconds: BigInt(Date.UTC(2025, 11, 1, 5, 0, 0) / 1000), nanos: 0 },
                durationSeconds: 7200n,
                checkIn: true,
                message: "1年前の今日！",
              },
            ];
            const filtered =
              fromSec > 0
                ? allVisits.filter((v) => Number(v.arrivedAt.seconds) >= fromSec)
                : allVisits;
            return protoOk(ListVisitsResponseSchema, {
              visits: filtered,
              page: { nextCursor: "", hasMore: false },
            });
          }

          case "/tokuly.geo.v1.HistoryService/ListNights":
            return protoOk(ListNightsResponseSchema, {
              nights: [
                {
                  date: "2026-11-30",
                  name: "おうち",
                  atHome: true,
                  from: { seconds: BigInt(Date.UTC(2026, 10, 30, 14, 0, 0) / 1000), nanos: 0 },
                  to: { seconds: BigInt(Date.UTC(2026, 10, 30, 23, 0, 0) / 1000), nanos: 0 },
                },
                {
                  date: "2025-12-01",
                  name: "箱根温泉旅館",
                  atHome: false,
                  withFriends: [{ id: "u_bob", handle: "bob", displayName: "Bob" }],
                },
              ],
              page: { nextCursor: "", hasMore: false },
            });

          case "/tokuly.geo.v1.HistoryService/ListActiveDays": {
            const body = await decodeReq(req, ListActiveDaysRequestSchema);
            activeDayQueries.push({
              year: body.year,
              month: body.month,
              timeZone: body.timeZone,
            });
            if (body.year === 2026 && body.month === 12) {
              return protoOk(ListActiveDaysResponseSchema, {
                days: [
                  {
                    date: "2026-12-01",
                    distanceMeters: 6200,
                    visitCount: 2,
                    newCellCount: 3,
                    hasMemo: true,
                    topLocality: "東京都渋谷区",
                  },
                ],
              });
            }
            if (body.year === 2026 && body.month === 11) {
              return protoOk(ListActiveDaysResponseSchema, {
                days: [
                  {
                    date: "2026-11-10",
                    distanceMeters: 4100,
                    visitCount: 1,
                    newCellCount: 2,
                    hasMemo: false,
                    topLocality: "東京都渋谷区",
                  },
                ],
              });
            }
            if (body.year === 2025 && body.month === 12) {
              return protoOk(ListActiveDaysResponseSchema, {
                days: [
                  {
                    date: "2025-12-01",
                    distanceMeters: 11400,
                    visitCount: 3,
                    newCellCount: 5,
                    hasMemo: true,
                    topLocality: "東京都港区",
                  },
                ],
              });
            }
            if (body.year === 2024 && body.month === 12) {
              return protoOk(ListActiveDaysResponseSchema, {
                days: [
                  {
                    date: "2024-12-01",
                    distanceMeters: 3500,
                    visitCount: 1,
                    newCellCount: 1,
                    hasMemo: false,
                    topLocality: "神奈川県鎌倉市",
                  },
                ],
              });
            }
            return protoOk(ListActiveDaysResponseSchema, { days: [] });
          }

          case "/tokuly.geo.v1.HistoryService/GetDay": {
            const body = await decodeReq(req, GetDayRequestSchema);
            if (body.date === "2025-12-01") {
              return protoOk(GetDayResponseSchema, {
                summary: {
                  date: "2025-12-01",
                  distanceMeters: 11400,
                  visitCount: 2,
                  newCellCount: 5,
                  hasMemo: true,
                  topLocality: "東京都港区",
                },
                pathPolyline: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
                maxSpeedMps: 18.0,
                friendsMet: [
                  { id: "u_bob", handle: "bob", displayName: "Bob" },
                  { id: "u_bot", handle: "tokubot", displayName: "TokulyBot", bot: true },
                  { id: "u_del", handle: "deleted", displayName: "Deleted", deleted: true },
                ],
                memo: {
                  text: "夜景がきれいだった",
                  photos: [
                    {
                      assetId: "ast_memo_1",
                      url: "https://cdn.example/m1.jpg",
                      width: 800,
                      height: 600,
                    },
                  ],
                },
                visits: [
                  {
                    id: "v_2025",
                    name: "東京タワー",
                    locality: "東京都港区",
                    arrivedAt: { seconds: BigInt(Date.UTC(2025, 11, 1, 5, 0, 0) / 1000), nanos: 0 },
                    durationSeconds: 7200n,
                    checkIn: true,
                    message: "1年前の今日！",
                  },
                ],
              });
            }
            return protoOk(GetDayResponseSchema, {
              summary: {
                date: body.date,
                distanceMeters: 3500,
                visitCount: 1,
                newCellCount: 1,
                hasMemo: false,
                topLocality: "神奈川県鎌倉市",
              },
              visits: [],
            });
          }

          case "/tokuly.geo.v1.HistoryService/SetDayMemo": {
            const body = await decodeReq(req, SetDayMemoRequestSchema);
            memoWrites.push({
              date: body.date,
              text: body.text,
              photoAssetIds: [...body.photoAssetIds],
            });
            return protoOk(SetDayMemoResponseSchema, {
              memo: {
                text: body.text,
                photos: body.photoAssetIds.map((assetId) => ({
                  assetId,
                  url: `https://cdn.example/${assetId}.jpg`,
                  width: 800,
                  height: 600,
                })),
              },
            });
          }

          case "/tokuly.geo.v1.HistoryService/DeleteHistory": {
            const body = await decodeReq(req, DeleteHistoryRequestSchema);
            deleteCalls.push({
              fromSec: body.from ? Number(body.from.seconds) : 0,
              toSec: body.to ? Number(body.to.seconds) : 0,
              includeFootprints: body.includeFootprints,
            });
            return protoOk(DeleteHistoryResponseSchema, {});
          }

          case "/tokuly.feed.v1.RecapService/GetRecap": {
            const body = await decodeReq(req, FeedGetRecapRequestSchema);
            recapCalls.push({ period: body.period, anchorDate: body.anchorDate });
            if (body.anchorDate.startsWith("2027-")) {
              return connectError(400, "invalid_argument", "future recap", "RECAP_IN_FUTURE");
            }
            const isMonth = body.period === RecapPeriod.MONTH;
            const yearPrefix = body.anchorDate ? body.anchorDate.slice(0, 4) : "2026";
            return protoOk(FeedGetRecapResponseSchema, {
              recap: {
                period: body.period,
                title: isMonth ? "2026年12月のまとめ" : `${yearPrefix}年のまとめ`,
                startDate: isMonth ? "2026-12-01" : `${yearPrefix}-01-01`,
                endDate: isMonth ? "2026-12-01" : `${yearPrefix}-12-31`,
                timeZone: "Asia/Tokyo",
                complete: yearPrefix !== "2026",
                activityCount: isMonth ? 12 : 140,
                activeDayCount: isMonth ? 1 : 48,
                bumpCount: 19,
                newFriendCount: 3,
                placeCount: 15,
                regionCount: 4,
                areaCount: 38,
                placeNames: ["渋谷スクランブル", "東京タワー"],
                regionNames: ["東京都", "神奈川県"],
                busiestDay: { date: `${yearPrefix}-12-01`, count: 8 },
                mostBumpedFriend: {
                  user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  count: 9,
                },
                topBumpFriends: [
                  { user: { id: "u_bob", handle: "bob", displayName: "Bob" }, count: 9 },
                  {
                    user: { id: "u_bot", handle: "tokubot", displayName: "Bot", bot: true },
                    count: 5,
                  },
                ],
                newFriends: [{ id: "u_carol", handle: "carol", displayName: "Carol" }],
                kinds: [{ kind: "geo.visit", label: "立ち寄り", count: 64 }],
                highlights: [
                  {
                    type: RecapHighlightType.MOST_BUMPED_FRIEND,
                    text: "一番バンプしたのはBobさん！(9回)",
                    value: 9,
                  },
                ],
              },
            });
          }

          case "/tokuly.geo.v1.PlaceService/ListMyPlaces":
            return protoOk(ListMyPlacesResponseSchema, {
              places: [
                {
                  id: "p_shibuya",
                  name: "渋谷スクランブル",
                  emoji: "🏙️",
                  label: PlaceLabel.CUSTOM,
                  address: "東京都渋谷区",
                  myVisitCount: 22,
                },
                {
                  id: "p_home",
                  name: "おうち",
                  emoji: "🏠",
                  label: PlaceLabel.HOME,
                  address: "東京都世田谷区",
                  myVisitCount: 95,
                },
              ],
            });

          default:
            return connectError(404, "not_found", `Unhandled ${url.pathname}`);
        }
      },
    });

    const baseUrl = server.url.toString().replace(/\/$/, "");
    const store = createSignedInStore(baseUrl);
    const storage = createDummyStorage();

    // 1. Home overview
    const home = await historyHandlers.historyLoadHome([1, false, 0, 0, "all"], store, storage);
    expect(home.error).toBe("");
    expect(home.recordingEnabled).toBe(true);
    expect(home.retentionDays).toBe(30);
    expect(home.todayYmd).toBe("2026-12-01");
    expect(home.selectedYear).toBe(2026);
    expect(home.selectedMonth).toBe(12);
    expect(home.stats.cellCount).toBe(240);
    expect(home.stats.distanceLabel).toBe("129 km");
    expect(home.stats.countriesSummary).toContain("🇯🇵");
    expect(home.activeDays).toHaveLength(1);
    expect(home.activeDays[0]?.date).toBe("2026-12-01");
    expect(home.visits).toHaveLength(3);
    expect(home.availableYears.map((y) => y.year)).toEqual([2026, 2025]);
    expect(home.hasRecapTeaser).toBe(true);
    assertJsonSafeNoBigIntOrUndefined(home);

    // 2. Period filter + explicit month navigation
    const homeNov = await historyHandlers.historyLoadHome(
      [1, false, 2026, 11, "month"],
      store,
      storage,
    );
    expect(homeNov.activeDays[0]?.date).toBe("2026-11-10");
    expect(homeNov.visits.map((v) => v.id)).toEqual(["v_nov"]);
    assertJsonSafeNoBigIntOrUndefined(homeNov);

    // 3. Toggle recording off & verify persistence
    const toggledOff = await historyHandlers.historyToggleRecording([false, false], store, storage);
    expect(toggledOff.ok).toBe(true);
    const homeAfterOff = await historyHandlers.historyLoadHome([1, false], store, storage);
    expect(homeAfterOff.recordingEnabled).toBe(false);

    // 4. On This Day memories
    const otd = await historyHandlers.historyLoadOnThisDay([1, false, ""], store, storage);
    expect(otd.error).toBe("");
    expect(otd.targetMmDd).toBe("12-01");
    expect(otd.targetLabel).toBe("12月1日");
    expect(otd.memories.map((m) => m.year)).toEqual([2025, 2024]);
    expect(otd.memories[0]?.yearsAgo).toBe(1);
    expect(otd.memories[0]?.memoText).toBe("夜景がきれいだった");
    expect(otd.memories[0]?.friendsMetNames).toBe("Bob、TokulyBot");
    expect(otd.memories[0]?.shareSummary).toContain("#Tokuly");
    assertJsonSafeNoBigIntOrUndefined(otd);

    const otdMinor = await historyHandlers.historyLoadOnThisDay([1, true, ""], store, storage);
    expect(otdMinor.memories[0]?.friendsMetNames).toBe("Bob");
    expect(otdMinor.minorSafetyNotice).toContain("18歳未満");

    const otdInvalid = await historyHandlers.historyLoadOnThisDay(
      [1, false, "99-99"],
      store,
      storage,
    );
    expect(otdInvalid.error).toContain("MM-DD");

    // 5. Recap (year + month + future error)
    const recapYear = await historyHandlers.historyLoadRecap(
      [1, false, "year", ""],
      store,
      storage,
    );
    expect(recapYear.error).toBe("");
    expect(recapYear.title).toBe("2026年のまとめ");
    expect(recapYear.highlights[0]?.text).toContain("Bob");
    expect(recapYear.topPlaces[0]?.name).toBe("渋谷スクランブル");
    expect(recapYear.topPlaces[0]?.visitCount).toBe(22);
    expect(recapYear.topBumpFriends).toHaveLength(2);
    expect(recapYear.prevAnchorDate).toBe("2025-01-01");
    expect(recapYear.canGoNext).toBe(false);
    assertJsonSafeNoBigIntOrUndefined(recapYear);

    const recapFuture = await historyHandlers.historyLoadRecap(
      [1, false, "year", "2027-01-01"],
      store,
      storage,
    );
    expect(recapFuture.error).toContain("未来");

    // 6. Year screen: YYYY mode & YYYY-MM-DD mode & invalid param
    const yearSummary = await historyHandlers.historyLoadYear(
      ["2025", 1, false, 0],
      store,
      storage,
    );
    expect(yearSummary.found).toBe(true);
    expect(yearSummary.mode).toBe("year");
    expect(yearSummary.year).toBe(2025);
    expect(yearSummary.stats.cellCount).toBe(85);
    expect(yearSummary.months).toHaveLength(1);
    expect(yearSummary.days[0]?.date).toBe("2025-12-01");
    assertJsonSafeNoBigIntOrUndefined(yearSummary);

    const dayDetail = await historyHandlers.historyLoadYear(
      ["2025-12-01", 1, true, 0],
      store,
      storage,
    );
    expect(dayDetail.found).toBe(true);
    expect(dayDetail.mode).toBe("day");
    expect(dayDetail.selectedDate).toBe("2025-12-01");
    expect(dayDetail.prevDate).toBe("2025-11-30");
    expect(dayDetail.nextDate).toBe("2025-12-02");
    expect(dayDetail.selectedDay.hasPolyline).toBe(true);
    expect(dayDetail.selectedDay.polylinePointCount).toBe(3);
    // Minor safety filters out bots and deleted users
    expect(dayDetail.selectedDay.friendsMet.map((f) => f.handle)).toEqual(["bob"]);
    expect(dayDetail.minorSafetyNotice).toContain("18歳未満");
    assertJsonSafeNoBigIntOrUndefined(dayDetail);

    const invalidYear = await historyHandlers.historyLoadYear(
      ["invalid", 1, false, 0],
      store,
      storage,
    );
    expect(invalidYear.found).toBe(false);
    expect(invalidYear.mode).toBe("invalid");
    expect(invalidYear.error).toContain("2026");

    // 7. Save day memo preserves web-uploaded photo asset IDs
    const memoRes = await historyHandlers.historySaveDayMemo(
      ["2025-12-01", "更新したメモ"],
      store,
      storage,
    );
    expect(memoRes.ok).toBe(true);
    expect(memoWrites[0]).toEqual({
      date: "2025-12-01",
      text: "更新したメモ",
      photoAssetIds: ["ast_memo_1"],
    });

    const tooLongMemo = await historyHandlers.historySaveDayMemo(
      ["2025-12-01", "a".repeat(2001)],
      store,
      storage,
    );
    expect(tooLongMemo.ok).toBe(false);
    expect(tooLongMemo.error).toContain("2000");

    // 8. Delete history (day, range validation, all)
    const badRange = await historyHandlers.historyDeleteHistory(
      ["range", "2025-12-05", "2025-12-01", false],
      store,
      storage,
    );
    expect(badRange.ok).toBe(false);
    expect(badRange.error).toContain("YYYY-MM-DD");

    const delDay = await historyHandlers.historyDeleteHistory(
      ["day", "2025-12-01", "", true, "Asia/Tokyo"],
      store,
      storage,
    );
    expect(delDay.ok).toBe(true);
    expect(deleteCalls[0]?.includeFootprints).toBe(true);
    // 2025-12-01 00:00 JST = 2025-11-30 15:00 UTC
    expect(deleteCalls[0]?.fromSec).toBe(Date.UTC(2025, 10, 30, 15, 0, 0) / 1000);
    expect(deleteCalls[0]?.toSec).toBe(Date.UTC(2025, 11, 1, 15, 0, 0) / 1000);

    // 9. Lifecycle runForget() clears cached state completely
    expect(getHistoryRuntimeStatsForTests().accountKey).toContain("u_alice");
    runForget();
    const afterForget = getHistoryRuntimeStatsForTests();
    expect(afterForget.accountKey).toBe("");
    expect(afterForget.todayYmd).toBe("");
    expect(afterForget.recordingEnabled).toBeNull();
    expect(afterForget.memoPhotoCacheSize).toBe(0);
    expect(activeDayQueries.length).toBeGreaterThan(0);
    expect(recapCalls.length).toBeGreaterThan(0);
  });

  it("enforces minor safety and surfaces server unavailable errors cleanly", async () => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.feed.v1.RecapService/GetRecap") {
          return protoOk(FeedGetRecapResponseSchema, {
            recap: {
              period: RecapPeriod.YEAR,
              title: "2026年のまとめ",
              startDate: "2026-01-01",
              endDate: "2026-12-01",
              topBumpFriends: [
                { user: { id: "u_bob", handle: "bob", displayName: "Bob" }, count: 4 },
                { user: { id: "u_bot", handle: "bot", displayName: "Bot", bot: true }, count: 8 },
              ],
            },
          });
        }
        if (url.pathname === "/tokuly.geo.v1.HistoryService/DeleteHistory") {
          return connectError(503, "unavailable", "raw history offline", "HISTORY_UNAVAILABLE");
        }
        return connectError(503, "unavailable", "offline", "HISTORY_UNAVAILABLE");
      },
    });

    const baseUrl = server.url.toString().replace(/\/$/, "");
    const store = createSignedInStore(baseUrl);
    const storage = createDummyStorage();

    const recapMinor = await historyHandlers.historyLoadRecap(
      [1, true, "year", ""],
      store,
      storage,
    );
    expect(recapMinor.error).toBe("");
    expect(recapMinor.minorSafetyNotice).toContain("18歳未満");
    expect(recapMinor.topBumpFriends.map((f) => f.handle)).toEqual(["bob"]);

    const homeErr = await historyHandlers.historyLoadHome([1, true], store, storage);
    expect(homeErr.error).toContain("位置履歴サーバー");

    const delErr = await historyHandlers.historyDeleteHistory(
      ["day", "2026-12-01", "", false],
      store,
      storage,
    );
    expect(delErr.ok).toBe(false);
    expect(delErr.error).toContain("位置履歴サーバー");
  });
});
