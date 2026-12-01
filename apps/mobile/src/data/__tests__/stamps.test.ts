import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import type { Store } from "../../../app.contract.d.ts";
import {
  StampFormat,
  SubjectType,
  UserSummarySchema,
} from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  CommentSchema,
  CommentStatus,
  CreateCommentRequestSchema,
  CreateCommentResponseSchema,
  CreateReportRequestSchema,
  CreateReportResponseSchema,
  DeleteCommentRequestSchema,
  DeleteCommentResponseSchema,
  GetEngagementResponseSchema,
  ListCommentsResponseSchema,
  ReactionKind,
  RemoveReactionRequestSchema,
  RemoveReactionResponseSchema,
  ReportCategory,
  ReportSchema,
  ReportStatus,
  SetReactionRequestSchema,
  SetReactionResponseSchema,
  SubjectEngagementSchema,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  AddStampsRequestSchema,
  AddStampsResponseSchema,
  ApprovePackRequestSchema,
  ApprovePackResponseSchema,
  ClearRecentStampsRequestSchema,
  ClearRecentStampsResponseSchema,
  CreatePackRequestSchema,
  CreatePackResponseSchema,
  CreatorProfileSchema,
  DeletePackRequestSchema,
  DeletePackResponseSchema,
  DeletePersonalStampRequestSchema,
  DeletePersonalStampResponseSchema,
  FavoriteStampRequestSchema,
  FavoriteStampResponseSchema,
  GetCreatorProfileResponseSchema,
  GetLibraryResponseSchema,
  GetPackRequestSchema,
  GetPackResponseSchema,
  GetPackStatsResponseSchema,
  GetStoreHomeResponseSchema,
  InstallPackRequestSchema,
  InstallPackResponseSchema,
  ListCreatorPacksResponseSchema,
  ListFavoriteStampsResponseSchema,
  ListInstalledPacksResponseSchema,
  ListMyPacksRequestSchema,
  ListMyPacksResponseSchema,
  ListPersonalStampsResponseSchema,
  ListPopularTagsResponseSchema,
  ListPurchasedPacksResponseSchema,
  ListRecentStampsRequestSchema,
  ListRecentStampsResponseSchema,
  ListReviewQueueResponseSchema,
  ListStorePacksRequestSchema,
  ListStorePacksResponseSchema,
  ListUsageLogResponseSchema,
  PackSchema,
  PackStatus,
  PackSummarySchema,
  PriceFilter,
  PurchasePackRequestSchema,
  PurchasePackResponseSchema,
  RecentOrder,
  RejectPackRequestSchema,
  RejectPackResponseSchema,
  RemoveStampRequestSchema,
  RemoveStampResponseSchema,
  ReorderInstalledPacksRequestSchema,
  ReorderInstalledPacksResponseSchema,
  ReviewDecision,
  ReviewItemSchema,
  ReviewRecordSchema,
  SaveOutcome,
  SaveStampRequestSchema,
  SaveStampResponseSchema,
  SearchLibraryStampsRequestSchema,
  SearchLibraryStampsResponseSchema,
  SearchPacksRequestSchema,
  SearchPacksResponseSchema,
  SetPackFeaturedRequestSchema,
  SetPackFeaturedResponseSchema,
  StampSchema,
  StoreSection,
  SubmitPackRequestSchema,
  SubmitPackResponseSchema,
  UnfavoriteStampRequestSchema,
  UnfavoriteStampResponseSchema,
  UninstallPackRequestSchema,
  UninstallPackResponseSchema,
  UnpublishPackRequestSchema,
  UnpublishPackResponseSchema,
  UpdatePackRequestSchema,
  UpdatePackResponseSchema,
  UpdatePersonalStampRequestSchema,
  UpdatePersonalStampResponseSchema,
  UsageContext,
  UsageEntrySchema,
} from "../../../gen/tokuly/stamp/v1/stamp_pb.ts";
import {
  getStampsRuntimeSnapshotForTests,
  stampsAddStamps,
  stampsClearRecents,
  stampsCreatePack,
  stampsDeletePack,
  stampsDeletePackReview,
  stampsDeletePersonalStamp,
  stampsHandlers,
  stampsInstallPack,
  stampsLoadCollections,
  stampsLoadLibrary,
  stampsLoadPackCommunity,
  stampsLoadPackDetail,
  stampsLoadPackStats,
  stampsLoadStoreHome,
  stampsLoadStudio,
  stampsPostPackReview,
  stampsPurchasePack,
  stampsRemoveStamp,
  stampsReorderInstalledPacks,
  stampsReportPack,
  stampsReviewPackDecision,
  stampsSaveStamp,
  stampsSubmitPack,
  stampsToggleFavoriteStamp,
  stampsTogglePackLike,
  stampsUninstallPack,
  stampsUnpublishPack,
  stampsUpdatePack,
  stampsUpdatePersonalStamp,
} from "../features/stamps.ts";
import { runForget } from "../lifecycle.ts";
import type { AnySourceHandler } from "../registry.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { upsertAccountInVault, writeVault } from "../vault.ts";

