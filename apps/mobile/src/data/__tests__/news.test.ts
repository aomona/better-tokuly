import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import type { Store } from "../../../app.contract.d.ts";
import { SubjectType } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  AddBookmarkRequestSchema,
  AddBookmarkResponseSchema,
  BatchGetEngagementRequestSchema,
  BatchGetEngagementResponseSchema,
  BookmarkSchema,
  CreateReportRequestSchema,
  CreateReportResponseSchema,
  GetEngagementRequestSchema,
  GetEngagementResponseSchema,
  ListBookmarksRequestSchema,
  ListBookmarksResponseSchema,
  ReactionKind,
  ReactionSchema,
  ReactionSummarySchema,
  RecordShareRequestSchema,
  RecordShareResponseSchema,
  RemoveBookmarkRequestSchema,
  RemoveBookmarkResponseSchema,
  RemoveReactionRequestSchema,
  RemoveReactionResponseSchema,
  ReportCategory,
  ReportSchema,
  ReportStatus,
  SetReactionRequestSchema,
  SetReactionResponseSchema,
  ShareTarget,
  SubjectEngagementSchema,
  SubjectPreviewSchema,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  GetNewsArticleRequestSchema,
  GetNewsArticleResponseSchema,
  GetNewsTrainingConsentResponseSchema,
  ListNewsRequestSchema,
  ListNewsResponseSchema,
  ListNewsSourcesResponseSchema,
  ListNewsTagsRequestSchema,
  ListNewsTagsResponseSchema,
  NewsArticleSchema,
  NewsFeedback,
  NewsInterestSchema,
  NewsOrder,
  NewsSourceSchema,
  NewsTagCountSchema,
  NewsTrainingConsentSchema,
  RecordNewsClickRequestSchema,
  RecordNewsClickResponseSchema,
  ResetNewsInterestsRequestSchema,
  ResetNewsInterestsResponseSchema,
  SendNewsFeedbackRequestSchema,
  SendNewsFeedbackResponseSchema,
  SetNewsTrainingConsentRequestSchema,
  SetNewsTrainingConsentResponseSchema,
} from "../../../gen/tokuly/feed/v1/feed_pb.ts";
import {
  getNewsRuntimeSnapshotForTests,
  isArticleSafeForMinor,
  newsHandlers,
  validateExternalUrl,
} from "../features/news.ts";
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
  token = "tok_news_test",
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
      refreshToken: "ref_news_test",
      sessionId: "sess_news_1",
      updatedAt: 1000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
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

