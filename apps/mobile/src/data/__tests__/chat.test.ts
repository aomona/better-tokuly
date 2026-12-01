import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import type { Store } from "../../../app.contract.d.ts";
import {
  CallEndReason,
  CallParticipantState,
  CallSchema,
  CallState,
  ConversationFilter,
  ConversationKind,
  ConversationSchema,
  CreateGroupRequestSchema,
  CreateGroupResponseSchema,
  DeleteMessageRequestSchema,
  DeleteMessageResponseSchema,
  GetCallRequestSchema,
  GetCallResponseSchema,
  GetConversationResponseSchema,
  HideConversationRequestSchema,
  HideConversationResponseSchema,
  JoinCallResponseSchema,
  LeaveCallRequestSchema,
  LeaveCallResponseSchema,
  LeaveConversationRequestSchema,
  LeaveConversationResponseSchema,
  ListCallsRequestSchema,
  ListCallsResponseSchema,
  ListConversationsRequestSchema,
  ListConversationsResponseSchema,
  ListMembersResponseSchema,
  ListMessagesRequestSchema,
  ListMessagesResponseSchema,
  ListSharedMediaRequestSchema,
  ListSharedMediaResponseSchema,
  MarkReadRequestSchema,
  MarkReadResponseSchema,
  MemberRole,
  MemberSchema,
  MessageKind,
  MessageSchema,
  OpenBotConversationResponseSchema,
  OpenDirectRequestSchema,
  OpenDirectResponseSchema,
  RequestState,
  RespondToRequestRequestSchema,
  RespondToRequestResponseSchema,
  SendMessageRequestSchema,
  SendMessageResponseSchema,
  SharedMediaFilter,
  SharedMediaSchema,
  StartCallRequestSchema,
  StartCallResponseSchema,
  UpdatePreferencesRequestSchema,
  UpdatePreferencesResponseSchema,
} from "../../../gen/tokuly/chat/v1/chat_pb.ts";
import { UserSummarySchema } from "../../../gen/tokuly/common/v1/common_pb.ts";
import { AssetKind, AttachmentSchema } from "../../../gen/tokuly/media/v1/media_pb.ts";
import {
  FriendSchema,
  ListFriendsResponseSchema,
} from "../../../gen/tokuly/social/v1/social_pb.ts";
import {
  chatCreateConversation,
  chatDeleteMessage,
  chatEndCall,
  chatHandlers,
  chatJoinCall,
  chatLeaveConversation,
  chatLoadCallDetail,
  chatLoadCalls,
  chatLoadConversationInfo,
  chatLoadConversations,
  chatLoadFriends,
  chatLoadMessages,
  chatLoadSharedMedia,
  chatMarkRead,
  chatRespondRequest,
  chatSendMessage,
  chatStartCall,
  chatUpdatePreferences,
  getChatCacheStatsForTests,
} from "../features/chat.ts";
import { runForget } from "../lifecycle.ts";
import type { AnySourceHandler } from "../registry.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { VAULT_SECRET_KEY } from "../vault.ts";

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

function createAuthedStore(serverUrl: string, accountId = "u_alice", token = "tok_alice"): Store {
  const vault = {
    version: 1,
    currentServer: serverUrl,
    servers: {
      [serverUrl]: {
        activeAccountId: accountId,
        accounts: {
          [accountId]: {
            accountId,
            handle: "alice",
            displayName: "Alice",
            avatarUrl: "",
            token,
            refreshToken: "ref_alice",
            sessionId: "sess_1",
            updatedAt: 1700000000000,
          },
        },
      },
    },
  };
  return createMemoryStore({ [VAULT_SECRET_KEY]: JSON.stringify(vault) });
}

function ts(epochSeconds: bigint) {
  return { seconds: epochSeconds, nanos: 0 };
}

function assertJsonSafe(value: unknown): void {
  const seen = new Set<unknown>();
  const walk = (v: unknown) => {
    expect(typeof v).not.toBe("bigint");
    expect(v).not.toBeUndefined();
    if (v && typeof v === "object") {
      if (seen.has(v)) return;
      seen.add(v);
      if (Array.isArray(v)) {
        for (const item of v) walk(item);
      } else {
        for (const val of Object.values(v as Record<string, unknown>)) {
          walk(val);
        }
      }
    }
  };
  walk(value);
}

