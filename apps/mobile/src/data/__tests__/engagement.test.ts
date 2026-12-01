import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import type { Store } from "../../../app.contract.d.ts";
import { SubjectType } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  AddBookmarkRequestSchema,
  AddBookmarkResponseSchema,
  ApproveCommentRequestSchema,
  ApproveCommentResponseSchema,
  BlockCommenterRequestSchema,
  BlockCommenterResponseSchema,
  CommentSort,
  CommentStatus,
  CreateCommentRequestSchema,
  CreateCommentResponseSchema,
  CreateReportRequestSchema,
  CreateReportResponseSchema,
  DeleteCommentRequestSchema,
  DeleteCommentResponseSchema,
  GetEngagementRequestSchema,
  GetEngagementResponseSchema,
  HideCommentRequestSchema,
  HideCommentResponseSchema,
  HoldReason,
  ListCommentsRequestSchema,
  ListCommentsResponseSchema,
  ListRepliesRequestSchema,
  ListRepliesResponseSchema,
  PinCommentRequestSchema,
  PinCommentResponseSchema,
  ReactionKind,
  RecordShareRequestSchema,
  RecordShareResponseSchema,
  RemoveBookmarkRequestSchema,
  RemoveBookmarkResponseSchema,
  RemoveReactionRequestSchema,
  RemoveReactionResponseSchema,
  ReportCategory,
  ReportStatus,
  SetCommentHeartRequestSchema,
  SetCommentHeartResponseSchema,
  SetReactionRequestSchema,
  SetReactionResponseSchema,
  ShareTarget,
  UnpinCommentRequestSchema,
  UnpinCommentResponseSchema,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import { isBakeError } from "../errors.ts";
import {
  engagementHandlers,
  getEngagementRuntimeSnapshotForTests,
} from "../features/engagement.ts";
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
  token = "tok_eng_test",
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
      refreshToken: "ref_eng_test",
      sessionId: "sess_eng_1",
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

