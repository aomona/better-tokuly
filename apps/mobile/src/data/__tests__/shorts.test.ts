import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import type { Store } from "../../../app.contract.d.ts";
import { SubjectType, Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  ReactionKind,
  RemoveReactionRequestSchema,
  RemoveReactionResponseSchema,
  SetReactionRequestSchema,
  SetReactionResponseSchema,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  CoverKind,
  CreateShortRequestSchema,
  CreateShortResponseSchema,
  DeleteShortRequestSchema,
  DeleteShortResponseSchema,
  FeedReason,
  GetFollowingFeedRequestSchema,
  GetFollowingFeedResponseSchema,
  GetForYouFeedRequestSchema,
  GetForYouFeedResponseSchema,
  GetFriendsFeedRequestSchema,
  GetFriendsFeedResponseSchema,
  GetShortRequestSchema,
  GetShortResponseSchema,
  ListLikedShortsResponseSchema,
  ListMyShortsResponseSchema,
  ListSavedShortsResponseSchema,
  MarkNotInterestedRequestSchema,
  MarkNotInterestedResponseSchema,
  SaveShortRequestSchema,
  SaveShortResponseSchema,
  ShareShortRequestSchema,
  ShareShortResponseSchema,
  ShareTarget,
  type Short,
  ShortSchema,
  ShortStatus,
  SoundKind,
  UnsaveShortRequestSchema,
  UnsaveShortResponseSchema,
} from "../../../gen/tokuly/shorts/v1/shorts_pb.ts";
import { getShortsRuntimeSnapshotForTests, shortsHandlers } from "../features/shorts.ts";
import { runForget } from "../lifecycle.ts";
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