describe("chat feature data handlers", () => {
  const servers: Array<ReturnType<typeof Bun.serve>> = [];
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
    while (servers.length > 0) {
      servers.pop()?.stop(true);
    }
  });

  it("exports uniquely prefixed chatHandlers assignable to AnySourceHandler", () => {
    const asRegistry: Record<string, AnySourceHandler> = chatHandlers;
    expect(Object.keys(asRegistry)).toEqual([
      "chatLoadConversations",
      "chatLoadFriends",
      "chatCreateConversation",
      "chatLoadMessages",
      "chatSendMessage",
      "chatDeleteMessage",
      "chatMarkRead",
      "chatLoadConversationInfo",
      "chatUpdatePreferences",
      "chatRespondRequest",
      "chatLeaveConversation",
      "chatLoadSharedMedia",
      "chatLoadCalls",
      "chatLoadCallDetail",
      "chatStartCall",
      "chatJoinCall",
      "chatEndCall",
    ]);
  });

  it("returns clean deterministic shapes when unauthenticated", async () => {
    const emptyStore = createMemoryStore();

    const convs = await chatLoadConversations(["inbox"], emptyStore);
    expect(convs.conversations).toEqual([]);
    expect(convs.error).toContain("ログイン");
    assertJsonSafe(convs);

    const friends = await chatLoadFriends([""], emptyStore);
    expect(friends.friends).toEqual([]);
    expect(friends.error).toContain("ログイン");
    assertJsonSafe(friends);

    const created = await chatCreateConversation(["direct", "", "u_bob"], emptyStore);
    expect(created.ok).toBe(false);
    expect(created.error).toContain("ログイン");
    assertJsonSafe(created);

    const msgs = await chatLoadMessages(["c_1", ""], emptyStore);
    expect(msgs.messages).toEqual([]);
    expect(msgs.error).toContain("ログイン");
    assertJsonSafe(msgs);

    const sent = await chatSendMessage(["c_1", "hello", ""], emptyStore);
    expect(sent.ok).toBe(false);
    expect(sent.error).toContain("ログイン");
    assertJsonSafe(sent);

    const info = await chatLoadConversationInfo(["c_1"], emptyStore);
    expect(info.members).toEqual([]);
    expect(info.error).toContain("ログイン");
    assertJsonSafe(info);

    const calls = await chatLoadCalls(["all"], emptyStore);
    expect(calls.calls).toEqual([]);
    expect(calls.error).toContain("ログイン");
    assertJsonSafe(calls);

    const started = await chatStartCall(["c_1", false], emptyStore);
    expect(started.ok).toBe(false);
    expect(started.error).toContain("ログイン");
    assertJsonSafe(started);
  });

  it("roundtrips conversations, messages, info, shared media, and calls over Connect protobuf", async () => {
    const seenPaths: string[] = [];
    let listMembersFail = false;
    let lastFilterSeen = ConversationFilter.UNSPECIFIED;
    let lastSendText = "";
    let lastClientId = "";
    let lastDeletedId = "";
    let lastMarkedConv = "";
    let lastEndedCall = "";
    let lastLeaveKind = "";

    const alice = create(UserSummarySchema, {
      id: "u_alice",
      handle: "alice",
      displayName: "Alice",
    });
    const bob = create(UserSummarySchema, {
      id: "u_bob",
      handle: "bob",
      displayName: "Bob",
      verified: true,
    });
    const bot = create(UserSummarySchema, {
      id: "u_bot",
      handle: "tokuly_bot",
      displayName: "Tokuly Bot",
      bot: true,
    });

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        seenPaths.push(url.pathname);
        expect(req.headers.get("authorization")).toBe("Bearer tok_alice");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const buf = new Uint8Array(await req.arrayBuffer());

        const protoOk = (bytes: Uint8Array) =>
          new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });

        if (url.pathname === "/tokuly.chat.v1.ConversationService/ListConversations") {
          const parsed = fromBinary(ListConversationsRequestSchema, buf);
          lastFilterSeen = parsed.filter;
          const conv = create(ConversationSchema, {
            id: "c_1",
            kind: ConversationKind.DIRECT,
            name: "",
            memberCount: 2,
            members: [alice, bob],
            lastSeq: 42n,
            lastActivityAt: ts(1764580000n),
            readOnly: false,
            activeCallId: "",
            lastMessage: create(MessageSchema, {
              id: "m_42",
              conversationId: "c_1",
              seq: 42n,
              sender: bob,
              kind: MessageKind.TEXT,
              text: "渋谷に着いたよ",
              createdAt: ts(1764580000n),
            }),
            viewer: {
              role: MemberRole.MEMBER,
              requestState:
                parsed.filter === ConversationFilter.REQUESTS
                  ? RequestState.PENDING
                  : RequestState.ACCEPTED,
              unreadCount: 2,
              unreadMentionCount: 1,
              readSeq: 40n,
              pinned: true,
              muted: false,
              archived: parsed.filter === ConversationFilter.ARCHIVED,
              hidden: false,
              historyFromSeq: 0n,
              requestMessagesLeft: parsed.filter === ConversationFilter.REQUESTS ? 1 : -1,
            },
          });
          return protoOk(
            toBinary(
              ListConversationsResponseSchema,
              create(ListConversationsResponseSchema, {
                conversations: [conv],
                unread: {
                  badge: 3,
                  unreadConversations: 2,
                  pendingRequests: 1,
                  archivedUnread: 0,
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/ListFriends") {
          return protoOk(
            toBinary(
              ListFriendsResponseSchema,
              create(ListFriendsResponseSchema, {
                friends: [
                  create(FriendSchema, {
                    user: bob,
                    nickname: "ボブくん",
                    favorite: true,
                  }),
                ],
                total: 1,
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/OpenDirect") {
          const parsed = fromBinary(OpenDirectRequestSchema, buf);
          expect(parsed.userId).toBe("u_bob");
          return protoOk(
            toBinary(
              OpenDirectResponseSchema,
              create(OpenDirectResponseSchema, {
                conversation: create(ConversationSchema, {
                  id: "c_direct_bob",
                  kind: ConversationKind.DIRECT,
                  members: [alice, bob],
                  memberCount: 2,
                }),
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/CreateGroup") {
          const parsed = fromBinary(CreateGroupRequestSchema, buf);
          expect(parsed.name).toBe("Weekend Trip");
          expect(parsed.memberIds).toEqual(["u_bob", "u_charlie"]);
          return protoOk(
            toBinary(
              CreateGroupResponseSchema,
              create(CreateGroupResponseSchema, {
                conversation: create(ConversationSchema, {
                  id: "c_group_1",
                  kind: ConversationKind.GROUP,
                  name: "Weekend Trip",
                  memberCount: 3,
                }),
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.AssistService/OpenBotConversation") {
          return protoOk(
            toBinary(
              OpenBotConversationResponseSchema,
              create(OpenBotConversationResponseSchema, {
                conversation: create(ConversationSchema, {
                  id: "c_bot",
                  kind: ConversationKind.DIRECT,
                  members: [alice, bot],
                  memberCount: 2,
                }),
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.MessageService/ListMessages") {
          const parsed = fromBinary(ListMessagesRequestSchema, buf);
          expect(parsed.conversationId).toBe("c_1");
          return protoOk(
            toBinary(
              ListMessagesResponseSchema,
              create(ListMessagesResponseSchema, {
                olderCursor: "cur_older",
                hasOlder: true,
                newerCursor: "cur_newer",
                hasNewer: false,
                messages: [
                  create(MessageSchema, {
                    id: "m_1",
                    conversationId: "c_1",
                    seq: 1n,
                    sender: alice,
                    kind: MessageKind.TEXT,
                    text: "いまどこ？",
                    readCount: 1,
                    createdAt: ts(1764579000n),
                    reactions: [{ emoji: "👍", count: 1, reactedByMe: false }],
                  }),
                  create(MessageSchema, {
                    id: "m_2",
                    conversationId: "c_1",
                    seq: 2n,
                    sender: bob,
                    kind: MessageKind.TEXT,
                    text: "ハチ公前！",
                    replyTo: {
                      messageId: "m_1",
                      seq: 1n,
                      sender: alice,
                      kind: MessageKind.TEXT,
                      text: "いまどこ？",
                    },
                    createdAt: ts(1764579100n),
                  }),
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.MessageService/SendMessage") {
          const parsed = fromBinary(SendMessageRequestSchema, buf);
          lastSendText = parsed.text;
          lastClientId = parsed.clientId;
          return protoOk(
            toBinary(
              SendMessageResponseSchema,
              create(SendMessageResponseSchema, {
                message: create(MessageSchema, {
                  id: "m_new_99",
                  conversationId: parsed.conversationId,
                  seq: 99n,
                  sender: alice,
                  text: parsed.text,
                }),
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.MessageService/DeleteMessage") {
          const parsed = fromBinary(DeleteMessageRequestSchema, buf);
          lastDeletedId = parsed.messageId;
          return protoOk(
            toBinary(
              DeleteMessageResponseSchema,
              create(DeleteMessageResponseSchema, {
                message: create(MessageSchema, { id: parsed.messageId, deleted: true }),
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/MarkRead") {
          const parsed = fromBinary(MarkReadRequestSchema, buf);
          lastMarkedConv = parsed.conversationId;
          return protoOk(
            toBinary(
              MarkReadResponseSchema,
              create(MarkReadResponseSchema, {
                readSeq: 42n,
                unreadCount: 0,
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/GetConversation") {
          return protoOk(
            toBinary(
              GetConversationResponseSchema,
              create(GetConversationResponseSchema, {
                conversation: create(ConversationSchema, {
                  id: "c_1",
                  kind: ConversationKind.GROUP,
                  name: "東京チーム",
                  memberCount: 2,
                  members: [alice, bob],
                  lastSeq: 50n,
                  activeCallId: "call_live",
                  viewer: {
                    role: MemberRole.OWNER,
                    requestState: RequestState.ACCEPTED,
                    readSeq: 49n,
                    pinned: true,
                    muted: false,
                    archived: false,
                    requestMessagesLeft: -1,
                  },
                }),
                presentUserIds: ["u_alice", "u_bob"],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/ListMembers") {
          if (listMembersFail) {
            return new Response(JSON.stringify({ code: "unimplemented", message: "skip" }), {
              status: 501,
              headers: { "content-type": "application/json" },
            });
          }
          return protoOk(
            toBinary(
              ListMembersResponseSchema,
              create(ListMembersResponseSchema, {
                members: [
                  create(MemberSchema, {
                    user: alice,
                    role: MemberRole.OWNER,
                    joinedAt: ts(1764500000n),
                  }),
                  create(MemberSchema, {
                    user: bob,
                    role: MemberRole.ADMIN,
                    joinedAt: ts(1764500100n),
                  }),
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/UpdatePreferences") {
          const parsed = fromBinary(UpdatePreferencesRequestSchema, buf);
          expect(parsed.pinned).toBe(false);
          expect(parsed.muted).toBe(true);
          return protoOk(
            toBinary(UpdatePreferencesResponseSchema, create(UpdatePreferencesResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/RespondToRequest") {
          const parsed = fromBinary(RespondToRequestRequestSchema, buf);
          expect(parsed.accept).toBe(true);
          return protoOk(
            toBinary(RespondToRequestResponseSchema, create(RespondToRequestResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/LeaveConversation") {
          const parsed = fromBinary(LeaveConversationRequestSchema, buf);
          lastLeaveKind = `group:${parsed.conversationId}`;
          return protoOk(
            toBinary(LeaveConversationResponseSchema, create(LeaveConversationResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/HideConversation") {
          const parsed = fromBinary(HideConversationRequestSchema, buf);
          lastLeaveKind = `direct:${parsed.conversationId}`;
          return protoOk(
            toBinary(HideConversationResponseSchema, create(HideConversationResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.MessageService/ListSharedMedia") {
          const parsed = fromBinary(ListSharedMediaRequestSchema, buf);
          expect(parsed.filter).toBe(SharedMediaFilter.VISUAL);
          return protoOk(
            toBinary(
              ListSharedMediaResponseSchema,
              create(ListSharedMediaResponseSchema, {
                items: [
                  create(SharedMediaSchema, {
                    messageId: "m_10",
                    seq: 10n,
                    senderId: "u_bob",
                    createdAt: ts(1764570000n),
                    attachment: create(AttachmentSchema, {
                      assetId: "asset_1",
                      kind: AssetKind.IMAGE,
                      url: "https://cdn.example/photo.jpg",
                      contentType: "image/jpeg",
                      sizeBytes: 2048n,
                      fileName: "shibuya.jpg",
                    }),
                  }),
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.CallService/ListCalls") {
          const parsed = fromBinary(ListCallsRequestSchema, buf);
          return protoOk(
            toBinary(
              ListCallsResponseSchema,
              create(ListCallsResponseSchema, {
                calls: [
                  create(CallSchema, {
                    id: "call_1",
                    conversationId: "c_1",
                    startedBy: bob,
                    video: parsed.missedOnly,
                    state: CallState.ENDED,
                    endReason: parsed.missedOnly ? CallEndReason.MISSED : CallEndReason.COMPLETED,
                    durationSeconds: parsed.missedOnly ? 0 : 125,
                    startedAt: ts(1764575000n),
                    participants: [
                      { user: alice, state: CallParticipantState.MISSED },
                      { user: bob, state: CallParticipantState.JOINED },
                    ],
                  }),
                ],
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.CallService/StartCall") {
          const parsed = fromBinary(StartCallRequestSchema, buf);
          expect(parsed.conversationId).toBe("c_1");
          return protoOk(
            toBinary(
              StartCallResponseSchema,
              create(StartCallResponseSchema, {
                call: create(CallSchema, {
                  id: "call_live",
                  conversationId: "c_1",
                  startedBy: alice,
                  video: parsed.video,
                  state: CallState.RINGING,
                }),
                credentials: {
                  url: "wss://rtc.tokuly.example",
                  token: "lk_secret",
                  room: "room_c_1",
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.CallService/JoinCall") {
          return protoOk(
            toBinary(
              JoinCallResponseSchema,
              create(JoinCallResponseSchema, {
                call: create(CallSchema, {
                  id: "call_live",
                  conversationId: "c_1",
                  startedBy: bob,
                  video: false,
                  state: CallState.ACTIVE,
                }),
                credentials: {
                  url: "wss://rtc.tokuly.example",
                  token: "lk_secret_2",
                  room: "room_c_1",
                },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.CallService/GetCall") {
          const parsed = fromBinary(GetCallRequestSchema, buf);
          return protoOk(
            toBinary(
              GetCallResponseSchema,
              create(GetCallResponseSchema, {
                call: create(CallSchema, {
                  id: parsed.callId,
                  conversationId: "c_1",
                  startedBy: alice,
                  video: true,
                  state: CallState.ACTIVE,
                  endReason: CallEndReason.UNSPECIFIED,
                  durationSeconds: 0,
                  startedAt: ts(1764581000n),
                  participants: [{ user: alice, state: CallParticipantState.JOINED }],
                }),
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.chat.v1.CallService/LeaveCall") {
          const parsed = fromBinary(LeaveCallRequestSchema, buf);
          lastEndedCall = parsed.callId;
          return protoOk(
            toBinary(
              LeaveCallResponseSchema,
              create(LeaveCallResponseSchema, {
                call: create(CallSchema, {
                  id: parsed.callId,
                  state: CallState.ENDED,
                }),
              }),
            ),
          );
        }

        return new Response("not found", { status: 404 });
      },
    });
    servers.push(server);

    const origin = `http://127.0.0.1:${server.port}`;
    const store = createAuthedStore(origin);

    // 1. Conversations list across filters
    const inbox = await chatLoadConversations(["inbox"], store);
    expect(lastFilterSeen).toBe(ConversationFilter.INBOX);
    expect(inbox.error).toBe("");
    expect(inbox.unreadInbox).toBe(2);
    expect(inbox.unreadRequests).toBe(1);
    expect(inbox.conversations[0]?.title).toBe("Bob");
    expect(inbox.conversations[0]?.lastMessageText).toBe("渋谷に着いたよ");
    expect(inbox.conversations[0]?.unreadCount).toBe(2);
    assertJsonSafe(inbox);

    const reqs = await chatLoadConversations(["requests"], store);
    expect(lastFilterSeen).toBe(ConversationFilter.REQUESTS);
    expect(reqs.conversations[0]?.isRequestPending).toBe(true);

    // 2. Friends & creating direct/group/bot conversations
    const friends = await chatLoadFriends(["bob"], store);
    expect(friends.friends[0]?.nickname).toBe("ボブくん");
    assertJsonSafe(friends);

    const direct = await chatCreateConversation(["direct", "", "u_bob"], store);
    expect(direct).toEqual({
      ok: true,
      conversationId: "c_direct_bob",
      title: "Bob",
      error: "",
    });

    const group = await chatCreateConversation(
      ["group", "Weekend Trip", "u_bob, u_charlie"],
      store,
    );
    expect(group).toEqual({
      ok: true,
      conversationId: "c_group_1",
      title: "Weekend Trip",
      error: "",
    });

    const botConv = await chatCreateConversation(["bot", "", ""], store);
    expect(botConv.ok).toBe(true);
    expect(botConv.conversationId).toBe("c_bot");
    expect(botConv.title).toBe("Tokuly Bot");

    const invalidCreate = await chatCreateConversation(["direct", "", ""], store);
    expect(invalidCreate.ok).toBe(false);

    // 3. Messages, send, delete, markRead
    const msgs = await chatLoadMessages(["c_1", ""], store);
    expect(msgs.hasOlder).toBe(true);
    expect(msgs.olderCursor).toBe("cur_older");
    expect(msgs.messages).toHaveLength(2);
    expect(msgs.messages[0]?.mine).toBe(true);
    expect(msgs.messages[0]?.reactionSummary).toBe("👍 1");
    expect(msgs.messages[1]?.replyToText).toBe("いまどこ？");
    assertJsonSafe(msgs);

    const sent = await chatSendMessage(["c_1", "いま向かってる！", "m_2"], store);
    expect(sent).toEqual({ ok: true, messageId: "m_new_99", error: "" });
    expect(lastSendText).toBe("いま向かってる！");
    expect(lastClientId.length).toBeGreaterThan(0);
    expect(lastClientId.length).toBeLessThanOrEqual(64);

    const emptySend = await chatSendMessage(["c_1", "   ", ""], store);
    expect(emptySend.ok).toBe(false);

    const delRes = await chatDeleteMessage(["m_1"], store);
    expect(delRes).toEqual({ ok: true, error: "" });
    expect(lastDeletedId).toBe("m_1");

    const readRes = await chatMarkRead(["c_1", "m_2"], store);
    expect(readRes).toEqual({ ok: true, readSeq: 42, unreadCount: 0, error: "" });
    expect(lastMarkedConv).toBe("c_1");

    // 4. Conversation info (with ListMembers and fallback)
    const info = await chatLoadConversationInfo(["c_1"], store);
    expect(info.error).toBe("");
    expect(info.title).toBe("東京チーム");
    expect(info.lastSeq).toBe(50);
    expect(info.readSeq).toBe(49);
    expect(info.members[0]?.role).toBe("owner");
    expect(info.members[1]?.role).toBe("admin");
    assertJsonSafe(info);

    listMembersFail = true;
    const fallbackInfo = await chatLoadConversationInfo(["c_1"], store);
    expect(fallbackInfo.error).toBe("");
    expect(fallbackInfo.members).toHaveLength(2);

    // 5. Preferences, request response, leave/hide, shared media
    expect(await chatUpdatePreferences(["c_1", false, true, false], store)).toEqual({
      ok: true,
      error: "",
    });
    expect(await chatRespondRequest(["c_1", true], store)).toEqual({ ok: true, error: "" });
    expect(await chatLeaveConversation(["c_1", "group"], store)).toEqual({ ok: true, error: "" });
    expect(lastLeaveKind).toBe("group:c_1");
    expect(await chatLeaveConversation(["c_2", "direct"], store)).toEqual({ ok: true, error: "" });
    expect(lastLeaveKind).toBe("direct:c_2");

    const media = await chatLoadSharedMedia(["c_1", "visual"], store);
    expect(media.items).toHaveLength(1);
    expect(media.items[0]?.fileName).toBe("shibuya.jpg");
    expect(media.items[0]?.sizeLabel).toBe("2 KB");
    assertJsonSafe(media);

    // 6. Calls list, start, join, detail, end + runForget()
    const missedCalls = await chatLoadCalls(["missed"], store);
    expect(missedCalls.calls).toHaveLength(1);
    expect(missedCalls.calls[0]?.missed).toBe(true);
    assertJsonSafe(missedCalls);

    const startedCall = await chatStartCall(["c_1", true], store);
    expect(startedCall).toEqual({
      ok: true,
      callId: "call_live",
      conversationId: "c_1",
      roomName: "room_c_1",
      livekitUrl: "wss://rtc.tokuly.example",
      video: true,
      error: "",
    });

    const callDetail = await chatLoadCallDetail(["call_live"], store);
    expect(callDetail.roomName).toBe("room_c_1");
    expect(callDetail.livekitUrl).toBe("wss://rtc.tokuly.example");
    expect(callDetail.participants).toHaveLength(1);
    assertJsonSafe(callDetail);

    const joined = await chatJoinCall(["call_live"], store);
    expect(joined.ok).toBe(true);
    expect(joined.roomName).toBe("room_c_1");

    // Verify runForget clears in-memory caches cleanly
    expect(getChatCacheStatsForTests().activeCalls).toBe(1);
    runForget();
    expect(getChatCacheStatsForTests()).toEqual({ conversations: 0, activeCalls: 0 });

    const ended = await chatEndCall(["call_live"], store);
    expect(ended).toEqual({ ok: true, error: "" });
    expect(lastEndedCall).toBe("call_live");
    expect(seenPaths.length).toBeGreaterThan(10);
  });

  it("maps Tokuly minor/privacy and capability error codes cleanly", async () => {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.chat.v1.ConversationService/OpenDirect") {
          return new Response(
            JSON.stringify({ code: "permission_denied", message: "privacy blocked" }),
            {
              status: 403,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "DM_NOT_ALLOWED",
              },
            },
          );
        }
        if (url.pathname === "/tokuly.chat.v1.CallService/StartCall") {
          return new Response(
            JSON.stringify({ code: "permission_denied", message: "call blocked" }),
            {
              status: 403,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "CALL_NOT_ALLOWED",
              },
            },
          );
        }
        if (url.pathname === "/tokuly.chat.v1.MessageService/SendMessage") {
          return new Response(
            JSON.stringify({ code: "failed_precondition", message: "request pending" }),
            {
              status: 412,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "REQUEST_PENDING",
              },
            },
          );
        }
        return new Response(JSON.stringify({ code: "not_found", message: "missing" }), {
          status: 404,
          headers: {
            "content-type": "application/json",
            "x-tokuly-error": "CONVERSATION_NOT_FOUND",
          },
        });
      },
    });
    servers.push(server);

    const store = createAuthedStore(`http://127.0.0.1:${server.port}`);

    const dmBlocked = await chatCreateConversation(["direct", "", "u_stranger"], store);
    expect(dmBlocked.ok).toBe(false);
    expect(dmBlocked.error).toBe("相手のプライバシー設定によりチャットを開始できません。");

    const callBlocked = await chatStartCall(["c_minor", false], store);
    expect(callBlocked.ok).toBe(false);
    expect(callBlocked.error).toBe("相手のプライバシー設定により発信できません。");

    const reqLimit = await chatSendMessage(["c_minor", "hi", ""], store);
    expect(reqLimit.ok).toBe(false);
    expect(reqLimit.error).toBe("相手がリクエストを承認するまで操作が制限されています。");

    const missingInfo = await chatLoadConversationInfo(["c_missing"], store);
    expect(missingInfo.error).toBe("会話が見つかりませんでした。");
  });

  it("rethrows Exact build-time bake errors instead of swallowing them", async () => {
    const store = createAuthedStore("http://127.0.0.1:9999");
    globalThis.fetch = (async () => {
      throw Object.assign(new Error("bake stop"), { code: "bake" });
    }) as unknown as typeof fetch;

    await expect(chatLoadConversations(["inbox"], store)).rejects.toMatchObject({ code: "bake" });
    await expect(chatSendMessage(["c_1", "hello", ""], store)).rejects.toMatchObject({
      code: "bake",
    });
    await expect(chatStartCall(["c_1", false], store)).rejects.toMatchObject({ code: "bake" });
  });
});