describe("engagement data handlers", () => {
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

  it("exports the expected uniquely prefixed engagementHandlers", () => {
    expect(Object.keys(engagementHandlers).sort()).toEqual([
      "engagementDeleteComment",
      "engagementLoadComments",
      "engagementLoadReplies",
      "engagementLoadSummary",
      "engagementModerateComment",
      "engagementPostComment",
      "engagementRecordShare",
      "engagementSubmitReport",
      "engagementToggleBookmark",
      "engagementToggleReaction",
    ]);
  });

  it("loads engagement summary, comments, replies, and handles reactions, bookmarks, shares, moderation, delete, and reports", async () => {
    const calls: Array<{ path: string; detail: Record<string, unknown> }> = [];
    let currentBookmarked = false;
    let currentBookmarkCount = 4n;
    let currentLikeCount = 12n;
    let currentViewerLiked = false;
    let currentViewerDisliked = false;
    let currentEmojiCount = 3n;
    let viewerHasCelebration = true;

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_eng_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());
        const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });

        if (url.pathname === "/tokuly.engagement.v1.EngagementService/GetEngagement") {
          const decoded = fromBinary(GetEngagementRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: { type: decoded.subject?.type, id: decoded.subject?.id },
          });
          const viewerReactions = [
            ...(currentViewerLiked ? [{ kind: ReactionKind.LIKE, emoji: "" }] : []),
            ...(currentViewerDisliked ? [{ kind: ReactionKind.DISLIKE, emoji: "" }] : []),
            ...(viewerHasCelebration ? [{ kind: ReactionKind.EMOJI, emoji: "🎉" }] : []),
          ];
          return protoResponse(
            toBinary(
              GetEngagementResponseSchema,
              create(GetEngagementResponseSchema, {
                engagement: {
                  subject: {
                    type: decoded.subject?.type ?? SubjectType.VIDEO,
                    id: decoded.subject?.id ?? "vid_1",
                  },
                  requestedId: decoded.subject?.id ?? "vid_1",
                  commentCount: 25n,
                  bookmarkCount: currentBookmarkCount,
                  shareCount: 7n,
                  bookmarked: currentBookmarked,
                  interactionsEnabled: true,
                  reactions: {
                    likeCount: currentLikeCount,
                    dislikeCount: 1n,
                    emojiTotal: currentEmojiCount + 2n,
                    distinctEmoji: 2,
                    viewerReaction: viewerReactions[0],
                    viewerReactions,
                    emojiCounts: [
                      { emoji: "🎉", count: currentEmojiCount },
                      {
                        emoji: ":neko:",
                        count: 2n,
                        custom: {
                          name: "neko",
                          image: { url: "https://cdn.example/neko.webp" },
                          staticUrl: "https://cdn.example/neko.png",
                          animated: true,
                          sensitive: false,
                          available: true,
                        },
                      },
                    ],
                    rules: {
                      emoji: true,
                      multiple: true,
                      maxPerPerson: 5,
                      maxDistinctEmoji: 20,
                      customEmoji: true,
                      sensitiveEmoji: false,
                    },
                  },
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/ListComments") {
          const decoded = fromBinary(ListCommentsRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: {
              type: decoded.subject?.type,
              id: decoded.subject?.id,
              sort: decoded.sort,
              cursor: decoded.page?.cursor ?? "",
            },
          });
          return protoResponse(
            toBinary(
              ListCommentsResponseSchema,
              create(ListCommentsResponseSchema, {
                totalCount: 25n,
                commentsEnabled: true,
                viewerCanModerate: true,
                page: { nextCursor: "cur_page_2", hasMore: true },
                comments: [
                  {
                    id: "c_1",
                    parentId: "",
                    author: {
                      user: {
                        id: "u_alice",
                        handle: "alice",
                        displayName: "Alice",
                        verified: true,
                        bot: false,
                        deleted: false,
                      },
                    },
                    text: "最高だね！",
                    timestampSeconds: 125,
                    status: CommentStatus.PUBLISHED,
                    likeCount: 8n,
                    dislikeCount: 0n,
                    replyCount: 2,
                    pinned: true,
                    hearted: true,
                    edited: true,
                    createdAt: ts,
                    viewer: {
                      reaction: { kind: ReactionKind.LIKE, emoji: "" },
                      isAuthor: false,
                      canEdit: false,
                      canDelete: true,
                      canModerate: true,
                    },
                  },
                  {
                    id: "c_2",
                    parentId: "",
                    author: {
                      channel: {
                        id: "ch_1",
                        handle: "nekotv",
                        name: "Neko Channel",
                        verified: true,
                        subscriberCount: 100n,
                      },
                    },
                    text: "リンク付きコメント https://example.com",
                    status: CommentStatus.HELD,
                    holdReason: HoldReason.LINK,
                    likeCount: 0n,
                    dislikeCount: 0n,
                    replyCount: 0,
                    pinned: false,
                    hearted: false,
                    edited: false,
                    createdAt: ts,
                    viewer: {
                      isAuthor: true,
                      canEdit: true,
                      canDelete: true,
                      canModerate: true,
                    },
                  },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/ListReplies") {
          const decoded = fromBinary(ListRepliesRequestSchema, raw);
          calls.push({ path: url.pathname, detail: { commentId: decoded.commentId } });
          return protoResponse(
            toBinary(
              ListRepliesResponseSchema,
              create(ListRepliesResponseSchema, {
                page: { nextCursor: "", hasMore: false },
                replies: [
                  {
                    id: "r_1",
                    parentId: decoded.commentId,
                    author: {
                      user: {
                        id: "u_deleted",
                        handle: "",
                        displayName: "",
                        deleted: true,
                      },
                    },
                    replyTo: {
                      user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    },
                    text: "たしかに！",
                    status: CommentStatus.PUBLISHED,
                    likeCount: 1n,
                    dislikeCount: 0n,
                    replyCount: 0,
                    createdAt: ts,
                    viewer: { isAuthor: false, canEdit: false, canDelete: false },
                  },
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/CreateComment") {
          const decoded = fromBinary(CreateCommentRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: {
              type: decoded.subject?.type,
              id: decoded.subject?.id,
              parentId: decoded.parentId,
              text: decoded.text,
            },
          });
          return protoResponse(
            toBinary(
              CreateCommentResponseSchema,
              create(CreateCommentResponseSchema, {
                comment: {
                  id: decoded.parentId ? "r_new" : "c_new",
                  parentId: decoded.parentId,
                  text: decoded.text,
                  status: decoded.text.includes("保留")
                    ? CommentStatus.HELD
                    : CommentStatus.PUBLISHED,
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/DeleteComment") {
          const decoded = fromBinary(DeleteCommentRequestSchema, raw);
          calls.push({ path: url.pathname, detail: { commentId: decoded.commentId } });
          return protoResponse(
            toBinary(
              DeleteCommentResponseSchema,
              create(DeleteCommentResponseSchema, { removedCount: 3 }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/PinComment") {
          const decoded = fromBinary(PinCommentRequestSchema, raw);
          calls.push({ path: url.pathname, detail: { commentId: decoded.commentId } });
          return protoResponse(
            toBinary(
              PinCommentResponseSchema,
              create(PinCommentResponseSchema, {
                comment: { id: decoded.commentId, pinned: true, status: CommentStatus.PUBLISHED },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/UnpinComment") {
          const decoded = fromBinary(UnpinCommentRequestSchema, raw);
          calls.push({ path: url.pathname, detail: { commentId: decoded.commentId } });
          return protoResponse(
            toBinary(
              UnpinCommentResponseSchema,
              create(UnpinCommentResponseSchema, {
                comment: { id: decoded.commentId, pinned: false, status: CommentStatus.PUBLISHED },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentService/SetCommentHeart") {
          const decoded = fromBinary(SetCommentHeartRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: { commentId: decoded.commentId, hearted: decoded.hearted },
          });
          return protoResponse(
            toBinary(
              SetCommentHeartResponseSchema,
              create(SetCommentHeartResponseSchema, {
                comment: {
                  id: decoded.commentId,
                  hearted: decoded.hearted,
                  status: CommentStatus.PUBLISHED,
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentModerationService/ApproveComment") {
          const decoded = fromBinary(ApproveCommentRequestSchema, raw);
          calls.push({ path: url.pathname, detail: { commentId: decoded.commentId } });
          return protoResponse(
            toBinary(
              ApproveCommentResponseSchema,
              create(ApproveCommentResponseSchema, {
                comment: { id: decoded.commentId, status: CommentStatus.PUBLISHED },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentModerationService/HideComment") {
          const decoded = fromBinary(HideCommentRequestSchema, raw);
          calls.push({ path: url.pathname, detail: { commentId: decoded.commentId } });
          return protoResponse(
            toBinary(
              HideCommentResponseSchema,
              create(HideCommentResponseSchema, {
                comment: { id: decoded.commentId, status: CommentStatus.HIDDEN },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.CommentModerationService/BlockCommenter") {
          const decoded = fromBinary(BlockCommenterRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: { targetCase: decoded.target.case, targetValue: decoded.target.value },
          });
          return protoResponse(
            toBinary(BlockCommenterResponseSchema, create(BlockCommenterResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.ReactionService/SetReaction") {
          const decoded = fromBinary(SetReactionRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: {
              type: decoded.subject?.type,
              id: decoded.subject?.id,
              kind: decoded.reaction?.kind,
              emoji: decoded.reaction?.emoji,
            },
          });
          if (decoded.reaction?.kind === ReactionKind.LIKE) {
            currentViewerLiked = true;
            currentViewerDisliked = false;
            currentLikeCount += 1n;
          } else if (decoded.reaction?.kind === ReactionKind.DISLIKE) {
            currentViewerDisliked = true;
            currentViewerLiked = false;
          } else if (decoded.reaction?.kind === ReactionKind.EMOJI) {
            viewerHasCelebration = true;
            currentEmojiCount += 1n;
          }
          const viewerReactions = [
            ...(currentViewerLiked ? [{ kind: ReactionKind.LIKE, emoji: "" }] : []),
            ...(currentViewerDisliked ? [{ kind: ReactionKind.DISLIKE, emoji: "" }] : []),
            ...(viewerHasCelebration ? [{ kind: ReactionKind.EMOJI, emoji: "🎉" }] : []),
          ];
          return protoResponse(
            toBinary(
              SetReactionResponseSchema,
              create(SetReactionResponseSchema, {
                reactions: {
                  likeCount: currentLikeCount,
                  dislikeCount: currentViewerDisliked ? 2n : 1n,
                  emojiTotal: currentEmojiCount + 2n,
                  distinctEmoji: 2,
                  viewerReaction: viewerReactions[0],
                  viewerReactions,
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.ReactionService/RemoveReaction") {
          const decoded = fromBinary(RemoveReactionRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: {
              type: decoded.subject?.type,
              id: decoded.subject?.id,
              kind: decoded.reaction?.kind,
              emoji: decoded.reaction?.emoji,
            },
          });
          if (decoded.reaction?.kind === ReactionKind.LIKE) {
            currentViewerLiked = false;
            currentLikeCount = currentLikeCount > 0n ? currentLikeCount - 1n : 0n;
          } else if (decoded.reaction?.kind === ReactionKind.EMOJI) {
            viewerHasCelebration = false;
            currentEmojiCount = currentEmojiCount > 0n ? currentEmojiCount - 1n : 0n;
          }
          return protoResponse(
            toBinary(
              RemoveReactionResponseSchema,
              create(RemoveReactionResponseSchema, {
                reactions: {
                  likeCount: currentLikeCount,
                  dislikeCount: 1n,
                  emojiTotal: currentEmojiCount + 2n,
                  distinctEmoji: 2,
                  viewerReactions: viewerHasCelebration
                    ? [{ kind: ReactionKind.EMOJI, emoji: "🎉" }]
                    : [],
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.BookmarkService/AddBookmark") {
          const decoded = fromBinary(AddBookmarkRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: { type: decoded.subject?.type, id: decoded.subject?.id },
          });
          currentBookmarked = true;
          currentBookmarkCount += 1n;
          return protoResponse(
            toBinary(
              AddBookmarkResponseSchema,
              create(AddBookmarkResponseSchema, { bookmarkCount: currentBookmarkCount }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.BookmarkService/RemoveBookmark") {
          const decoded = fromBinary(RemoveBookmarkRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: { type: decoded.subject?.type, id: decoded.subject?.id },
          });
          currentBookmarked = false;
          currentBookmarkCount -= 1n;
          return protoResponse(
            toBinary(
              RemoveBookmarkResponseSchema,
              create(RemoveBookmarkResponseSchema, {
                bookmarked: false,
                bookmarkCount: currentBookmarkCount,
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.ReportService/CreateReport") {
          const decoded = fromBinary(CreateReportRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: {
              type: decoded.subject?.type,
              id: decoded.subject?.id,
              category: decoded.category,
              text: decoded.text,
            },
          });
          return protoResponse(
            toBinary(
              CreateReportResponseSchema,
              create(CreateReportResponseSchema, {
                report: {
                  id: "rep_1",
                  category: decoded.category,
                  status: ReportStatus.SUBMITTED,
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.engagement.v1.EngagementService/RecordShare") {
          const decoded = fromBinary(RecordShareRequestSchema, raw);
          calls.push({
            path: url.pathname,
            detail: {
              type: decoded.subject?.type,
              id: decoded.subject?.id,
              target: decoded.target,
            },
          });
          return protoResponse(
            toBinary(
              RecordShareResponseSchema,
              create(RecordShareResponseSchema, {
                shareCount: 8n,
                url: "https://tokuly.example/watch/vid_1",
              }),
            ),
          );
        }

        return connectErrorResponse(404, "unimplemented", `Unexpected path ${url.pathname}`);
      },
    });

    const store = createAuthedStore(server.url.origin);

    const summary = await engagementHandlers.engagementLoadSummary(["video", "vid_1", 1], store);
    assertJsonSafeFlatValue(summary);
    expect(summary.found).toBe(true);
    expect(summary.subjectType).toBe(SubjectType.VIDEO);
    expect(summary.subjectKind).toBe("video");
    expect(summary.subjectKindLabel).toBe("動画");
    expect(summary.likeCount).toBe(12);
    expect(summary.dislikeCount).toBe(1);
    expect(summary.emojiTotal).toBe(5);
    expect(summary.commentCount).toBe(25);
    expect(summary.bookmarkCount).toBe(4);
    expect(summary.shareCount).toBe(7);
    expect(summary.bookmarked).toBe(false);
    expect(summary.allowMultiple).toBe(true);
    expect(summary.emojiCounts.length).toBe(2);
    expect(summary.emojiCounts[0]?.viewerReacted).toBe(true);
    expect(summary.emojiCounts[1]?.customName).toBe("neko");
    expect(summary.emojiCounts[1]?.viewerReacted).toBe(false);

    // Load comments without explicit kind using remembered kind for vid_1 + "kind:id" prefix
    const commentsRes = await engagementHandlers.engagementLoadComments(
      ["", "vid_1", "newest", "", 1],
      store,
    );
    assertJsonSafeFlatValue(commentsRes);
    expect(commentsRes.subjectKind).toBe("video");
    expect(commentsRes.comments.length).toBe(2);
    expect(commentsRes.comments[0]?.videoTimestampLabel).toBe("02:05");
    expect(commentsRes.comments[0]?.pinned).toBe(true);
    expect(commentsRes.comments[0]?.hearted).toBe(true);
    expect(commentsRes.comments[0]?.viewerLiked).toBe(true);
    expect(commentsRes.comments[1]?.authorIsChannel).toBe(true);
    expect(commentsRes.comments[1]?.status).toBe("held");
    expect(commentsRes.comments[1]?.holdReasonLabel).toContain("リンク");
    expect(commentsRes.nextCursor).toBe("cur_page_2");
    expect(commentsRes.hasMore).toBe(true);
    expect(calls.at(-1)?.detail).toEqual({
      type: SubjectType.VIDEO,
      id: "vid_1",
      sort: CommentSort.NEWEST,
      cursor: "",
    });

    // Load comments via "short:sh_9" prefix
    await engagementHandlers.engagementLoadComments(["", "short:sh_9", "top", "", 1], store);
    expect(calls.at(-1)?.detail).toEqual({
      type: SubjectType.SHORT,
      id: "sh_9",
      sort: CommentSort.TOP,
      cursor: "",
    });

    // Load replies
    const repliesRes = await engagementHandlers.engagementLoadReplies(["c_1", "", 1], store);
    assertJsonSafeFlatValue(repliesRes);
    expect(repliesRes.replies.length).toBe(1);
    expect(repliesRes.replies[0]?.authorName).toBe("削除済みユーザー");
    expect(repliesRes.replies[0]?.replyToName).toBe("Alice");

    // Post comment (cleans CRLF & strips control chars, handles HELD)
    const postRes = await engagementHandlers.engagementPostComment(
      ["video", "vid_1", "", "こんにちは\r\n保留テスト\u0007"],
      store,
    );
    assertJsonSafeFlatValue(postRes);
    expect(postRes.ok).toBe(true);
    expect(postRes.commentId).toBe("c_new");
    expect(postRes.held).toBe(true);
    expect(calls.at(-1)?.detail.text).toBe("こんにちは\n保留テスト");

    // Toggle reaction ON then OFF (and omitting boolean arg uses cached state)
    const likeOn = await engagementHandlers.engagementToggleReaction(
      ["video", "vid_1", "like", "", false],
      store,
    );
    assertJsonSafeFlatValue(likeOn);
    expect(likeOn.ok).toBe(true);
    expect(likeOn.viewerLiked).toBe(true);
    expect(likeOn.likeCount).toBe(13);

    const likeOff = await engagementHandlers.engagementToggleReaction(
      ["video", "vid_1", "like", ""],
      store,
    );
    assertJsonSafeFlatValue(likeOff);
    expect(likeOff.ok).toBe(true);
    expect(likeOff.viewerLiked).toBe(false);
    expect(likeOff.likeCount).toBe(12);
    expect(calls.at(-1)?.path).toBe("/tokuly.engagement.v1.ReactionService/RemoveReaction");

    // Toggle reaction on a comment
    const commentLike = await engagementHandlers.engagementToggleReaction(
      ["comment", "c_1", "like", "", false],
      store,
    );
    expect(commentLike.ok).toBe(true);
    expect(calls.at(-1)?.detail.type).toBe(SubjectType.COMMENT);

    // Toggle bookmark ON then OFF
    const bmOn = await engagementHandlers.engagementToggleBookmark(
      ["video", "vid_1", false],
      store,
    );
    assertJsonSafeFlatValue(bmOn);
    expect(bmOn.ok).toBe(true);
    expect(bmOn.bookmarked).toBe(true);
    expect(bmOn.bookmarkCount).toBe(5);

    const bmOff = await engagementHandlers.engagementToggleBookmark(["video", "vid_1"], store);
    assertJsonSafeFlatValue(bmOff);
    expect(bmOff.ok).toBe(true);
    expect(bmOff.bookmarked).toBe(false);
    expect(bmOff.bookmarkCount).toBe(4);

    // Moderation actions & Delete comment
    for (const actionKind of ["pin", "unpin", "heart", "unheart", "approve", "hide", "block"]) {
      const modRes = await engagementHandlers.engagementModerateComment([actionKind, "c_2"], store);
      assertJsonSafeFlatValue(modRes);
      expect(modRes.ok).toBe(true);
    }

    const delRes = await engagementHandlers.engagementDeleteComment(["c_1"], store);
    assertJsonSafeFlatValue(delRes);
    expect(delRes.ok).toBe(true);
    expect(delRes.removedCount).toBe(3);

    // Submit report & share
    const reportRes = await engagementHandlers.engagementSubmitReport(
      ["comment", "c_2", "harassment", "暴言が含まれています"],
      store,
    );
    assertJsonSafeFlatValue(reportRes);
    expect(reportRes.ok).toBe(true);
    expect(reportRes.reportId).toBe("rep_1");
    expect(reportRes.status).toBe("submitted");
    expect(calls.at(-1)?.detail).toEqual({
      type: SubjectType.COMMENT,
      id: "c_2",
      category: ReportCategory.HARASSMENT,
      text: "暴言が含まれています",
    });

    const shareRes = await engagementHandlers.engagementRecordShare(
      ["video", "vid_1", "link_copy"],
      store,
    );
    assertJsonSafeFlatValue(shareRes);
    expect(shareRes.ok).toBe(true);
    expect(shareRes.shareCount).toBe(8);
    expect(shareRes.url).toBe("https://tokuly.example/watch/vid_1");
    expect(calls.at(-1)?.detail.target).toBe(ShareTarget.LINK_COPY);
  });

  it("validates inputs locally, maps Tokuly errors, and rethrows bake errors", async () => {
    let requestCount = 0;

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        requestCount += 1;
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.engagement.v1.CommentService/CreateComment") {
          return connectErrorResponse(412, "failed_precondition", "disabled", "COMMENTS_DISABLED");
        }
        if (url.pathname === "/tokuly.engagement.v1.ReportService/CreateReport") {
          return connectErrorResponse(409, "already_exists", "dup", "ALREADY_REPORTED");
        }
        if (url.pathname === "/tokuly.engagement.v1.ReactionService/SetReaction") {
          return connectErrorResponse(400, "invalid_argument", "no emoji", "EMOJI_NOT_ALLOWED");
        }
        return connectErrorResponse(404, "not_found", "missing", "SUBJECT_NOT_FOUND");
      },
    });

    const store = createAuthedStore(server.url.origin);

    // Local validation before hitting network
    const emptyPost = await engagementHandlers.engagementPostComment(
      ["note", "n_1", "", "   \u0000  "],
      store,
    );
    expect(emptyPost.ok).toBe(false);
    expect(emptyPost.error).toContain("コメントを入力");

    const tooLongPost = await engagementHandlers.engagementPostComment(
      ["note", "n_1", "", "あ".repeat(1001)],
      store,
    );
    expect(tooLongPost.ok).toBe(false);
    expect(tooLongPost.error).toContain("1000文字");

    const badKindSummary = await engagementHandlers.engagementLoadSummary(
      ["unknown_kind", "n_1", 1],
      store,
    );
    expect(badKindSummary.found).toBe(false);
    expect(badKindSummary.error).toContain("対応していません");

    const badReportCategory = await engagementHandlers.engagementSubmitReport(
      ["note", "n_1", "not_a_category", "test"],
      store,
    );
    expect(badReportCategory.ok).toBe(false);
    expect(badReportCategory.error).toContain("通報の理由");
    expect(requestCount).toBe(0);

    // Server Tokuly error mapping
    const disabledPost = await engagementHandlers.engagementPostComment(
      ["note", "n_1", "", "hello"],
      store,
    );
    expect(disabledPost.ok).toBe(false);
    expect(disabledPost.error).toContain("オフになっています");

    const dupReport = await engagementHandlers.engagementSubmitReport(
      ["note", "n_1", "spam", "spam link"],
      store,
    );
    expect(dupReport.ok).toBe(false);
    expect(dupReport.error).toContain("すでに通報済み");

    const commentEmoji = await engagementHandlers.engagementToggleReaction(
      ["comment", "c_1", "emoji", "🎉", false],
      store,
    );
    expect(commentEmoji.ok).toBe(false);
    expect(commentEmoji.error).toContain("絵文字リアクションを使えません");

    const missingSummary = await engagementHandlers.engagementLoadSummary(
      ["note", "missing_1", 1],
      store,
    );
    expect(missingSummary.found).toBe(false);
    expect(missingSummary.error).toContain("見つかりませんでした");

    // Unauthenticated store fails cleanly
    const anonStore = createMemoryStore();
    const anonSummary = await engagementHandlers.engagementLoadSummary(
      ["note", "n_1", 1],
      anonStore,
    );
    expect(anonSummary.found).toBe(false);
    expect(anonSummary.error).toContain("ログイン");

    // Bake errors must be rethrown rather than swallowed
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (() => {
      throw { code: "bake", message: "bake-signal" };
    }) as unknown as typeof fetch;
    try {
      let caught: unknown;
      try {
        await engagementHandlers.engagementLoadSummary(["note", "n_1", 1], store);
      } catch (err) {
        caught = err;
      }
      expect(isBakeError(caught)).toBe(true);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("clears runtime state on runForget() and account switches", async () => {
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.engagement.v1.EngagementService/GetEngagement") {
          return protoResponse(
            toBinary(
              GetEngagementResponseSchema,
              create(GetEngagementResponseSchema, {
                engagement: {
                  subject: { type: SubjectType.NOTE, id: "note_42" },
                  interactionsEnabled: true,
                },
              }),
            ),
          );
        }
        if (url.pathname === "/tokuly.engagement.v1.ReportService/CreateReport") {
          return protoResponse(
            toBinary(
              CreateReportResponseSchema,
              create(CreateReportResponseSchema, {
                report: { id: "rep_42", status: ReportStatus.SUBMITTED },
              }),
            ),
          );
        }
        return connectErrorResponse(404, "unimplemented", "unexpected");
      },
    });

    const aliceStore = createAuthedStore(server.url.origin, "u_alice", "alice", "tok_alice");
    await engagementHandlers.engagementLoadSummary(["note", "note_42", 1], aliceStore);
    await engagementHandlers.engagementSubmitReport(
      ["note", "note_42", "spam", "test"],
      aliceStore,
    );

    const beforeForget = getEngagementRuntimeSnapshotForTests();
    expect(beforeForget.accountId).toBe("u_alice");
    expect(beforeForget.knownSubjectKeys).toContain(`${SubjectType.NOTE}:note_42`);
    expect(beforeForget.cachedSummaryKeys).toContain(`${SubjectType.NOTE}:note_42`);
    expect(beforeForget.reportedKeys).toContain(`${SubjectType.NOTE}:note_42`);

    // Switching account resets prior account state
    const bobStore = createAuthedStore(server.url.origin, "u_bob", "bob", "tok_bob");
    const bobSummary = await engagementHandlers.engagementLoadSummary(
      ["note", "note_42", 2],
      bobStore,
    );
    expect(bobSummary.reportedInSession).toBe(false);
    expect(getEngagementRuntimeSnapshotForTests().accountId).toBe("u_bob");

    // runForget() resets everything cleanly
    runForget();
    expect(getEngagementRuntimeSnapshotForTests()).toEqual({
      accountId: "",
      knownSubjectKeys: [],
      cachedSummaryKeys: [],
      reportedKeys: [],
    });
  });
});
