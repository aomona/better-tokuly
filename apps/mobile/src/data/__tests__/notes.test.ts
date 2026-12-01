import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  SubjectType,
  Visibility,
} from "../../../../../packages/api/src/gen/tokuly/common/v1/common_pb.ts";
import {
  AddBookmarkRequestSchema,
  AddBookmarkResponseSchema,
  GetEngagementRequestSchema,
  GetEngagementResponseSchema,
  RemoveBookmarkRequestSchema,
  RemoveBookmarkResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  ActivityCardType,
  ListFriendsActivityRequestSchema,
  ListFriendsActivityResponseSchema,
  ListHomeFeedRequestSchema,
  ListHomeFeedResponseSchema,
  ListMyActivityRequestSchema,
  ListMyActivityResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/feed/v1/feed_pb.ts";
import {
  GetProfileRequestSchema,
  GetProfileResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import {
  AddListMembersRequestSchema,
  AddListMembersResponseSchema,
  AgreeToNoteRulesRequestSchema,
  AgreeToNoteRulesResponseSchema,
  ChannelFilter,
  CreateListRequestSchema,
  CreateListResponseSchema,
  CreateNoteRequestSchema,
  CreateNoteResponseSchema,
  DeleteDraftRequestSchema,
  DeleteDraftResponseSchema,
  DeleteListRequestSchema,
  DeleteListResponseSchema,
  DeleteNoteRequestSchema,
  DeleteNoteResponseSchema,
  FollowListRequestSchema,
  FollowListResponseSchema,
  GetAntennaTimelineRequestSchema,
  GetAntennaTimelineResponseSchema,
  GetChannelTimelineRequestSchema,
  GetChannelTimelineResponseSchema,
  GetFollowingTimelineRequestSchema,
  GetFollowingTimelineResponseSchema,
  GetGlobalTimelineRequestSchema,
  GetGlobalTimelineResponseSchema,
  GetHashtagTimelineRequestSchema,
  GetHashtagTimelineResponseSchema,
  GetHomeTimelineRequestSchema,
  GetHomeTimelineResponseSchema,
  GetListRequestSchema,
  GetListResponseSchema,
  GetListTimelineRequestSchema,
  GetListTimelineResponseSchema,
  GetMentionsTimelineRequestSchema,
  GetMentionsTimelineResponseSchema,
  GetNoteRulesResponseSchema,
  GetNoteThreadRequestSchema,
  GetNoteThreadResponseSchema,
  LikeNoteRequestSchema,
  LikeNoteResponseSchema,
  ListAntennasResponseSchema,
  ListChannelsRequestSchema,
  ListChannelsResponseSchema,
  ListDraftsRequestSchema,
  ListDraftsResponseSchema,
  ListFollowedListsResponseSchema,
  ListListMembersRequestSchema,
  ListListMembersResponseSchema,
  ListListsContainingMeResponseSchema,
  ListListsResponseSchema,
  ListTrendingNotesResponseSchema,
  MuteThreadRequestSchema,
  MuteThreadResponseSchema,
  PublishDraftRequestSchema,
  PublishDraftResponseSchema,
  RemoveListMembersRequestSchema,
  RemoveListMembersResponseSchema,
  RenoteNoteRequestSchema,
  RenoteNoteResponseSchema,
  SaveDraftRequestSchema,
  SaveDraftResponseSchema,
  UndoRenoteRequestSchema,
  UndoRenoteResponseSchema,
  UnfollowListRequestSchema,
  UnfollowListResponseSchema,
  UnlikeNoteRequestSchema,
  UnlikeNoteResponseSchema,
  UnmuteThreadRequestSchema,
  UnmuteThreadResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/notes/v1/notes_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getNotesRuntimeSnapshotForTests, notesHandlers } from "../features/notes.ts";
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
  token = "tok_notes_test",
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
      refreshToken: "ref_notes",
      sessionId: "sess_notes",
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

describe("notes data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports all required uniquely prefixed notesHandlers", () => {
    const keys = Object.keys(notesHandlers).sort();
    for (const k of keys) {
      expect(k.startsWith("notes")).toBe(true);
    }
    const required = [
      "notesLoadFeed",
      "notesLoadList",
      "notesLoadDetail",
      "notesCreateNote",
      "notesRenote",
      "notesBookmarkNote",
      "notesDeleteNote",
      "notesLoadDrafts",
      "notesSaveDraft",
      "notesLoadNotelists",
      "notesLoadNotelistDetail",
      "notesCreateNotelist",
      "notesAddToNotelist",
    ];
    for (const r of required) {
      expect(keys).toContain(r);
    }
  });

  it("loads home feed, activity feed, note timelines, and note details with flat JSON-safe shapes", async () => {
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    const seenPaths: string[] = [];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        seenPaths.push(url.pathname);
        expect(req.headers.get("authorization")).toBe("Bearer tok_notes_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.feed.v1.HomeFeedService/ListHomeFeed") {
          fromBinary(ListHomeFeedRequestSchema, raw);
          return protoRes(ListHomeFeedResponseSchema, {
            page: { nextCursor: "cur_feed_2", hasMore: true },
            cards: [
              {
                type: ActivityCardType.NOTE,
                count: 1,
                activity: {
                  id: "act_1",
                  actor: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  kind: "note.posted",
                  kindLabel: "ノート",
                  subject: { type: SubjectType.NOTE, id: "note_1" },
                  summary: "渋谷でお茶してるよ",
                  path: "/notes/note_1",
                  occurredAt: ts,
                },
              },
              {
                type: ActivityCardType.STORY,
                count: 2,
                activity: {
                  id: "act_2",
                  actor: { id: "u_bob", handle: "bob", displayName: "" },
                  kind: "story.posted",
                  kindLabel: "ストーリー",
                  subject: { type: SubjectType.STORY, id: "story_1" },
                  summary: "夕焼けの空",
                  path: "/stories/story_1",
                  occurredAt: ts,
                },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.feed.v1.ActivityService/ListFriendsActivity") {
          fromBinary(ListFriendsActivityRequestSchema, raw);
          return protoRes(ListFriendsActivityResponseSchema, {
            cards: [
              {
                type: ActivityCardType.NOTE,
                count: 1,
                activity: {
                  id: "act_f1",
                  actor: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  kind: "note.posted",
                  kindLabel: "ノート",
                  subject: { type: SubjectType.NOTE, id: "note_f1" },
                  summary: "ともだちアクティビティ",
                  path: "/notes/note_f1",
                  occurredAt: ts,
                },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.feed.v1.ActivityService/ListMyActivity") {
          fromBinary(ListMyActivityRequestSchema, raw);
          return protoRes(ListMyActivityResponseSchema, {
            activities: [
              {
                id: "act_my_1",
                actor: { id: "u_me", handle: "me", displayName: "Me" },
                kind: "note.posted",
                kindLabel: "自分の投稿",
                subject: { type: SubjectType.NOTE, id: "note_my_1" },
                summary: "自分のログ",
                path: "/notes/note_my_1",
                occurredAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/GetHomeTimeline") {
          fromBinary(GetHomeTimelineRequestSchema, raw);
          return protoRes(GetHomeTimelineResponseSchema, {
            page: { nextCursor: "tl_2", hasMore: true },
            entries: [
              {
                note: {
                  id: "note_1",
                  author: { id: "u_alice", handle: "alice", displayName: "Alice", verified: true },
                  text: "こんにちは #tokuly",
                  hashtags: ["tokuly"],
                  visibility: Visibility.PUBLIC,
                  createdAt: ts,
                  counters: {
                    noteId: "note_1",
                    replyCount: 3n,
                    renoteCount: 4n,
                    quoteCount: 1n,
                    likeCount: 12n,
                    viewCount: 150n,
                    clipCount: 2n,
                    remoteReplyCount: 0n,
                  },
                  viewer: {
                    liked: true,
                    renoted: false,
                    canRenote: true,
                    canQuote: true,
                    canEdit: false,
                    threadMuted: false,
                  },
                  poll: {
                    choices: [
                      { text: "ラーメン", votes: 5n },
                      { text: "カレー", votes: 3n },
                    ],
                    voterCount: 8n,
                    closed: false,
                  },
                },
                renote: {
                  user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  renotedAt: ts,
                },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/GetFollowingTimeline") {
          fromBinary(GetFollowingTimelineRequestSchema, raw);
          return protoRes(GetFollowingTimelineResponseSchema, {
            entries: [
              {
                note: {
                  id: "note_fol_1",
                  author: { id: "u_carol", handle: "carol", displayName: "Carol" },
                  text: "",
                  body: {
                    blocks: [
                      {
                        block: {
                          case: "paragraph",
                          value: {
                            inlines: [{ inline: { case: "text", value: "リッチテキスト本文" } }],
                          },
                        },
                      },
                    ],
                  },
                  visibility: Visibility.FOLLOWERS,
                  createdAt: ts,
                },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/GetGlobalTimeline") {
          fromBinary(GetGlobalTimelineRequestSchema, raw);
          return protoRes(GetGlobalTimelineResponseSchema, {
            entries: [
              {
                note: {
                  id: "note_glb_1",
                  author: { id: "u_dave", handle: "dave", displayName: "Dave" },
                  text: "グローバル投稿",
                  visibility: Visibility.PUBLIC,
                  createdAt: ts,
                },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/GetMentionsTimeline") {
          fromBinary(GetMentionsTimelineRequestSchema, raw);
          return protoRes(GetMentionsTimelineResponseSchema, { entries: [] });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/ListTrendingNotes") {
          return protoRes(ListTrendingNotesResponseSchema, {
            notes: [
              {
                id: "note_trend_1",
                author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                text: "トレンドのノート",
                visibility: Visibility.PUBLIC,
                createdAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/GetHashtagTimeline") {
          const decoded = fromBinary(GetHashtagTimelineRequestSchema, raw);
          expect(decoded.tag).toBe("tokuly");
          return protoRes(GetHashtagTimelineResponseSchema, {
            entries: [
              {
                note: {
                  id: "note_tag_1",
                  author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  text: "#tokuly 最高！",
                  visibility: Visibility.PUBLIC,
                  createdAt: ts,
                },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.AntennaService/GetAntennaTimeline") {
          const decoded = fromBinary(GetAntennaTimelineRequestSchema, raw);
          expect(decoded.antennaId).toBe("ant_1");
          return protoRes(GetAntennaTimelineResponseSchema, { entries: [] });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteChannelService/GetChannelTimeline") {
          const decoded = fromBinary(GetChannelTimelineRequestSchema, raw);
          expect(decoded.channelId).toBe("ch_1");
          return protoRes(GetChannelTimelineResponseSchema, { entries: [] });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/GetNoteThread") {
          const decoded = fromBinary(GetNoteThreadRequestSchema, raw);
          if (decoded.noteId === "missing_note") {
            return connectErr(404, "not_found", "Note not found", "NOTE_NOT_FOUND");
          }
          return protoRes(GetNoteThreadResponseSchema, {
            ancestors: [
              {
                id: "note_parent",
                author: { id: "u_bob", handle: "bob", displayName: "Bob" },
                text: "親ノート",
                createdAt: ts,
              },
            ],
            note: {
              id: decoded.noteId,
              author: { id: "u_me", handle: "me", displayName: "Me" },
              text: "スレッド中心のノート",
              visibility: Visibility.FRIENDS,
              contentWarning: true,
              contentWarningText: "ネタバレあり",
              createdAt: ts,
              counters: {
                noteId: decoded.noteId,
                replyCount: 1n,
                renoteCount: 2n,
                likeCount: 5n,
                viewCount: 99n,
                clipCount: 0n,
                quoteCount: 0n,
                remoteReplyCount: 0n,
              },
            },
            replies: [
              {
                id: "note_reply_1",
                author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                text: "返信テスト",
                createdAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.engagement.v1.EngagementService/GetEngagement") {
          const decoded = fromBinary(GetEngagementRequestSchema, raw);
          expect(decoded.subject?.type).toBe(SubjectType.NOTE);
          if (decoded.subject?.id === "note_no_eng") {
            return connectErr(404, "not_found", "Not implemented");
          }
          return protoRes(GetEngagementResponseSchema, {
            engagement: {
              subject: decoded.subject,
              bookmarked: true,
              bookmarkCount: 7n,
              commentCount: 2n,
            },
          });
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      const feedHome = await notesHandlers.notesLoadFeed([1, "home", ""], store);
      expect(feedHome.error).toBe("");
      expect(feedHome.hasMore).toBe(true);
      expect(feedHome.nextCursor).toBe("cur_feed_2");
      expect(feedHome.items.length).toBe(2);
      expect(feedHome.items[0]!.id).toBe("note_1");
      expect(feedHome.items[0]!.routePath).toBe("/notes/note_1");
      expect(feedHome.items[1]!.id).toBe("story_1");
      expect(feedHome.items[1]!.routePath).toBe("/stories/story_1");
      assertJsonSafeFlatValue(feedHome);

      const feedFriends = await notesHandlers.notesLoadFeed([1, "friends"], store);
      expect(feedFriends.items[0]!.id).toBe("note_f1");
      assertJsonSafeFlatValue(feedFriends);

      const feedMine = await notesHandlers.notesLoadFeed([1, "mine"], store);
      expect(feedMine.items[0]!.id).toBe("note_my_1");
      assertJsonSafeFlatValue(feedMine);

      const homeList = await notesHandlers.notesLoadList([1, "home", "", ""], store);
      expect(homeList.error).toBe("");
      expect(homeList.notes.length).toBe(1);
      expect(homeList.notes[0]!.likeCount).toBe(12);
      expect(homeList.notes[0]!.renotedByHandle).toBe("bob");
      expect(homeList.notes[0]!.pollVoterCount).toBe(8);
      expect(homeList.notes[0]!.pollSummary).toBe("ラーメン / カレー");
      assertJsonSafeFlatValue(homeList);

      const folList = await notesHandlers.notesLoadList([1, "following"], store);
      expect(folList.notes[0]!.text).toBe("リッチテキスト本文");
      assertJsonSafeFlatValue(folList);

      const glbList = await notesHandlers.notesLoadList([1, "global"], store);
      expect(glbList.notes[0]!.id).toBe("note_glb_1");
      const menList = await notesHandlers.notesLoadList([1, "mentions"], store);
      expect(menList.notes).toEqual([]);
      const trdList = await notesHandlers.notesLoadList([1, "trending"], store);
      expect(trdList.notes[0]!.id).toBe("note_trend_1");
      const tagList = await notesHandlers.notesLoadList([1, "hashtag", "#tokuly"], store);
      expect(tagList.notes[0]!.id).toBe("note_tag_1");
      await notesHandlers.notesLoadList([1, "antenna", "ant_1"], store);
      await notesHandlers.notesLoadList([1, "channel", "ch_1"], store);

      const detail = await notesHandlers.notesLoadDetail([1, "note_focus"], store);
      expect(detail.found).toBe(true);
      expect(detail.note.isMine).toBe(true);
      expect(detail.note.bookmarked).toBe(true);
      expect(detail.note.bookmarkCount).toBe(7);
      expect(detail.note.contentWarning).toBe(true);
      expect(detail.ancestors[0]!.id).toBe("note_parent");
      expect(detail.replies[0]!.id).toBe("note_reply_1");
      assertJsonSafeFlatValue(detail);

      const detailNoEng = await notesHandlers.notesLoadDetail([1, "note_no_eng"], store);
      expect(detailNoEng.found).toBe(true);
      expect(detailNoEng.error).toBe("");
      expect(detailNoEng.note.bookmarked).toBe(false);
      assertJsonSafeFlatValue(detailNoEng);

      const missingDetail = await notesHandlers.notesLoadDetail([1, "missing_note"], store);
      expect(missingDetail.found).toBe(false);
      expect(missingDetail.error).toBe("ノートが見つかりませんでした。");
      assertJsonSafeFlatValue(missingDetail);

      expect(seenPaths).toContain("/tokuly.feed.v1.HomeFeedService/ListHomeFeed");
      expect(seenPaths).toContain("/tokuly.feed.v1.ActivityService/ListFriendsActivity");
    } finally {
      await server.stop(true);
    }
  });

  it("creates, likes, renotes, bookmarks, mutes, deletes notes and manages rules/drafts", async () => {
    const ts = create(TimestampSchema, { seconds: 1700001000n, nanos: 0 });
    let rulesAgreed = false;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.notes.v1.NoteService/GetNoteRules") {
          return protoRes(GetNoteRulesResponseSchema, {
            version: 2,
            agreed: rulesAgreed,
            agreedVersion: rulesAgreed ? 2 : 0,
            rules: [{ title: "思いやり", body: "相手を傷つける投稿はやめよう" }],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/AgreeToNoteRules") {
          const decoded = fromBinary(AgreeToNoteRulesRequestSchema, raw);
          expect(decoded.version).toBe(2);
          rulesAgreed = true;
          return protoRes(AgreeToNoteRulesResponseSchema, { agreedAt: ts });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/CreateNote") {
          const decoded = fromBinary(CreateNoteRequestSchema, raw);
          expect(decoded.idempotencyKey.length).toBeGreaterThan(0);
          if (!rulesAgreed) {
            return connectErr(412, "failed_precondition", "Rules required", "RULES_NOT_ACCEPTED");
          }
          return protoRes(CreateNoteResponseSchema, {
            note: {
              id: "note_new_1",
              author: { id: "u_me", handle: "me", displayName: "Me" },
              text: decoded.text,
              visibility: decoded.visibility,
              contentWarning: decoded.contentWarning,
              contentWarningText: decoded.contentWarningText,
              createdAt: ts,
            },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/LikeNote") {
          fromBinary(LikeNoteRequestSchema, raw);
          return protoRes(LikeNoteResponseSchema, {
            counters: { noteId: "note_new_1", likeCount: 1n },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/UnlikeNote") {
          fromBinary(UnlikeNoteRequestSchema, raw);
          return protoRes(UnlikeNoteResponseSchema, {
            counters: { noteId: "note_new_1", likeCount: 0n },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/RenoteNote") {
          fromBinary(RenoteNoteRequestSchema, raw);
          return protoRes(RenoteNoteResponseSchema, {
            counters: { noteId: "note_new_1", renoteCount: 1n },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/UndoRenote") {
          fromBinary(UndoRenoteRequestSchema, raw);
          return protoRes(UndoRenoteResponseSchema, {
            counters: { noteId: "note_new_1", renoteCount: 0n },
          });
        }

        if (url.pathname === "/tokuly.engagement.v1.BookmarkService/AddBookmark") {
          const decoded = fromBinary(AddBookmarkRequestSchema, raw);
          expect(decoded.subject?.type).toBe(SubjectType.NOTE);
          return protoRes(AddBookmarkResponseSchema, { bookmarkCount: 3n });
        }

        if (url.pathname === "/tokuly.engagement.v1.BookmarkService/RemoveBookmark") {
          const decoded = fromBinary(RemoveBookmarkRequestSchema, raw);
          expect(decoded.subject?.type).toBe(SubjectType.NOTE);
          return protoRes(RemoveBookmarkResponseSchema, {
            bookmarked: false,
            bookmarkCount: 2n,
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteMuteService/MuteThread") {
          fromBinary(MuteThreadRequestSchema, raw);
          return protoRes(MuteThreadResponseSchema, {});
        }

        if (url.pathname === "/tokuly.notes.v1.NoteMuteService/UnmuteThread") {
          fromBinary(UnmuteThreadRequestSchema, raw);
          return protoRes(UnmuteThreadResponseSchema, {});
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/DeleteNote") {
          const decoded = fromBinary(DeleteNoteRequestSchema, raw);
          expect(decoded.noteId).toBe("note_new_1");
          return protoRes(DeleteNoteResponseSchema, {});
        }

        if (url.pathname === "/tokuly.notes.v1.NoteDraftService/ListDrafts") {
          fromBinary(ListDraftsRequestSchema, raw);
          return protoRes(ListDraftsResponseSchema, {
            drafts: [
              {
                id: "draft_1",
                content: { text: "下書きテスト", visibility: Visibility.FRIENDS },
                updatedAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteDraftService/SaveDraft") {
          const decoded = fromBinary(SaveDraftRequestSchema, raw);
          return protoRes(SaveDraftResponseSchema, {
            draft: {
              id: decoded.draftId || "draft_created",
              content: decoded.content,
              updatedAt: ts,
            },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteDraftService/PublishDraft") {
          const decoded = fromBinary(PublishDraftRequestSchema, raw);
          return protoRes(PublishDraftResponseSchema, {
            note: {
              id: `pub_${decoded.draftId}`,
              author: { id: "u_me", handle: "me", displayName: "Me" },
              text: "公開した下書き",
              createdAt: ts,
            },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteDraftService/DeleteDraft") {
          fromBinary(DeleteDraftRequestSchema, raw);
          return protoRes(DeleteDraftResponseSchema, {});
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      const emptyCreate = await notesHandlers.notesCreateNote(["   "], store);
      expect(emptyCreate.ok).toBe(false);

      const rulesBefore = await notesHandlers.notesLoadRules([1], store);
      expect(rulesBefore.agreed).toBe(false);
      expect(rulesBefore.version).toBe(2);

      const blocked = await notesHandlers.notesCreateNote(["初投稿！"], store);
      expect(blocked.ok).toBe(false);
      expect(blocked.error).toBe("ノート投稿ルールの確認と同意が必要です。");

      const agreed = await notesHandlers.notesAgreeRules([2], store);
      expect(agreed.ok).toBe(true);

      const created = await notesHandlers.notesCreateNote(
        ["初投稿！", "1", "", "", true, "ネタバレ"],
        store,
      );
      expect(created.ok).toBe(true);
      expect(created.noteId).toBe("note_new_1");
      assertJsonSafeFlatValue(created);

      const liked = await notesHandlers.notesLikeNote(["note_new_1", true], store);
      expect(liked.ok).toBe(true);
      expect(liked.liked).toBe(true);
      expect(liked.likeCount).toBe(1);

      const unliked = await notesHandlers.notesLikeNote(["note_new_1"], store);
      expect(unliked.liked).toBe(false);

      const renoted = await notesHandlers.notesRenote(["note_new_1"], store);
      expect(renoted.ok).toBe(true);
      expect(renoted.renoted).toBe(true);
      expect(renoted.renoteCount).toBe(1);

      const unrenoted = await notesHandlers.notesRenote(["note_new_1"], store);
      expect(unrenoted.renoted).toBe(false);

      const bookmarked = await notesHandlers.notesBookmarkNote(["note_new_1"], store);
      expect(bookmarked.ok).toBe(true);
      expect(bookmarked.bookmarked).toBe(true);
      expect(bookmarked.bookmarkCount).toBe(3);

      const unbookmarked = await notesHandlers.notesBookmarkNote(["note_new_1"], store);
      expect(unbookmarked.bookmarked).toBe(false);
      expect(unbookmarked.bookmarkCount).toBe(2);

      const muted = await notesHandlers.notesMuteThread(["note_new_1", true], store);
      expect(muted.ok).toBe(true);
      const unmuted = await notesHandlers.notesMuteThread(["note_new_1", false], store);
      expect(unmuted.ok).toBe(true);

      // Keep a bookmark in state, then test runForget() resets it cleanly
      await notesHandlers.notesBookmarkNote(["note_keep_before_forget", true], store);
      expect(getNotesRuntimeSnapshotForTests().bookmarkedIds).toContain("note_keep_before_forget");

      const deleted = await notesHandlers.notesDeleteNote(["note_new_1"], store);
      expect(deleted.ok).toBe(true);
      expect(getNotesRuntimeSnapshotForTests().deletedNoteIds).toContain("note_new_1");

      const drafts = await notesHandlers.notesLoadDrafts([1, false, ""], store);
      expect(drafts.drafts.length).toBe(1);
      expect(drafts.drafts[0]!.id).toBe("draft_1");
      assertJsonSafeFlatValue(drafts);

      const savedDraft = await notesHandlers.notesSaveDraft(["", "新しい下書き", "4"], store);
      expect(savedDraft.ok).toBe(true);
      expect(savedDraft.draftId).toBe("draft_created");
      assertJsonSafeFlatValue(savedDraft);

      const published = await notesHandlers.notesPublishDraft(["draft_1"], store);
      expect(published.ok).toBe(true);
      expect(published.noteId).toBe("pub_draft_1");

      const delDraft = await notesHandlers.notesDeleteDraft(["draft_1"], store);
      expect(delDraft.ok).toBe(true);

      runForget();
      const snapAfterForget = getNotesRuntimeSnapshotForTests();
      expect(snapAfterForget.accountId).toBe("");
      expect(snapAfterForget.cachedNotes).toBe(0);
      expect(snapAfterForget.bookmarkedIds).toEqual([]);
      expect(snapAfterForget.deletedNoteIds).toEqual([]);
    } finally {
      await server.stop(true);
    }
  });

  it("manages notelists, members, antennas, channels, and handles errors cleanly", async () => {
    const ts = create(TimestampSchema, { seconds: 1700002000n, nanos: 0 });
    const members = [{ id: "u_alice", handle: "alice", displayName: "Alice" }];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.notes.v1.NoteListService/ListLists") {
          return protoRes(ListListsResponseSchema, {
            lists: [
              {
                id: "list_1",
                owner: { id: "u_me", handle: "me", displayName: "Me" },
                name: "仲良しリスト",
                description: "ともだち限定",
                public: false,
                memberCount: members.length,
                updatedAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/ListFollowedLists") {
          return protoRes(ListFollowedListsResponseSchema, {
            lists: [
              {
                id: "list_pub_1",
                owner: { id: "u_alice", handle: "alice", displayName: "Alice" },
                name: "おすすめ",
                public: true,
                following: true,
                memberCount: 5,
                followerCount: 10,
                updatedAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/ListListsContainingMe") {
          return protoRes(ListListsContainingMeResponseSchema, { lists: [] });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/GetList") {
          const decoded = fromBinary(GetListRequestSchema, raw);
          return protoRes(GetListResponseSchema, {
            list: {
              id: decoded.listId,
              owner: { id: "u_me", handle: "me", displayName: "Me" },
              name: "仲良しリスト",
              description: "ともだち限定",
              public: true,
              memberCount: members.length,
              followerCount: 2,
              updatedAt: ts,
            },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/GetListTimeline") {
          fromBinary(GetListTimelineRequestSchema, raw);
          return protoRes(GetListTimelineResponseSchema, {
            entries: [
              {
                note: {
                  id: "note_list_1",
                  author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  text: "リスト内の投稿",
                  createdAt: ts,
                },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/ListListMembers") {
          fromBinary(ListListMembersRequestSchema, raw);
          return protoRes(ListListMembersResponseSchema, { members });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/CreateList") {
          const decoded = fromBinary(CreateListRequestSchema, raw);
          return protoRes(CreateListResponseSchema, {
            list: {
              id: "list_new",
              owner: { id: "u_me", handle: "me", displayName: "Me" },
              name: decoded.name,
              description: decoded.description,
              public: decoded.public,
              memberCount: 0,
              updatedAt: ts,
            },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.ProfileService/GetProfile") {
          const decoded = fromBinary(GetProfileRequestSchema, raw);
          expect(decoded.by.case).toBe("handle");
          if (decoded.by.value === "bob") {
            return protoRes(GetProfileResponseSchema, {
              profile: {
                user: { id: "u_bob", handle: "bob", displayName: "Bob" },
              },
            });
          }
          return connectErr(404, "not_found", "User not found", "USER_NOT_FOUND");
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/AddListMembers") {
          const decoded = fromBinary(AddListMembersRequestSchema, raw);
          for (const uid of decoded.userIds) {
            if (!members.some((m) => m.id === uid)) {
              members.push({ id: uid, handle: "bob", displayName: "Bob" });
            }
          }
          return protoRes(AddListMembersResponseSchema, {
            list: {
              id: decoded.listId,
              name: "仲良しリスト",
              memberCount: members.length,
              updatedAt: ts,
            },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/RemoveListMembers") {
          const decoded = fromBinary(RemoveListMembersRequestSchema, raw);
          return protoRes(RemoveListMembersResponseSchema, {
            list: {
              id: decoded.listId,
              name: "仲良しリスト",
              memberCount: Math.max(0, members.length - 1),
              updatedAt: ts,
            },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/FollowList") {
          const decoded = fromBinary(FollowListRequestSchema, raw);
          return protoRes(FollowListResponseSchema, {
            list: { id: decoded.listId, following: true, followerCount: 11 },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/UnfollowList") {
          fromBinary(UnfollowListRequestSchema, raw);
          return protoRes(UnfollowListResponseSchema, {});
        }

        if (url.pathname === "/tokuly.notes.v1.NoteListService/DeleteList") {
          fromBinary(DeleteListRequestSchema, raw);
          return protoRes(DeleteListResponseSchema, {});
        }

        if (url.pathname === "/tokuly.notes.v1.AntennaService/ListAntennas") {
          return protoRes(ListAntennasResponseSchema, {
            antennas: [{ id: "ant_1", name: "カメラ好き", notify: true, mediaOnly: true }],
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteChannelService/ListChannels") {
          const decoded = fromBinary(ListChannelsRequestSchema, raw);
          expect(decoded.filter).toBe(ChannelFilter.FOLLOWED);
          return protoRes(ListChannelsResponseSchema, {
            channels: [
              {
                id: "ch_1",
                name: "コーヒー部",
                description: "おすすめカフェ",
                followerCount: 42n,
                noteCount: 120n,
                following: true,
              },
            ],
          });
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      const mine = await notesHandlers.notesLoadNotelists([1, "mine"], store);
      expect(mine.error).toBe("");
      expect(mine.lists[0]!.id).toBe("list_1");
      expect(mine.lists[0]!.isOwner).toBe(true);
      assertJsonSafeFlatValue(mine);

      const followed = await notesHandlers.notesLoadNotelists([1, "followed"], store);
      expect(followed.lists[0]!.id).toBe("list_pub_1");
      expect(followed.lists[0]!.following).toBe(true);

      const containing = await notesHandlers.notesLoadNotelists([1, "containing"], store);
      expect(containing.lists).toEqual([]);

      const createdList = await notesHandlers.notesCreateNotelist(
        ["週末グループ", "ランチ用", true],
        store,
      );
      expect(createdList.ok).toBe(true);
      expect(createdList.listId).toBe("list_new");

      const addedByHandle = await notesHandlers.notesAddToNotelist(["list_1", "@bob"], store);
      expect(addedByHandle.ok).toBe(true);
      expect(addedByHandle.memberCount).toBe(2);

      const detail = await notesHandlers.notesLoadNotelistDetail([1, "list_1"], store);
      expect(detail.found).toBe(true);
      expect(detail.notes[0]!.id).toBe("note_list_1");
      expect(detail.members.length).toBe(2);
      assertJsonSafeFlatValue(detail);

      const removed = await notesHandlers.notesRemoveFromNotelist(["list_1", "u_bob"], store);
      expect(removed.ok).toBe(true);
      expect(removed.memberCount).toBe(1);

      const followRes = await notesHandlers.notesFollowNotelist(["list_pub_1", true], store);
      expect(followRes.ok).toBe(true);
      const unfollowRes = await notesHandlers.notesFollowNotelist(["list_pub_1", false], store);
      expect(unfollowRes.ok).toBe(true);

      const delList = await notesHandlers.notesDeleteNotelist(["list_new"], store);
      expect(delList.ok).toBe(true);

      const sources = await notesHandlers.notesLoadSources([1], store);
      expect(sources.antennas[0]!.id).toBe("ant_1");
      expect(sources.channels[0]!.followerCount).toBe(42);
      assertJsonSafeFlatValue(sources);

      // Unauthenticated store fails cleanly without throwing
      const unauthedStore = createMemoryStore();
      const unauthedFeed = await notesHandlers.notesLoadFeed([1, "home"], unauthedStore);
      expect(unauthedFeed.items).toEqual([]);
      expect(unauthedFeed.error).not.toBe("");

      const unauthedCreate = await notesHandlers.notesCreateNote(["hello"], unauthedStore);
      expect(unauthedCreate.ok).toBe(false);
      expect(unauthedCreate.error).not.toBe("");

      // Direct CSV user IDs and validation
      const addedDirect = await notesHandlers.notesAddToNotelist(
        ["list_1", "u_carol, u_dave"],
        store,
      );
      expect(addedDirect.ok).toBe(true);
      const addEmpty = await notesHandlers.notesAddToNotelist(["list_1", "   "], store);
      expect(addEmpty.ok).toBe(false);

      // Build-time bake error signals must be rethrown cleanly
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (() => {
        const bakeErr = Object.assign(new Error("bake"), { code: "bake" });
        throw bakeErr;
      }) as unknown as typeof fetch;
      try {
        await expect(notesHandlers.notesLoadFeed([1, "home"], store)).rejects.toMatchObject({
          code: "bake",
        });
        await expect(notesHandlers.notesCreateNote(["bake test"], store)).rejects.toMatchObject({
          code: "bake",
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    } finally {
      await server.stop(true);
    }
  });
});
