import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  ListTrendingHashtagsRequestSchema,
  ListTrendingHashtagsResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/notes/v1/notes_pb.ts";
import {
  ClearRecentSearchesResponseSchema,
  CompletionSource,
  DeleteRecentSearchRequestSchema,
  DeleteRecentSearchResponseSchema,
  GetTrendingRequestSchema,
  GetTrendingResponseSchema,
  ListRecentSearchesRequestSchema,
  ListRecentSearchesResponseSchema,
  SearchKind,
  SearchRequestSchema,
  SearchResponseSchema,
  SearchSort,
  SetHistoryPausedRequestSchema,
  SetHistoryPausedResponseSchema,
  SuggestRequestSchema,
  SuggestResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/search/v1/search_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getSearchRuntimeSnapshotForTests, searchHandlers } from "../features/search.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { readVault, upsertAccountInVault, writeVault } from "../vault.ts";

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

function createAuthedStore(
  serverUrl: string,
  accountId = "u_me",
  handle = "me",
  token = "tok_search_test",
): Store {
  const store = createMemoryStore();
  let vault = readVault(store);
  vault = upsertAccountInVault(
    vault,
    serverUrl,
    {
      accountId,
      handle,
      displayName: "Me",
      avatarUrl: "",
      token,
      refreshToken: "ref_search",
      sessionId: "sess_search",
      updatedAt: 1000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function assertJsonSafeFlatValue(value: unknown, path = "root"): void {
  expect(typeof value).not.toBe("bigint");
  expect(value).not.toBeUndefined();
  if (Array.isArray(value)) {
    for (let idx = 0; idx < value.length; idx += 1) {
      assertJsonSafeFlatValue(value[idx], `${path}[${idx}]`);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafeFlatValue(v, `${path}.${k}`);
    }
  }
}

function protoRes<S extends Parameters<typeof toBinary>[0]>(
  schema: S,
  payload: Parameters<typeof create<S>>[1],
): Response {
  const bytes = toBinary(schema, create(schema, payload));
  return new Response(bytes.slice(), {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}

function connectErr(status: number, code: string, message: string, tokulyCode = ""): Response {
  return new Response(
    JSON.stringify({
      code,
      message,
      details: tokulyCode ? [{ debug: { code: tokulyCode } }] : [],
    }),
    {
      status,
      headers: {
        "content-type": "application/json",
        ...(tokulyCode ? { "x-tokuly-error": tokulyCode } : {}),
      },
    },
  );
}

describe("search data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports all required uniquely prefixed searchHandlers", () => {
    const keys = Object.keys(searchHandlers).sort();
    for (const k of keys) {
      expect(k.startsWith("search")).toBe(true);
    }
    const required = [
      "searchLoadHome",
      "searchRun",
      "searchSuggest",
      "searchLoadHistory",
      "searchSaveQuery",
      "searchDeleteHistory",
      "searchClearHistory",
      "searchSetHistoryPaused",
      "searchLoadTrends",
      "searchQueueQuery",
    ];
    for (const name of required) {
      expect(keys).toContain(name);
    }
  });

  it("performs unified search across scopes with route mapping and flat JSON-safe output", async () => {
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    const seenRequests: Array<{
      query: string;
      kind: SearchKind;
      sort: SearchSort;
      cursor: string;
    }> = [];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_search_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.search.v1.SearchService/Search") {
          const decoded = fromBinary(SearchRequestSchema, raw);
          seenRequests.push({
            query: decoded.query,
            kind: decoded.kind,
            sort: decoded.sort,
            cursor: decoded.page?.cursor ?? "",
          });

          if (decoded.query === "unavailable") {
            return connectErr(503, "unavailable", "Search down", "SEARCH_UNAVAILABLE");
          }

          if (decoded.page?.cursor === "page_2") {
            return protoRes(SearchResponseSchema, {
              query: decoded.query,
              total: 7n,
              page: { nextCursor: "", hasMore: false },
              hits: [
                {
                  kind: SearchKind.VIDEO,
                  id: "vid_99",
                  title: "渋谷Vlog",
                  path: "/watch/vid_99",
                  extraJson: JSON.stringify({ channel_name: "Tokuly TV", duration_seconds: 125 }),
                  createdAt: ts,
                },
              ],
            });
          }

          return protoRes(SearchResponseSchema, {
            query: decoded.query,
            total: 7n,
            page: { nextCursor: "page_2", hasMore: true },
            counts: [
              { kind: SearchKind.USER, count: 1n },
              { kind: SearchKind.NOTE, count: 2n },
              { kind: SearchKind.PLACE, count: 1n },
              { kind: SearchKind.COMMUNITY, count: 1n },
              { kind: SearchKind.VIDEO, count: 1n },
              { kind: SearchKind.HASHTAG, count: 1n },
            ],
            hits: [
              {
                kind: SearchKind.USER,
                id: "u_alice",
                title: "アリス",
                titleSegments: [{ text: "アリス", highlighted: true }],
                snippet: [{ text: "写真とカフェが好き", highlighted: false }],
                path: "/@alice",
                owner: {
                  id: "u_alice",
                  handle: "alice",
                  displayName: "アリス",
                  verified: true,
                },
                extraJson: JSON.stringify({ handle: "alice" }),
              },
              {
                kind: SearchKind.NOTE,
                id: "note_1",
                title: "渋谷のカフェ",
                snippet: [{ text: "ラテが美味しい", highlighted: true }],
                owner: { id: "u_bob", handle: "bob", displayName: "ボブ" },
                tags: ["カフェ", "渋谷"],
                createdAt: ts,
                extraJson: "{}",
              },
              {
                kind: SearchKind.PLACE,
                id: "place_1",
                title: "カフェ・トクリ",
                extraJson: JSON.stringify({ address: "東京都渋谷区", category: "カフェ" }),
              },
              {
                kind: SearchKind.COMMUNITY,
                id: "comm_1",
                title: "東京カフェ部",
                extraJson: JSON.stringify({ handle: "cafe_club", member_count: 42 }),
              },
              {
                kind: SearchKind.VIDEO,
                id: "vid_1",
                title: "朝のコーヒーレシピ",
                path: "/watch/vid_1",
                extraJson: JSON.stringify({ channel_name: "Cafe Lab", duration_seconds: 95 }),
              },
              {
                kind: SearchKind.HASHTAG,
                id: "tag_1",
                title: "#カフェ",
                extraJson: JSON.stringify({ tag: "カフェ", note_count: 30 }),
              },
            ],
          });
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      const allRes = await searchHandlers.searchRun(
        [1, "カフェ", "all", "relevance", "", false, false],
        store,
      );
      expect(allRes.error).toBe("");
      expect(allRes.query).toBe("カフェ");
      expect(allRes.total).toBe(7);
      expect(allRes.hasMore).toBe(true);
      expect(allRes.nextCursor).toBe("page_2");
      expect(allRes.hits.length).toBe(6);
      expect(allRes.counts.length).toBe(6);

      expect(allRes.hits[0]!.routePath).toBe("/u/alice");
      expect(allRes.hits[0]!.handle).toBe("alice");
      expect(allRes.hits[0]!.verified).toBe(true);
      expect(allRes.hits[1]!.routePath).toBe("/notes/note_1");
      expect(allRes.hits[1]!.tagsCsv).toBe("#カフェ #渋谷");
      expect(allRes.hits[2]!.routePath).toBe("/places/place_1");
      expect(allRes.hits[2]!.subtitle).toContain("東京都渋谷区");
      expect(allRes.hits[3]!.routePath).toBe("/community/comm_1");
      expect(allRes.hits[3]!.subtitle).toContain("メンバー 42人");
      expect(allRes.hits[4]!.routePath).toBe("/video/vid_1");
      expect(allRes.hits[4]!.subtitle).toContain("1:35");
      expect(allRes.hits[5]!.isHashtag).toBe(true);
      expect(allRes.hits[5]!.tag).toBe("カフェ");
      expect(allRes.hits[5]!.routePath).toBe("");
      assertJsonSafeFlatValue(allRes);

      const page2 = await searchHandlers.searchRun(
        [1, "カフェ", "videos", "newest", "page_2", true, false],
        store,
      );
      expect(page2.hits.length).toBe(1);
      expect(page2.hits[0]!.routePath).toBe("/video/vid_99");
      expect(page2.hasMore).toBe(false);
      assertJsonSafeFlatValue(page2);

      expect(seenRequests[1]).toEqual({
        query: "カフェ",
        kind: SearchKind.VIDEO,
        sort: SearchSort.NEWEST,
        cursor: "page_2",
      });

      const scopedCalls: Array<[string, SearchKind]> = [
        ["users", SearchKind.USER],
        ["notes", SearchKind.NOTE],
        ["places", SearchKind.PLACE],
        ["communities", SearchKind.COMMUNITY],
        ["hashtags", SearchKind.HASHTAG],
      ];
      for (const [scope, expectedKind] of scopedCalls) {
        await searchHandlers.searchRun([1, "カフェ", scope, "popular", "", true, false], store);
        expect(seenRequests[seenRequests.length - 1]!.kind).toBe(expectedKind);
        expect(seenRequests[seenRequests.length - 1]!.sort).toBe(SearchSort.POPULAR);
      }

      const emptyRes = await searchHandlers.searchRun([1, "   ", "all"], store);
      expect(emptyRes.hits).toEqual([]);
      expect(emptyRes.error).toBe("");

      const tooLong = await searchHandlers.searchRun([1, "a".repeat(101), "all"], store);
      expect(tooLong.hits).toEqual([]);
      expect(tooLong.error).toBe("検索キーワードは100文字以内で入力してください。");

      const errRes = await searchHandlers.searchRun([1, "unavailable", "all"], store);
      expect(errRes.hits).toEqual([]);
      expect(errRes.error).toBe(
        "現在検索サービスを利用できません。しばらくしてからやり直してください。",
      );
    } finally {
      await server.stop(true);
    }
  });

  it("enforces safe-search and minor protections across search, suggest, trends, and save", async () => {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.search.v1.SearchService/Search") {
          fromBinary(SearchRequestSchema, raw);
          return protoRes(SearchResponseSchema, {
            query: "放課後",
            total: 5n,
            hits: [
              {
                kind: SearchKind.NOTE,
                id: "note_safe",
                title: "放課後のカフェ",
                owner: { id: "u_friend", handle: "friend", displayName: "ともだち" },
                extraJson: "{}",
              },
              {
                kind: SearchKind.VIDEO,
                id: "vid_age",
                title: "深夜番組",
                extraJson: JSON.stringify({ age_restricted: true }),
              },
              {
                kind: SearchKind.NOTE,
                id: "note_cw",
                title: "注意書きあり",
                extraJson: JSON.stringify({ content_warning: true }),
              },
              {
                kind: SearchKind.USER,
                id: "u_bot",
                title: "通知Bot",
                owner: { id: "u_bot", handle: "bot1", displayName: "Bot", bot: true },
                extraJson: JSON.stringify({ handle: "bot1" }),
              },
              {
                kind: SearchKind.NOTE,
                id: "note_nsfw_tag",
                title: "タグチェック",
                tags: ["NSFW"],
                extraJson: "{}",
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/Suggest") {
          fromBinary(SuggestRequestSchema, raw);
          return protoRes(SuggestResponseSchema, {
            completions: [
              { query: "放課後 カフェ", source: CompletionSource.RECENT, recentSearchId: "r1" },
              { query: "放課後 r18", source: CompletionSource.POPULAR },
            ],
            hits: [
              {
                kind: SearchKind.USER,
                id: "u_safe",
                title: "さくら",
                owner: { id: "u_safe", handle: "sakura", displayName: "さくら" },
                extraJson: JSON.stringify({ handle: "sakura" }),
              },
              {
                kind: SearchKind.EMOJI,
                id: "em_sens",
                title: "秘密",
                extraJson: JSON.stringify({ sensitive: true }),
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/GetTrending") {
          return protoRes(GetTrendingResponseSchema, {
            queries: [
              { query: "文化祭", rank: 1 },
              { query: "r18", rank: 2 },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/ListTrendingHashtags") {
          return protoRes(ListTrendingHashtagsResponseSchema, {
            hashtags: [
              { hashtag: { tag: "文化祭", noteCount: 15n }, rank: 1, recentNoteCount: 8n },
              { hashtag: { tag: "nsfw", noteCount: 99n }, rank: 2, recentNoteCount: 20n },
            ],
          });
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      const blockedQuery = await searchHandlers.searchRun(
        [1, "r18", "all", "relevance", "", false, true],
        store,
      );
      expect(blockedQuery.safeSearchApplied).toBe(true);
      expect(blockedQuery.safeSearchBlocked).toBe(true);
      expect(blockedQuery.hits).toEqual([]);
      expect(blockedQuery.error.length).toBeGreaterThan(0);

      const filteredSearch = await searchHandlers.searchRun(
        [1, "放課後", "all", "relevance", "", false, true],
        store,
      );
      expect(filteredSearch.safeSearchApplied).toBe(true);
      expect(filteredSearch.filteredCount).toBe(4);
      expect(filteredSearch.hits.map((h) => h.id)).toEqual(["note_safe"]);
      assertJsonSafeFlatValue(filteredSearch);

      const suggestRes = await searchHandlers.searchSuggest([1, "放課後", "all", true], store);
      expect(suggestRes.safeSearchApplied).toBe(true);
      expect(suggestRes.completions.map((c) => c.query)).toEqual(["放課後 カフェ"]);
      expect(suggestRes.hits.map((h) => h.id)).toEqual(["u_safe"]);
      assertJsonSafeFlatValue(suggestRes);

      const trendsRes = await searchHandlers.searchLoadTrends([1, "all", true], store);
      expect(trendsRes.safeSearchApplied).toBe(true);
      expect(trendsRes.items.map((item) => item.query)).not.toContain("r18");
      expect(trendsRes.items.map((item) => item.query)).not.toContain("#nsfw");
      assertJsonSafeFlatValue(trendsRes);

      const blockedSave = await searchHandlers.searchSaveQuery(["nsfw", "all", 5000, true], store);
      expect(blockedSave.ok).toBe(false);
    } finally {
      await server.stop(true);
    }
  });

  it("manages autocomplete suggestions and search history (load, save, delete, pause, clear)", async () => {
    const ts = create(TimestampSchema, { seconds: 1700001000n, nanos: 0 });
    let paused = false;
    let recent: Array<{ id: string; query: string; kind: SearchKind }> = [
      { id: "rec_1", query: "カフェ", kind: SearchKind.PLACE },
      { id: "rec_2", query: "桜", kind: SearchKind.NOTE },
    ];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.search.v1.SearchService/ListRecentSearches") {
          fromBinary(ListRecentSearchesRequestSchema, raw);
          return protoRes(ListRecentSearchesResponseSchema, {
            historyPaused: paused,
            page: { nextCursor: "", hasMore: false },
            searches: recent.map((item) => ({
              id: item.id,
              query: item.query,
              kind: item.kind,
              searchedAt: ts,
            })),
          });
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/GetTrending") {
          fromBinary(GetTrendingRequestSchema, raw);
          return protoRes(GetTrendingResponseSchema, {
            queries: [{ query: "抹茶スイーツ", rank: 1 }],
            updatedAt: ts,
          });
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/Search") {
          const decoded = fromBinary(SearchRequestSchema, raw);
          if (!decoded.skipHistory && !paused) {
            recent = [
              { id: `rec_${recent.length + 1}`, query: decoded.query, kind: decoded.kind },
              ...recent.filter((r) => r.query !== decoded.query),
            ];
          }
          return protoRes(SearchResponseSchema, { query: decoded.query, total: 0n, hits: [] });
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/DeleteRecentSearch") {
          const decoded = fromBinary(DeleteRecentSearchRequestSchema, raw);
          recent = recent.filter((r) => r.id !== decoded.id);
          return protoRes(DeleteRecentSearchResponseSchema, {});
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/ClearRecentSearches") {
          const count = recent.length;
          recent = [];
          return protoRes(ClearRecentSearchesResponseSchema, { deletedCount: count });
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/SetHistoryPaused") {
          const decoded = fromBinary(SetHistoryPausedRequestSchema, raw);
          paused = decoded.paused;
          return protoRes(SetHistoryPausedResponseSchema, { paused });
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/Suggest") {
          const decoded = fromBinary(SuggestRequestSchema, raw);
          return protoRes(SuggestResponseSchema, {
            completions: [
              {
                query: `${decoded.query}めぐり`,
                source: CompletionSource.RECENT,
                recentSearchId: "rec_1",
              },
              {
                query: `${decoded.query}おすすめ`,
                source: CompletionSource.POPULAR,
              },
            ],
            hits: [],
          });
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      const emptySuggest = await searchHandlers.searchSuggest([1, "   ", "all", false], store);
      expect(emptySuggest.completions).toEqual([]);

      const suggestRes = await searchHandlers.searchSuggest([1, "カフェ", "all", false], store);
      expect(suggestRes.completions.length).toBe(2);
      expect(suggestRes.completions[0]!.source).toBe("recent");
      expect(suggestRes.completions[1]!.source).toBe("popular");

      const hist1 = await searchHandlers.searchLoadHistory([1, "", 20], store);
      expect(hist1.error).toBe("");
      expect(hist1.searches.length).toBe(2);
      expect(hist1.searches[0]!.scope).toBe("places");
      assertJsonSafeFlatValue(hist1);

      const saved = await searchHandlers.searchSaveQuery(
        ["ラーメン", "places", 1700002000000, false],
        store,
      );
      expect(saved.ok).toBe(true);

      const histAfterSave = await searchHandlers.searchLoadHistory([1, "", 20], store);
      expect(histAfterSave.searches[0]!.query).toBe("ラーメン");

      const deleted = await searchHandlers.searchDeleteHistory(["rec_1"], store);
      expect(deleted.ok).toBe(true);
      const histAfterDelete = await searchHandlers.searchLoadHistory([1, "", 20], store);
      expect(histAfterDelete.searches.map((s) => s.id)).not.toContain("rec_1");

      const pausedRes = await searchHandlers.searchSetHistoryPaused([true], store);
      expect(pausedRes.ok).toBe(true);
      expect(pausedRes.historyPaused).toBe(true);

      const blockedWhilePaused = await searchHandlers.searchSaveQuery(
        ["停止中ワード", "all", 1700003000000, false],
        store,
      );
      expect(blockedWhilePaused.ok).toBe(false);

      const resumedRes = await searchHandlers.searchSetHistoryPaused([false], store);
      expect(resumedRes.ok).toBe(true);
      expect(resumedRes.historyPaused).toBe(false);

      const clearedRes = await searchHandlers.searchClearHistory([], store);
      expect(clearedRes.ok).toBe(true);

      const histAfterClear = await searchHandlers.searchLoadHistory([1, "", 20], store);
      expect(histAfterClear.searches).toEqual([]);
      assertJsonSafeFlatValue(histAfterClear);
    } finally {
      await server.stop(true);
    }
  });

  it("loads trending keywords/hashtags with category filters and queues trends to search", async () => {
    const ts = create(TimestampSchema, { seconds: 1700005000n, nanos: 0 });
    let supportNotesTrends = true;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.search.v1.SearchService/GetTrending") {
          fromBinary(GetTrendingRequestSchema, raw);
          return protoRes(GetTrendingResponseSchema, {
            updatedAt: ts,
            queries: [
              { query: "新学期", rank: 1 },
              { query: "#写真部", rank: 2 },
              { query: "おでかけマップ", rank: 7 },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/ListTrendingHashtags") {
          fromBinary(ListTrendingHashtagsRequestSchema, raw);
          if (!supportNotesTrends) {
            return connectErr(404, "not_found", "Not implemented");
          }
          return protoRes(ListTrendingHashtagsResponseSchema, {
            computedAt: ts,
            hashtags: [
              { hashtag: { tag: "写真部", noteCount: 120n }, rank: 1, recentNoteCount: 35n },
              { hashtag: { tag: "散歩", noteCount: 40n }, rank: 9, recentNoteCount: 0n },
            ],
          });
        }

        if (url.pathname === "/tokuly.search.v1.SearchService/ListRecentSearches") {
          return protoRes(ListRecentSearchesResponseSchema, { searches: [], historyPaused: false });
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      const allTrends = await searchHandlers.searchLoadTrends([1, "all", false], store);
      expect(allTrends.error).toBe("");
      expect(allTrends.keywordCount).toBe(2);
      expect(allTrends.hashtagCount).toBe(2);
      expect(allTrends.totalCount).toBe(4);
      // #写真部 deduplicates and preserves rich NoteService post counts
      const photoTag = allTrends.items.find((i) => i.tag === "写真部");
      expect(photoTag?.postCount).toBe(120);
      expect(photoTag?.recentCount).toBe(35);
      expect(photoTag?.trendIndicator).toBe("急上昇");
      assertJsonSafeFlatValue(allTrends);

      const kwOnly = await searchHandlers.searchLoadTrends([1, "keywords", false], store);
      expect(kwOnly.items.every((i) => !i.isHashtag)).toBe(true);

      const tagsOnly = await searchHandlers.searchLoadTrends([1, "hashtags", false], store);
      expect(tagsOnly.items.every((i) => i.isHashtag)).toBe(true);

      const risingOnly = await searchHandlers.searchLoadTrends([1, "rising", false], store);
      expect(risingOnly.items.every((i) => i.isRising)).toBe(true);
      expect(risingOnly.items.map((i) => i.query)).not.toContain("#散歩");

      // Fallback cleanly when NoteService.ListTrendingHashtags is unavailable
      supportNotesTrends = false;
      const fallbackTrends = await searchHandlers.searchLoadTrends([1, "all", false], store);
      expect(fallbackTrends.error).toBe("");
      expect(fallbackTrends.items.map((i) => i.query)).toContain("#写真部");

      // Queue query from trends and consume once on SearchHome load
      const queued = await searchHandlers.searchQueueQuery(["#写真部", "hashtags"], store);
      expect(queued.ok).toBe(true);
      expect(queued.queuedQuery).toBe("#写真部");
      expect(queued.queuedScope).toBe("hashtags");

      const home1 = await searchHandlers.searchLoadHome([1, false], store);
      expect(home1.queuedQuery).toBe("#写真部");
      expect(home1.queuedScope).toBe("hashtags");
      expect(home1.queuedSeq).toBeGreaterThan(0);

      const home2 = await searchHandlers.searchLoadHome([1, false], store);
      expect(home2.queuedQuery).toBe("");
      assertJsonSafeFlatValue(home1);
    } finally {
      await server.stop(true);
    }
  });

  it("handles unauthenticated errors cleanly and resets state on runForget() / account switch", async () => {
    const unauthStore = createMemoryStore();
    const unauthHome = await searchHandlers.searchLoadHome([1, false], unauthStore);
    expect(unauthHome.error.length).toBeGreaterThan(0);
    expect(unauthHome.recentSearches).toEqual([]);
    assertJsonSafeFlatValue(unauthHome);

    const storeA = createAuthedStore("http://127.0.0.1:9", "u_a", "alice", "tok_a");
    await searchHandlers.searchQueueQuery(["テスト", "notes"], storeA);
    expect(getSearchRuntimeSnapshotForTests().accountId).toBe("u_a");
    expect(getSearchRuntimeSnapshotForTests().pendingQuery).toBe("テスト");

    // Switching account resets previous user's runtime state
    const storeB = createAuthedStore("http://127.0.0.1:9", "u_b", "bob", "tok_b");
    await searchHandlers.searchLoadHome([1, false], storeB);
    expect(getSearchRuntimeSnapshotForTests().accountId).toBe("u_b");
    expect(getSearchRuntimeSnapshotForTests().pendingQuery).toBe("");

    // runForget() resets everything cleanly
    await searchHandlers.searchQueueQuery(["別ワード", "all"], storeB);
    expect(getSearchRuntimeSnapshotForTests().pendingQuery).toBe("別ワード");
    runForget();
    expect(getSearchRuntimeSnapshotForTests()).toEqual({
      accountId: "",
      historyPaused: false,
      localHistoryQueries: [],
      deletedHistoryIds: [],
      clearedHistory: false,
      pendingQuery: "",
      pendingScope: "",
      pendingSeq: 0,
    });
  });
});
