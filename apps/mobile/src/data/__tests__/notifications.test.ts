import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import type { Store } from "../../../app.contract.d.ts";
import {
  ClearNotificationsRequestSchema,
  ClearNotificationsResponseSchema,
  DeleteNotificationsRequestSchema,
  DeleteNotificationsResponseSchema,
  GetPreferencesResponseSchema,
  ListMutedUsersResponseSchema,
  ListNotificationsRequestSchema,
  ListNotificationsResponseSchema,
  MarkReadRequestSchema,
  MarkReadResponseSchema,
  MuteUserRequestSchema,
  MuteUserResponseSchema,
  PausePushRequestSchema,
  PausePushResponseSchema,
  PushPreview,
  ResumePushResponseSchema,
  UnmuteUserRequestSchema,
  UnmuteUserResponseSchema,
  UpdatePreferencesRequestSchema,
  UpdatePreferencesResponseSchema,
} from "../../../gen/tokuly/notify/v1/notify_pb.ts";
import { notificationsHandlers, resolveNotificationTarget } from "../features/notifications.ts";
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

describe("notifications feature data handlers", () => {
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

  it("loads inbox, resolves targets safely, and marks read / deletes / clears read", async () => {
    let listCalls = 0;
    const deletedIds: string[] = [];
    let readIds = new Set<string>(["n_read"]);
    const pushPreview = PushPreview.UNSPECIFIED;

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_alice");
        const buf = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.notify.v1.InboxService/ListNotifications") {
          listCalls += 1;
          const reqMsg = fromBinary(ListNotificationsRequestSchema, buf);
          const allItems = [
            {
              id: "n_chat",
              kind: "chat.message",
              category: "chat",
              actor: {
                id: "u_bob",
                handle: "bob",
                displayName: "Bob",
                avatarVideoUrl: "",
                verified: false,
                deleted: false,
                bot: false,
              },
              title: "Bobからメッセージ",
              body: "いまどこ？",
              imageUrl: "",
              path: "/chat/room_1",
              collapseKey: "chat:room_1",
              groupCount: 3,
              read: readIds.has("n_chat"),
              occurredAt: { seconds: 1_760_000_000n, nanos: 0 },
              dataJson: '{"roomId":"room_1"}',
              urgent: false,
              actorUnnamed: false,
            },
            {
              id: "n_ext",
              kind: "system.promo",
              category: "system",
              title: "外部のお知らせ",
              body: "外部リンクです",
              imageUrl: "",
              path: "https://external.example/offer",
              collapseKey: "",
              groupCount: 1,
              read: readIds.has("n_ext"),
              occurredAt: { seconds: 1_760_000_100n, nanos: 0 },
              dataJson: "",
              urgent: true,
              actorUnnamed: true,
            },
            {
              id: "n_read",
              kind: "community.reply",
              category: "community",
              title: "コミュニティに返信",
              body: "いいね！",
              imageUrl: "",
              path: "/c/comm1/t/post9",
              collapseKey: "",
              groupCount: 1,
              read: readIds.has("n_read"),
              occurredAt: { seconds: 1_759_990_000n, nanos: 0 },
              dataJson: "",
              urgent: false,
              actorUnnamed: false,
            },
          ].filter((n) => !deletedIds.includes(n.id));

          const filtered = allItems.filter((n) => {
            if (reqMsg.unreadOnly && n.read) return false;
            if (reqMsg.category && n.category !== reqMsg.category) return false;
            return true;
          });
          const unreadTotal = allItems.filter((n) => !n.read).length;

          return protoResponse(
            toBinary(
              ListNotificationsResponseSchema,
              create(ListNotificationsResponseSchema, {
                notifications: filtered,
                page: { nextCursor: "", hasMore: false },
                unread: { total: unreadTotal, byCategory: {} },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.InboxService/MarkRead") {
          const reqMsg = fromBinary(MarkReadRequestSchema, buf);
          let marked = 0;
          if (reqMsg.target.case === "ids") {
            for (const id of reqMsg.target.value.ids) {
              if (!readIds.has(id)) {
                readIds.add(id);
                marked += 1;
              }
            }
          } else if (reqMsg.target.case === "upToId" || reqMsg.target.case === "all") {
            for (const id of ["n_chat", "n_ext", "n_read"]) {
              if (!readIds.has(id)) {
                readIds.add(id);
                marked += 1;
              }
            }
          }
          const unreadTotal = ["n_chat", "n_ext", "n_read"].filter(
            (id) => !deletedIds.includes(id) && !readIds.has(id),
          ).length;
          return protoResponse(
            toBinary(
              MarkReadResponseSchema,
              create(MarkReadResponseSchema, {
                markedCount: marked,
                unread: { total: unreadTotal, byCategory: {} },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.InboxService/DeleteNotifications") {
          const reqMsg = fromBinary(DeleteNotificationsRequestSchema, buf);
          deletedIds.push(...reqMsg.notificationIds);
          return protoResponse(
            toBinary(
              DeleteNotificationsResponseSchema,
              create(DeleteNotificationsResponseSchema, {
                deletedCount: reqMsg.notificationIds.length,
                unread: { total: 0, byCategory: {} },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.InboxService/ClearNotifications") {
          const reqMsg = fromBinary(ClearNotificationsRequestSchema, buf);
          expect(reqMsg.readOnly).toBe(true);
          return protoResponse(
            toBinary(
              ClearNotificationsResponseSchema,
              create(ClearNotificationsResponseSchema, {
                deletedCount: 1,
                unread: { total: 0, byCategory: {} },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.PreferencesService/GetPreferences") {
          return protoResponse(
            toBinary(
              GetPreferencesResponseSchema,
              create(GetPreferencesResponseSchema, {
                preferences: {
                  categories: [],
                  quietHours: { enabled: false, startMinute: 1320, endMinute: 420 },
                  pushPause: { paused: false },
                  timeZone: "Asia/Tokyo",
                  quietNow: false,
                  pushPreview,
                },
              }),
            ),
          );
        }

        return connectErrorResponse(404, "not_found", "Unknown");
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = seedAuthedStore(origin);

    const inbox = await notificationsHandlers.notificationsLoadInbox(["all", "", false, 1], store);
    expect(inbox.error).toBe("");
    expect(inbox.items).toHaveLength(3);
    expect(inbox.unreadTotal).toBe(2);
    expect(inbox.newestId).toBe("n_chat");
    expect(inbox.items[0]?.targetRoute).toBe("/chat/room_1");
    expect(inbox.items[1]?.actorDisplayName).toBe("だれか");
    expect(inbox.items[1]?.urgent).toBe(true);
    expect(inbox.items[2]?.targetRoute).toBe("/community/comm1");
    expect(listCalls).toBe(1);

    // Cache hit for detail + minor blocks external URL.
    const detailMinor = await notificationsHandlers.notificationsLoadDetail(
      ["n_ext", true, 1],
      store,
    );
    expect(detailMinor.found).toBe(true);
    expect(detailMinor.externalBlocked).toBe(true);
    expect(detailMinor.targetKind).toBe("blocked");
    expect(detailMinor.targetUrl).toBe("");
    expect(listCalls).toBe(1);

    // Adult sees external URL.
    const detailAdult = await notificationsHandlers.notificationsLoadDetail(
      ["n_ext", false, 1],
      store,
    );
    expect(detailAdult.externalBlocked).toBe(false);
    expect(detailAdult.targetKind).toBe("external");
    expect(detailAdult.targetUrl).toBe("https://external.example/offer");

    // Mark one read updates cache + server.
    const markOne = await notificationsHandlers.notificationsMarkRead(["n_chat"], store);
    expect(markOne).toEqual({ ok: true, affectedCount: 1, unreadTotal: 1, error: "" });
    const cachedAfterRead = await notificationsHandlers.notificationsLoadDetail(
      ["n_chat", false, 1],
      store,
    );
    expect(cachedAfterRead.read).toBe(true);

    // Unread filter returns remaining unread entry.
    const unreadInbox = await notificationsHandlers.notificationsLoadInbox(
      ["unread", "", false, 1],
      store,
    );
    expect(unreadInbox.items.map((i) => i.id)).toEqual(["n_ext"]);

    // Mark all read up to n_chat.
    const markAll = await notificationsHandlers.notificationsMarkAllRead(["n_chat", ""], store);
    expect(markAll).toEqual({ ok: true, affectedCount: 1, unreadTotal: 0, error: "" });

    // Delete & clear read.
    const del = await notificationsHandlers.notificationsDelete(["n_ext"], store);
    expect(del.ok).toBe(true);
    const cleared = await notificationsHandlers.notificationsClearRead([""], store);
    expect(cleared).toEqual({ ok: true, affectedCount: 1, unreadTotal: 0, error: "" });

    // runForget clears detailCache, forcing a fresh RPC fetch on next detail load.
    readIds = new Set();
    runForget();
    const listCallsBefore = listCalls;
    const reloadedDetail = await notificationsHandlers.notificationsLoadDetail(
      ["n_chat", false, 1],
      store,
    );
    expect(listCalls).toBe(listCallsBefore + 1);
    expect(reloadedDetail.found).toBe(true);
    expect(reloadedDetail.read).toBe(false);
  });

  it("loads and updates preferences, enforces minor lock-screen safety, and manages muted users", async () => {
    let preview = PushPreview.UNSPECIFIED;
    let quietEnabled = false;
    let startMinute = 22 * 60;
    let endMinute = 7 * 60;
    let paused = false;
    const categories = [
      {
        category: "chat",
        label: "チャット",
        description: "新しいメッセージ",
        inbox: true,
        push: true,
        inboxLocked: false,
      },
      {
        category: "system",
        label: "システム",
        description: "セキュリティのお知らせ",
        inbox: true,
        push: true,
        inboxLocked: true,
      },
    ];
    let mutedUsers = [
      {
        user: {
          id: "u_noisy",
          handle: "noisy",
          displayName: "Noisy",
          avatarVideoUrl: "",
          verified: false,
          deleted: false,
          bot: false,
        },
        mutedAt: { seconds: 1_760_000_000n, nanos: 0 },
      },
    ];

    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const buf = new Uint8Array(await req.arrayBuffer());

        const prefsPayload = () => ({
          categories,
          quietHours: { enabled: quietEnabled, startMinute, endMinute },
          pushPause: { paused, until: paused ? { seconds: 1_760_003_600n, nanos: 0 } : undefined },
          timeZone: "Asia/Tokyo",
          quietNow: quietEnabled,
          pushPreview: preview,
        });

        if (url.pathname === "/tokuly.notify.v1.PreferencesService/GetPreferences") {
          return protoResponse(
            toBinary(
              GetPreferencesResponseSchema,
              create(GetPreferencesResponseSchema, { preferences: prefsPayload() }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.PreferencesService/UpdatePreferences") {
          const reqMsg = fromBinary(UpdatePreferencesRequestSchema, buf);
          for (const ch of reqMsg.categories) {
            const cat = categories.find((c) => c.category === ch.category);
            if (!cat) {
              return connectErrorResponse(400, "invalid_argument", "unknown", "CATEGORY_UNKNOWN");
            }
            if (cat.inboxLocked && ch.inbox === false) {
              return connectErrorResponse(400, "failed_precondition", "locked", "CATEGORY_LOCKED");
            }
            if (ch.inbox !== undefined) cat.inbox = ch.inbox;
            if (ch.push !== undefined) cat.push = ch.push;
          }
          if (reqMsg.quietHours) {
            if (reqMsg.quietHours.startMinute === reqMsg.quietHours.endMinute) {
              return connectErrorResponse(
                400,
                "invalid_argument",
                "same minute",
                "QUIET_HOURS_INVALID",
              );
            }
            quietEnabled = reqMsg.quietHours.enabled;
            startMinute = reqMsg.quietHours.startMinute;
            endMinute = reqMsg.quietHours.endMinute;
          }
          if (reqMsg.pushPreview !== PushPreview.UNSPECIFIED) {
            preview = reqMsg.pushPreview;
          }
          return protoResponse(
            toBinary(
              UpdatePreferencesResponseSchema,
              create(UpdatePreferencesResponseSchema, { preferences: prefsPayload() }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.PreferencesService/PausePush") {
          const reqMsg = fromBinary(PausePushRequestSchema, buf);
          expect(reqMsg.durationSeconds).toBe(3600);
          paused = true;
          return protoResponse(
            toBinary(
              PausePushResponseSchema,
              create(PausePushResponseSchema, { preferences: prefsPayload() }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.PreferencesService/ResumePush") {
          paused = false;
          return protoResponse(
            toBinary(
              ResumePushResponseSchema,
              create(ResumePushResponseSchema, { preferences: prefsPayload() }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.PreferencesService/ListMutedUsers") {
          return protoResponse(
            toBinary(
              ListMutedUsersResponseSchema,
              create(ListMutedUsersResponseSchema, {
                users: mutedUsers,
                page: { nextCursor: "", hasMore: false },
              }),
            ),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.PreferencesService/MuteUser") {
          const reqMsg = fromBinary(MuteUserRequestSchema, buf);
          mutedUsers.push({
            user: {
              id: reqMsg.userId,
              handle: reqMsg.userId,
              displayName: reqMsg.userId,
              avatarVideoUrl: "",
              verified: false,
              deleted: false,
              bot: false,
            },
            mutedAt: { seconds: 1_760_000_000n, nanos: 0 },
          });
          return protoResponse(
            toBinary(MuteUserResponseSchema, create(MuteUserResponseSchema, {})),
          );
        }

        if (url.pathname === "/tokuly.notify.v1.PreferencesService/UnmuteUser") {
          const reqMsg = fromBinary(UnmuteUserRequestSchema, buf);
          mutedUsers = mutedUsers.filter((u) => u.user.id !== reqMsg.userId);
          return protoResponse(
            toBinary(UnmuteUserResponseSchema, create(UnmuteUserResponseSchema, {})),
          );
        }

        return connectErrorResponse(404, "not_found", "Unknown");
      },
    });

    const origin = `http://127.0.0.1:${server.port}`;
    const store = seedAuthedStore(origin);

    // Minor defaults UNSPECIFIED preview to SENDER_ONLY (2), adult to FULL (1).
    const minorPrefs = await notificationsHandlers.notificationsLoadPrefs([true, 1], store);
    expect(minorPrefs.pushPreview).toBe(PushPreview.SENDER_ONLY);
    expect(minorPrefs.quietStartLabel).toBe("22:00");
    expect(minorPrefs.quietEndLabel).toBe("07:00");

    const adultPrefs = await notificationsHandlers.notificationsLoadPrefs([false, 1], store);
    expect(adultPrefs.pushPreview).toBe(PushPreview.FULL);

    // Minor cannot switch pushPreview to FULL.
    const minorBlocked = await notificationsHandlers.notificationsUpdatePrefs(
      ["push_preview", "", false, PushPreview.FULL, 0, true],
      store,
    );
    expect(minorBlocked.ok).toBe(false);
    expect(minorBlocked.error).toContain("未成年保護モード");

    // Minor CAN switch pushPreview to HIDDEN.
    const minorHidden = await notificationsHandlers.notificationsUpdatePrefs(
      ["push_preview", "", false, PushPreview.HIDDEN, 0, true],
      store,
    );
    expect(minorHidden).toEqual({ ok: true, error: "" });

    // Quiet hours validation rejects identical start and end.
    const badQuiet = await notificationsHandlers.notificationsUpdatePrefs(
      ["quiet_hours", "", true, 1320, 1320, false],
      store,
    );
    expect(badQuiet.ok).toBe(false);

    // Valid quiet hours & category toggle.
    const goodQuiet = await notificationsHandlers.notificationsUpdatePrefs(
      ["quiet_hours", "", true, 1380, 420, false],
      store,
    );
    expect(goodQuiet).toEqual({ ok: true, error: "" });

    const lockedCat = await notificationsHandlers.notificationsUpdatePrefs(
      ["category_inbox", "system", false, 0, 0, false],
      store,
    );
    expect(lockedCat.ok).toBe(false);
    expect(lockedCat.error).toContain("オフにできません");

    // Pause and resume push.
    expect(await notificationsHandlers.notificationsPausePush([3600], store)).toEqual({
      ok: true,
      error: "",
    });
    const whilePaused = await notificationsHandlers.notificationsLoadPrefs([false, 1], store);
    expect(whilePaused.pushPaused).toBe(true);
    expect(whilePaused.quietNow).toBe(true);
    expect(whilePaused.pushPauseUntilLabel).not.toBe("");

    expect(await notificationsHandlers.notificationsResumePush([], store)).toEqual({
      ok: true,
      error: "",
    });

    // Muted users lifecycle.
    const muted = await notificationsHandlers.notificationsLoadMutedUsers([1], store);
    expect(muted.users.map((u) => u.userId)).toEqual(["u_noisy"]);
    expect((await notificationsHandlers.notificationsMuteUser(["u_spam"], store)).ok).toBe(true);
    expect((await notificationsHandlers.notificationsUnmuteUser(["u_noisy"], store)).ok).toBe(true);
    const mutedAfter = await notificationsHandlers.notificationsLoadMutedUsers([1], store);
    expect(mutedAfter.users.map((u) => u.userId)).toEqual(["u_spam"]);
  });

  it("handles offline/unauthenticated errors safely and rethrows bake signals", async () => {
    const unauthedStore = createMemoryStore();
    const res = await notificationsHandlers.notificationsLoadInbox(
      ["all", "", false, 1],
      unauthedStore,
    );
    expect(res.items).toEqual([]);
    expect(res.error).not.toBe("");

    const prefsRes = await notificationsHandlers.notificationsLoadPrefs([false, 1], unauthedStore);
    expect(prefsRes.categories).toEqual([]);
    expect(prefsRes.error).not.toBe("");

    const target = resolveNotificationTarget(
      "notes.like",
      "/notes/abc",
      "https://tokuly.app",
      true,
    );
    expect(target).toEqual({
      targetRoute: "/notes/abc",
      targetUrl: "",
      targetKind: "app",
      externalBlocked: false,
    });

    // Verify bake error propagation when fetch rejects with { code: "bake" }.
    const authedStore = seedAuthedStore("http://127.0.0.1:9");
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw { code: "bake", message: "bake abort" };
    }) as unknown as typeof fetch;
    try {
      await expect(
        notificationsHandlers.notificationsLoadInbox(["all", "", false, 1], authedStore),
      ).rejects.toEqual({ code: "bake", message: "bake abort" });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
