import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import type { Store } from "../../../app.contract.d.ts";
import {
  ImageSchema,
  SubjectType,
  UserSummarySchema,
} from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  CategorySchema,
  CheckNameRequestSchema,
  CheckNameResponseSchema,
  ClearRecentEmojiResponseSchema,
  CustomEmojiSchema,
  EmojiDetailSchema,
  EmojiState,
  GetCatalogResponseSchema,
  GetDeckResponseSchema,
  GetEmojiRequestSchema,
  GetEmojiResponseSchema,
  GetSubmitterProfileResponseSchema,
  ListAuthorEmojiResponseSchema,
  ListCategoriesResponseSchema,
  ListMySubmissionsRequestSchema,
  ListMySubmissionsResponseSchema,
  ListNewestEmojiResponseSchema,
  ListPopularEmojiResponseSchema,
  ListRecentEmojiResponseSchema,
  PickerItemSchema,
  RecordUseRequestSchema,
  RecordUseResponseSchema,
  ResetDeckResponseSchema,
  SearchEmojiRequestSchema,
  SearchEmojiResponseSchema,
  SetDeckRequestSchema,
  SetDeckResponseSchema,
  SubmitEmojiRequestSchema,
  SubmitEmojiResponseSchema,
  SubmitterProfileSchema,
  UpdateSubmissionRequestSchema,
  UpdateSubmissionResponseSchema,
  WithdrawSubmissionRequestSchema,
  WithdrawSubmissionResponseSchema,
} from "../../../gen/tokuly/emoji/v1/emoji_pb.ts";
import {
  CreateReportRequestSchema,
  CreateReportResponseSchema,
  ReportCategory,
  ReportSchema,
  ReportStatus,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  EMOJI_DECK_MAX,
  emojiCheckName,
  emojiClearRecents,
  emojiHandlers,
  emojiInstallPack,
  emojiLoadBrowse,
  emojiLoadDetail,
  emojiLoadPacks,
  emojiLoadSubmissions,
  emojiRecordUse,
  emojiReportEmoji,
  emojiResetDeck,
  emojiSubmitProposal,
  emojiToggleFavoriteEmoji,
  emojiToggleFavoritePack,
  emojiUninstallPack,
  emojiUpdateProposal,
  emojiWithdrawProposal,
  getEmojiRuntimeSnapshotForTests,
  isValidShortcodeName,
  normalizeShortcodeName,
} from "../features/emoji.ts";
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