function connectErrorRes(status: number, code: string, message: string, tokulyCode = ""): Response {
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

describe("news data handlers", () => {
  let server: ReturnType<typeof Bun.serve> | null = null;

  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  afterEach(() => {
    runForget();
    if (server) {
      server.stop(true);
      server = null;
    }
  });

  it("exports the expected uniquely prefixed newsHandlers", () => {
    expect(Object.keys(newsHandlers).sort()).toEqual([
      "newsLoadDetail",
      "newsLoadFeed",
      "newsLoadTopicsAndSources",
      "newsRecordClick",
      "newsReportArticle",
      "newsResetInterests",
      "newsSendFeedback",
      "newsSetTrainingConsent",
      "newsShareArticle",
      "newsToggleBookmark",
      "newsToggleReaction",
      "newsToggleSourceFollow",
      "newsToggleSourceMute",
      "newsToggleTopicFollow",
      "newsToggleTopicMute",
    ]);
  });

  it("validates external URLs and blocks unsafe schemes or credentialed links", () => {
    const okHttps = validateExternalUrl("https://www.example.jp/news/1?ref=top");
    expect(okHttps.safe).toBe(true);
    expect(okHttps.host).toBe("example.jp");
    expect(okHttps.scheme).toBe("https");
    expect(okHttps.normalizedUrl).toBe("https://www.example.jp/news/1?ref=top");

    const jsUrl = validateExternalUrl("javascript:alert(1)");
    expect(jsUrl.safe).toBe(false);
    expect(jsUrl.normalizedUrl).toBe("");
    expect(jsUrl.scheme).toBe("javascript");

    const fileUrl = validateExternalUrl("file:///etc/passwd");
    expect(fileUrl.safe).toBe(false);
    expect(fileUrl.normalizedUrl).toBe("");

    const credUrl = validateExternalUrl("https://user:secret@example.com/article");
    expect(credUrl.safe).toBe(false);
    expect(credUrl.normalizedUrl).toBe("");

    const badUrl = validateExternalUrl("not a url");
    expect(badUrl.safe).toBe(false);
    expect(badUrl.normalizedUrl).toBe("");
  });

  it("loads feed with categories, search query, batch engagement, minor filtering, and saved bookmarks", async () => {
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    const srcTech = create(NewsSourceSchema, {
      id: "src_tech",
      name: "Tech Daily",
      siteUrl: "https://tech.example.com",
      faviconUrl: "/proxy/tech.png",
      language: "en",
    });
    const srcLocal = create(NewsSourceSchema, {
      id: "src_local",
      name: "まちニュース",
      siteUrl: "https://machi.example.jp",
      faviconUrl: "https://machi.example.jp/icon.png",
      language: "ja",
    });

    const artTech = create(NewsArticleSchema, {
      id: "a_tech",
      title: "新型AIチップの発表",
      url: "https://www.tech.example.com/ai-chip",
      summary: "次世代プロセッサのベンチマーク結果が公開されました。",
      imageUrl: "/proxy/ai.jpg",
      source: srcTech,
      tags: ["tech", "ai"],
      publishedAt: create(TimestampSchema, { seconds: 1700000000n, nanos: 0 }),
      randomPick: false,
      clicked: false,
      feedback: NewsFeedback.UNSPECIFIED,
      path: "/news/articles/a_tech",
      clickCount: 42n,
      likeCount: 7n,
      commentCount: 3n,
    });
    const artCulture = create(NewsArticleSchema, {
      id: "a_culture",
      title: "秋の音楽フェスティバル開催",
      url: "https://machi.example.jp/fes",
      summary: "インディーズバンドが集結する文化イベント。",
      imageUrl: "",
      source: srcLocal,
      tags: ["culture", "music"],
      publishedAt: create(TimestampSchema, { seconds: 1700001000n, nanos: 0 }),
      randomPick: true,
      clicked: true,
      feedback: NewsFeedback.MORE,
      path: "/news/articles/a_culture",
      clickCount: 15n,
      likeCount: 2n,
      commentCount: 1n,
    });
    const artLocal = create(NewsArticleSchema, {
      id: "a_local",
      title: "渋谷の地域防災訓練のお知らせ",
      url: "https://machi.example.jp/bousai",
      summary: "今週末に商店街周辺で実施されます。",
      imageUrl: "",
      source: srcLocal,
      tags: ["local", "地域"],
      publishedAt: create(TimestampSchema, { seconds: 1700002000n, nanos: 0 }),
      randomPick: false,
      clicked: false,
      feedback: NewsFeedback.UNSPECIFIED,
      path: "/news/articles/a_local",
      clickCount: 9n,
      likeCount: 1n,
      commentCount: 0n,
    });
    const artMature = create(NewsArticleSchema, {
      id: "a_mature",
      title: "深夜限定 R18 アダルト特集",
      url: "https://adult.example.com/18",
      summary: "成人向けコンテンツの紹介",
      imageUrl: "",
      source: srcTech,
      tags: ["nsfw", "18+"],
      publishedAt: create(TimestampSchema, { seconds: 1700003000n, nanos: 0 }),
      clickCount: 5n,
      likeCount: 0n,
      commentCount: 0n,
    });

    server = Bun.serve({
      port: 0,
      async fetch(req) {
        const path = new URL(req.url).pathname;
        const buf = new Uint8Array(await req.arrayBuffer());

        if (path === "/tokuly.feed.v1.NewsService/ListNews") {
          const parsed = fromBinary(ListNewsRequestSchema, buf);
          calls.push({
            path,
            body: { order: parsed.order, tag: parsed.tag, sourceId: parsed.sourceId },
          });
          return protoRes(ListNewsResponseSchema, {
            articles: [artTech, artCulture, artLocal, artMature],
            recommended: parsed.order === NewsOrder.RECOMMENDED,
            page: { nextCursor: "cur_2", hasMore: true },
          });
        }

        if (path === "/tokuly.engagement.v1.EngagementService/BatchGetEngagement") {
          const parsed = fromBinary(BatchGetEngagementRequestSchema, buf);
          calls.push({ path, body: { count: parsed.subjects.length } });
          return protoRes(BatchGetEngagementResponseSchema, {
            engagements: [
              create(SubjectEngagementSchema, {
                requestedId: "a_tech",
                subject: { type: SubjectType.NEWS_ARTICLE, id: "a_tech" },
                bookmarked: true,
                bookmarkCount: 11n,
                shareCount: 4n,
                commentCount: 3n,
                interactionsEnabled: true,
                reactions: create(ReactionSummarySchema, {
                  likeCount: 9n,
                  dislikeCount: 1n,
                  viewerReaction: create(ReactionSchema, { kind: ReactionKind.LIKE, emoji: "" }),
                }),
              }),
            ],
          });
        }

        if (path === "/tokuly.engagement.v1.BookmarkService/ListBookmarks") {
          const parsed = fromBinary(ListBookmarksRequestSchema, buf);
          calls.push({ path, body: { subjectType: parsed.subjectType } });
          return protoRes(ListBookmarksResponseSchema, {
            bookmarks: [
              create(BookmarkSchema, {
                subject: create(SubjectPreviewSchema, {
                  subject: { type: SubjectType.NEWS_ARTICLE, id: "a_tech" },
                  title: "新型AIチップの発表",
                  path: "/news/articles/a_tech",
                  available: true,
                }),
                savedAt: create(TimestampSchema, { seconds: 1700005000n, nanos: 0 }),
              }),
              create(BookmarkSchema, {
                subject: create(SubjectPreviewSchema, {
                  subject: { type: SubjectType.NEWS_ARTICLE, id: "a_archived" },
                  title: "保存済みアーカイブ記事",
                  path: "/news/articles/a_archived",
                  available: true,
                }),
                savedAt: create(TimestampSchema, { seconds: 1700004000n, nanos: 0 }),
              }),
            ],
            page: { nextCursor: "", hasMore: false },
          });
        }

        if (path === "/tokuly.feed.v1.NewsService/GetNewsArticle") {
          const parsed = fromBinary(GetNewsArticleRequestSchema, buf);
          if (parsed.articleId === "a_archived") {
            return connectErrorRes(404, "not_found", "not found", "NEWS_ARTICLE_NOT_FOUND");
          }
          return protoRes(GetNewsArticleResponseSchema, { article: artTech });
        }

        return connectErrorRes(404, "unimplemented", "not mocked");
      },
    });

    const baseUrl = `http://127.0.0.1:${server.port}`;
    const store = createAuthedStore(baseUrl);

    // 1) Minor mode hides mature article
    const minorFeed = await newsHandlers.newsLoadFeed(
      [1, "all", "recommended", "", "", "", "", "", true],
      store,
    );
    assertJsonSafeFlatValue(minorFeed);
    expect(minorFeed.error).toBe("");
    expect(minorFeed.filteredMinorCount).toBe(1);
    expect(minorFeed.articles.map((a) => a.id)).toEqual(["a_tech", "a_culture", "a_local"]);
    expect(minorFeed.articles[0]?.bookmarked).toBe(true);
    expect(minorFeed.articles[0]?.bookmarkCount).toBe(11);
    expect(minorFeed.articles[0]?.viewerLiked).toBe(true);
    expect(minorFeed.articles[0]?.likeCount).toBe(9);
    expect(minorFeed.articles[0]?.imageUrl).toBe(`${baseUrl}/proxy/ai.jpg`);
    expect(minorFeed.articles[0]?.host).toBe("tech.example.com");

    // 2) Adult sees mature article too
    const adultFeed = await newsHandlers.newsLoadFeed(
      [1, "all", "recommended", "", "", "", "", "", false],
      store,
    );
    expect(adultFeed.filteredMinorCount).toBe(0);
    expect(adultFeed.articles.map((a) => a.id)).toContain("a_mature");
    expect(isArticleSafeForMinor(adultFeed.articles.find((a) => a.id === "a_mature")!, true)).toBe(
      false,
    );

    // 3) Category filters ("tech", "culture", "local")
    const techFeed = await newsHandlers.newsLoadFeed(
      [1, "tech", "recommended", "", "", "", "", "", true],
      store,
    );
    expect(techFeed.articles.map((a) => a.id)).toEqual(["a_tech"]);

    const cultureFeed = await newsHandlers.newsLoadFeed(
      [1, "culture", "recommended", "", "", "", "", "", true],
      store,
    );
    expect(cultureFeed.articles.map((a) => a.id)).toEqual(["a_culture"]);

    const localFeed = await newsHandlers.newsLoadFeed(
      [1, "local", "recommended", "", "", "", "", "", true],
      store,
    );
    expect(localFeed.articles.map((a) => a.id)).toEqual(["a_local"]);

    // 4) Search query filter
    const searchFeed = await newsHandlers.newsLoadFeed(
      [1, "all", "latest", "", "", "", "ベンチマーク", "", true],
      store,
    );
    expect(searchFeed.articles.map((a) => a.id)).toEqual(["a_tech"]);

    // 5) Saved bookmarks category
    const savedFeed = await newsHandlers.newsLoadFeed(
      [1, "saved", "recommended", "", "", "", "", "", true],
      store,
    );
    assertJsonSafeFlatValue(savedFeed);
    expect(savedFeed.error).toBe("");
    expect(savedFeed.articles.map((a) => a.id)).toEqual(["a_tech", "a_archived"]);
    expect(savedFeed.articles[1]?.bookmarked).toBe(true);
    expect(savedFeed.articles[1]?.title).toBe("保存済みアーカイブ記事");
  });

  it("loads topics & sources, enforces minor consent restrictions, and toggles follow/mute per account", async () => {
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    const srcA = create(NewsSourceSchema, {
      id: "s1",
      name: "Alpha Press",
      siteUrl: "https://alpha.example.com",
      language: "ja",
    });
    const srcB = create(NewsSourceSchema, {
      id: "s2",
      name: "Beta Wire",
      siteUrl: "https://beta.example.org",
      language: "en",
    });
    const art1 = create(NewsArticleSchema, {
      id: "art1",
      title: "Alpha headline",
      url: "https://alpha.example.com/1",
      source: srcA,
      tags: ["tech"],
    });
    const art2 = create(NewsArticleSchema, {
      id: "art2",
      title: "Beta headline",
      url: "https://beta.example.org/2",
      source: srcB,
      tags: ["music"],
    });

    server = Bun.serve({
      port: 0,
      async fetch(req) {
        const path = new URL(req.url).pathname;
        const buf = new Uint8Array(await req.arrayBuffer());

        if (path === "/tokuly.feed.v1.NewsService/ListNewsTags") {
          const parsed = fromBinary(ListNewsTagsRequestSchema, buf);
          calls.push({ path, body: { limit: parsed.limit } });
          return protoRes(ListNewsTagsResponseSchema, {
            interests: [
              create(NewsInterestSchema, { tag: "tech", score: 12 }),
              create(NewsInterestSchema, { tag: "nsfw", score: 5 }),
            ],
            avoided: [create(NewsInterestSchema, { tag: "gossip", score: -6 })],
            popular: [
              create(NewsTagCountSchema, { tag: "music", articleCount: 14 }),
              create(NewsTagCountSchema, { tag: "r18", articleCount: 2 }),
            ],
          });
        }
        if (path === "/tokuly.feed.v1.NewsService/ListNewsSources") {
          return protoRes(ListNewsSourcesResponseSchema, { sources: [srcA, srcB] });
        }
        if (path === "/tokuly.feed.v1.NewsService/GetNewsTrainingConsent") {
          return protoRes(GetNewsTrainingConsentResponseSchema, {
            consent: create(NewsTrainingConsentSchema, { enabled: false, available: true }),
          });
        }
        if (path === "/tokuly.feed.v1.NewsService/SetNewsTrainingConsent") {
          const parsed = fromBinary(SetNewsTrainingConsentRequestSchema, buf);
          calls.push({ path, body: { enabled: parsed.enabled } });
          return protoRes(SetNewsTrainingConsentResponseSchema, {
            consent: create(NewsTrainingConsentSchema, {
              enabled: Boolean(parsed.enabled),
              available: true,
            }),
          });
        }
        if (path === "/tokuly.feed.v1.NewsService/ResetNewsInterests") {
          const parsed = fromBinary(ResetNewsInterestsRequestSchema, buf);
          calls.push({ path, body: { clearHistory: parsed.clearHistory } });
          return protoRes(ResetNewsInterestsResponseSchema, {});
        }
        if (path === "/tokuly.feed.v1.NewsService/ListNews") {
          return protoRes(ListNewsResponseSchema, {
            articles: [art1, art2],
            recommended: true,
          });
        }
        return connectErrorRes(404, "unimplemented", "not mocked");
      },
    });

    const baseUrl = `http://127.0.0.1:${server.port}`;
    const store = createAuthedStore(baseUrl, "u_adult", "adult");

    // Minor view strips mature tags & disables training consent
    const minorMeta = await newsHandlers.newsLoadTopicsAndSources([1, true], store);
    assertJsonSafeFlatValue(minorMeta);
    expect(minorMeta.interests.map((i) => i.tag)).toEqual(["tech"]);
    expect(minorMeta.popular.map((p) => p.tag)).toEqual(["music"]);
    expect(minorMeta.trainingAvailable).toBe(false);
    expect(minorMeta.trainingEnabled).toBe(false);

    const blockedConsent = await newsHandlers.newsSetTrainingConsent([true, true], store);
    expect(blockedConsent.ok).toBe(false);
    expect(blockedConsent.error).toContain("18歳未満");

    // Adult consent mutation works
    const adultConsent = await newsHandlers.newsSetTrainingConsent([true, false], store);
    expect(adultConsent.ok).toBe(true);
    expect(adultConsent.enabled).toBe(true);

    // Mute source s1 and mute topic music -> feed filters both out!
    const followS2 = await newsHandlers.newsToggleSourceFollow(["s2", true], store);
    expect(followS2.ok).toBe(true);
    expect(followS2.active).toBe(true);

    const muteS1 = await newsHandlers.newsToggleSourceMute(["s1", true], store);
    expect(muteS1.ok).toBe(true);
    expect(muteS1.active).toBe(true);

    const followTech = await newsHandlers.newsToggleTopicFollow(["tech", true], store);
    expect(followTech.ok).toBe(true);

    const feedMuted = await newsHandlers.newsLoadFeed(
      [1, "all", "recommended", "", "", "", "", "", false],
      store,
    );
    expect(feedMuted.filteredMutedCount).toBe(1);
    expect(feedMuted.articles.map((a) => a.id)).toEqual(["art2"]);
    expect(feedMuted.articles[0]?.sourceFollowed).toBe(true);

    // Mute topic "music" too -> art2 also hidden
    const muteMusic = await newsHandlers.newsToggleTopicMute(["music", true], store);
    expect(muteMusic.ok).toBe(true);
    const feedMutedTopic = await newsHandlers.newsLoadFeed(
      [1, "all", "recommended", "", "", "", "", "", false],
      store,
    );
    expect(feedMutedTopic.filteredMutedCount).toBe(2);
    expect(feedMutedTopic.articles).toEqual([]);

    // Reset interests
    const resetRes = await newsHandlers.newsResetInterests([true], store);
    expect(resetRes.ok).toBe(true);
    expect(calls.some((c) => c.path.endsWith("ResetNewsInterests"))).toBe(true);

    // Account isolation & runForget cleanup
    const snapBefore = getNewsRuntimeSnapshotForTests();
    expect(snapBefore.mutedSourceIds).toEqual(["s1"]);
    expect(snapBefore.followedSourceIds).toEqual(["s2"]);

    runForget();
    const snapAfter = getNewsRuntimeSnapshotForTests();
    expect(snapAfter.accountKey).toBe("");
    expect(snapAfter.mutedSourceIds).toEqual([]);
    expect(snapAfter.followedSourceIds).toEqual([]);
    expect(snapAfter.followedTopics).toEqual([]);
  });

  it("loads article detail once-per-visit click, enforces minor block, validates URLs, and executes feedback/bookmark/reaction/share/report", async () => {
    const recordedClicks: string[] = [];
    const seenSubjectTypes: number[] = [];
    let lastFeedback = NewsFeedback.UNSPECIFIED;
    let lastReactionKind = ReactionKind.UNSPECIFIED;
    let lastShareTarget = ShareTarget.UNSPECIFIED;
    let lastReportCategory = ReportCategory.UNSPECIFIED;
    let bookmarked = false;
    let liked = false;
    const src = create(NewsSourceSchema, {
      id: "s1",
      name: "Tokuly Times",
      siteUrl: "https://times.example.jp",
      language: "ja",
    });
    const mainArticle = create(NewsArticleSchema, {
      id: "a1",
      title: "街の図書館リニューアル",
      url: "https://times.example.jp/library",
      summary: "新しい読書スペースがオープンしました。",
      source: src,
      tags: ["local", "book"],
      publishedAt: create(TimestampSchema, { seconds: 1700010000n, nanos: 0 }),
      randomPick: true,
      clicked: false,
      feedback: NewsFeedback.UNSPECIFIED,
      clickCount: 10n,
      likeCount: 3n,
      commentCount: 2n,
    });
    const relatedArticle = create(NewsArticleSchema, {
      id: "a2",
      title: "駅前ブックカフェ紹介",
      url: "javascript:alert(1)",
      summary: "おすすめの一冊",
      source: src,
      tags: ["local"],
    });
    const matureArticle = create(NewsArticleSchema, {
      id: "a_nsfw",
      title: "成人向け特集",
      url: "https://adult.example.jp/x",
      tags: ["r18"],
      source: src,
    });

    server = Bun.serve({
      port: 0,
      async fetch(req) {
        const path = new URL(req.url).pathname;
        const buf = new Uint8Array(await req.arrayBuffer());

        if (path === "/tokuly.feed.v1.NewsService/GetNewsArticle") {
          const parsed = fromBinary(GetNewsArticleRequestSchema, buf);
          if (parsed.articleId === "missing") {
            return connectErrorRes(404, "not_found", "missing", "NEWS_ARTICLE_NOT_FOUND");
          }
          if (parsed.articleId === "a_nsfw") {
            return protoRes(GetNewsArticleResponseSchema, { article: matureArticle });
          }
          return protoRes(GetNewsArticleResponseSchema, {
            article: parsed.articleId === "a2" ? relatedArticle : mainArticle,
          });
        }
        if (path === "/tokuly.feed.v1.NewsService/RecordNewsClick") {
          const parsed = fromBinary(RecordNewsClickRequestSchema, buf);
          recordedClicks.push(parsed.articleId);
          return protoRes(RecordNewsClickResponseSchema, {});
        }
        if (path === "/tokuly.feed.v1.NewsService/ListNews") {
          return protoRes(ListNewsResponseSchema, {
            articles: [mainArticle, relatedArticle, matureArticle],
            recommended: false,
          });
        }
        if (path === "/tokuly.engagement.v1.EngagementService/GetEngagement") {
          const parsed = fromBinary(GetEngagementRequestSchema, buf);
          if (parsed.subject) seenSubjectTypes.push(parsed.subject.type);
          return protoRes(GetEngagementResponseSchema, {
            engagement: create(SubjectEngagementSchema, {
              subject: parsed.subject,
              bookmarked,
              bookmarkCount: bookmarked ? 6n : 5n,
              shareCount: 2n,
              commentCount: 2n,
              interactionsEnabled: true,
              reactions: create(ReactionSummarySchema, {
                likeCount: liked ? 4n : 3n,
                viewerReaction: liked
                  ? create(ReactionSchema, { kind: ReactionKind.LIKE, emoji: "" })
                  : undefined,
              }),
            }),
          });
        }
        if (path === "/tokuly.feed.v1.NewsService/SendNewsFeedback") {
          const parsed = fromBinary(SendNewsFeedbackRequestSchema, buf);
          lastFeedback = parsed.feedback;
          return protoRes(SendNewsFeedbackResponseSchema, {});
        }
        if (path === "/tokuly.engagement.v1.BookmarkService/AddBookmark") {
          const parsed = fromBinary(AddBookmarkRequestSchema, buf);
          if (parsed.subject) seenSubjectTypes.push(parsed.subject.type);
          bookmarked = true;
          return protoRes(AddBookmarkResponseSchema, { bookmarkCount: 6n });
        }
        if (path === "/tokuly.engagement.v1.BookmarkService/RemoveBookmark") {
          const parsed = fromBinary(RemoveBookmarkRequestSchema, buf);
          if (parsed.subject) seenSubjectTypes.push(parsed.subject.type);
          bookmarked = false;
          return protoRes(RemoveBookmarkResponseSchema, { bookmarked: false, bookmarkCount: 5n });
        }
        if (path === "/tokuly.engagement.v1.ReactionService/SetReaction") {
          const parsed = fromBinary(SetReactionRequestSchema, buf);
          if (parsed.subject) seenSubjectTypes.push(parsed.subject.type);
          lastReactionKind = parsed.reaction?.kind ?? ReactionKind.UNSPECIFIED;
          liked = true;
          return protoRes(SetReactionResponseSchema, {
            reactions: create(ReactionSummarySchema, {
              likeCount: 4n,
              viewerReaction: create(ReactionSchema, { kind: ReactionKind.LIKE, emoji: "" }),
            }),
          });
        }
        if (path === "/tokuly.engagement.v1.ReactionService/RemoveReaction") {
          const parsed = fromBinary(RemoveReactionRequestSchema, buf);
          if (parsed.subject) seenSubjectTypes.push(parsed.subject.type);
          liked = false;
          return protoRes(RemoveReactionResponseSchema, {
            reactions: create(ReactionSummarySchema, { likeCount: 3n }),
          });
        }
        if (path === "/tokuly.engagement.v1.EngagementService/RecordShare") {
          const parsed = fromBinary(RecordShareRequestSchema, buf);
          if (parsed.subject) seenSubjectTypes.push(parsed.subject.type);
          lastShareTarget = parsed.target;
          return protoRes(RecordShareResponseSchema, {
            shareCount: 3n,
            url: "https://tokuly.example/news/a1",
          });
        }
        if (path === "/tokuly.engagement.v1.ReportService/CreateReport") {
          const parsed = fromBinary(CreateReportRequestSchema, buf);
          if (parsed.subject) seenSubjectTypes.push(parsed.subject.type);
          lastReportCategory = parsed.category;
          return protoRes(CreateReportResponseSchema, {
            report: create(ReportSchema, {
              id: "rep_1",
              status: ReportStatus.SUBMITTED,
            }),
          });
        }
        return connectErrorRes(404, "unimplemented", "not mocked");
      },
    });

    const baseUrl = `http://127.0.0.1:${server.port}`;
    const store = createAuthedStore(baseUrl);

    // 1) Detail loads & records click once
    const detail1 = await newsHandlers.newsLoadDetail([1, "a1", true], store);
    assertJsonSafeFlatValue(detail1);
    expect(detail1.found).toBe(true);
    expect(detail1.article.clicked).toBe(true);
    expect(detail1.article.urlSafe).toBe(true);
    expect(detail1.article.host).toBe("times.example.jp");
    expect(detail1.related.map((r) => r.id)).toEqual(["a2"]);
    expect(recordedClicks).toEqual(["a1"]);

    // Refreshing detail does NOT spam RecordNewsClick again
    const detail2 = await newsHandlers.newsLoadDetail([1, "a1", true], store);
    expect(detail2.found).toBe(true);
    expect(recordedClicks).toEqual(["a1"]);

    // Unsafe external URL on a2 is flagged in validation preview
    const detailUnsafeUrl = await newsHandlers.newsLoadDetail([1, "a2", false], store);
    expect(detailUnsafeUrl.found).toBe(true);
    expect(detailUnsafeUrl.article.urlSafe).toBe(false);
    expect(detailUnsafeUrl.article.safeUrl).toBe("");
    expect(detailUnsafeUrl.article.urlWarning).toContain("javascript");
    expect(recordedClicks).toEqual(["a1", "a2"]);

    // Minor blocked detail
    const minorBlocked = await newsHandlers.newsLoadDetail([1, "a_nsfw", true], store);
    expect(minorBlocked.found).toBe(false);
    expect(minorBlocked.minorBlocked).toBe(true);
    expect(minorBlocked.error).toContain("未成年保護モード");

    // Missing article
    const missing = await newsHandlers.newsLoadDetail([1, "missing", false], store);
    expect(missing.found).toBe(false);
    expect(missing.error).toContain("配信終了");

    // Feedback, bookmark, reaction, share, report
    const fbRes = await newsHandlers.newsSendFeedback(["a1", "more"], store);
    expect(fbRes.ok).toBe(true);
    expect(fbRes.feedback).toBe("more");
    expect(lastFeedback).toBe(NewsFeedback.MORE);

    const bmAdd = await newsHandlers.newsToggleBookmark(["a1", true], store);
    expect(bmAdd.ok).toBe(true);
    expect(bmAdd.bookmarked).toBe(true);
    expect(bmAdd.bookmarkCount).toBe(6);

    const bmDel = await newsHandlers.newsToggleBookmark(["a1", false], store);
    expect(bmDel.ok).toBe(true);
    expect(bmDel.bookmarked).toBe(false);
    expect(bmDel.bookmarkCount).toBe(5);

    const likeAdd = await newsHandlers.newsToggleReaction(["a1", "like", true], store);
    expect(likeAdd.ok).toBe(true);
    expect(likeAdd.viewerLiked).toBe(true);
    expect(likeAdd.likeCount).toBe(4);
    expect(lastReactionKind).toBe(ReactionKind.LIKE);

    const likeDel = await newsHandlers.newsToggleReaction(["a1", "like", false], store);
    expect(likeDel.ok).toBe(true);
    expect(likeDel.viewerLiked).toBe(false);
    expect(likeDel.likeCount).toBe(3);

    const shareRes = await newsHandlers.newsShareArticle(["a1", "link_copy"], store);
    expect(shareRes.ok).toBe(true);
    expect(shareRes.shareCount).toBe(3);
    expect(shareRes.url).toBe("https://tokuly.example/news/a1");
    expect(lastShareTarget).toBe(ShareTarget.LINK_COPY);

    const repRes = await newsHandlers.newsReportArticle(["a1", "spam", "スパムリンクです"], store);
    expect(repRes.ok).toBe(true);
    expect(repRes.reportId).toBe("rep_1");
    expect(repRes.status).toBe("submitted");
    expect(lastReportCategory).toBe(ReportCategory.SPAM);

    const explicitClick = await newsHandlers.newsRecordClick(["a1"], store);
    expect(explicitClick.ok).toBe(true);
    expect(recordedClicks).toEqual(["a1", "a2", "a1"]);
    expect(seenSubjectTypes.every((t) => t === SubjectType.NEWS_ARTICLE)).toBe(true);
  });

  it("handles unauthenticated calls and server errors cleanly without throwing", async () => {
    const anonStore = createMemoryStore();
    const feedAnon = await newsHandlers.newsLoadFeed(
      [1, "all", "recommended", "", "", "", "", "", false],
      anonStore,
    );
    expect(feedAnon.articles).toEqual([]);
    expect(feedAnon.error).toContain("ログイン");

    const fbAnon = await newsHandlers.newsSendFeedback(["a1", "more"], anonStore);
    expect(fbAnon.ok).toBe(false);
    expect(fbAnon.error).toContain("ログイン");

    const invalidFb = await newsHandlers.newsSendFeedback(["a1", "invalid"], anonStore);
    expect(invalidFb.ok).toBe(false);

    const badReport = await newsHandlers.newsReportArticle(["a1", "unknown_cat", ""], anonStore);
    expect(badReport.ok).toBe(false);
    expect(badReport.error).toContain("通報の理由");
  });

  it("isolates followed and muted preferences per account and rethrows bake errors", async () => {
    server = Bun.serve({
      port: 0,
      fetch() {
        return connectErrorRes(503, "unavailable", "offline");
      },
    });
    const baseUrl = `http://127.0.0.1:${server.port}`;
    const store = createMemoryStore();
    let vault = readVault(store);
    vault = upsertAccountInVault(
      vault,
      baseUrl,
      {
        accountId: "acc_a",
        handle: "alice",
        displayName: "Alice",
        avatarUrl: "",
        token: "tok_a",
        refreshToken: "ref_a",
        sessionId: "sess_a",
        updatedAt: 1000,
      },
      true,
    );
    writeVault(store, vault);

    await newsHandlers.newsToggleSourceFollow(["src_1", true], store);
    await newsHandlers.newsToggleTopicMute(["spoilers", true], store);
    expect(getNewsRuntimeSnapshotForTests().followedSourceIds).toEqual(["src_1"]);
    expect(getNewsRuntimeSnapshotForTests().mutedTopics).toEqual(["spoilers"]);

    // Switch active account to acc_b on the same Store
    vault = readVault(store);
    vault = upsertAccountInVault(
      vault,
      baseUrl,
      {
        accountId: "acc_b",
        handle: "bob",
        displayName: "Bob",
        avatarUrl: "",
        token: "tok_b",
        refreshToken: "ref_b",
        sessionId: "sess_b",
        updatedAt: 2000,
      },
      true,
    );
    writeVault(store, vault);

    // Offline server error returns clean Japanese error string
    const offlineFeed = await newsHandlers.newsLoadFeed(
      [1, "all", "recommended", "", "", "", "", "", false],
      store,
    );
    expect(offlineFeed.error).not.toBe("");
    expect(getNewsRuntimeSnapshotForTests().followedSourceIds).toEqual([]);
    expect(getNewsRuntimeSnapshotForTests().mutedTopics).toEqual([]);

    // Bake error is always rethrown
    const bakeStore: Store = {
      ...store,
      get: () => {
        throw { code: "bake", message: "bake-time sentinel" };
      },
    };
    await expect(
      newsHandlers.newsLoadFeed([1, "all", "recommended", "", "", "", "", "", false], bakeStore),
    ).rejects.toMatchObject({ code: "bake" });
  });
});
