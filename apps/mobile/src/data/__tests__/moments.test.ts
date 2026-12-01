import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  DeleteMomentRequestSchema,
  DeleteMomentResponseSchema,
  DeleteRealmojiRequestSchema,
  DeleteRealmojiResponseSchema,
  GetCalendarRequestSchema,
  GetCalendarResponseSchema,
  GetMomentRequestSchema,
  GetMomentResponseSchema,
  GetTodayResponseSchema,
  ListFriendMomentsRequestSchema,
  ListFriendMomentsResponseSchema,
  ListReactionsRequestSchema,
  ListReactionsResponseSchema,
  ListRealmojisResponseSchema,
  MomentAudience,
  PostMomentRequestSchema,
  PostMomentResponseSchema,
  ReactRequestSchema,
  ReactResponseSchema,
  RealmojiEmoji,
  RemoveReactionRequestSchema,
  RemoveReactionResponseSchema,
  SetRealmojiRequestSchema,
  SetRealmojiResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/moments/v1/moments_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import {
  clampMomentAudience,
  getMomentsRuntimeStatsForTests,
  momentsHandlers,
} from "../features/moments.ts";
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
  token = "tok_moments_test",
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
      refreshToken: "ref_moments",
      sessionId: "sess_moments",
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

describe("moments feature data handlers", () => {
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

  it("exports uniquely prefixed momentsHandlers and clamps non-friends visibility", () => {
    expect(Object.keys(momentsHandlers)).toEqual(
      expect.arrayContaining([
        "momentsLoadFeed",
        "momentsLoadToday",
        "momentsLoadMemories",
        "momentsLoadDetail",
        "momentsPostMoment",
        "momentsReact",
        "momentsRemoveReaction",
        "momentsSetRealmoji",
        "momentsDeleteMoment",
        "momentsUpdateSettings",
      ]),
    );
    for (const key of Object.keys(momentsHandlers)) {
      expect(key.startsWith("moments")).toBe(true);
    }

    expect(clampMomentAudience("public", true)).toEqual({
      proto: MomentAudience.FRIENDS,
      key: "friends",
      clamped: true,
    });
    expect(clampMomentAudience("discovery", true)).toEqual({
      proto: MomentAudience.FRIENDS,
      key: "friends",
      clamped: true,
    });
    expect(clampMomentAudience("close_friends", true)).toEqual({
      proto: MomentAudience.CLOSE_FRIENDS,
      key: "close_friends",
      clamped: false,
    });
  });

  it("handles unauthenticated / authGen <= 0 cleanly without network calls", async () => {
    const emptyStore = createMemoryStore();
    const skipped = await momentsHandlers.momentsLoadFeed([0, false, ""], emptyStore);
    assertJsonSafeFlatValue(skipped);
    expect(skipped.moments).toEqual([]);
    expect(skipped.error).toBe("");

    const unauth = await momentsHandlers.momentsLoadFeed([1, false, ""], emptyStore);
    assertJsonSafeFlatValue(unauth);
    expect(unauth.error).toContain("ログイン");

    const postUnauth = await momentsHandlers.momentsPostMoment(
      ["b1", "f1", "hi", "friends", false, 0, 0, 0, false, 1000],
      emptyStore,
    );
    assertJsonSafeFlatValue(postUnauth);
    expect(postUnauth.ok).toBe(false);
    expect(postUnauth.error).toContain("ログイン");
  });

  it("loads feed, today status, calendar/recap memories, detail, and enforces minor safety & mutations", async () => {
    const rpcCalls: Array<{ path: string; detail?: Record<string, unknown> }> = [];
    const deletedIds = new Set<string>();
    const realmojiLibrary = new Map<RealmojiEmoji, string>([
      [RealmojiEmoji.THUMBS_UP, "https://cdn.example/rm-thumbs.jpg"],
    ]);
    let postedMine = false;
    let aliceMyReaction: RealmojiEmoji | null = null;
    let aliceStampId = "";

    const tsPrompt = create(TimestampSchema, { seconds: 1_796_110_000n, nanos: 0 });
    const tsOnTime = create(TimestampSchema, { seconds: 1_796_110_120n, nanos: 0 });
    const tsPosted = create(TimestampSchema, { seconds: 1_796_110_180n, nanos: 0 });

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_moments_test");
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.moments.v1.MomentService/GetToday") {
          rpcCalls.push({ path: url.pathname });
          return protoResponse(
            toBinary(
              GetTodayResponseSchema,
              create(GetTodayResponseSchema, {
                day: {
                  date: "2026-12-01",
                  region: "utc+7..+11",
                  promptAt: tsPrompt,
                  onTimeUntil: tsOnTime,
                },
                posted: postedMine,
                unlocked: postedMine,
                mine:
                  postedMine && !deletedIds.has("m_mine")
                    ? {
                        id: "m_mine",
                        author: { id: "u_me", handle: "me", displayName: "Me" },
                        day: { date: "2026-12-01", region: "utc+7..+11", promptAt: tsPrompt },
                        postedAt: tsPosted,
                        lateSeconds: 0n,
                        retakes: 1,
                        back: {
                          assetId: "ast_back_me",
                          url: "https://cdn.example/me-back.jpg",
                          dominantColor: "#112233",
                        },
                        front: {
                          assetId: "ast_front_me",
                          url: "https://cdn.example/me-front.jpg",
                          dominantColor: "#445566",
                        },
                        caption: "渋谷カフェなう",
                        mine: true,
                        audience: MomentAudience.FRIENDS,
                      }
                    : undefined,
                settings: {
                  shareLocation: true,
                  audience: MomentAudience.CLOSE_FRIENDS,
                  prompts: true,
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentService/ListFriendMoments") {
          const decoded = fromBinary(ListFriendMomentsRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { cursor: decoded.page?.cursor ?? "" } });
          const locked = !postedMine;
          return protoResponse(
            toBinary(
              ListFriendMomentsResponseSchema,
              create(ListFriendMomentsResponseSchema, {
                unlocked: postedMine,
                page: { nextCursor: "cur_2", hasMore: true },
                moments: [
                  {
                    id: "m_alice",
                    author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    day: { date: "2026-12-01" },
                    postedAt: tsPosted,
                    lateSeconds: 180n,
                    retakes: locked ? 0 : 2,
                    locked,
                    back: {
                      assetId: locked ? "" : "ast_ab",
                      url: locked ? "" : "https://cdn.example/alice-back.jpg",
                      dominantColor: "#223344",
                    },
                    front: {
                      assetId: locked ? "" : "ast_af",
                      url: locked ? "" : "https://cdn.example/alice-front.jpg",
                      dominantColor: "#556677",
                    },
                    caption: locked ? "" : "帰り道!",
                    location: locked ? undefined : { lat: 35.6595, lng: 139.7004 },
                    reactionCount: locked ? 0 : aliceMyReaction || aliceStampId ? 2 : 1,
                    reactions: locked
                      ? []
                      : [
                          {
                            id: "r_bob",
                            user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                            reaction: {
                              case: "realmoji",
                              value: {
                                emoji: RealmojiEmoji.HEART_EYES,
                                image: { url: "https://cdn.example/bob-heart.jpg" },
                              },
                            },
                            createdAt: tsPosted,
                          },
                        ],
                    myReaction: aliceMyReaction
                      ? {
                          id: "r_me",
                          user: { id: "u_me", handle: "me", displayName: "Me" },
                          reaction: {
                            case: "realmoji",
                            value: { emoji: aliceMyReaction },
                          },
                          createdAt: tsPosted,
                        }
                      : undefined,
                  },
                  {
                    id: "m_bot",
                    author: {
                      id: "u_bot",
                      handle: "promobot",
                      displayName: "Promo Bot",
                      bot: true,
                    },
                    day: { date: "2026-12-01" },
                    postedAt: tsPosted,
                    locked,
                    back: { url: locked ? "" : "https://cdn.example/bot.jpg" },
                    front: { url: locked ? "" : "https://cdn.example/bot-f.jpg" },
                    caption: locked ? "" : "Bot announcement",
                  },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentService/GetCalendar") {
          const decoded = fromBinary(GetCalendarRequestSchema, buf);
          rpcCalls.push({
            path: url.pathname,
            detail: { year: decoded.year, month: decoded.month },
          });
          if (decoded.year === 2026 && decoded.month === 12) {
            const decDays = [
              {
                date: "2026-11-30",
                momentId: "m_nov30",
                back: { url: "https://cdn.example/nov30.jpg", dominantColor: "#123456" },
                lateSeconds: 0n,
              },
            ];
            if (postedMine && !deletedIds.has("m_mine")) {
              decDays.push({
                date: "2026-12-01",
                momentId: "m_mine",
                back: { url: "https://cdn.example/dec01.jpg", dominantColor: "#654321" },
                lateSeconds: 120n,
              });
            }
            return protoResponse(
              toBinary(
                GetCalendarResponseSchema,
                create(GetCalendarResponseSchema, {
                  postedCount: decDays.length,
                  onTimeCount: 1,
                  days: decDays,
                }),
              ),
            );
          }
          if (decoded.year === 2026 && decoded.month === 11) {
            return protoResponse(
              toBinary(
                GetCalendarResponseSchema,
                create(GetCalendarResponseSchema, {
                  postedCount: 5,
                  onTimeCount: 4,
                  days: [
                    {
                      date: "2026-11-29",
                      momentId: "m_nov29",
                      back: { url: "https://cdn.example/nov29.jpg" },
                      lateSeconds: 0n,
                    },
                  ],
                }),
              ),
            );
          }
          return protoResponse(
            toBinary(
              GetCalendarResponseSchema,
              create(GetCalendarResponseSchema, {
                postedCount: 0,
                onTimeCount: 0,
                days: [],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentService/GetMoment") {
          const decoded = fromBinary(GetMomentRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { momentId: decoded.momentId } });
          if (deletedIds.has(decoded.momentId)) {
            return connectErrorResponse(404, "not_found", "Moment deleted", "MOMENT_NOT_FOUND");
          }
          if (decoded.momentId === "m_mine") {
            return protoResponse(
              toBinary(
                GetMomentResponseSchema,
                create(GetMomentResponseSchema, {
                  moment: {
                    id: "m_mine",
                    author: { id: "u_me", handle: "me", displayName: "Me" },
                    day: { date: "2026-12-01", region: "utc+7..+11" },
                    postedAt: tsPosted,
                    lateSeconds: 0n,
                    retakes: 1,
                    back: { assetId: "ast_b1", url: "https://cdn.example/me-back.jpg" },
                    front: { assetId: "ast_f1", url: "https://cdn.example/me-front.jpg" },
                    caption: "自分の投稿",
                    mine: true,
                    audience: MomentAudience.FRIENDS,
                    reactionCount: 1,
                  },
                }),
              ),
            );
          }
          if (decoded.momentId === "m_alice") {
            const locked = !postedMine;
            return protoResponse(
              toBinary(
                GetMomentResponseSchema,
                create(GetMomentResponseSchema, {
                  moment: {
                    id: "m_alice",
                    author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    day: { date: "2026-12-01" },
                    postedAt: tsPosted,
                    lateSeconds: 3660n,
                    retakes: 2,
                    locked,
                    back: { url: locked ? "" : "https://cdn.example/alice-back.jpg" },
                    front: { url: locked ? "" : "https://cdn.example/alice-front.jpg" },
                    caption: locked ? "" : "夜景きれい",
                    location: locked ? undefined : { lat: 35.6595, lng: 139.7004 },
                    reactionCount: locked ? 0 : aliceMyReaction || aliceStampId ? 2 : 1,
                    myReaction: aliceMyReaction
                      ? {
                          id: "r_me",
                          user: { id: "u_me", handle: "me", displayName: "Me" },
                          reaction: {
                            case: "realmoji",
                            value: { emoji: aliceMyReaction },
                          },
                          createdAt: tsPosted,
                        }
                      : aliceStampId
                        ? {
                            id: "r_me_stamp",
                            user: { id: "u_me", handle: "me", displayName: "Me" },
                            reaction: {
                              case: "stamp",
                              value: {
                                id: aliceStampId,
                                name: "いいぞスタンプ",
                                imageUrl: "https://cdn.example/stamp.webp",
                              },
                            },
                            createdAt: tsPosted,
                          }
                        : undefined,
                  },
                }),
              ),
            );
          }
          if (decoded.momentId === "m_bot") {
            return protoResponse(
              toBinary(
                GetMomentResponseSchema,
                create(GetMomentResponseSchema, {
                  moment: {
                    id: "m_bot",
                    author: { id: "u_bot", handle: "promobot", displayName: "Promo", bot: true },
                    caption: "Bot",
                  },
                }),
              ),
            );
          }
          return connectErrorResponse(404, "not_found", "Not found", "MOMENT_NOT_FOUND");
        }

        if (url.pathname === "/tokuly.moments.v1.MomentService/PostMoment") {
          const decoded = fromBinary(PostMomentRequestSchema, buf);
          rpcCalls.push({
            path: url.pathname,
            detail: {
              backAssetId: decoded.backAssetId,
              frontAssetId: decoded.frontAssetId,
              caption: decoded.caption,
              audience: decoded.audience,
              retakes: decoded.retakes,
              hasLocation: Boolean(decoded.location),
              lat: decoded.location?.lat ?? 0,
              lng: decoded.location?.lng ?? 0,
            },
          });
          postedMine = true;
          return protoResponse(
            toBinary(
              PostMomentResponseSchema,
              create(PostMomentResponseSchema, {
                moment: {
                  id: "m_mine",
                  author: { id: "u_me", handle: "me", displayName: "Me" },
                  day: { date: "2026-12-01" },
                  postedAt: tsPosted,
                  lateSeconds: 0n,
                  retakes: decoded.retakes,
                  back: { assetId: decoded.backAssetId, url: "https://cdn.example/me-back.jpg" },
                  front: { assetId: decoded.frontAssetId, url: "https://cdn.example/me-front.jpg" },
                  caption: decoded.caption,
                  location: decoded.location,
                  mine: true,
                  audience: decoded.audience,
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentService/DeleteMoment") {
          const decoded = fromBinary(DeleteMomentRequestSchema, buf);
          deletedIds.add(decoded.momentId);
          rpcCalls.push({ path: url.pathname, detail: { momentId: decoded.momentId } });
          return protoResponse(
            toBinary(DeleteMomentResponseSchema, create(DeleteMomentResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentReactionService/ListRealmojis") {
          rpcCalls.push({ path: url.pathname });
          const items = Array.from(realmojiLibrary.entries()).map(([emoji, imgUrl]) => ({
            emoji,
            image: { url: imgUrl, assetId: `ast_rm_${emoji}` },
          }));
          return protoResponse(
            toBinary(
              ListRealmojisResponseSchema,
              create(ListRealmojisResponseSchema, { realmojis: items }),
            ),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentReactionService/SetRealmoji") {
          const decoded = fromBinary(SetRealmojiRequestSchema, buf);
          const urlImg = `https://cdn.example/rm-${decoded.assetId}.jpg`;
          realmojiLibrary.set(decoded.emoji, urlImg);
          rpcCalls.push({
            path: url.pathname,
            detail: { emoji: decoded.emoji, assetId: decoded.assetId },
          });
          return protoResponse(
            toBinary(
              SetRealmojiResponseSchema,
              create(SetRealmojiResponseSchema, {
                realmoji: {
                  emoji: decoded.emoji,
                  image: { assetId: decoded.assetId, url: urlImg },
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentReactionService/DeleteRealmoji") {
          const decoded = fromBinary(DeleteRealmojiRequestSchema, buf);
          realmojiLibrary.delete(decoded.emoji);
          rpcCalls.push({ path: url.pathname, detail: { emoji: decoded.emoji } });
          return protoResponse(
            toBinary(DeleteRealmojiResponseSchema, create(DeleteRealmojiResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentReactionService/ListReactions") {
          const decoded = fromBinary(ListReactionsRequestSchema, buf);
          rpcCalls.push({ path: url.pathname, detail: { momentId: decoded.momentId } });
          const list = [
            {
              id: "r_bob",
              user: { id: "u_bob", handle: "bob", displayName: "Bob" },
              reaction: {
                case: "realmoji" as const,
                value: {
                  emoji: RealmojiEmoji.HEART_EYES,
                  image: { url: "https://cdn.example/bob-heart.jpg" },
                },
              },
              createdAt: tsPosted,
            },
          ];
          if (aliceMyReaction) {
            list.unshift({
              id: "r_me",
              user: { id: "u_me", handle: "me", displayName: "Me" },
              reaction: {
                case: "realmoji" as const,
                value: {
                  emoji: aliceMyReaction,
                  image: { url: realmojiLibrary.get(aliceMyReaction) ?? "" },
                },
              },
              createdAt: tsPosted,
            });
          }
          return protoResponse(
            toBinary(
              ListReactionsResponseSchema,
              create(ListReactionsResponseSchema, {
                reactions: list,
                page: { nextCursor: "", hasMore: false },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.moments.v1.MomentReactionService/React") {
          const decoded = fromBinary(ReactRequestSchema, buf);
          rpcCalls.push({
            path: url.pathname,
            detail: {
              momentId: decoded.momentId,
              case: decoded.reaction.case,
              value: decoded.reaction.value,
              assetId: decoded.assetId,
            },
          });
          if (decoded.reaction.case === "realmoji") {
            const em = decoded.reaction.value;
            if (em !== RealmojiEmoji.INSTANT && !realmojiLibrary.has(em)) {
              return connectErrorResponse(400, "failed_precondition", "No realmoji", "NO_REALMOJI");
            }
            aliceMyReaction = em;
            aliceStampId = "";
            return protoResponse(
              toBinary(
                ReactResponseSchema,
                create(ReactResponseSchema, {
                  reaction: {
                    id: "r_me",
                    user: { id: "u_me", handle: "me", displayName: "Me" },
                    reaction: {
                      case: "realmoji",
                      value: {
                        emoji: em,
                        image: {
                          url: realmojiLibrary.get(em) ?? "https://cdn.example/instant.jpg",
                        },
                      },
                    },
                    createdAt: tsPosted,
                  },
                }),
              ),
            );
          }
          if (decoded.reaction.case === "stampId") {
            aliceMyReaction = null;
            aliceStampId = decoded.reaction.value;
            return protoResponse(
              toBinary(
                ReactResponseSchema,
                create(ReactResponseSchema, {
                  reaction: {
                    id: "r_me_stamp",
                    user: { id: "u_me", handle: "me", displayName: "Me" },
                    reaction: {
                      case: "stamp",
                      value: {
                        id: decoded.reaction.value,
                        name: "いいぞスタンプ",
                        imageUrl: "https://cdn.example/stamp.webp",
                      },
                    },
                    createdAt: tsPosted,
                  },
                }),
              ),
            );
          }
          return connectErrorResponse(400, "invalid_argument", "Bad reaction", "INVALID_REACTION");
        }

        if (url.pathname === "/tokuly.moments.v1.MomentReactionService/RemoveReaction") {
          const decoded = fromBinary(RemoveReactionRequestSchema, buf);
          aliceMyReaction = null;
          aliceStampId = "";
          rpcCalls.push({ path: url.pathname, detail: { momentId: decoded.momentId } });
          return protoResponse(
            toBinary(RemoveReactionResponseSchema, create(RemoveReactionResponseSchema, {})),
          );
        }

        return connectErrorResponse(404, "not_found", "Unknown endpoint");
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = createAuthedStore(origin);

    // 1. Initial locked feed before posting today
    const initialFeed = await momentsHandlers.momentsLoadFeed([1, false, ""], store);
    assertJsonSafeFlatValue(initialFeed);
    expect(initialFeed.error).toBe("");
    expect(initialFeed.hasPrompt).toBe(true);
    expect(initialFeed.todayDate).toBe("2026-12-01");
    expect(initialFeed.postedToday).toBe(false);
    expect(initialFeed.unlocked).toBe(false);
    expect(initialFeed.hasMine).toBe(false);
    expect(initialFeed.realmojiCount).toBe(1);
    expect(initialFeed.streakDays).toBe(1); // 2026-11-30 posted yesterday
    expect(initialFeed.moments).toHaveLength(2);
    expect(initialFeed.moments[0]).toMatchObject({
      id: "m_alice",
      locked: true,
      backUrl: "",
      frontUrl: "",
      backColor: "#223344",
      caption: "",
    });

    // 2. LoadToday enforces minor defaultShareLocation = false
    const minorToday = await momentsHandlers.momentsLoadToday([1, true], store);
    assertJsonSafeFlatValue(minorToday);
    expect(minorToday.defaultShareLocation).toBe(false);
    expect(minorToday.defaultAudience).toBe("close_friends");

    // 3. PostMoment validations
    const sameAsset = await momentsHandlers.momentsPostMoment(
      ["ast_same", "ast_same", "test", "friends", false, 0, 0, 0, true, 1000],
      store,
    );
    expect(sameAsset.ok).toBe(false);
    expect(sameAsset.error).toContain("同じメディア");

    const longCaption = await momentsHandlers.momentsPostMoment(
      ["ast_b1", "ast_f1", "あ".repeat(101), "friends", false, 0, 0, 0, true, 1000],
      store,
    );
    expect(longCaption.ok).toBe(false);
    expect(longCaption.error).toContain("100文字以内");

    // 4. PostMoment as minor with "public" -> clamped to MomentAudience.FRIENDS & multiline cleaned
    const posted = await momentsHandlers.momentsPostMoment(
      [
        "ast_b1",
        "ast_f1",
        "いま\n渋谷！",
        "public",
        true,
        35.6595,
        139.7004,
        2,
        true,
        1_796_110_180_000,
      ],
      store,
    );
    assertJsonSafeFlatValue(posted);
    expect(posted.ok).toBe(true);
    expect(posted.momentId).toBe("m_mine");
    expect(posted.audience).toBe("friends");
    expect(posted.audienceClamped).toBe(true);
    const postCall = rpcCalls.find((c) => c.path === "/tokuly.moments.v1.MomentService/PostMoment");
    expect(postCall?.detail).toMatchObject({
      backAssetId: "ast_b1",
      frontAssetId: "ast_f1",
      caption: "いま 渋谷！",
      audience: MomentAudience.FRIENDS,
      retakes: 2,
      hasLocation: true,
    });

    // 5. Unlocked feed in minor safe mode: bots excluded, Alice unlocked, Alice coords redacted
    const unlockedMinorFeed = await momentsHandlers.momentsLoadFeed([1, true, ""], store);
    assertJsonSafeFlatValue(unlockedMinorFeed);
    expect(unlockedMinorFeed.postedToday).toBe(true);
    expect(unlockedMinorFeed.unlocked).toBe(true);
    expect(unlockedMinorFeed.hasMine).toBe(true);
    expect(unlockedMinorFeed.streakDays).toBe(2);
    expect(unlockedMinorFeed.moments.some((m) => m.id === "m_bot")).toBe(false);
    expect(unlockedMinorFeed.moments[0]).toMatchObject({
      id: "m_alice",
      locked: false,
      backUrl: "https://cdn.example/alice-back.jpg",
      caption: "帰り道!",
      hasLocation: true,
      lat: 0,
      lng: 0,
      locationRedacted: true,
    });

    // 6. Memories calendar & annual recap stats
    const memories = await momentsHandlers.momentsLoadMemories([1, 0, 0, false], store);
    assertJsonSafeFlatValue(memories);
    expect(memories.error).toBe("");
    expect(memories.year).toBe(2026);
    expect(memories.month).toBe(12);
    expect(memories.monthPostedCount).toBe(2);
    expect(memories.monthOnTimeCount).toBe(1);
    expect(memories.monthOnTimePercent).toBe(50);
    expect(memories.yearPostedCount).toBe(7); // Nov (5) + Dec (2)
    expect(memories.yearOnTimeCount).toBe(5); // Nov (4) + Dec (1)
    expect(memories.yearActiveMonths).toBe(2);
    expect(memories.days).toHaveLength(2);
    expect(memories.days[0]).toMatchObject({
      date: "2026-11-30",
      momentId: "m_nov30",
      onTime: true,
    });
    expect(memories.days[1]).toMatchObject({
      date: "2026-12-01",
      momentId: "m_mine",
      onTime: false,
    });

    // 7. Detail load (minor mode blocks m_bot, redacts m_alice coords, marks canReact=true)
    const botDetail = await momentsHandlers.momentsLoadDetail([1, "m_bot", true], store);
    expect(botDetail.found).toBe(false);
    expect(botDetail.error).toContain("未成年保護モード");

    const aliceDetail = await momentsHandlers.momentsLoadDetail([1, "m_alice", true], store);
    assertJsonSafeFlatValue(aliceDetail);
    expect(aliceDetail.found).toBe(true);
    expect(aliceDetail.canReact).toBe(true);
    expect(aliceDetail.canDelete).toBe(false);
    expect(aliceDetail.moment.locationRedacted).toBe(true);
    expect(aliceDetail.moment.lateLabel).toBe("1時間遅れ");
    expect(aliceDetail.reactions).toHaveLength(1);
    expect(aliceDetail.realmojis).toHaveLength(6);
    expect(aliceDetail.realmojis[0]).toMatchObject({ emojiKey: "thumbs_up", configured: true });

    // 8. Reactions: saved realmoji, missing realmoji error, instant selfie, stamp, remove
    const reactThumbs = await momentsHandlers.momentsReact(
      ["m_alice", "realmoji", "thumbs_up", ""],
      store,
    );
    assertJsonSafeFlatValue(reactThumbs);
    expect(reactThumbs).toMatchObject({
      ok: true,
      myReactionKey: "thumbs_up",
      myReactionGlyph: "👍",
    });

    const missingSmile = await momentsHandlers.momentsReact(
      ["m_alice", "realmoji", "smile", ""],
      store,
    );
    expect(missingSmile.ok).toBe(false);
    expect(missingSmile.error).toContain("RealMoji");

    const registerAndReactSmile = await momentsHandlers.momentsReact(
      ["m_alice", "realmoji", "smile", "ast_selfie_smile"],
      store,
    );
    expect(registerAndReactSmile.ok).toBe(true);
    expect(registerAndReactSmile.myReactionKey).toBe("smile");

    const instantNeedAsset = await momentsHandlers.momentsReact(
      ["m_alice", "realmoji", "instant", ""],
      store,
    );
    expect(instantNeedAsset.ok).toBe(false);

    const instantOk = await momentsHandlers.momentsReact(
      ["m_alice", "realmoji", "instant", "ast_instant_1"],
      store,
    );
    expect(instantOk.ok).toBe(true);
    expect(instantOk.myReactionKey).toBe("instant");

    const stampOk = await momentsHandlers.momentsReact(
      ["m_alice", "stamp", "st_happy_1", ""],
      store,
    );
    expect(stampOk.ok).toBe(true);
    expect(stampOk.myReactionKey).toBe("stamp:st_happy_1");

    const removed = await momentsHandlers.momentsRemoveReaction(["m_alice"], store);
    assertJsonSafeFlatValue(removed);
    expect(removed).toMatchObject({ ok: true, myReactionKey: "" });

    // 9. SetRealmoji & DeleteRealmoji
    const delRm = await momentsHandlers.momentsSetRealmoji(["smile", ""], store);
    expect(delRm.ok).toBe(true);

    // 10. Pagination cursor check & UpdateSettings minor clamp
    const pagedFeed = await momentsHandlers.momentsLoadFeed([1, false, "cur_next"], store);
    expect(pagedFeed.nextCursor).toBe("cur_2");
    expect(pagedFeed.hasMore).toBe(true);
    expect(
      rpcCalls.some(
        (c) =>
          c.path === "/tokuly.moments.v1.MomentService/ListFriendMoments" &&
          c.detail?.cursor === "cur_next",
      ),
    ).toBe(true);

    const updErr = await momentsHandlers.momentsUpdateSettings([true, "public", true, true], store);
    // Mock returns 404 for UpdateMomentSettings, verify graceful error & audienceClamped flag
    expect(updErr.ok).toBe(false);
    expect(updErr.audience).toBe("friends");
    expect(updErr.audienceClamped).toBe(true);

    // 11. Delete own moment & runForget()
    const delOwn = await momentsHandlers.momentsDeleteMoment(["m_mine"], store);
    assertJsonSafeFlatValue(delOwn);
    expect(delOwn.ok).toBe(true);
    expect(getMomentsRuntimeStatsForTests().deletedCount).toBe(1);

    const deletedDetail = await momentsHandlers.momentsLoadDetail([1, "m_mine", false], store);
    expect(deletedDetail.found).toBe(false);

    runForget();
    expect(getMomentsRuntimeStatsForTests()).toEqual({
      cachedMoments: 0,
      deletedCount: 0,
      cachedRealmojiProfiles: 0,
    });
  });

  it("rethrows build-time bake errors cleanly", async () => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch() {
        return protoResponse(new Uint8Array());
      },
    });
    const store = createAuthedStore(`http://127.0.0.1:${server.port}`);
    globalThis.fetch = (() => {
      throw Object.assign(new Error("bake fault"), { code: "bake" });
    }) as unknown as typeof fetch;

    await expect(momentsHandlers.momentsLoadFeed([1, false, ""], store)).rejects.toMatchObject({
      code: "bake",
    });
    await expect(momentsHandlers.momentsLoadDetail([1, "m_1", false], store)).rejects.toMatchObject(
      {
        code: "bake",
      },
    );
    await expect(
      momentsHandlers.momentsPostMoment(
        ["b1", "f1", "cap", "friends", false, 0, 0, 0, false, 1000],
        store,
      ),
    ).rejects.toMatchObject({
      code: "bake",
    });
  });
});