describe("emoji feature data handlers", () => {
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

  it("exports uniquely prefixed emojiHandlers assignable to AnySourceHandler", () => {
    const asRegistry: Record<string, AnySourceHandler> = emojiHandlers;
    const keys = Object.keys(asRegistry);
    expect(keys.length).toBeGreaterThanOrEqual(15);
    for (const key of keys) {
      expect(key.startsWith("emoji")).toBe(true);
    }
    expect(keys).toEqual([
      "emojiLoadBrowse",
      "emojiLoadPacks",
      "emojiLoadDetail",
      "emojiLoadSubmissions",
      "emojiCheckName",
      "emojiSubmitProposal",
      "emojiUpdateProposal",
      "emojiWithdrawProposal",
      "emojiToggleFavoriteEmoji",
      "emojiInstallPack",
      "emojiUninstallPack",
      "emojiToggleFavoritePack",
      "emojiResetDeck",
      "emojiClearRecents",
      "emojiRecordUse",
      "emojiReportEmoji",
    ]);
  });

  it("normalizes and validates :shortcode: names accurately", () => {
    expect(normalizeShortcodeName(":Neko_Love:")).toBe("neko_love");
    expect(normalizeShortcodeName("  happy-cat  ")).toBe("happy_cat");
    expect(isValidShortcodeName("neko_love")).toBe(true);
    expect(isValidShortcodeName("a1")).toBe(true);
    expect(isValidShortcodeName("a")).toBe(false);
    expect(isValidShortcodeName("__")).toBe(false);
    expect(isValidShortcodeName("日本語")).toBe(false);
    expect(isValidShortcodeName("a".repeat(33))).toBe(false);
  });

  it("returns clean deterministic JSON-safe shapes when unauthenticated", async () => {
    const emptyStore = createMemoryStore();

    const browseRes = await emojiLoadBrowse(["all", "", "", "all", false, 1], emptyStore);
    expect(browseRes.error).toContain("ログイン");
    expect(browseRes.items).toEqual([]);
    assertJsonSafe(browseRes);

    const packsRes = await emojiLoadPacks(["all", false, 1], emptyStore);
    expect(packsRes.error).toContain("ログイン");
    expect(packsRes.packs).toEqual([]);
    assertJsonSafe(packsRes);

    const detailRes = await emojiLoadDetail(["neko", false, 1], emptyStore);
    expect(detailRes.found).toBe(false);
    expect(detailRes.error).toContain("ログイン");
    assertJsonSafe(detailRes);

    const subsRes = await emojiLoadSubmissions(["all", false, 1], emptyStore);
    expect(subsRes.error).toContain("ログイン");
    expect(subsRes.submissions).toEqual([]);
    assertJsonSafe(subsRes);

    const checkRes = await emojiCheckName(["neko"], emptyStore);
    expect(checkRes.ok).toBe(false);
    expect(checkRes.message).toContain("ログイン");
    assertJsonSafe(checkRes);

    const submitRes = await emojiSubmitProposal(
      ["neko", "ast_1", "どうぶつ", "ねこ", "CC0", false, false],
      emptyStore,
    );
    expect(submitRes.ok).toBe(false);
    expect(submitRes.error).toContain("ログイン");
    assertJsonSafe(submitRes);

    const favRes = await emojiToggleFavoriteEmoji([":neko:", true], emptyStore);
    expect(favRes.ok).toBe(false);
    expect(favRes.error).toContain("ログイン");
    assertJsonSafe(favRes);

    const reportRes = await emojiReportEmoji(["e_1", "spam", "test"], emptyStore);
    expect(reportRes.ok).toBe(false);
    expect(reportRes.error).toContain("ログイン");
    assertJsonSafe(reportRes);
  });

  it("roundtrips Browse, Search, Popular/New, Favorites (Deck), Recent, and Minor Sensitive Guards", async () => {
    const neko = create(CustomEmojiSchema, {
      id: "e_neko",
      name: "neko",
      image: create(ImageSchema, {
        url: "https://cdn.example/neko.webp",
        variants: [
          { size: 32, url: "https://cdn.example/neko-32.webp" },
          { size: 128, url: "https://cdn.example/neko-128.webp" },
        ],
      }),
      animated: true,
      category: "どうぶつ",
      aliases: ["ねこ", "cat"],
      sensitive: false,
      localOnly: false,
      addedAt: sampleTs(),
    });
    const inu = create(CustomEmojiSchema, {
      id: "e_inu",
      name: "inu",
      image: create(ImageSchema, { url: "https://cdn.example/inu.webp" }),
      animated: false,
      category: "どうぶつ",
      aliases: ["いぬ", "dog"],
      sensitive: false,
      localOnly: true,
      addedAt: sampleTs(),
    });
    const spicy = create(CustomEmojiSchema, {
      id: "e_spicy",
      name: "spicy_meme",
      image: create(ImageSchema, {
        url: "https://cdn.example/spicy.webp",
        variants: [{ size: 128, url: "https://cdn.example/spicy-128.webp" }],
      }),
      animated: false,
      category: "",
      aliases: ["刺激的"],
      sensitive: true,
      localOnly: false,
      addedAt: sampleTs(),
    });

    let deckCodes = [":neko:", "👍"];
    let recentItems = [
      create(PickerItemSchema, { emoji: ":inu:", custom: inu }),
      create(PickerItemSchema, { emoji: "🎉" }),
    ];
    let lastSearchQuery = "";
    let lastSearchCategory: string | undefined;
    let recordedCodes: string[] = [];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.emoji.v1.EmojiService/GetCatalog") {
          return protoOk(
            toBinary(
              GetCatalogResponseSchema,
              create(GetCatalogResponseSchema, {
                version: 7n,
                emojis: [neko, inu, spicy],
                categories: [create(CategorySchema, { name: "どうぶつ", emojiCount: 2 })],
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ListCategories") {
          return protoOk(
            toBinary(
              ListCategoriesResponseSchema,
              create(ListCategoriesResponseSchema, {
                categories: [create(CategorySchema, { name: "どうぶつ", emojiCount: 2 })],
                uncategorizedCount: 1,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/GetDeck") {
          return protoOk(
            toBinary(
              GetDeckResponseSchema,
              create(GetDeckResponseSchema, {
                items: deckCodes.map((c) =>
                  create(PickerItemSchema, {
                    emoji: c,
                    custom: c === ":neko:" ? neko : c === ":inu:" ? inu : undefined,
                  }),
                ),
                isDefault: false,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/SetDeck") {
          const parsed = fromBinary(SetDeckRequestSchema, buf);
          deckCodes = [...parsed.emojis];
          return protoOk(
            toBinary(
              SetDeckResponseSchema,
              create(SetDeckResponseSchema, {
                items: deckCodes.map((c) =>
                  create(PickerItemSchema, {
                    emoji: c,
                    custom: c === ":neko:" ? neko : c === ":inu:" ? inu : undefined,
                  }),
                ),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/SearchEmoji") {
          const parsed = fromBinary(SearchEmojiRequestSchema, buf);
          lastSearchQuery = parsed.query;
          lastSearchCategory = parsed.category;
          const all = [neko, inu, spicy].filter((e) => {
            if (parsed.category !== undefined && e.category !== parsed.category) return false;
            if (!parsed.query) return true;
            return e.name.includes(parsed.query) || e.aliases.some((a) => a.includes(parsed.query));
          });
          return protoOk(
            toBinary(SearchEmojiResponseSchema, create(SearchEmojiResponseSchema, { emojis: all })),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ListPopularEmoji") {
          return protoOk(
            toBinary(
              ListPopularEmojiResponseSchema,
              create(ListPopularEmojiResponseSchema, { emojis: [inu, neko] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ListNewestEmoji") {
          return protoOk(
            toBinary(
              ListNewestEmojiResponseSchema,
              create(ListNewestEmojiResponseSchema, { emojis: [spicy, inu] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ListRecentEmoji") {
          return protoOk(
            toBinary(
              ListRecentEmojiResponseSchema,
              create(ListRecentEmojiResponseSchema, { items: recentItems }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ClearRecentEmoji") {
          recentItems = [];
          return protoOk(
            toBinary(ClearRecentEmojiResponseSchema, create(ClearRecentEmojiResponseSchema, {})),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/RecordUse") {
          const parsed = fromBinary(RecordUseRequestSchema, buf);
          recordedCodes = [...parsed.emojis];
          return protoOk(toBinary(RecordUseResponseSchema, create(RecordUseResponseSchema, {})));
        }

        return connectError(404, "unimplemented", url.pathname);
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);

    // Adult browse all
    const adultAll = await emojiLoadBrowse(["all", "", "", "all", false, 1], store);
    expect(adultAll.error).toBe("");
    expect(adultAll.catalogVersion).toBe(7);
    expect(adultAll.items).toHaveLength(3);
    expect(adultAll.items[0]?.previewUrl).toBe("https://cdn.example/neko-128.webp");
    expect(adultAll.items[0]?.favorited).toBe(true);
    expect(adultAll.items[2]?.sensitive).toBe(true);
    expect(adultAll.items[2]?.sensitiveBlocked).toBe(false);
    expect(adultAll.items[2]?.imageUrl).toBe("https://cdn.example/spicy.webp");
    assertJsonSafe(adultAll);

    // Minor browse all masks sensitive image URLs
    const minorAll = await emojiLoadBrowse(["all", "", "", "all", true, 1], store);
    const minorSpicy = minorAll.items.find((i) => i.id === "e_spicy");
    expect(minorSpicy?.sensitiveBlocked).toBe(true);
    expect(minorSpicy?.imageUrl).toBe("");
    expect(minorSpicy?.previewUrl).toBe("");
    assertJsonSafe(minorAll);

    // Popular & Newest
    const popRes = await emojiLoadBrowse(["all", "", "", "popular", false, 1], store);
    expect(popRes.items.map((i) => i.name)).toEqual(["inu", "neko"]);
    const newRes = await emojiLoadBrowse(["all", "", "", "new", false, 1], store);
    expect(newRes.items.map((i) => i.name)).toEqual(["spicy_meme", "inu"]);

    // Search with category
    const searchRes = await emojiLoadBrowse(["all", ":neko:", "どうぶつ", "all", false, 1], store);
    expect(searchRes.mode).toBe("search");
    expect(lastSearchQuery).toBe("neko");
    expect(lastSearchCategory).toBe("どうぶつ");
    expect(searchRes.items.map((i) => i.name)).toEqual(["neko"]);
    assertJsonSafe(searchRes);

    // Favorites (Deck) including client-side Japanese katakana query matching
    const favAll = await emojiLoadBrowse(["favorites", "", "", "all", false, 1], store);
    expect(favAll.items).toHaveLength(2);
    expect(favAll.items[0]?.shortcode).toBe(":neko:");
    expect(favAll.items[1]?.isCustom).toBe(false);
    expect(favAll.items[1]?.shortcode).toBe("👍");

    const favFiltered = await emojiLoadBrowse(["favorites", "ネコ", "", "all", false, 1], store);
    expect(favFiltered.items.map((i) => i.name)).toEqual(["neko"]);

    // Recent + RecordUse + ClearRecent
    const recRes = await emojiLoadBrowse(["recent", "", "", "all", false, 1], store);
    expect(recRes.items).toHaveLength(2);
    const recUse = await emojiRecordUse(["e_neko"], store);
    expect(recUse.ok).toBe(true);
    expect(recordedCodes).toEqual([":neko:"]);
    const clrRes = await emojiClearRecents([], store);
    expect(clrRes.ok).toBe(true);
    const recAfterClear = await emojiLoadBrowse(["recent", "", "", "all", false, 1], store);
    expect(recAfterClear.items).toEqual([]);
  });

  it("roundtrips Emoji Packs (catalog, install, uninstall, favorite pack, reset deck)", async () => {
    const neko = create(CustomEmojiSchema, {
      id: "e_neko",
      name: "neko",
      image: create(ImageSchema, { url: "https://cdn.example/neko.webp" }),
      category: "どうぶつ",
      aliases: ["ねこ"],
    });
    const inu = create(CustomEmojiSchema, {
      id: "e_inu",
      name: "inu",
      image: create(ImageSchema, { url: "https://cdn.example/inu.webp" }),
      category: "どうぶつ",
      aliases: ["いぬ"],
    });
    const star = create(CustomEmojiSchema, {
      id: "e_star",
      name: "kirakira",
      image: create(ImageSchema, { url: "https://cdn.example/star.webp" }),
      category: "",
      aliases: ["きらきら"],
      sensitive: true,
    });

    let deckCodes = ["👍"];
    let deckIsDefault = true;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.emoji.v1.EmojiService/GetCatalog") {
          return protoOk(
            toBinary(
              GetCatalogResponseSchema,
              create(GetCatalogResponseSchema, {
                version: 3n,
                emojis: [neko, inu, star],
                categories: [create(CategorySchema, { name: "どうぶつ", emojiCount: 2 })],
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ListCategories") {
          return protoOk(
            toBinary(
              ListCategoriesResponseSchema,
              create(ListCategoriesResponseSchema, {
                categories: [create(CategorySchema, { name: "どうぶつ", emojiCount: 2 })],
                uncategorizedCount: 1,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/GetDeck") {
          return protoOk(
            toBinary(
              GetDeckResponseSchema,
              create(GetDeckResponseSchema, {
                items: deckCodes.map((c) => create(PickerItemSchema, { emoji: c })),
                isDefault: deckIsDefault,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/SetDeck") {
          const parsed = fromBinary(SetDeckRequestSchema, buf);
          deckCodes = [...parsed.emojis];
          deckIsDefault = false;
          return protoOk(
            toBinary(
              SetDeckResponseSchema,
              create(SetDeckResponseSchema, {
                items: deckCodes.map((c) => create(PickerItemSchema, { emoji: c })),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ResetDeck") {
          deckCodes = ["👍"];
          deckIsDefault = true;
          return protoOk(
            toBinary(
              ResetDeckResponseSchema,
              create(ResetDeckResponseSchema, {
                items: [create(PickerItemSchema, { emoji: "👍" })],
              }),
            ),
          );
        }
        return connectError(404, "unimplemented", url.pathname);
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);

    const initialPacks = await emojiLoadPacks(["all", true, 1], store);
    expect(initialPacks.error).toBe("");
    expect(initialPacks.allPacksCount).toBe(2);
    expect(initialPacks.packs[0]?.id).toBe("どうぶつ");
    expect(initialPacks.packs[0]?.installed).toBe(false);
    // Minor mode masks sensitive preview inside uncategorized pack
    expect(initialPacks.packs[1]?.id).toBe("__uncategorized__");
    expect(initialPacks.packs[1]?.coverImageUrl).toBe("");
    assertJsonSafe(initialPacks);

    // Install pack
    const installRes = await emojiInstallPack(["どうぶつ"], store);
    expect(installRes.ok).toBe(true);
    expect(deckCodes).toEqual(["👍", ":neko:", ":inu:"]);

    // Filter installed
    const installedView = await emojiLoadPacks(["installed", false, 1], store);
    expect(installedView.installedPacksCount).toBe(1);
    expect(installedView.packs.map((p) => p.id)).toEqual(["どうぶつ"]);

    // Favorite pack toggle & filter
    const favPack = await emojiToggleFavoritePack(["どうぶつ", true], store);
    expect(favPack.ok).toBe(true);
    expect(favPack.active).toBe(true);
    const favView = await emojiLoadPacks(["favorites", false, 1], store);
    expect(favView.favoritePacksCount).toBe(1);
    expect(favView.packs.map((p) => p.id)).toEqual(["どうぶつ"]);

    // Uninstall pack
    const uninstallRes = await emojiUninstallPack(["どうぶつ"], store);
    expect(uninstallRes.ok).toBe(true);
    expect(deckCodes).toEqual(["👍"]);

    // Reset deck
    const resetRes = await emojiResetDeck([], store);
    expect(resetRes.ok).toBe(true);
    expect(deckIsDefault).toBe(true);
  });

  it("roundtrips Emoji Detail, Favorite Toggle (including deck limit), Report, and runForget()", async () => {
    const author = create(UserSummarySchema, {
      id: "u_bob",
      handle: "bob",
      displayName: "ボブ絵師",
      verified: true,
    });
    const neko = create(CustomEmojiSchema, {
      id: "01950000-0000-7000-8000-000000000010",
      name: "neko",
      image: create(ImageSchema, { url: "https://cdn.example/neko.webp" }),
      animated: true,
      category: "どうぶつ",
      aliases: ["ねこ", "cat"],
      sensitive: true,
      localOnly: false,
      addedAt: sampleTs(),
    });
    const sibling = create(CustomEmojiSchema, {
      id: "01950000-0000-7000-8000-000000000011",
      name: "koneko",
      image: create(ImageSchema, { url: "https://cdn.example/koneko.webp" }),
      category: "どうぶつ",
    });

    let deckCodes: string[] = [];
    let lastReportCat = ReportCategory.UNSPECIFIED;
    let lastReportText = "";

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.emoji.v1.EmojiService/GetEmoji") {
          const parsed = fromBinary(GetEmojiRequestSchema, buf);
          if (parsed.emoji === "missing") {
            return connectError(404, "not_found", "not found", "EMOJI_NOT_FOUND");
          }
          return protoOk(
            toBinary(
              GetEmojiResponseSchema,
              create(GetEmojiResponseSchema, {
                emoji: create(EmojiDetailSchema, {
                  emoji: neko,
                  state: EmojiState.APPROVED,
                  author,
                  license: "CC BY 4.0",
                  useCount: 42n,
                  createdAt: sampleTs(),
                  canEdit: false,
                }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ListAuthorEmoji") {
          return protoOk(
            toBinary(
              ListAuthorEmojiResponseSchema,
              create(ListAuthorEmojiResponseSchema, { emojis: [neko, sibling] }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/GetDeck") {
          return protoOk(
            toBinary(
              GetDeckResponseSchema,
              create(GetDeckResponseSchema, {
                items: deckCodes.map((c) => create(PickerItemSchema, { emoji: c })),
                isDefault: false,
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/SetDeck") {
          const parsed = fromBinary(SetDeckRequestSchema, buf);
          deckCodes = [...parsed.emojis];
          return protoOk(
            toBinary(
              SetDeckResponseSchema,
              create(SetDeckResponseSchema, {
                items: deckCodes.map((c) => create(PickerItemSchema, { emoji: c })),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.ReportService/CreateReport") {
          const parsed = fromBinary(CreateReportRequestSchema, buf);
          expect(parsed.subject?.type).toBe(SubjectType.CUSTOM_EMOJI);
          lastReportCat = parsed.category;
          lastReportText = parsed.text;
          return protoOk(
            toBinary(
              CreateReportResponseSchema,
              create(CreateReportResponseSchema, {
                report: create(ReportSchema, {
                  id: "rep_emoji_1",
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

    // Minor view masks sensitive image
    const minorDetail = await emojiLoadDetail([neko.id, true, 1], store);
    expect(minorDetail.found).toBe(true);
    expect(minorDetail.sensitiveBlocked).toBe(true);
    expect(minorDetail.emoji.imageUrl).toBe("");
    expect(minorDetail.useCount).toBe(42);
    expect(minorDetail.authorHandle).toBe("bob");
    expect(minorDetail.authorEmojis.map((e) => e.name)).toEqual(["koneko"]);
    assertJsonSafe(minorDetail);

    // Adult view exposes image & license
    const adultDetail = await emojiLoadDetail([neko.id, false, 1], store);
    expect(adultDetail.sensitiveBlocked).toBe(false);
    expect(adultDetail.emoji.imageUrl).toBe("https://cdn.example/neko.webp");
    expect(adultDetail.license).toBe("CC BY 4.0");

    // Toggle favorite on & off
    const favOn = await emojiToggleFavoriteEmoji([neko.id, true], store);
    expect(favOn.ok).toBe(true);
    expect(favOn.active).toBe(true);
    expect(deckCodes).toEqual([":neko:"]);

    const favOff = await emojiToggleFavoriteEmoji([":neko:", false], store);
    expect(favOff.ok).toBe(true);
    expect(favOff.active).toBe(false);
    expect(deckCodes).toEqual([]);

    // Deck full check (EMOJI_DECK_MAX = 100)
    deckCodes = Array.from({ length: EMOJI_DECK_MAX }, (_, idx) => `:e_${idx}:`);
    const favFull = await emojiToggleFavoriteEmoji([":neko:", true], store);
    expect(favFull.ok).toBe(false);
    expect(favFull.error).toContain("100");

    // Report validation & submission
    const badReport = await emojiReportEmoji([neko.id, "invalid_cat", ""], store);
    expect(badReport.ok).toBe(false);
    expect(badReport.error).toContain("通報の理由");

    const okReport = await emojiReportEmoji([neko.id, "copyright", "無断利用"], store);
    expect(okReport.ok).toBe(true);
    expect(lastReportCat).toBe(ReportCategory.COPYRIGHT);
    expect(lastReportText).toBe("無断利用");

    const afterReport = await emojiLoadDetail([neko.id, false, 1], store);
    expect(afterReport.reportedInSession).toBe(true);

    // Missing emoji error mapping
    const missingDetail = await emojiLoadDetail(["missing", false, 1], store);
    expect(missingDetail.found).toBe(false);
    expect(missingDetail.error).toBe("その絵文字は見つかりませんでした。");

    // runForget() resets all cached state
    expect(getEmojiRuntimeSnapshotForTests().cachedEmojiIds.length).toBeGreaterThan(0);
    expect(getEmojiRuntimeSnapshotForTests().reportedEmojiIds).toContain(neko.id);
    runForget();
    const afterForget = getEmojiRuntimeSnapshotForTests();
    expect(afterForget.ownerKey).toBe("");
    expect(afterForget.cachedEmojiIds).toEqual([]);
    expect(afterForget.favoritePackIds).toEqual([]);
    expect(afterForget.reportedEmojiIds).toEqual([]);
  });

  it("roundtrips Emoji Submissions (Profile, CheckName, Submit, Update, Withdraw) and error handling", async () => {
    let checkNameCalls = 0;
    let submittedReq: { name: string; assetId: string; aliases: string[] } | null = null;
    let updatedReq: { emojiId: string; name?: string; assetId?: string } | null = null;
    let withdrawnId = "";

    const pendingEmoji = create(CustomEmojiSchema, {
      id: "sub_1",
      name: "my_cat",
      image: create(ImageSchema, { assetId: "ast_1", url: "https://cdn.example/my_cat.webp" }),
      category: "どうぶつ",
      aliases: ["ねこ"],
    });

    const apiServer = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.emoji.v1.EmojiSubmissionService/GetSubmitterProfile") {
          return protoOk(
            toBinary(
              GetSubmitterProfileResponseSchema,
              create(GetSubmitterProfileResponseSchema, {
                profile: create(SubmitterProfileSchema, {
                  trusted: false,
                  pendingCount: 1,
                  maxPending: 5,
                  approvedCount: 3,
                  maxImageBytes: 512n * 1024n,
                  minImageEdge: 64,
                  maxAliases: 16,
                }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiSubmissionService/ListMySubmissions") {
          const parsed = fromBinary(ListMySubmissionsRequestSchema, buf);
          const detail = create(EmojiDetailSchema, {
            emoji: pendingEmoji,
            state: EmojiState.REJECTED,
            reviewNote: "背景を透過してください",
            canEdit: true,
            license: "自作",
            createdAt: sampleTs(),
          });
          return protoOk(
            toBinary(
              ListMySubmissionsResponseSchema,
              create(ListMySubmissionsResponseSchema, {
                emojis: parsed.state === EmojiState.APPROVED ? [] : [detail],
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiService/ListCategories") {
          return protoOk(
            toBinary(
              ListCategoriesResponseSchema,
              create(ListCategoriesResponseSchema, {
                categories: [create(CategorySchema, { name: "どうぶつ", emojiCount: 4 })],
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiSubmissionService/CheckName") {
          checkNameCalls += 1;
          const parsed = fromBinary(CheckNameRequestSchema, buf);
          if (parsed.name === "taken_name") {
            return protoOk(
              toBinary(
                CheckNameResponseSchema,
                create(CheckNameResponseSchema, {
                  available: false,
                  name: "taken_name",
                  reason: "NAME_TAKEN",
                }),
              ),
            );
          }
          return protoOk(
            toBinary(
              CheckNameResponseSchema,
              create(CheckNameResponseSchema, {
                available: true,
                name: parsed.name,
                reason: "",
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiSubmissionService/SubmitEmoji") {
          const parsed = fromBinary(SubmitEmojiRequestSchema, buf);
          if (parsed.name === "too_many") {
            return connectError(400, "resource_exhausted", "too many pending", "TOO_MANY_PENDING");
          }
          submittedReq = {
            name: parsed.name,
            assetId: parsed.assetId,
            aliases: [...parsed.aliases],
          };
          return protoOk(
            toBinary(
              SubmitEmojiResponseSchema,
              create(SubmitEmojiResponseSchema, {
                emoji: create(EmojiDetailSchema, {
                  emoji: create(CustomEmojiSchema, { id: "sub_new", name: parsed.name }),
                  state: EmojiState.PENDING,
                  canEdit: true,
                }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiSubmissionService/UpdateSubmission") {
          const parsed = fromBinary(UpdateSubmissionRequestSchema, buf);
          updatedReq = {
            emojiId: parsed.emojiId,
            name: parsed.name,
            assetId: parsed.assetId,
          };
          return protoOk(
            toBinary(
              UpdateSubmissionResponseSchema,
              create(UpdateSubmissionResponseSchema, {
                emoji: create(EmojiDetailSchema, {
                  emoji: create(CustomEmojiSchema, {
                    id: parsed.emojiId,
                    name: parsed.name ?? "my_cat",
                  }),
                  state: EmojiState.PENDING,
                  canEdit: true,
                }),
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.emoji.v1.EmojiSubmissionService/WithdrawSubmission") {
          const parsed = fromBinary(WithdrawSubmissionRequestSchema, buf);
          withdrawnId = parsed.emojiId;
          return protoOk(
            toBinary(
              WithdrawSubmissionResponseSchema,
              create(WithdrawSubmissionResponseSchema, {}),
            ),
          );
        }

        return connectError(404, "unimplemented", url.pathname);
      },
    });
    servers.push(apiServer);

    const store = createAuthedStore(apiServer.url.origin);

    const subs = await emojiLoadSubmissions(["all", false, 1], store);
    expect(subs.error).toBe("");
    expect(subs.profile.maxImageKb).toBe(512);
    expect(subs.profile.pendingCount).toBe(1);
    expect(subs.categories[0]?.name).toBe("どうぶつ");
    expect(subs.submissions[0]?.reviewNote).toBe("背景を透過してください");
    assertJsonSafe(subs);

    // Invalid local shortcode fails without calling server
    const badCheck = await emojiCheckName(["__"], store);
    expect(badCheck.available).toBe(false);
    expect(badCheck.reason).toBe("NAME_INVALID");
    expect(checkNameCalls).toBe(0);

    // Server NAME_TAKEN check
    const takenCheck = await emojiCheckName([":TAKEN_NAME:"], store);
    expect(takenCheck.available).toBe(false);
    expect(takenCheck.reason).toBe("NAME_TAKEN");
    expect(takenCheck.message).toContain("すでに存在");

    // Available check
    const okCheck = await emojiCheckName([":Fresh_Neko:"], store);
    expect(okCheck.available).toBe(true);
    expect(okCheck.shortcode).toBe(":fresh_neko:");

    // Minor cannot submit sensitive emoji
    const minorSensitive = await emojiSubmitProposal(
      ["fresh_neko", "ast_1", "どうぶつ", "ねこ", "自作", true, true],
      store,
    );
    expect(minorSensitive.ok).toBe(false);
    expect(minorSensitive.error).toContain("未成年保護モード");

    // Submit proposal
    const subOk = await emojiSubmitProposal(
      [":Fresh_Neko:", "ast_99", "どうぶつ", "ねこ, cat にゃー", "自作", false, false],
      store,
    );
    expect(subOk.ok).toBe(true);
    expect(subOk.emojiId).toBe("sub_new");
    expect(subOk.shortcode).toBe(":fresh_neko:");
    expect(submittedReq).toEqual({
      name: "fresh_neko",
      assetId: "ast_99",
      aliases: ["ねこ", "cat", "にゃー"],
    });

    // Server error mapping
    const subTooMany = await emojiSubmitProposal(
      ["too_many", "ast_1", "", "", "", false, false],
      store,
    );
    expect(subTooMany.ok).toBe(false);
    expect(subTooMany.error).toContain("上限");

    // Update proposal (empty mediaRef leaves assetId undefined)
    const updOk = await emojiUpdateProposal(
      ["sub_1", "my_cat_v2", "", "どうぶつ", "ねこ", "CC0", false, false],
      store,
    );
    expect(updOk.ok).toBe(true);
    expect(updatedReq).toEqual({
      emojiId: "sub_1",
      name: "my_cat_v2",
      assetId: undefined,
    });

    // Withdraw proposal
    const wdrOk = await emojiWithdrawProposal(["sub_1"], store);
    expect(wdrOk.ok).toBe(true);
    expect(withdrawnId).toBe("sub_1");

    // Offline server error safety
    const deadStore = createAuthedStore("http://127.0.0.1:1");
    const offlineBrowse = await emojiLoadBrowse(["all", "", "", "all", false, 1], deadStore);
    expect(offlineBrowse.items).toEqual([]);
    expect(offlineBrowse.error.length).toBeGreaterThan(0);
    assertJsonSafe(offlineBrowse);
  });
});
