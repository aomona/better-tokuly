import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  OpenDirectRequestSchema,
  OpenDirectResponseSchema,
  SendMessageRequestSchema,
  SendMessageResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/chat/v1/chat_pb.ts";
import {
  GetMapStoryTrayResponseSchema,
  ListMapStoriesRequestSchema,
  ListMapStoriesResponseSchema,
  MarkMapStorySeenRequestSchema,
  MarkMapStorySeenResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/feed/v1/feed_pb.ts";
import { AssetKind } from "../../../../../packages/api/src/gen/tokuly/media/v1/media_pb.ts";
import {
  CreateStoryRequestSchema,
  CreateStoryResponseSchema,
  DeleteStoryRequestSchema,
  DeleteStoryResponseSchema,
  GetStoryCalendarRequestSchema,
  GetStoryCalendarResponseSchema,
  GetStoryRequestSchema,
  GetStoryResponseSchema,
  GetStoryTrayResponseSchema,
  ListArchivedStoriesRequestSchema,
  ListArchivedStoriesResponseSchema,
  ListHighlightsRequestSchema,
  ListHighlightsResponseSchema,
  ListStoryViewersRequestSchema,
  ListStoryViewersResponseSchema,
  MarkStoryViewedRequestSchema,
  MarkStoryViewedResponseSchema,
  ReactToStoryRequestSchema,
  ReactToStoryResponseSchema,
  RemoveStoryReactionRequestSchema,
  RemoveStoryReactionResponseSchema,
  StoryAudience,
} from "../../../../../packages/api/src/gen/tokuly/notes/v1/notes_pb.ts";
import {
  ListFriendsRequestSchema,
  ListFriendsResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/social/v1/social_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getStoriesRuntimeStatsForTests, storiesHandlers } from "../features/stories.ts";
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
  token = "tok_stories_test",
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
      refreshToken: "ref_test",
      sessionId: "sess_stories",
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

describe("stories feature data handlers", () => {
  let server: ReturnType<typeof Bun.serve> | null = null;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    runForget();
    if (server) {
      server.stop(true);
      server = null;
    }
  });

  it("exports all expected uniquely prefixed storiesHandlers", () => {
    expect(Object.keys(storiesHandlers)).toEqual(
      expect.arrayContaining([
        "storiesLoadFeed",
        "storiesLoadArchive",
        "storiesLoadDetail",
        "storiesCreateStory",
        "storiesMarkViewed",
        "storiesReactStory",
        "storiesDeleteStory",
      ]),
    );
    for (const key of Object.keys(storiesHandlers)) {
      expect(key.startsWith("stories")).toBe(true);
    }
  });

  it("loads feed (StoryService + MapStoryService), archive, detail, and executes mutations cleanly", async () => {
    const rpcCalls: Array<{ path: string; detail?: Record<string, unknown> }> = [];
    const deletedIds = new Set<string>();
    const viewedIds = new Set<string>();
    const seenActivityIds: string[] = [];
    let aliceReaction = "";

    const tsCreated = create(TimestampSchema, { seconds: 1_765_000_000n, nanos: 0 });
    const tsExpires = create(TimestampSchema, { seconds: 1_765_086_400n, nanos: 0 });

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_stories_test");
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.notes.v1.StoryService/GetStoryTray") {
          rpcCalls.push({ path: url.pathname });
          return protoResponse(
            toBinary(
              GetStoryTrayResponseSchema,
              create(GetStoryTrayResponseSchema, {
                reels: [
                  {
                    user: { id: "u_me", handle: "me", displayName: "Me" },
                    hasUnseen: false,
                    latestAt: tsCreated,
                    stories: deletedIds.has("s_mine")
                      ? []
                      : [
                          {
                            id: "s_mine",
                            owner: { id: "u_me", handle: "me", displayName: "Me" },
                            title: "朝のコーヒー",
                            audience: StoryAudience.FRIENDS,
                            createdAt: tsCreated,
                            expiresAt: tsExpires,
                            viewed: true,
                            viewCount: 3,
                            reactionCount: 1,
                            items: [
                              {
                                caption: "いい天気！",
                                media: {
                                  assetId: "ast_1",
                                  kind: AssetKind.IMAGE,
                                  url: "https://cdn.example/coffee.jpg",
                                  image: {
                                    assetId: "ast_1",
                                    url: "https://cdn.example/coffee.jpg",
                                    width: 1080,
                                    height: 1920,
                                  },
                                },
                              },
                            ],
                          },
                        ],
                  },
                  {
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    hasUnseen: !viewedIds.has("s_alice"),
                    latestAt: tsCreated,
                    stories: [
                      {
                        id: "s_alice",
                        owner: { id: "u_alice", handle: "alice", displayName: "Alice" },
                        title: "放課後の渋谷",
                        audience: StoryAudience.CLOSE_FRIENDS,
                        createdAt: tsCreated,
                        expiresAt: tsExpires,
                        viewed: viewedIds.has("s_alice"),
                        myReaction: aliceReaction,
                        items: [
                          {
                            caption: "みんなで集合！",
                            media: {
                              assetId: "ast_2",
                              kind: AssetKind.VIDEO,
                              url: "https://cdn.example/shibuya.mp4",
                              video: {
                                durationSeconds: 12.4,
                                width: 720,
                                height: 1280,
                                mp4Url: "https://cdn.example/shibuya.mp4",
                                poster: {
                                  assetId: "ast_2p",
                                  url: "https://cdn.example/shibuya-poster.jpg",
                                },
                              },
                            },
                          },
                        ],
                      },
                    ],
                  },
                  {
                    user: { id: "u_bot", handle: "newsbot", displayName: "News Bot", bot: true },
                    hasUnseen: true,
                    latestAt: tsCreated,
                    stories: [
                      {
                        id: "s_bot",
                        owner: {
                          id: "u_bot",
                          handle: "newsbot",
                          displayName: "News Bot",
                          bot: true,
                        },
                        title: "Bot広報",
                        audience: StoryAudience.FRIENDS,
                        items: [{ caption: "bot caption" }],
                      },
                    ],
                  },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.feed.v1.MapStoryService/GetMapStoryTray") {
          rpcCalls.push({ path: url.pathname });
          return protoResponse(
            toBinary(
              GetMapStoryTrayResponseSchema,
              create(GetMapStoryTrayResponseSchema, {
                unseenReelCount: 1,
                entries: [
                  {
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    itemCount: 2,
                    unseenCount: 1,
                    latestAt: tsCreated,
                    latestLocation: { lat: 35.6595, lng: 139.7004 },
                    previewImageUrl: "https://cdn.example/map-alice.jpg",
                  },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.feed.v1.MapStoryService/ListMapStories") {
          const decoded = fromBinary(ListMapStoriesRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { userId: decoded.userId } });
          return protoResponse(
            toBinary(
              ListMapStoriesResponseSchema,
              create(ListMapStoriesResponseSchema, {
                windowHours: 48,
                reels: [
                  {
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    unseenCount: 1,
                    latestAt: tsCreated,
                    latestLocation: { lat: 35.6595, lng: 139.7004 },
                    items: [
                      {
                        seen: false,
                        activity: {
                          id: "act_1",
                          kind: "geo.checkin",
                          kindLabel: "チェックイン",
                          summary: "カフェにチェックイン",
                          imageUrl: "https://cdn.example/cafe.jpg",
                          location: { lat: 35.6595, lng: 139.7004 },
                          occurredAt: tsCreated,
                        },
                      },
                    ],
                  },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.feed.v1.MapStoryService/MarkMapStorySeen") {
          const decoded = fromBinary(MarkMapStorySeenRequestSchema, buf);
          seenActivityIds.push(...decoded.activityIds);
          rpcCalls.push({ path: url.pathname, detail: { activityIds: decoded.activityIds } });
          return protoResponse(
            toBinary(
              MarkMapStorySeenResponseSchema,
              create(MarkMapStorySeenResponseSchema, {
                markedCount: decoded.activityIds.length,
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/ListArchivedStories") {
          const decoded = fromBinary(ListArchivedStoriesRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { date: decoded.date } });
          const allArchive = [
            {
              id: "s_arch_1",
              owner: { id: "u_me", handle: "me", displayName: "Me" },
              title: "昨日の夕焼け",
              audience: StoryAudience.FRIENDS,
              createdAt: tsCreated,
              expired: true,
              highlighted: true,
              viewCount: 8,
              reactionCount: 2,
              items: [{ caption: "きれいだった" }],
            },
          ];
          const filtered = decoded.date ? allArchive : allArchive;
          return protoResponse(
            toBinary(
              ListArchivedStoriesResponseSchema,
              create(ListArchivedStoriesResponseSchema, {
                stories: filtered,
                page: { nextCursor: "", hasMore: false },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/ListHighlights") {
          const decoded = fromBinary(ListHighlightsRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { userId: decoded.userId } });
          return protoResponse(
            toBinary(
              ListHighlightsResponseSchema,
              create(ListHighlightsResponseSchema, {
                highlights: [
                  {
                    id: "hl_1",
                    ownerId: "u_me",
                    title: "2025年冬",
                    storyCount: 4,
                    updatedAt: tsCreated,
                  },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/GetStoryCalendar") {
          const decoded = fromBinary(GetStoryCalendarRequestSchema, buf);
          rpcCalls.push({
            path: url.pathname,
            detail: { year: decoded.year, month: decoded.month },
          });
          return protoResponse(
            toBinary(
              GetStoryCalendarResponseSchema,
              create(GetStoryCalendarResponseSchema, {
                days: [{ date: "2025-12-06", storyCount: 2 }],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/GetStory") {
          const decoded = fromBinary(GetStoryRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { storyId: decoded.storyId } });
          if (deletedIds.has(decoded.storyId)) {
            return connectErrorResponse(404, "not_found", "Story gone", "STORY_NOT_FOUND");
          }
          if (decoded.storyId === "s_mine") {
            return protoResponse(
              toBinary(
                GetStoryResponseSchema,
                create(GetStoryResponseSchema, {
                  story: {
                    id: "s_mine",
                    owner: { id: "u_me", handle: "me", displayName: "Me" },
                    title: "朝のコーヒー",
                    audience: StoryAudience.CLOSE_FRIENDS,
                    audienceUserIds: ["u_alice", "u_bob"],
                    createdAt: tsCreated,
                    expiresAt: tsExpires,
                    viewed: true,
                    viewCount: 3,
                    reactionCount: 1,
                    items: [{ caption: "いい天気！" }],
                  },
                }),
              ),
            );
          }
          if (decoded.storyId === "s_alice") {
            return protoResponse(
              toBinary(
                GetStoryResponseSchema,
                create(GetStoryResponseSchema, {
                  story: {
                    id: "s_alice",
                    owner: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    title: "放課後の渋谷",
                    audience: StoryAudience.CLOSE_FRIENDS,
                    createdAt: tsCreated,
                    expiresAt: tsExpires,
                    viewed: viewedIds.has("s_alice"),
                    myReaction: aliceReaction,
                    items: [{ caption: "みんなで集合！" }],
                  },
                }),
              ),
            );
          }
          if (decoded.storyId === "s_bot") {
            return protoResponse(
              toBinary(
                GetStoryResponseSchema,
                create(GetStoryResponseSchema, {
                  story: {
                    id: "s_bot",
                    owner: { id: "u_bot", handle: "newsbot", displayName: "News Bot", bot: true },
                    title: "Bot広報",
                    items: [{ caption: "bot caption" }],
                  },
                }),
              ),
            );
          }
          return connectErrorResponse(404, "not_found", "Story not found", "STORY_NOT_FOUND");
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/ListStoryViewers") {
          const decoded = fromBinary(ListStoryViewersRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { storyId: decoded.storyId } });
          return protoResponse(
            toBinary(
              ListStoryViewersResponseSchema,
              create(ListStoryViewersResponseSchema, {
                viewCount: 3,
                reactionCount: 1,
                page: { nextCursor: "", hasMore: false },
                viewers: [
                  {
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    reaction: "❤️",
                    viewedAt: tsCreated,
                  },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/CreateStory") {
          const decoded = fromBinary(CreateStoryRequestSchema, buf);
          rpcCalls.push({
            path: url.pathname,
            detail: {
              title: decoded.title,
              audience: decoded.audience,
              audienceUserIds: decoded.audienceUserIds,
              itemsCount: decoded.items.length,
              caption: decoded.items[0]?.caption ?? "",
              idempotencyKey: decoded.idempotencyKey,
            },
          });
          return protoResponse(
            toBinary(
              CreateStoryResponseSchema,
              create(CreateStoryResponseSchema, {
                story: {
                  id: "s_created_1",
                  owner: { id: "u_me", handle: "me", displayName: "Me" },
                  title: decoded.title,
                  audience: decoded.audience,
                  audienceUserIds: decoded.audienceUserIds,
                  createdAt: tsCreated,
                  expiresAt: tsExpires,
                  items: decoded.items.map((it) => ({
                    caption: it.caption,
                    media: { assetId: it.assetId, kind: AssetKind.IMAGE },
                  })),
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/MarkStoryViewed") {
          const decoded = fromBinary(MarkStoryViewedRequestSchema, buf);
          viewedIds.add(decoded.storyId);
          rpcCalls.push({ path: url.pathname, detail: { storyId: decoded.storyId } });
          return protoResponse(
            toBinary(MarkStoryViewedResponseSchema, create(MarkStoryViewedResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/ReactToStory") {
          const decoded = fromBinary(ReactToStoryRequestSchema, buf);
          aliceReaction = decoded.emoji;
          viewedIds.add(decoded.storyId);
          rpcCalls.push({
            path: url.pathname,
            detail: { storyId: decoded.storyId, emoji: decoded.emoji },
          });
          return protoResponse(
            toBinary(ReactToStoryResponseSchema, create(ReactToStoryResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/RemoveStoryReaction") {
          const decoded = fromBinary(RemoveStoryReactionRequestSchema, buf);
          aliceReaction = "";
          rpcCalls.push({ path: url.pathname, detail: { storyId: decoded.storyId } });
          return protoResponse(
            toBinary(
              RemoveStoryReactionResponseSchema,
              create(RemoveStoryReactionResponseSchema, {}),
            ),
          );
        }

        if (url.pathname === "/tokuly.notes.v1.StoryService/DeleteStory") {
          const decoded = fromBinary(DeleteStoryRequestSchema, buf);
          deletedIds.add(decoded.storyId);
          rpcCalls.push({ path: url.pathname, detail: { storyId: decoded.storyId } });
          return protoResponse(
            toBinary(DeleteStoryResponseSchema, create(DeleteStoryResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/OpenDirect") {
          const decoded = fromBinary(OpenDirectRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { userId: decoded.userId } });
          return protoResponse(
            toBinary(
              OpenDirectResponseSchema,
              create(OpenDirectResponseSchema, {
                conversation: { id: "conv_alice" },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.MessageService/SendMessage") {
          const decoded = fromBinary(SendMessageRequestSchema, buf);
          rpcCalls.push({
            path: url.pathname,
            detail: { conversationId: decoded.conversationId, text: decoded.text },
          });
          return protoResponse(
            toBinary(
              SendMessageResponseSchema,
              create(SendMessageResponseSchema, {
                message: { id: "msg_reply_1" },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/ListFriends") {
          const decoded = fromBinary(ListFriendsRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { query: decoded.query } });
          return protoResponse(
            toBinary(
              ListFriendsResponseSchema,
              create(ListFriendsResponseSchema, {
                total: 2,
                friends: [
                  { user: { id: "u_alice", handle: "alice", displayName: "Alice" } },
                  { user: { id: "u_deleted", handle: "gone", displayName: "Gone", deleted: true } },
                ],
              }),
            ),
          );
        }

        return connectErrorResponse(404, "not_found", "Unknown endpoint");
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = createAuthedStore(origin);

    // 1. Feed load (adult mode)
    const feedAdult = await storiesHandlers.storiesLoadFeed([1, false], store);
    assertJsonSafeFlatValue(feedAdult);
    expect(feedAdult.error).toBe("");
    expect(feedAdult.minorSafeMode).toBe(false);
    expect(feedAdult.reels).toHaveLength(3);
    expect(feedAdult.myStoryCount).toBe(1);
    expect(feedAdult.unseenReelCount).toBe(2);
    expect(feedAdult.mapStories[0]).toMatchObject({
      userId: "u_alice",
      lat: 35.6595,
      lng: 139.7004,
      locationRedacted: false,
    });

    // 2. Feed load (minor safe mode: filters out bots & redacts map coordinates)
    const feedMinor = await storiesHandlers.storiesLoadFeed([1, true], store);
    assertJsonSafeFlatValue(feedMinor);
    expect(feedMinor.error).toBe("");
    expect(feedMinor.minorSafeMode).toBe(true);
    expect(feedMinor.reels.some((r) => r.userId === "u_bot")).toBe(false);
    expect(feedMinor.unseenReelCount).toBe(1);
    expect(feedMinor.mapStories[0]).toMatchObject({
      userId: "u_alice",
      lat: 0,
      lng: 0,
      locationRedacted: true,
    });

    // 3. Archive + Calendar + Highlights
    const archive = await storiesHandlers.storiesLoadArchive([1, "2025-12-06", 2025, 12], store);
    assertJsonSafeFlatValue(archive);
    expect(archive.error).toBe("");
    expect(archive.stories).toHaveLength(1);
    expect(archive.days[0]).toMatchObject({ date: "2025-12-06", storyCount: 2 });
    expect(archive.highlights[0]).toMatchObject({ id: "hl_1", title: "2025年冬", storyCount: 4 });

    // 4. Detail load (own story loads viewers)
    const mineDetail = await storiesHandlers.storiesLoadDetail([1, "s_mine", false], store);
    assertJsonSafeFlatValue(mineDetail);
    expect(mineDetail.found).toBe(true);
    expect(mineDetail.canDelete).toBe(true);
    expect(mineDetail.canReact).toBe(false);
    expect(mineDetail.audienceUserCount).toBe(2);
    expect(mineDetail.viewers).toHaveLength(1);
    expect(mineDetail.viewers[0]).toMatchObject({ handle: "alice", reaction: "❤️" });

    // 5. Detail load (bot blocked for minor)
    const botMinorDetail = await storiesHandlers.storiesLoadDetail([1, "s_bot", true], store);
    assertJsonSafeFlatValue(botMinorDetail);
    expect(botMinorDetail.found).toBe(false);
    expect(botMinorDetail.error).toContain("未成年保護モード");

    // 6. Map story detail + mark map story seen
    const mapDetailMinor = await storiesHandlers.storiesLoadDetail([1, "map:u_alice", true], store);
    assertJsonSafeFlatValue(mapDetailMinor);
    expect(mapDetailMinor.found).toBe(true);
    expect(mapDetailMinor.items[0]?.caption).not.toContain("35.659");

    const mapSeen = await storiesHandlers.storiesMarkViewed(["map:u_alice", ""], store);
    expect(mapSeen.ok).toBe(true);
    expect(seenActivityIds).toEqual(["act_1"]);

    // 7. Mark regular story viewed, react, remove reaction, reply
    const viewRes = await storiesHandlers.storiesMarkViewed(["s_alice", ""], store);
    assertJsonSafeFlatValue(viewRes);
    expect(viewRes).toMatchObject({ ok: true, storyId: "s_alice", viewed: true });

    const reactRes = await storiesHandlers.storiesReactStory(["s_alice", "🔥"], store);
    assertJsonSafeFlatValue(reactRes);
    expect(reactRes).toMatchObject({ ok: true, myReaction: "🔥" });

    const removeReactRes = await storiesHandlers.storiesReactStory(["s_alice", ""], store);
    assertJsonSafeFlatValue(removeReactRes);
    expect(removeReactRes).toMatchObject({ ok: true, myReaction: "" });

    const replyRes = await storiesHandlers.storiesReplyStory(
      ["u_alice", "s_alice", "放課後の渋谷", "いま向かってる！"],
      store,
    );
    assertJsonSafeFlatValue(replyRes);
    expect(replyRes.ok).toBe(true);
    const sentMsg = rpcCalls.find((c) => c.path === "/tokuly.chat.v1.MessageService/SendMessage");
    expect(sentMsg?.detail?.text).toBe("記憶「放課後の渋谷」への返信: いま向かってる！");

    // 8. Friends picker skips deleted users
    const friendsRes = await storiesHandlers.storiesLoadFriends([1, ""], store);
    assertJsonSafeFlatValue(friendsRes);
    expect(friendsRes.friends).toHaveLength(1);
    expect(friendsRes.friends[0]?.userId).toBe("u_alice");

    // 9. Create story validation & success
    const invalidMinorAudience = await storiesHandlers.storiesCreateStory(
      ["タイトル", "本文", "", "public", "", "", true],
      store,
    );
    expect(invalidMinorAudience.ok).toBe(false);
    expect(invalidMinorAudience.error).toContain("未成年保護モード");

    const emptyClose = await storiesHandlers.storiesCreateStory(
      ["限定", "ひみつ", "", "close_friends", "", "", false],
      store,
    );
    expect(emptyClose.ok).toBe(false);

    const created = await storiesHandlers.storiesCreateStory(
      [
        "渋谷なう",
        "みんな集合！",
        "🎉 わいわい",
        "close_friends",
        "u_alice, u_alice",
        "ast_9",
        true,
      ],
      store,
    );
    assertJsonSafeFlatValue(created);
    expect(created).toMatchObject({
      ok: true,
      storyId: "s_created_1",
      title: "🎉 わいわい 渋谷なう",
      audience: "close_friends",
    });

    // 10. Delete own story & verify cache eviction + deleted tracking
    const delRes = await storiesHandlers.storiesDeleteStory(["s_mine"], store);
    assertJsonSafeFlatValue(delRes);
    expect(delRes.ok).toBe(true);

    const afterDeleteDetail = await storiesHandlers.storiesLoadDetail([1, "s_mine", false], store);
    expect(afterDeleteDetail.found).toBe(false);
    expect(getStoriesRuntimeStatsForTests().deletedCount).toBe(1);

    // 11. runForget clears all runtime state
    runForget();
    expect(getStoriesRuntimeStatsForTests()).toEqual({
      cachedStories: 0,
      cachedMapReels: 0,
      deletedCount: 0,
    });
  });

  it("degrades gracefully when MapStoryService is unimplemented, and rethrows bake errors", async () => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.notes.v1.StoryService/GetStoryTray") {
          return protoResponse(
            toBinary(GetStoryTrayResponseSchema, create(GetStoryTrayResponseSchema, { reels: [] })),
          );
        }
        return connectErrorResponse(404, "unimplemented", "Not implemented");
      },
    });

    const store = createAuthedStore(`http://127.0.0.1:${server.port}`);
    const feed = await storiesHandlers.storiesLoadFeed([1, false], store);
    assertJsonSafeFlatValue(feed);
    expect(feed.error).toBe("");
    expect(feed.reels).toEqual([]);
    expect(feed.mapStories).toEqual([]);

    // Unauthenticated guard
    const anonStore = createMemoryStore();
    const anonFeed = await storiesHandlers.storiesLoadFeed([1, false], anonStore);
    expect(anonFeed.error).toContain("ログイン");
    const anonCreate = await storiesHandlers.storiesCreateStory(["Hi", "Body"], anonStore);
    expect(anonCreate.ok).toBe(false);

    // Bake errors must always be rethrown
    globalThis.fetch = (async () => {
      throw Object.assign(new Error("bake stop"), { code: "bake" });
    }) as unknown as typeof fetch;

    await expect(storiesHandlers.storiesLoadFeed([1, false], store)).rejects.toMatchObject({
      code: "bake",
    });
    await expect(storiesHandlers.storiesLoadArchive([1, ""], store)).rejects.toMatchObject({
      code: "bake",
    });
    await expect(storiesHandlers.storiesLoadDetail([1, "s_1", false], store)).rejects.toMatchObject(
      {
        code: "bake",
      },
    );
    await expect(storiesHandlers.storiesCreateStory(["T", "C"], store)).rejects.toMatchObject({
      code: "bake",
    });
    await expect(storiesHandlers.storiesMarkViewed(["s_1"], store)).rejects.toMatchObject({
      code: "bake",
    });
    await expect(storiesHandlers.storiesReactStory(["s_1", "❤️"], store)).rejects.toMatchObject({
      code: "bake",
    });
    await expect(storiesHandlers.storiesDeleteStory(["s_1"], store)).rejects.toMatchObject({
      code: "bake",
    });
  });
});