function createMemoryStore(): Store {
  const map = new Map<string, string>();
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

function createAuthedStore(serverUrl: string, accountId = "u_alice", token = "tok_alice"): Store {
  const store = createMemoryStore();
  const vault = upsertAccountInVault(
    { version: 1, currentServer: serverUrl, servers: {} },
    serverUrl,
    {
      accountId,
      handle: accountId === "u_bob" ? "bob" : "alice",
      displayName: accountId === "u_bob" ? "Bob" : "Alice",
      avatarUrl: "",
      token,
      refreshToken: "ref_1",
      sessionId: "sess_1",
      updatedAt: 1700000000000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function protoOk(bytes: Uint8Array): Response {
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

function assertJsonSafe(value: unknown, path = "root"): void {
  expect(typeof value).not.toBe("bigint");
  expect(value).not.toBeUndefined();
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertJsonSafe(value[i], `${path}[${i}]`);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafe(v, `${path}.${k}`);
    }
  }
}

function sampleTs(seconds = 1_764_600_000n) {
  return create(TimestampSchema, { seconds, nanos: 0 });
}

describe("stamps feature data handlers", () => {
  const servers: Array<ReturnType<typeof Bun.serve>> = [];

  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  afterEach(() => {
    while (servers.length > 0) {
      servers.pop()?.stop(true);
    }
  });

  it("exports uniquely prefixed stampsHandlers assignable to AnySourceHandler", () => {
    const asRegistry: Record<string, AnySourceHandler> = stampsHandlers;
    const keys = Object.keys(asRegistry);
    expect(keys.length).toBeGreaterThan(20);
    for (const key of keys) {
      expect(key.startsWith("stamps")).toBe(true);
    }
    expect(keys).toEqual([
      "stampsLoadStoreHome",
      "stampsLoadCollections",
      "stampsLoadLibrary",
      "stampsLoadPackDetail",
      "stampsLoadPackCommunity",
      "stampsLoadStudio",
      "stampsLoadPackStats",
      "stampsInstallPack",
      "stampsUninstallPack",
      "stampsPurchasePack",
      "stampsReorderInstalledPacks",
      "stampsToggleFavoriteStamp",
      "stampsSaveStamp",
      "stampsClearRecents",
      "stampsUpdatePersonalStamp",
      "stampsDeletePersonalStamp",
      "stampsCreatePack",
      "stampsUpdatePack",
      "stampsAddStamps",
      "stampsRemoveStamp",
      "stampsSubmitPack",
      "stampsUnpublishPack",
      "stampsDeletePack",
      "stampsReviewPackDecision",
      "stampsTogglePackLike",
      "stampsPostPackReview",
      "stampsDeletePackReview",
      "stampsReportPack",
    ]);
  });

  it("returns clean deterministic JSON-safe shapes when unauthenticated", async () => {
    const emptyStore = createMemoryStore();

    const storeRes = await stampsLoadStoreHome(["", "", "all", 1], emptyStore);
    expect(storeRes.error).toContain("ログイン");
    expect(storeRes.featured).toEqual([]);
    assertJsonSafe(storeRes);

    const colRes = await stampsLoadCollections(["featured", "", "all", "", 1], emptyStore);
    expect(colRes.error).toContain("ログイン");
    expect(colRes.packs).toEqual([]);
    assertJsonSafe(colRes);

    const libRes = await stampsLoadLibrary(["packs", "", "last_used", 1], emptyStore);
    expect(libRes.error).toContain("ログイン");
    expect(libRes.installed).toEqual([]);
    assertJsonSafe(libRes);

    const detailRes = await stampsLoadPackDetail(["pack_1", false, 1], emptyStore);
    expect(detailRes.found).toBe(false);
    expect(detailRes.error).toContain("ログイン");
    assertJsonSafe(detailRes);

    const studioRes = await stampsLoadStudio(["all", false, 1], emptyStore);
    expect(studioRes.error).toContain("ログイン");
    expect(studioRes.packs).toEqual([]);
    assertJsonSafe(studioRes);

    const buyRes = await stampsPurchasePack(["pack_1", 120, false], emptyStore);
    expect(buyRes.ok).toBe(false);
    expect(buyRes.error).toContain("ログイン");
    assertJsonSafe(buyRes);

    const createRes = await stampsCreatePack(["Test", "", "", 0, false], emptyStore);
    expect(createRes.ok).toBe(false);
    expect(createRes.error).toContain("ログイン");
    assertJsonSafe(createRes);
  });

  it("roundtrips Store Home, Search, Tags, and Collections over Connect protobuf", async () => {
    const alice = create(UserSummarySchema, {
      id: "u_creator",
      handle: "neko_art",
      displayName: "ねこ絵師",
      verified: true,
    });
    const freePack = create(PackSummarySchema, {
      id: "01950000-0000-7000-8000-000000000001",
      shortId: "neko1234567",
      name: "ゆるねこの毎日",
      creator: alice,
      official: false,
      price: 0,
      stampCount: 16,
      animated: true,
      tags: ["ねこ", "ゆるい"],
      status: PackStatus.PUBLISHED,
      featured: true,
      installCount: 420n,
      sendCount: 9800n,
      likeCount: 88n,
      commentCount: 12n,
      publishedAt: sampleTs(),
      viewer: { installed: true, owned: false, canManage: false, usable: true },
    });
    const paidPack = create(PackSummarySchema, {
      id: "01950000-0000-7000-8000-000000000002",
      shortId: "kuma1234567",
      name: "とくべつベア",
      official: true,
      price: 120,
      stampCount: 24,
      animated: false,
      tags: ["くま", "公式"],
      status: PackStatus.PUBLISHED,
      featured: false,
      installCount: 90n,
      sendCount: 1500n,
      likeCount: 30n,
      commentCount: 4n,
      publishedAt: sampleTs(),
      viewer: { installed: false, owned: false, canManage: false, usable: false },
    });

    const seenQueries: string[] = [];
    const seenSections: StoreSection[] = [];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.stamp.v1.StampStoreService/GetStoreHome") {
          return protoOk(
            toBinary(
              GetStoreHomeResponseSchema,
              create(GetStoreHomeResponseSchema, {
                featured: [freePack],
                popular: [freePack, paidPack],
                newest: [paidPack],
                tags: [
                  { tag: "ねこ", packCount: 14 },
                  { tag: "くま", packCount: 6 },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.stamp.v1.StampStoreService/SearchPacks") {
          const parsed = fromBinary(SearchPacksRequestSchema, buf);
          seenQueries.push(`${parsed.query}:${parsed.price}`);
          return protoOk(
            toBinary(
              SearchPacksResponseSchema,
              create(SearchPacksResponseSchema, {
                packs: [paidPack],
                page: { nextCursor: "c_2", hasMore: true },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.stamp.v1.StampStoreService/ListStorePacks") {
          const parsed = fromBinary(ListStorePacksRequestSchema, buf);
          seenSections.push(parsed.section);
          return protoOk(
            toBinary(
              ListStorePacksResponseSchema,
              create(ListStorePacksResponseSchema, {
                packs: parsed.price === PriceFilter.FREE ? [freePack] : [freePack, paidPack],
                page: { nextCursor: "next_col", hasMore: true },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.stamp.v1.StampStoreService/ListPopularTags") {
          return protoOk(
            toBinary(
              ListPopularTagsResponseSchema,
              create(ListPopularTagsResponseSchema, {
                tags: [{ tag: "ねこ", packCount: 14 }],
              }),
            ),
          );
        }

        return connectError(404, "unimplemented", url.pathname);
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);

    const home = await stampsLoadStoreHome(["", "", "all", 1], store);
    expect(home.error).toBe("");
    expect(home.mode).toBe("home");
    expect(home.featured).toHaveLength(1);
    expect(home.featured[0]?.installCount).toBe(420);
    expect(home.featured[0]?.stateLabel).toBe("追加済み");
    expect(home.popular).toHaveLength(2);
    expect(home.newest[0]?.creatorName).toBe("Tokuly公式");
    expect(home.tags[0]?.tag).toBe("ねこ");
    assertJsonSafe(home);

    const search = await stampsLoadStoreHome(["ベア", "", "paid", 1], store);
    expect(search.mode).toBe("search");
    expect(seenQueries).toEqual([`ベア:${PriceFilter.PAID}`]);
    expect(search.results).toHaveLength(1);
    expect(search.results[0]?.priceLabel).toBe("120コイン");
    expect(search.hasMore).toBe(true);
    assertJsonSafe(search);

    const tagFilter = await stampsLoadStoreHome(["", "#ねこ", "free", 1], store);
    expect(tagFilter.mode).toBe("tag");
    expect(tagFilter.activeTag).toBe("ねこ");
    expect(tagFilter.results).toHaveLength(1);
    assertJsonSafe(tagFilter);

    const collections = await stampsLoadCollections(["official", "", "all", "", 1], store);
    expect(collections.section).toBe("official");
    expect(seenSections).toContain(StoreSection.OFFICIAL);
    expect(collections.packs).toHaveLength(2);
    expect(collections.nextCursor).toBe("next_col");
    assertJsonSafe(collections);
  });

  it("roundtrips Stamp Library reads and mutations (install, uninstall, reorder, favorite, save, recents, personal, log)", async () => {
    let reorderedIds: string[] = [];
    let clearedStampId = "__unset__";
    let updatedPersonalName = "";
    let deletedPersonalId = "";
    let saveOutcomeToReturn = SaveOutcome.PACK_INSTALLED;

    const stampA = create(StampSchema, {
      stampRef: {
        id: "st_1",
        packId: "pack_1",
        name: "わーい",
        imageUrl: "https://cdn.example/st1.png",
        format: StampFormat.STATIC,
        width: 240,
        height: 240,
      },
      emoji: "🎉",
      keywords: ["お祝い", "うれしい"],
      personal: false,
      favorited: false,
      usable: true,
      createdAt: sampleTs(),
    });
    const personalStamp = create(StampSchema, {
      stampRef: {
        id: "st_personal_1",
        packId: "",
        name: "うちの犬",
        imageUrl: "https://cdn.example/dog.png",
        format: StampFormat.STATIC,
        width: 240,
        height: 240,
      },
      emoji: "🐶",
      keywords: ["いぬ"],
      personal: true,
      favorited: true,
      usable: true,
      createdAt: sampleTs(),
    });
    const pack1 = create(PackSummarySchema, {
      id: "pack_1",
      shortId: "p1short",
      name: "パック1",
      price: 0,
      stampCount: 8,
      status: PackStatus.PUBLISHED,
      viewer: { installed: true, owned: false, canManage: false, usable: true },
    });
    const pack2 = create(PackSummarySchema, {
      id: "pack_2",
      shortId: "p2short",
      name: "パック2",
      price: 100,
      stampCount: 12,
      status: PackStatus.PUBLISHED,
      viewer: { installed: true, owned: true, canManage: false, usable: true },
    });

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/GetLibrary") {
          return protoOk(
            toBinary(
              GetLibraryResponseSchema,
              create(GetLibraryResponseSchema, {
                installed: [pack1, pack2],
                recents: [stampA],
                favorites: [personalStamp],
                personal: [personalStamp],
                moreInstalled: false,
                moreFavorites: false,
                morePersonal: false,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/ListInstalledPacks") {
          return protoOk(
            toBinary(
              ListInstalledPacksResponseSchema,
              create(ListInstalledPacksResponseSchema, { packs: [pack1, pack2] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/ReorderInstalledPacks") {
          const parsed = fromBinary(ReorderInstalledPacksRequestSchema, buf);
          reorderedIds = [...parsed.packIds];
          return protoOk(
            toBinary(
              ReorderInstalledPacksResponseSchema,
              create(ReorderInstalledPacksResponseSchema, {}),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/ListFavoriteStamps") {
          return protoOk(
            toBinary(
              ListFavoriteStampsResponseSchema,
              create(ListFavoriteStampsResponseSchema, { stamps: [personalStamp] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/ListRecentStamps") {
          const parsed = fromBinary(ListRecentStampsRequestSchema, buf);
          expect(parsed.order).toBe(RecentOrder.MOST_USED);
          return protoOk(
            toBinary(
              ListRecentStampsResponseSchema,
              create(ListRecentStampsResponseSchema, { stamps: [stampA] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/ListPurchasedPacks") {
          return protoOk(
            toBinary(
              ListPurchasedPacksResponseSchema,
              create(ListPurchasedPacksResponseSchema, { packs: [pack2] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/ListPersonalStamps") {
          return protoOk(
            toBinary(
              ListPersonalStampsResponseSchema,
              create(ListPersonalStampsResponseSchema, { stamps: [personalStamp] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/ListUsageLog") {
          return protoOk(
            toBinary(
              ListUsageLogResponseSchema,
              create(ListUsageLogResponseSchema, {
                entries: [
                  create(UsageEntrySchema, {
                    id: "log_1",
                    stamp: stampA,
                    context: UsageContext.CHAT,
                    sentAt: sampleTs(),
                  }),
                ],
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/SearchLibraryStamps") {
          const parsed = fromBinary(SearchLibraryStampsRequestSchema, buf);
          expect(parsed.query).toBe("🎉");
          return protoOk(
            toBinary(
              SearchLibraryStampsResponseSchema,
              create(SearchLibraryStampsResponseSchema, { stamps: [stampA] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/InstallPack") {
          const parsed = fromBinary(InstallPackRequestSchema, buf);
          expect(parsed.packId).toBe("pack_1");
          return protoOk(
            toBinary(InstallPackResponseSchema, create(InstallPackResponseSchema, { pack: pack1 })),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/UninstallPack") {
          const parsed = fromBinary(UninstallPackRequestSchema, buf);
          expect(parsed.packId).toBe("pack_1");
          return protoOk(
            toBinary(UninstallPackResponseSchema, create(UninstallPackResponseSchema, {})),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/FavoriteStamp") {
          const parsed = fromBinary(FavoriteStampRequestSchema, buf);
          expect(parsed.stampId).toBe("st_1");
          return protoOk(
            toBinary(FavoriteStampResponseSchema, create(FavoriteStampResponseSchema, {})),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/UnfavoriteStamp") {
          const parsed = fromBinary(UnfavoriteStampRequestSchema, buf);
          expect(parsed.stampId).toBe("st_1");
          return protoOk(
            toBinary(UnfavoriteStampResponseSchema, create(UnfavoriteStampResponseSchema, {})),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/SaveStamp") {
          const parsed = fromBinary(SaveStampRequestSchema, buf);
          expect(parsed.stampId).toBe("st_1");
          return protoOk(
            toBinary(
              SaveStampResponseSchema,
              create(SaveStampResponseSchema, {
                outcome: saveOutcomeToReturn,
                stamp: stampA,
                pack: pack2,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/ClearRecentStamps") {
          const parsed = fromBinary(ClearRecentStampsRequestSchema, buf);
          clearedStampId = parsed.stampId;
          return protoOk(
            toBinary(ClearRecentStampsResponseSchema, create(ClearRecentStampsResponseSchema, {})),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/UpdatePersonalStamp") {
          const parsed = fromBinary(UpdatePersonalStampRequestSchema, buf);
          updatedPersonalName = parsed.name ?? "";
          return protoOk(
            toBinary(
              UpdatePersonalStampResponseSchema,
              create(UpdatePersonalStampResponseSchema, { stamp: personalStamp }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/DeletePersonalStamp") {
          const parsed = fromBinary(DeletePersonalStampRequestSchema, buf);
          deletedPersonalId = parsed.stampId;
          return protoOk(
            toBinary(
              DeletePersonalStampResponseSchema,
              create(DeletePersonalStampResponseSchema, {}),
            ),
          );
        }
        return connectError(404, "unimplemented", url.pathname);
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);

    const packsLib = await stampsLoadLibrary(["packs", "", "last_used", 1], store);
    expect(packsLib.installed).toHaveLength(2);
    expect(packsLib.favorites).toHaveLength(1);
    assertJsonSafe(packsLib);

    const favLib = await stampsLoadLibrary(["favorites", "", "last_used", 1], store);
    expect(favLib.favorites[0]?.id).toBe("st_personal_1");

    const recLib = await stampsLoadLibrary(["recents", "", "most_used", 1], store);
    expect(recLib.recents[0]?.id).toBe("st_1");

    const purLib = await stampsLoadLibrary(["purchased", "", "last_used", 1], store);
    expect(purLib.purchased[0]?.id).toBe("pack_2");

    const perLib = await stampsLoadLibrary(["personal", "", "last_used", 1], store);
    expect(perLib.personal[0]?.personal).toBe(true);

    const logLib = await stampsLoadLibrary(["log", "", "last_used", 1], store);
    expect(logLib.usageLog[0]?.contextLabel).toBe("チャット");

    const searchLib = await stampsLoadLibrary(["packs", "🎉", "last_used", 1], store);
    expect(searchLib.tab).toBe("search");
    expect(searchLib.searchResults[0]?.emoji).toBe("🎉");

    const moveUp = await stampsReorderInstalledPacks(["pack_2", "up"], store);
    expect(moveUp.ok).toBe(true);
    expect(reorderedIds).toEqual(["pack_2", "pack_1"]);

    const inst = await stampsInstallPack(["pack_1"], store);
    expect(inst.ok).toBe(true);
    const uninst = await stampsUninstallPack(["pack_1"], store);
    expect(uninst.ok).toBe(true);

    const favOn = await stampsToggleFavoriteStamp(["st_1", false], store);
    expect(favOn.ok).toBe(true);
    const favOff = await stampsToggleFavoriteStamp(["st_1", true], store);
    expect(favOff.ok).toBe(true);

    saveOutcomeToReturn = SaveOutcome.PACK_INSTALLED;
    const savedPack = await stampsSaveStamp(["st_1", false], store);
    expect(savedPack.ok).toBe(true);

    saveOutcomeToReturn = SaveOutcome.PURCHASE_REQUIRED;
    const savedMinorBlocked = await stampsSaveStamp(["st_1", true], store);
    expect(savedMinorBlocked.ok).toBe(false);
    expect(savedMinorBlocked.error).toContain("未成年保護モード");

    const clr = await stampsClearRecents([""], store);
    expect(clr.ok).toBe(true);
    expect(clearedStampId).toBe("");

    const upd = await stampsUpdatePersonalStamp(
      ["st_personal_1", "ぽち", "🐕", "犬 ペット"],
      store,
    );
    expect(upd.ok).toBe(true);
    expect(updatedPersonalName).toBe("ぽち");

    const del = await stampsDeletePersonalStamp(["st_personal_1"], store);
    expect(del.ok).toBe(true);
    expect(deletedPersonalId).toBe("st_personal_1");
  });

  it("enforces isMinor purchase guard and roundtrips Pack Detail, Reviews, and Report", async () => {
    let purchaseCalls = 0;
    let lastReportCategory = ReportCategory.UNSPECIFIED;
    let lastReviewText = "";

    const creator = create(UserSummarySchema, {
      id: "u_bob",
      handle: "bob",
      displayName: "Bob",
    });
    const paidPackSummary = create(PackSummarySchema, {
      id: "pack_paid_1",
      shortId: "paid123",
      name: "プレミアムねこ",
      creator,
      price: 150,
      stampCount: 2,
      status: PackStatus.PUBLISHED,
      viewer: { installed: false, owned: false, canManage: false, usable: false },
    });
    const siblingSummary = create(PackSummarySchema, {
      id: "pack_sib_1",
      shortId: "sib123",
      name: "無料ねこ",
      creator,
      price: 0,
      stampCount: 4,
      status: PackStatus.PUBLISHED,
    });
    const paidPackFull = create(PackSchema, {
      summary: paidPackSummary,
      description: "毎日使えるプレミアムスタンプです。",
      stamps: [
        create(StampSchema, {
          stampRef: {
            id: "st_paid_1",
            packId: "pack_paid_1",
            name: "おはよう",
            imageUrl: "https://cdn.example/ohayo.png",
            format: StampFormat.STATIC,
            width: 240,
            height: 240,
          },
          emoji: "☀️",
          keywords: ["朝", "あいさつ"],
          usable: false,
        }),
      ],
      createdAt: sampleTs(),
      updatedAt: sampleTs(),
    });

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.stamp.v1.StampStoreService/GetPack") {
          const parsed = fromBinary(GetPackRequestSchema, buf);
          expect(parsed.packId).toBe("pack_paid_1");
          return protoOk(
            toBinary(GetPackResponseSchema, create(GetPackResponseSchema, { pack: paidPackFull })),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStoreService/ListCreatorPacks") {
          return protoOk(
            toBinary(
              ListCreatorPacksResponseSchema,
              create(ListCreatorPacksResponseSchema, {
                creator,
                packs: [paidPackSummary, siblingSummary],
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampLibraryService/PurchasePack") {
          purchaseCalls += 1;
          const parsed = fromBinary(PurchasePackRequestSchema, buf);
          expect(parsed.expectedPrice).toBe(150);
          return protoOk(
            toBinary(
              PurchasePackResponseSchema,
              create(PurchasePackResponseSchema, {
                pack: {
                  id: "pack_paid_1",
                  shortId: "paid123",
                  name: "プレミアムねこ",
                  creator: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  price: 150,
                  stampCount: 2,
                  status: PackStatus.PUBLISHED,
                  viewer: { installed: true, owned: true, canManage: false, usable: true },
                },
                charged: 150,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.EngagementService/GetEngagement") {
          return protoOk(
            toBinary(
              GetEngagementResponseSchema,
              create(GetEngagementResponseSchema, {
                engagement: create(SubjectEngagementSchema, {
                  subject: { type: SubjectType.STAMP_PACK, id: "pack_paid_1" },
                  reactions: {
                    likeCount: 15n,
                    dislikeCount: 0n,
                    emojiTotal: 0n,
                    distinctEmoji: 0,
                    emojiCounts: [],
                    viewerReactions: [],
                  },
                  commentCount: 1n,
                  interactionsEnabled: true,
                }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.CommentService/ListComments") {
          return protoOk(
            toBinary(
              ListCommentsResponseSchema,
              create(ListCommentsResponseSchema, {
                comments: [
                  create(CommentSchema, {
                    id: "cmt_1",
                    author: {
                      user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    },
                    text: "★★★★★ とてもかわいいです！",
                    status: CommentStatus.PUBLISHED,
                    likeCount: 3n,
                    createdAt: sampleTs(),
                  }),
                ],
                totalCount: 1n,
                commentsEnabled: true,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.ReactionService/SetReaction") {
          const parsed = fromBinary(SetReactionRequestSchema, buf);
          expect(parsed.subject?.type).toBe(SubjectType.STAMP_PACK);
          expect(parsed.reaction?.kind).toBe(ReactionKind.LIKE);
          return protoOk(
            toBinary(SetReactionResponseSchema, create(SetReactionResponseSchema, {})),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.ReactionService/RemoveReaction") {
          const parsed = fromBinary(RemoveReactionRequestSchema, buf);
          expect(parsed.subject?.type).toBe(SubjectType.STAMP_PACK);
          return protoOk(
            toBinary(RemoveReactionResponseSchema, create(RemoveReactionResponseSchema, {})),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.CommentService/CreateComment") {
          const parsed = fromBinary(CreateCommentRequestSchema, buf);
          expect(parsed.subject?.type).toBe(SubjectType.STAMP_PACK);
          lastReviewText = parsed.text;
          return protoOk(
            toBinary(
              CreateCommentResponseSchema,
              create(CreateCommentResponseSchema, {
                comment: create(CommentSchema, { id: "cmt_new", text: parsed.text }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.CommentService/DeleteComment") {
          const parsed = fromBinary(DeleteCommentRequestSchema, buf);
          expect(parsed.commentId).toBe("cmt_new");
          return protoOk(
            toBinary(DeleteCommentResponseSchema, create(DeleteCommentResponseSchema, {})),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.ReportService/CreateReport") {
          const parsed = fromBinary(CreateReportRequestSchema, buf);
          expect(parsed.subject?.type).toBe(SubjectType.STAMP_PACK);
          lastReportCategory = parsed.category;
          return protoOk(
            toBinary(
              CreateReportResponseSchema,
              create(CreateReportResponseSchema, {
                report: create(ReportSchema, {
                  id: "rep_1",
                  category: parsed.category,
                  status: ReportStatus.SUBMITTED,
                }),
              }),
            ),
          );
        }
        return connectError(404, "unimplemented", url.pathname);
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);

    const minorDetail = await stampsLoadPackDetail(["pack_paid_1", true, 1], store);
    expect(minorDetail.found).toBe(true);
    expect(minorDetail.minorPurchaseBlocked).toBe(true);
    expect(minorDetail.minorNotice).toContain("未成年保護モード");
    expect(minorDetail.creatorPacks.map((p) => p.id)).toEqual(["pack_sib_1"]);
    assertJsonSafe(minorDetail);

    // Minor purchase attempt MUST be blocked before hitting PurchasePack RPC.
    const minorBuy = await stampsPurchasePack(["pack_paid_1", 150, true], store);
    expect(minorBuy.ok).toBe(false);
    expect(minorBuy.error).toContain("未成年保護モード");
    expect(purchaseCalls).toBe(0);

    // Adult purchase proceeds cleanly.
    const adultBuy = await stampsPurchasePack(["pack_paid_1", 150, false], store);
    expect(adultBuy.ok).toBe(true);
    expect(adultBuy.charged).toBe(150);
    expect(adultBuy.pack.owned).toBe(true);
    expect(purchaseCalls).toBe(1);

    const comm = await stampsLoadPackCommunity(["pack_paid_1", 1], store);
    expect(comm.likeCount).toBe(15);
    expect(comm.comments).toHaveLength(1);
    expect(comm.comments[0]?.isAuthor).toBe(true);
    assertJsonSafe(comm);

    const liked = await stampsTogglePackLike(["pack_paid_1", false], store);
    expect(liked.ok).toBe(true);
    const unliked = await stampsTogglePackLike(["pack_paid_1", true], store);
    expect(unliked.ok).toBe(true);

    const rev = await stampsPostPackReview(["pack_paid_1", 4, "よく使ってます"], store);
    expect(rev.ok).toBe(true);
    expect(lastReviewText).toBe("★★★★☆ よく使ってます");

    const delRev = await stampsDeletePackReview(["cmt_new"], store);
    expect(delRev.ok).toBe(true);

    const rep = await stampsReportPack(["pack_paid_1", "copyright", "無断転載のようです"], store);
    expect(rep.ok).toBe(true);
    expect(lastReportCategory).toBe(ReportCategory.COPYRIGHT);

    const afterReport = await stampsLoadPackDetail(["pack_paid_1", false, 1], store);
    expect(afterReport.reportedInSession).toBe(true);
  });

  it("roundtrips Creator Studio & Review Queue including non-moderator FORBIDDEN handling and forget()", async () => {
    let allowReviewQueue = false;
    let lastCreateReqName = "";
    let lastRejectReason = "";

    const draftSummary = create(PackSummarySchema, {
      id: "pack_draft_1",
      shortId: "dr1",
      name: "じぶんのパック",
      price: 0,
      stampCount: 1,
      status: PackStatus.DRAFT,
      viewer: { installed: true, owned: false, canManage: true, usable: true },
    });
    const inReviewSummary = create(PackSummarySchema, {
      id: "pack_rev_1",
      shortId: "rv1",
      name: "審査待ちパック",
      price: 0,
      stampCount: 1,
      status: PackStatus.IN_REVIEW,
      viewer: { installed: true, owned: false, canManage: true, usable: true },
    });

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/GetCreatorProfile") {
          return protoOk(
            toBinary(
              GetCreatorProfileResponseSchema,
              create(GetCreatorProfileResponseSchema, {
                profile: create(CreatorProfileSchema, {
                  trusted: false,
                  packCount: 2,
                  publishedPackCount: 1,
                  installCount: 50n,
                  sendCount: 300n,
                  saleCount: 4n,
                  earnings: 280n,
                  feePercent: 30,
                  maxPacks: 20,
                  maxStampsPerPack: 120,
                  minPrice: 50,
                  maxPrice: 1000,
                }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/ListMyPacks") {
          const parsed = fromBinary(ListMyPacksRequestSchema, buf);
          const packs =
            parsed.status === PackStatus.IN_REVIEW
              ? [inReviewSummary]
              : [draftSummary, inReviewSummary];
          return protoOk(
            toBinary(ListMyPacksResponseSchema, create(ListMyPacksResponseSchema, { packs })),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampReviewService/ListReviewQueue") {
          if (!allowReviewQueue) {
            return connectError(403, "permission_denied", "moderator role required", "FORBIDDEN");
          }
          return protoOk(
            toBinary(
              ListReviewQueueResponseSchema,
              create(ListReviewQueueResponseSchema, {
                items: [
                  create(ReviewItemSchema, {
                    pack: create(PackSchema, {
                      summary: inReviewSummary,
                      description: "審査申請テスト",
                      review: {
                        submittedAt: sampleTs(),
                        pendingStampCount: 1,
                        needsReview: true,
                        note: "",
                      },
                    }),
                    history: [
                      create(ReviewRecordSchema, {
                        decision: ReviewDecision.REJECTED,
                        note: "調整してください",
                        decidedAt: sampleTs(),
                      }),
                    ],
                  }),
                ],
                pendingCount: 1,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/CreatePack") {
          const parsed = fromBinary(CreatePackRequestSchema, buf);
          lastCreateReqName = parsed.name;
          return protoOk(
            toBinary(
              CreatePackResponseSchema,
              create(CreatePackResponseSchema, {
                pack: create(PackSchema, { summary: draftSummary }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/UpdatePack") {
          const parsed = fromBinary(UpdatePackRequestSchema, buf);
          expect(parsed.packId).toBe("pack_draft_1");
          return protoOk(
            toBinary(
              UpdatePackResponseSchema,
              create(UpdatePackResponseSchema, {
                pack: create(PackSchema, { summary: draftSummary }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/AddStamps") {
          const parsed = fromBinary(AddStampsRequestSchema, buf);
          expect(parsed.stamps[0]?.assetId).toBe("ast_1");
          return protoOk(
            toBinary(
              AddStampsResponseSchema,
              create(AddStampsResponseSchema, {
                pack: create(PackSchema, { summary: draftSummary }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/RemoveStamp") {
          const parsed = fromBinary(RemoveStampRequestSchema, buf);
          expect(parsed.stampId).toBe("st_rm_1");
          return protoOk(
            toBinary(
              RemoveStampResponseSchema,
              create(RemoveStampResponseSchema, {
                pack: create(PackSchema, { summary: draftSummary }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/SubmitPack") {
          const parsed = fromBinary(SubmitPackRequestSchema, buf);
          expect(parsed.packId).toBe("pack_draft_1");
          return protoOk(
            toBinary(
              SubmitPackResponseSchema,
              create(SubmitPackResponseSchema, {
                pack: create(PackSchema, { summary: inReviewSummary }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/UnpublishPack") {
          const parsed = fromBinary(UnpublishPackRequestSchema, buf);
          expect(parsed.packId).toBe("pack_rev_1");
          return protoOk(
            toBinary(
              UnpublishPackResponseSchema,
              create(UnpublishPackResponseSchema, {
                pack: create(PackSchema, { summary: draftSummary }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/DeletePack") {
          const parsed = fromBinary(DeletePackRequestSchema, buf);
          expect(parsed.packId).toBe("pack_draft_1");
          return protoOk(toBinary(DeletePackResponseSchema, create(DeletePackResponseSchema, {})));
        }
        if (url.pathname === "/tokuly.stamp.v1.StampStudioService/GetPackStats") {
          return protoOk(
            toBinary(
              GetPackStatsResponseSchema,
              create(GetPackStatsResponseSchema, {
                installCount: 25n,
                sendCount: 190n,
                saleCount: 2n,
                earnings: 140n,
                likeCount: 11n,
                topStamps: [
                  {
                    stamp: create(StampSchema, {
                      stampRef: {
                        id: "st_top_1",
                        packId: "pack_draft_1",
                        name: "おつかれ",
                        format: StampFormat.STATIC,
                      },
                    }),
                    sends: 80n,
                  },
                ],
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampReviewService/ApprovePack") {
          const parsed = fromBinary(ApprovePackRequestSchema, buf);
          expect(parsed.packId).toBe("pack_rev_1");
          return protoOk(
            toBinary(
              ApprovePackResponseSchema,
              create(ApprovePackResponseSchema, {
                pack: {
                  summary: {
                    id: "pack_rev_1",
                    shortId: "rv1",
                    name: "審査待ちパック",
                    status: PackStatus.PUBLISHED,
                  },
                },
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampReviewService/RejectPack") {
          const parsed = fromBinary(RejectPackRequestSchema, buf);
          lastRejectReason = parsed.reason;
          return protoOk(
            toBinary(
              RejectPackResponseSchema,
              create(RejectPackResponseSchema, {
                pack: {
                  summary: {
                    id: "pack_rev_1",
                    shortId: "rv1",
                    name: "審査待ちパック",
                    status: PackStatus.REJECTED,
                  },
                },
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.stamp.v1.StampReviewService/SetPackFeatured") {
          const parsed = fromBinary(SetPackFeaturedRequestSchema, buf);
          return protoOk(
            toBinary(
              SetPackFeaturedResponseSchema,
              create(SetPackFeaturedResponseSchema, {
                pack: {
                  id: "pack_rev_1",
                  shortId: "rv1",
                  name: "審査待ちパック",
                  featured: parsed.featured,
                },
              }),
            ),
          );
        }
        return connectError(404, "unimplemented", url.pathname);
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);

    // Non-moderator gets clean access note without failing Studio load
    const nonModStudio = await stampsLoadStudio(["all", false, 1], store);
    expect(nonModStudio.error).toBe("");
    expect(nonModStudio.canModerate).toBe(false);
    expect(nonModStudio.reviewAccessNote).toContain("モデレーター権限");
    expect(nonModStudio.packs).toHaveLength(2);
    expect(nonModStudio.profile.earnings).toBe(280);
    assertJsonSafe(nonModStudio);

    // Moderator sees review queue
    allowReviewQueue = true;
    const modStudio = await stampsLoadStudio(["in_review", false, 1], store);
    expect(modStudio.canModerate).toBe(true);
    expect(modStudio.reviewPendingCount).toBe(1);
    expect(modStudio.reviewQueue[0]?.lastDecisionLabel).toBe("却下");
    assertJsonSafe(modStudio);

    // Minor cannot create paid packs
    const minorPaidCreate = await stampsCreatePack(
      ["有料テスト", "説明", "ねこ", 100, true],
      store,
    );
    expect(minorPaidCreate.ok).toBe(false);
    expect(minorPaidCreate.error).toContain("未成年保護モード");

    const created = await stampsCreatePack(
      ["テストパック", "毎日使える", "#ねこ ゆるい", 0, false],
      store,
    );
    expect(created.ok).toBe(true);
    expect(lastCreateReqName).toBe("テストパック");

    const updated = await stampsUpdatePack(
      ["pack_draft_1", "改名パック", "新説明", "ねこ", 0, "__KEEP__", false],
      store,
    );
    expect(updated.ok).toBe(true);

    const added = await stampsAddStamps(
      ["pack_draft_1", "ast_1", "おはよう", "☀️", "朝 あいさつ"],
      store,
    );
    expect(added.ok).toBe(true);

    const removed = await stampsRemoveStamp(["st_rm_1"], store);
    expect(removed.ok).toBe(true);

    const submitted = await stampsSubmitPack(["pack_draft_1"], store);
    expect(submitted.ok).toBe(true);
    expect(submitted.pack.status).toBe(PackStatus.IN_REVIEW);

    const unpub = await stampsUnpublishPack(["pack_rev_1"], store);
    expect(unpub.ok).toBe(true);
    expect(unpub.pack.status).toBe(PackStatus.DRAFT);

    const stats = await stampsLoadPackStats(["pack_draft_1", 30], store);
    expect(stats.ok).toBe(true);
    expect(stats.earnings).toBe(140);
    expect(stats.topStampNames).toEqual(["おつかれ (80回)"]);
    assertJsonSafe(stats);

    const approved = await stampsReviewPackDecision(["pack_rev_1", "approve", ""], store);
    expect(approved.ok).toBe(true);

    const emptyReject = await stampsReviewPackDecision(["pack_rev_1", "reject", ""], store);
    expect(emptyReject.ok).toBe(false);

    const rejected = await stampsReviewPackDecision(["pack_rev_1", "reject", "視認性不足"], store);
    expect(rejected.ok).toBe(true);
    expect(lastRejectReason).toBe("視認性不足");

    const featured = await stampsReviewPackDecision(["pack_rev_1", "feature", ""], store);
    expect(featured.ok).toBe(true);

    const deleted = await stampsDeletePack(["pack_draft_1"], store);
    expect(deleted.ok).toBe(true);

    expect(getStampsRuntimeSnapshotForTests().cachedPackIds.length).toBeGreaterThan(0);
    runForget();
    const afterForget = getStampsRuntimeSnapshotForTests();
    expect(afterForget.ownerKey).toBe("");
    expect(afterForget.cachedPackIds).toEqual([]);
    expect(afterForget.reportedPackIds).toEqual([]);
  });

  it("maps domain errors and offline failures gracefully without throwing", async () => {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch() {
        return connectError(400, "failed_precondition", "not enough coins", "INSUFFICIENT_COINS");
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);
    const buyFail = await stampsPurchasePack(["pack_paid", 200, false], store);
    expect(buyFail.ok).toBe(false);
    expect(buyFail.error).toBe("コインが足りません。");
    assertJsonSafe(buyFail);

    // Offline server test
    const deadStore = createAuthedStore("http://127.0.0.1:1");
    const offlineHome = await stampsLoadStoreHome(["", "", "all", 1], deadStore);
    expect(offlineHome.featured).toEqual([]);
    expect(offlineHome.error.length).toBeGreaterThan(0);
    assertJsonSafe(offlineHome);
  });
});