function seedAuthedStore(serverUrl: string, accountId = "u_alice", token = "tok_alice"): Store {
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
      updatedAt: 1000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function protoResponse(bytes: Uint8Array): Response {
  return new Response(bytes.slice(), {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}

function connectErrorResponse(
  status: number,
  code: string,
  message: string,
  tokulyCode = "",
): Response {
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

function assertJsonSafeFlat(value: unknown, path = "root"): void {
  expect(typeof value).not.toBe("bigint");
  expect(value).not.toBeUndefined();
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertJsonSafeFlat(value[i], `${path}[${i}]`);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafeFlat(v, `${path}.${k}`);
    }
  }
}

function makeSampleShort(overrides: Partial<Short> = {}): Short {
  const ts = create(TimestampSchema, { seconds: 1_760_000_000n, nanos: 0 });
  return create(ShortSchema, {
    id: "sh_1",
    shortId: "s1",
    channel: {
      id: "ch_alice",
      handle: "alice_ch",
      name: "Alice Channel",
      verified: true,
      subscriberCount: 1200n,
    },
    caption: "夕暮れの散歩 #散歩 #tokyo",
    hashtags: ["散歩", "tokyo"],
    mentions: [],
    cover: {
      assetId: "ast_cov_1",
      url: "https://cdn.example/cover_1.webp",
      width: 720,
      height: 1280,
      thumbhash: "",
      dominantColor: "#112233",
      variants: [],
    },
    coverKind: CoverKind.POSTER,
    playback: {
      durationSeconds: 18.4,
      width: 1080,
      height: 1920,
      frameRate: 30,
      hlsUrl: "https://cdn.example/sh_1/master.m3u8",
      mp4Url: "https://cdn.example/sh_1/clip.mp4",
      storyboardUrl: "",
      renditions: [],
      hasAudio: true,
      previewUrl: "https://cdn.example/sh_1/preview.webp",
      loudnessLufs: -14,
    },
    durationSeconds: 18.4,
    width: 1080,
    height: 1920,
    visibility: Visibility.PUBLIC,
    status: ShortStatus.PUBLISHED,
    commentsEnabled: true,
    allowRemix: true,
    allowDuet: true,
    sound: {
      id: "snd_1",
      kind: SoundKind.ORIGINAL,
      title: "夕暮れBGM",
      artist: "",
      originShortId: "sh_1",
      useCount: 42n,
      reusable: true,
    },
    viewCount: 9800n,
    likeCount: 150n,
    commentCount: 24n,
    shareCount: 9n,
    saveCount: 31n,
    pinned: false,
    createdAt: ts,
    publishedAt: ts,
    viewer: {
      isOwner: true,
      liked: false,
      saved: false,
      subscribed: false,
      seen: false,
      notInterested: false,
    },
    studio: {
      assetId: "ast_vid_1",
      processingError: "",
      coverOffsetMs: 0,
      coverPending: false,
      notifySubscribers: true,
      circleId: "",
    },
    shareUrl: "https://tokuly.example/s/s1",
    remixCount: 2n,
    ...overrides,
  });
}

describe("shorts feature data handlers", () => {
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

  it("exports uniquely prefixed shortsHandlers", () => {
    expect(Object.keys(shortsHandlers).sort()).toEqual([
      "shortsCreate",
      "shortsDelete",
      "shortsLoadDetail",
      "shortsLoadFeed",
      "shortsReact",
    ]);
  });

  it("loads feeds across feedKinds, strips bigint/undefined, and filters withdrawn items safely", async () => {
    const paths: string[] = [];

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        paths.push(url.pathname);
        expect(req.headers.get("authorization")).toBe("Bearer tok_alice");
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.shorts.v1.ShortFeedService/GetForYouFeed") {
          const decoded = fromBinary(GetForYouFeedRequestSchema, buf);
          expect(decoded.page?.limit).toBe(20);
          return protoResponse(
            toBinary(
              GetForYouFeedResponseSchema,
              create(GetForYouFeedResponseSchema, {
                items: [
                  {
                    short: makeSampleShort({ id: "sh_pub", shortId: "pub1" }),
                    reason: FeedReason.TRENDING,
                    hashtag: "",
                    repeat: false,
                  },
                  {
                    short: makeSampleShort({
                      id: "sh_withdrawn",
                      status: ShortStatus.WITHDRAWN,
                    }),
                    reason: FeedReason.NEW,
                    hashtag: "",
                    repeat: false,
                  },
                ],
                page: { nextCursor: "cur_2", hasMore: true },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortFeedService/GetFollowingFeed") {
          fromBinary(GetFollowingFeedRequestSchema, buf);
          return protoResponse(
            toBinary(
              GetFollowingFeedResponseSchema,
              create(GetFollowingFeedResponseSchema, {
                items: [
                  {
                    short: makeSampleShort({
                      id: "sh_fol",
                      visibility: Visibility.FOLLOWERS,
                    }),
                    reason: FeedReason.FOLLOWING,
                    hashtag: "",
                    repeat: false,
                  },
                ],
                page: { nextCursor: "", hasMore: false },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortFeedService/GetFriendsFeed") {
          fromBinary(GetFriendsFeedRequestSchema, buf);
          return protoResponse(
            toBinary(
              GetFriendsFeedResponseSchema,
              create(GetFriendsFeedResponseSchema, {
                items: [
                  {
                    short: makeSampleShort({
                      id: "sh_fri",
                      visibility: Visibility.FRIENDS,
                    }),
                    reason: FeedReason.FRIEND,
                    friend: {
                      id: "u_bob",
                      handle: "bob",
                      displayName: "Bob",
                      verified: false,
                      deleted: false,
                      bot: false,
                    },
                    hashtag: "",
                    repeat: false,
                  },
                ],
                page: { nextCursor: "", hasMore: false },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortService/ListMyShorts") {
          return protoResponse(
            toBinary(
              ListMyShortsResponseSchema,
              create(ListMyShortsResponseSchema, {
                shorts: [
                  makeSampleShort({ id: "sh_proc", status: ShortStatus.PROCESSING }),
                  makeSampleShort({ id: "sh_fail", status: ShortStatus.FAILED }),
                ],
                page: { nextCursor: "", hasMore: false },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortService/ListSavedShorts") {
          return protoResponse(
            toBinary(
              ListSavedShortsResponseSchema,
              create(ListSavedShortsResponseSchema, {
                shorts: [
                  makeSampleShort({
                    id: "sh_saved",
                    viewer: {
                      isOwner: false,
                      liked: false,
                      saved: true,
                      subscribed: false,
                      seen: false,
                      notInterested: false,
                    },
                  }),
                ],
                page: { nextCursor: "", hasMore: false },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortService/ListLikedShorts") {
          return protoResponse(
            toBinary(
              ListLikedShortsResponseSchema,
              create(ListLikedShortsResponseSchema, {
                shorts: [
                  makeSampleShort({
                    id: "sh_liked",
                    viewer: {
                      isOwner: false,
                      liked: true,
                      saved: false,
                      subscribed: false,
                      seen: false,
                      notInterested: false,
                    },
                  }),
                ],
                page: { nextCursor: "", hasMore: false },
              }),
            ),
          );
        }

        return connectErrorResponse(404, "not_found", "Unknown endpoint");
      },
    });

    const store = seedAuthedStore(`http://127.0.0.1:${server.port}`);

    const forYou = await shortsHandlers.shortsLoadFeed(["for_you", "", false, 1], store);
    assertJsonSafeFlat(forYou);
    expect(forYou.error).toBe("");
    expect(forYou.hasMore).toBe(true);
    expect(forYou.nextCursor).toBe("cur_2");
    expect(forYou.items).toHaveLength(1);
    expect(forYou.items[0]?.id).toBe("sh_pub");
    expect(forYou.items[0]?.viewCount).toBe(9800);
    expect(forYou.items[0]?.reasonLabel).toBe("トレンド");
    expect(forYou.items[0]?.durationLabel).toBe("0:18");

    const following = await shortsHandlers.shortsLoadFeed(["following", "", false, 1], store);
    assertJsonSafeFlat(following);
    expect(following.items[0]?.id).toBe("sh_fol");

    const friends = await shortsHandlers.shortsLoadFeed(["friends", "", false, 1], store);
    assertJsonSafeFlat(friends);
    expect(friends.items[0]?.friendHandle).toBe("bob");
    expect(friends.items[0]?.friendDisplayName).toBe("Bob");

    const mine = await shortsHandlers.shortsLoadFeed(["mine", "", true, 1], store);
    assertJsonSafeFlat(mine);
    expect(mine.items).toHaveLength(2);
    expect(mine.items[0]?.statusLabel).toBe("処理中");
    expect(mine.items[1]?.statusLabel).toBe("処理失敗");

    const saved = await shortsHandlers.shortsLoadFeed(["saved", "", false, 1], store);
    assertJsonSafeFlat(saved);
    expect(saved.items[0]?.saved).toBe(true);

    const liked = await shortsHandlers.shortsLoadFeed(["liked", "", false, 1], store);
    assertJsonSafeFlat(liked);
    expect(liked.items[0]?.liked).toBe(true);

    expect(paths).toEqual([
      "/tokuly.shorts.v1.ShortFeedService/GetForYouFeed",
      "/tokuly.shorts.v1.ShortFeedService/GetFollowingFeed",
      "/tokuly.shorts.v1.ShortFeedService/GetFriendsFeed",
      "/tokuly.shorts.v1.ShortService/ListMyShorts",
      "/tokuly.shorts.v1.ShortService/ListSavedShorts",
      "/tokuly.shorts.v1.ShortService/ListLikedShorts",
    ]);
  });

  it("loads short details, executes create with minor safety visibility clamp, reacts/saves/shares, and deletes", async () => {
    let createdReq: ReturnType<typeof fromBinary<typeof CreateShortRequestSchema>> | null = null;
    let likedState = false;
    let likeCount = 150n;
    let savedState = false;
    let saveCount = 31n;
    let deletedId = "";

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.shorts.v1.ShortService/GetShort") {
          const decoded = fromBinary(GetShortRequestSchema, buf);
          if (decoded.shortId === "missing_id") {
            return connectErrorResponse(404, "not_found", "not found", "SHORT_NOT_FOUND");
          }
          return protoResponse(
            toBinary(
              GetShortResponseSchema,
              create(GetShortResponseSchema, {
                short: makeSampleShort({
                  id: decoded.shortId,
                  likeCount,
                  saveCount,
                  viewer: {
                    isOwner: true,
                    liked: likedState,
                    saved: savedState,
                    subscribed: false,
                    seen: true,
                    notInterested: false,
                  },
                }),
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortService/CreateShort") {
          createdReq = fromBinary(CreateShortRequestSchema, buf);
          return protoResponse(
            toBinary(
              CreateShortResponseSchema,
              create(CreateShortResponseSchema, {
                short: makeSampleShort({
                  id: "sh_created_1",
                  shortId: "cr1",
                  caption: createdReq.caption,
                  visibility: createdReq.visibility,
                  sound: {
                    id: "snd_new",
                    kind: SoundKind.ORIGINAL,
                    title:
                      createdReq.sound?.sound.case === "originalTitle"
                        ? createdReq.sound.sound.value
                        : "",
                    artist: "",
                    originShortId: "sh_created_1",
                    useCount: 1n,
                    reusable: true,
                  },
                }),
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.ReactionService/SetReaction") {
          const decoded = fromBinary(SetReactionRequestSchema, buf);
          expect(decoded.subject?.type).toBe(SubjectType.SHORT);
          expect(decoded.reaction?.kind).toBe(ReactionKind.LIKE);
          likedState = true;
          likeCount = 151n;
          return protoResponse(
            toBinary(
              SetReactionResponseSchema,
              create(SetReactionResponseSchema, {
                reactions: {
                  likeCount,
                  dislikeCount: 0n,
                  emojiCounts: [],
                  emojiTotal: 0n,
                  distinctEmoji: 0,
                  viewerReaction: { kind: ReactionKind.LIKE, emoji: "" },
                  viewerReactions: [],
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.ReactionService/RemoveReaction") {
          const decoded = fromBinary(RemoveReactionRequestSchema, buf);
          expect(decoded.subject?.type).toBe(SubjectType.SHORT);
          likedState = false;
          likeCount = 150n;
          return protoResponse(
            toBinary(
              RemoveReactionResponseSchema,
              create(RemoveReactionResponseSchema, {
                reactions: {
                  likeCount,
                  dislikeCount: 0n,
                  emojiCounts: [],
                  emojiTotal: 0n,
                  distinctEmoji: 0,
                  viewerReactions: [],
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortService/SaveShort") {
          fromBinary(SaveShortRequestSchema, buf);
          savedState = true;
          saveCount = 32n;
          return protoResponse(
            toBinary(SaveShortResponseSchema, create(SaveShortResponseSchema, { saveCount })),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortService/UnsaveShort") {
          fromBinary(UnsaveShortRequestSchema, buf);
          savedState = false;
          saveCount = 31n;
          return protoResponse(
            toBinary(UnsaveShortResponseSchema, create(UnsaveShortResponseSchema, { saveCount })),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortService/ShareShort") {
          const decoded = fromBinary(ShareShortRequestSchema, buf);
          expect(decoded.target).toBe(ShareTarget.COPY_LINK);
          return protoResponse(
            toBinary(
              ShareShortResponseSchema,
              create(ShareShortResponseSchema, {
                url: "https://tokuly.example/s/sh_1",
                shareCount: 10n,
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortFeedService/MarkNotInterested") {
          fromBinary(MarkNotInterestedRequestSchema, buf);
          return protoResponse(
            toBinary(MarkNotInterestedResponseSchema, create(MarkNotInterestedResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.shorts.v1.ShortService/DeleteShort") {
          const decoded = fromBinary(DeleteShortRequestSchema, buf);
          deletedId = decoded.shortId;
          return protoResponse(
            toBinary(DeleteShortResponseSchema, create(DeleteShortResponseSchema, {})),
          );
        }

        return connectErrorResponse(404, "not_found", "Unknown endpoint");
      },
    });

    const store = seedAuthedStore(`http://127.0.0.1:${server.port}`);

    // Detail load + missing validation
    const missingIdRes = await shortsHandlers.shortsLoadDetail(["", false, 1], store);
    assertJsonSafeFlat(missingIdRes);
    expect(missingIdRes.found).toBe(false);
    expect(missingIdRes.error.length).toBeGreaterThan(0);

    const notFoundRes = await shortsHandlers.shortsLoadDetail(["missing_id", false, 1], store);
    assertJsonSafeFlat(notFoundRes);
    expect(notFoundRes.found).toBe(false);
    expect(notFoundRes.error).toBe("ショート動画が見つかりませんでした。");

    const detail = await shortsHandlers.shortsLoadDetail(["sh_1", false, 1], store);
    assertJsonSafeFlat(detail);
    expect(detail.found).toBe(true);
    expect(detail.short.title).toBe("夕暮れBGM");
    expect(detail.short.videoUrl).toBe("https://cdn.example/sh_1/clip.mp4");
    expect(detail.short.isOwner).toBe(true);

    // React: like -> bookmark -> share -> unlike -> unsave
    const liked = await shortsHandlers.shortsReact(["sh_1", "like", true], store);
    assertJsonSafeFlat(liked);
    expect(liked.ok).toBe(true);
    expect(liked.liked).toBe(true);
    expect(liked.likeCount).toBe(151);

    const saved = await shortsHandlers.shortsReact(["sh_1", "bookmark", true], store);
    assertJsonSafeFlat(saved);
    expect(saved.ok).toBe(true);
    expect(saved.saved).toBe(true);
    expect(saved.saveCount).toBe(32);

    const shared = await shortsHandlers.shortsReact(["sh_1", "share", true], store);
    assertJsonSafeFlat(shared);
    expect(shared.ok).toBe(true);
    expect(shared.shareUrl).toBe("https://tokuly.example/s/sh_1");
    expect(shared.shareCount).toBe(10);

    const unliked = await shortsHandlers.shortsReact(["sh_1", "like", false], store);
    expect(unliked.liked).toBe(false);
    expect(unliked.likeCount).toBe(150);

    const unsaved = await shortsHandlers.shortsReact(["sh_1", "unsave", false], store);
    expect(unsaved.saved).toBe(false);
    expect(unsaved.saveCount).toBe(31);

    // Create validation
    const emptyAsset = await shortsHandlers.shortsCreate(
      ["タイトル", "キャプション", "", Visibility.PUBLIC, true, true, true, false],
      store,
    );
    expect(emptyAsset.ok).toBe(false);

    // Minor safety: PUBLIC (1) is clamped to FRIENDS (4)
    const minorCreated = await shortsHandlers.shortsCreate(
      ["朝の音", "通学路 #朝", "ast_minor_1", Visibility.PUBLIC, true, false, true, true],
      store,
    );
    assertJsonSafeFlat(minorCreated);
    expect(minorCreated.ok).toBe(true);
    expect(minorCreated.shortId).toBe("sh_created_1");
    expect(createdReq?.visibility).toBe(Visibility.FRIENDS);
    expect(createdReq?.assetId).toBe("ast_minor_1");
    expect(createdReq?.allowRemix).toBe(false);
    expect(createdReq?.sound?.sound).toEqual({ case: "originalTitle", value: "朝の音" });

    // Delete
    const del = await shortsHandlers.shortsDelete(["sh_created_1"], store);
    assertJsonSafeFlat(del);
    expect(del.ok).toBe(true);
    expect(deletedId).toBe("sh_created_1");
    expect(getShortsRuntimeSnapshotForTests().cachedIds).not.toContain("sh_created_1");

    // Mark not interested
    const dismiss = await shortsHandlers.shortsReact(["sh_1", "not_interested", true], store);
    expect(dismiss.ok).toBe(true);
    expect(getShortsRuntimeSnapshotForTests().cachedIds).not.toContain("sh_1");
  });

  it("handles unauthenticated states, bake errors, and runForget() cache clearing cleanly", async () => {
    const emptyStore = createMemoryStore();

    const feedNoAuth = await shortsHandlers.shortsLoadFeed(["for_you", "", false, 0], emptyStore);
    assertJsonSafeFlat(feedNoAuth);
    expect(feedNoAuth.items).toEqual([]);
    expect(feedNoAuth.error).toContain("ログイン");

    const createNoAuth = await shortsHandlers.shortsCreate(
      ["title", "cap", "ast_1", Visibility.FRIENDS, true, true, true, false],
      emptyStore,
    );
    assertJsonSafeFlat(createNoAuth);
    expect(createNoAuth.ok).toBe(false);
    expect(createNoAuth.error).toContain("ログイン");

    const deleteNoAuth = await shortsHandlers.shortsDelete(["sh_1"], emptyStore);
    assertJsonSafeFlat(deleteNoAuth);
    expect(deleteNoAuth.ok).toBe(false);
    expect(deleteNoAuth.error).toContain("ログイン");

    // Seed cache via mock server then verify runForget() clears all state
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch() {
        return protoResponse(
          toBinary(
            GetForYouFeedResponseSchema,
            create(GetForYouFeedResponseSchema, {
              items: [{ short: makeSampleShort({ id: "sh_forget_1" }), reason: FeedReason.NEW }],
              page: { nextCursor: "", hasMore: false },
            }),
          ),
        );
      },
    });
    const authed = seedAuthedStore(`http://127.0.0.1:${server.port}`);
    await shortsHandlers.shortsLoadFeed(["for_you", "", false, 1], authed);
    expect(getShortsRuntimeSnapshotForTests().cachedIds).toContain("sh_forget_1");

    runForget();
    expect(getShortsRuntimeSnapshotForTests()).toEqual({
      ownerKey: "",
      cachedIds: [],
      lastFeedKind: "for_you",
    });

    // Verify Exact bake errors are rethrown rather than swallowed
    const bakeStore = seedAuthedStore("http://127.0.0.1:9");
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw Object.assign(new Error("bake stop"), { code: "bake" });
    }) as typeof fetch;
    try {
      await expect(
        shortsHandlers.shortsLoadFeed(["for_you", "", false, 1], bakeStore),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        shortsHandlers.shortsLoadDetail(["sh_1", false, 1], bakeStore),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        shortsHandlers.shortsCreate(
          ["t", "c", "ast_1", Visibility.FRIENDS, true, true, true, false],
          bakeStore,
        ),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        shortsHandlers.shortsReact(["sh_1", "like", true], bakeStore),
      ).rejects.toMatchObject({
        code: "bake",
      });
      await expect(shortsHandlers.shortsDelete(["sh_1"], bakeStore)).rejects.toMatchObject({
        code: "bake",
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
