import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { Relationship } from "../../../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import {
  CancelFriendRequestRequestSchema,
  CancelFriendRequestResponseSchema,
  FriendRequestDirection,
  FriendSource,
  GetMyInviteResponseSchema,
  ListFriendRequestsRequestSchema,
  ListFriendRequestsResponseSchema,
  ListFriendsRequestSchema,
  ListFriendsResponseSchema,
  ListSuggestionsRequestSchema,
  ListSuggestionsResponseSchema,
  RemoveFriendRequestSchema,
  RemoveFriendResponseSchema,
  ResetMyInviteResponseSchema,
  RespondFriendRequestRequestSchema,
  RespondFriendRequestResponseSchema,
  SendFriendRequestRequestSchema,
  SendFriendRequestResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/social/v1/social_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { friendsHandlers, getFriendsRuntimeSnapshotForTests } from "../features/friends.ts";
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
  token = "tok_test",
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
      sessionId: "sess_1",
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

describe("friends data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports the complete set of uniquely prefixed friendsHandlers", () => {
    expect(Object.keys(friendsHandlers).sort()).toEqual([
      "friendsAcceptRequest",
      "friendsCreateInvite",
      "friendsDeclineRequest",
      "friendsLoadList",
      "friendsLoadRequests",
      "friendsLoadSuggestions",
      "friendsRemoveFriend",
      "friendsSendRequest",
    ]);
  });

  it("loads friends, requests, suggestions, invites and executes mutations via Connect protobuf", async () => {
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    let inviteResetCount = 0;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.social.v1.FriendService/ListFriends") {
          const decoded = fromBinary(ListFriendsRequestSchema, raw);
          calls.push({ path: url.pathname, body: { query: decoded.query } });
          const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
          const bytes = toBinary(
            ListFriendsResponseSchema,
            create(ListFriendsResponseSchema, {
              total: 2,
              friends: [
                {
                  user: {
                    id: "u_alice",
                    handle: "alice",
                    displayName: "Alice",
                    avatar: { url: "https://cdn.example/alice.png" },
                    verified: true,
                    deleted: false,
                    bot: false,
                  },
                  friendsSince: ts,
                  nickname: "アリちゃん",
                  favorite: true,
                  bestFriendRank: 1,
                  muted: false,
                  status: { emoji: "☕", text: "カフェなう" },
                  online: true,
                  lastSeenAt: ts,
                },
                {
                  user: {
                    id: "u_bob",
                    handle: "bob",
                    displayName: "",
                    verified: false,
                    deleted: false,
                    bot: false,
                  },
                  nickname: "",
                  favorite: false,
                  bestFriendRank: 0,
                  muted: true,
                  online: false,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/ListFriendRequests") {
          const decoded = fromBinary(ListFriendRequestsRequestSchema, raw);
          calls.push({ path: url.pathname, body: { direction: decoded.direction } });
          const ts = create(TimestampSchema, { seconds: 1700001200n, nanos: 0 });
          const bytes =
            decoded.direction === FriendRequestDirection.INCOMING
              ? toBinary(
                  ListFriendRequestsResponseSchema,
                  create(ListFriendRequestsResponseSchema, {
                    incomingCount: 1,
                    requests: [
                      {
                        id: "req_in_1",
                        from: {
                          id: "u_carol",
                          handle: "carol",
                          displayName: "Carol",
                        },
                        source: FriendSource.QR,
                        message: "学校で会ったよ！",
                        createdAt: ts,
                        mutualFriendCount: 3,
                        mutualFriends: [
                          { id: "u_alice", handle: "alice", displayName: "Alice" },
                          { id: "u_bob", handle: "bob", displayName: "Bob" },
                        ],
                      },
                    ],
                  }),
                )
              : toBinary(
                  ListFriendRequestsResponseSchema,
                  create(ListFriendRequestsResponseSchema, {
                    incomingCount: 1,
                    requests: [
                      {
                        id: "req_out_1",
                        to: {
                          id: "u_dave",
                          handle: "dave",
                          displayName: "Dave",
                        },
                        source: FriendSource.HANDLE,
                        message: "",
                        createdAt: ts,
                        mutualFriendCount: 0,
                        mutualFriends: [],
                      },
                    ],
                  }),
                );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/SendFriendRequest") {
          const decoded = fromBinary(SendFriendRequestRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              targetCase: decoded.target.case,
              targetValue: decoded.target.value,
              source: decoded.source,
              message: decoded.message,
            },
          });
          const autoAccepted = decoded.target.value === "cross_user";
          const bytes = toBinary(
            SendFriendRequestResponseSchema,
            create(SendFriendRequestResponseSchema, {
              relationship: autoAccepted ? Relationship.FRIENDS : Relationship.REQUEST_SENT,
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/RespondFriendRequest") {
          const decoded = fromBinary(RespondFriendRequestRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { requestId: decoded.requestId, accept: decoded.accept },
          });
          const bytes = toBinary(
            RespondFriendRequestResponseSchema,
            create(RespondFriendRequestResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/CancelFriendRequest") {
          const decoded = fromBinary(CancelFriendRequestRequestSchema, raw);
          calls.push({ path: url.pathname, body: { requestId: decoded.requestId } });
          const bytes = toBinary(
            CancelFriendRequestResponseSchema,
            create(CancelFriendRequestResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/RemoveFriend") {
          const decoded = fromBinary(RemoveFriendRequestSchema, raw);
          calls.push({ path: url.pathname, body: { userId: decoded.userId } });
          const bytes = toBinary(
            RemoveFriendResponseSchema,
            create(RemoveFriendResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/ListSuggestions") {
          const decoded = fromBinary(ListSuggestionsRequestSchema, raw);
          calls.push({ path: url.pathname, body: { limit: decoded.limit } });
          const bytes = toBinary(
            ListSuggestionsResponseSchema,
            create(ListSuggestionsResponseSchema, {
              suggestions: [
                {
                  user: { id: "u_erin", handle: "erin", displayName: "Erin" },
                  reason: "SAME_SCHOOL",
                  mutualFriendCount: 1,
                  mutualFriends: [{ id: "u_alice", handle: "alice", displayName: "Alice" }],
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/GetMyInvite") {
          const bytes = toBinary(
            GetMyInviteResponseSchema,
            create(GetMyInviteResponseSchema, {
              invite: {
                code: "TOKULY123",
                url: "https://tokuly.example/invite/TOKULY123",
                introCount: 4,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/ResetMyInvite") {
          inviteResetCount += 1;
          const bytes = toBinary(
            ResetMyInviteResponseSchema,
            create(ResetMyInviteResponseSchema, {
              invite: {
                code: `NEWCODE${inviteResetCount}`,
                url: `https://tokuly.example/invite/NEWCODE${inviteResetCount}`,
                introCount: 4,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        return new Response("not found", { status: 404 });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      const listRes = await friendsHandlers.friendsLoadList([1, "ali"], store);
      assertJsonSafeFlatValue(listRes);
      expect(listRes.error).toBe("");
      expect(listRes.total).toBe(2);
      expect(listRes.friends).toHaveLength(2);
      expect(listRes.friends[0]).toMatchObject({
        userId: "u_alice",
        handle: "alice",
        displayName: "Alice",
        nickname: "アリちゃん",
        bestFriendRank: 1,
        online: true,
        statusEmoji: "☕",
        statusText: "カフェなう",
      });
      expect(listRes.friends[1]?.displayName).toBe("@bob");
      expect(calls[0]?.body).toEqual({ query: "ali" });

      // Load full list to populate runtimeState.friendIds
      await friendsHandlers.friendsLoadList([1, ""], store);
      expect(getFriendsRuntimeSnapshotForTests().friendIds).toEqual(["u_alice", "u_bob"]);

      const reqRes = await friendsHandlers.friendsLoadRequests([1], store);
      assertJsonSafeFlatValue(reqRes);
      expect(reqRes.error).toBe("");
      expect(reqRes.incomingCount).toBe(1);
      expect(reqRes.incoming[0]).toMatchObject({
        id: "req_in_1",
        direction: "incoming",
        handle: "carol",
        sourceLabel: "QRコード",
        mutualCount: 3,
        mutualNames: "Alice、Bobほか1人と共通のともだち",
      });
      expect(reqRes.outgoing[0]).toMatchObject({
        id: "req_out_1",
        direction: "outgoing",
        handle: "dave",
      });

      const sendHandleRes = await friendsHandlers.friendsSendRequest(
        ["@alice_new", "handle", "よろしく！"],
        store,
      );
      assertJsonSafeFlatValue(sendHandleRes);
      expect(sendHandleRes).toEqual({ ok: true, status: "requested", error: "" });
      expect(calls.at(-1)?.body).toEqual({
        targetCase: "handle",
        targetValue: "alice_new",
        source: FriendSource.HANDLE,
        message: "よろしく！",
      });

      const sendCrossRes = await friendsHandlers.friendsSendRequest(
        ["cross_user", "suggestion", ""],
        store,
      );
      expect(sendCrossRes).toEqual({ ok: true, status: "friends", error: "" });
      expect(calls.at(-1)?.body).toEqual({
        targetCase: "userId",
        targetValue: "cross_user",
        source: FriendSource.SUGGESTION,
        message: "",
      });

      const acceptRes = await friendsHandlers.friendsAcceptRequest(["req_in_1"], store);
      expect(acceptRes).toEqual({ ok: true, error: "" });
      expect(calls.at(-1)?.body).toEqual({ requestId: "req_in_1", accept: true });

      const declineRes = await friendsHandlers.friendsDeclineRequest(
        ["req_in_1", "incoming"],
        store,
      );
      expect(declineRes).toEqual({ ok: true, error: "" });
      expect(calls.at(-1)?.body).toEqual({ requestId: "req_in_1", accept: false });

      const cancelRes = await friendsHandlers.friendsDeclineRequest(
        ["req_out_1", "outgoing"],
        store,
      );
      expect(cancelRes).toEqual({ ok: true, error: "" });
      expect(calls.at(-1)?.path).toBe("/tokuly.social.v1.FriendService/CancelFriendRequest");

      const removeRes = await friendsHandlers.friendsRemoveFriend(["u_bob"], store);
      expect(removeRes).toEqual({ ok: true, error: "" });
      expect(getFriendsRuntimeSnapshotForTests().friendIds).toEqual(["u_alice"]);

      const sugRes = await friendsHandlers.friendsLoadSuggestions([1, 99], store);
      assertJsonSafeFlatValue(sugRes);
      expect(sugRes.error).toBe("");
      expect(calls.at(-1)?.body).toEqual({ limit: 50 });
      expect(sugRes.suggestions[0]).toMatchObject({
        userId: "u_erin",
        handle: "erin",
        reason: "SAME_SCHOOL",
        reasonLabel: "同じ学校",
        mutualNames: "Aliceと共通のともだち",
      });

      const inviteRes = await friendsHandlers.friendsCreateInvite([1, false], store);
      assertJsonSafeFlatValue(inviteRes);
      expect(inviteRes).toEqual({
        code: "TOKULY123",
        url: "https://tokuly.example/invite/TOKULY123",
        introCount: 4,
        error: "",
      });

      const resetRes = await friendsHandlers.friendsCreateInvite([1, true], store);
      expect(resetRes).toEqual({
        code: "NEWCODE1",
        url: "https://tokuly.example/invite/NEWCODE1",
        introCount: 4,
        error: "",
      });

      // Verify runForget clears runtime state cleanly
      expect(getFriendsRuntimeSnapshotForTests().lastInviteCode).toBe("NEWCODE1");
      runForget();
      expect(getFriendsRuntimeSnapshotForTests()).toEqual({
        accountId: "",
        friendIds: [],
        incomingCount: 0,
        lastInviteCode: "",
        lastInviteUrl: "",
      });
    } finally {
      server.stop(true);
    }
  });

  it("handles unauthenticated store, localized Tokuly error codes, validation, and offline failures cleanly", async () => {
    const emptyStore = createMemoryStore();
    const unauthList = await friendsHandlers.friendsLoadList([1, ""], emptyStore);
    assertJsonSafeFlatValue(unauthList);
    expect(unauthList.friends).toEqual([]);
    expect(unauthList.error.length).toBeGreaterThan(0);

    const unauthReq = await friendsHandlers.friendsLoadRequests([1], emptyStore);
    expect(unauthReq.error.length).toBeGreaterThan(0);

    const unauthSug = await friendsHandlers.friendsLoadSuggestions([1, 20], emptyStore);
    expect(unauthSug.error.length).toBeGreaterThan(0);

    const unauthInvite = await friendsHandlers.friendsCreateInvite([1, false], emptyStore);
    expect(unauthInvite.error.length).toBeGreaterThan(0);

    const emptyTarget = await friendsHandlers.friendsSendRequest(["  @", "handle", ""], emptyStore);
    expect(emptyTarget.ok).toBe(false);
    expect(emptyTarget.error.length).toBeGreaterThan(0);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.social.v1.FriendService/SendFriendRequest") {
          return new Response(
            JSON.stringify({ code: "already_exists", message: "ALREADY_FRIENDS" }),
            {
              status: 409,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "ALREADY_FRIENDS",
              },
            },
          );
        }
        return new Response(JSON.stringify({ code: "not_found", message: "USER_NOT_FOUND" }), {
          status: 404,
          headers: {
            "content-type": "application/json",
            "x-tokuly-error": "USER_NOT_FOUND",
          },
        });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      const alreadyRes = await friendsHandlers.friendsSendRequest(["alice", "handle", ""], store);
      expect(alreadyRes).toEqual({
        ok: false,
        status: "",
        error: "すでにともだちです。",
      });

      const removeNotFound = await friendsHandlers.friendsRemoveFriend(["missing_u"], store);
      expect(removeNotFound).toEqual({
        ok: false,
        error: "ユーザーが見つかりませんでした。",
      });
    } finally {
      server.stop(true);
    }
  });

  it("rethrows Exact bake errors instead of swallowing them", async () => {
    const store = createAuthedStore("http://127.0.0.1:9");
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw Object.assign(new Error("bake boundary"), { code: "bake" });
    }) as unknown as typeof fetch;

    try {
      await expect(friendsHandlers.friendsLoadList([1, ""], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(friendsHandlers.friendsLoadRequests([1], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        friendsHandlers.friendsSendRequest(["alice", "handle", ""], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(friendsHandlers.friendsAcceptRequest(["req_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        friendsHandlers.friendsDeclineRequest(["req_1", "incoming"], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(friendsHandlers.friendsRemoveFriend(["u_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(friendsHandlers.friendsLoadSuggestions([1, 20], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(friendsHandlers.friendsCreateInvite([1, false], store)).rejects.toMatchObject({
        code: "bake",
      });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
