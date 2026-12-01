import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import {
  create,
  type DescMessage,
  fromBinary,
  type MessageInitShape,
  type MessageShape,
  toBinary,
} from "@bufbuild/protobuf";
import {
  Platform,
  Visibility,
} from "../../../../../packages/api/src/gen/tokuly/common/v1/common_pb.ts";
import {
  Audience,
  BeginTotpSetupResponseSchema,
  CancelAccountDeletionResponseSchema,
  ChangeEmailRequestSchema,
  ChangeEmailResponseSchema,
  ChangePasswordRequestSchema,
  ChangePasswordResponseSchema,
  DeletePasskeyRequestSchema,
  DeletePasskeyResponseSchema,
  DisableTotpRequestSchema,
  DisableTotpResponseSchema,
  EnableTotpRequestSchema,
  EnableTotpResponseSchema,
  GetMeResponseSchema,
  GetSettingsResponseSchema,
  ListPasskeysResponseSchema,
  ListSecurityEventsResponseSchema,
  ListSessionsResponseSchema,
  type PrivacySettings,
  RequestAccountDeletionRequestSchema,
  RequestAccountDeletionResponseSchema,
  RequestDataExportResponseSchema,
  RevokeSessionRequestSchema,
  RevokeSessionResponseSchema,
  type Settings,
  SettingsSchema,
  UpdateSettingsRequestSchema,
  UpdateSettingsResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import {
  CategoryPreferenceSchema,
  GetPreferencesResponseSchema,
  PausePushRequestSchema,
  PausePushResponseSchema,
  type Preferences,
  PreferencesSchema,
  PushPauseSchema,
  PushPreview,
  ResumePushResponseSchema,
  UpdatePreferencesRequestSchema,
  UpdatePreferencesResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/notify/v1/notify_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { settingsHandlers } from "../features/settings.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { upsertAccountInVault, VAULT_SECRET_KEY } from "../vault.ts";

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

function makeAuthedStore(
  serverUrl: string,
  account = { accountId: "u_alice", handle: "alice", token: "tok_alice" },
): Store {
  const vault = upsertAccountInVault(
    { version: 1, currentServer: serverUrl, servers: {} },
    serverUrl,
    {
      accountId: account.accountId,
      handle: account.handle,
      displayName: account.handle,
      avatarUrl: "",
      token: account.token,
      refreshToken: "ref_1",
      sessionId: "sess_current",
      updatedAt: 1000,
    },
    true,
  );
  return createMemoryStore({ [VAULT_SECRET_KEY]: JSON.stringify(vault) });
}

function protoOk<S extends DescMessage>(schema: S, value: MessageInitShape<S>): Response {
  const bytes = toBinary(schema, create(schema, value));
  return new Response(bytes.slice(), {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}

function connectError(status: number, code: string, message: string, tokulyCode = ""): Response {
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

async function decodeReq<S extends DescMessage>(req: Request, schema: S): Promise<MessageShape<S>> {
  return fromBinary(schema, new Uint8Array(await req.arrayBuffer()));
}

interface MockServerState {
  minor: boolean;
  hasPassword: boolean;
  totpEnabled: boolean;
  email: string;
  deletionScheduledAtMs: number;
  settings: Settings;
  preferences: Preferences;
  sessions: Array<{
    id: string;
    deviceName: string;
    platform: Platform;
    current: boolean;
    lastActiveSec: bigint;
  }>;
  passkeys: Array<{ id: string; name: string }>;
  events: Array<{ id: string; type: string; deviceName: string }>;
  privacyUpdateCalls: PrivacySettings[];
  failPreferencesWith404: boolean;
  forceSettingsError: boolean;
}

function createInitialMockState(minor = false): MockServerState {
  return {
    minor,
    hasPassword: true,
    totpEnabled: false,
    email: "alice@example.com",
    deletionScheduledAtMs: 0,
    settings: create(SettingsSchema, {
      privacy: {
        friendRequestsFrom: minor ? Audience.FRIENDS_OF_FRIENDS : Audience.EVERYONE,
        discoverableTo: minor ? Audience.FRIENDS_OF_FRIENDS : Audience.EVERYONE,
        friendListVisibleTo: Audience.FRIENDS,
        footprintsVisibleTo: Audience.FRIENDS,
        directMessagesFrom: Audience.FRIENDS,
        callsFrom: Audience.FRIENDS,
        defaultNoteVisibility: minor ? Visibility.FOLLOWERS : Visibility.PUBLIC,
        birthdayVisibleTo: Audience.FRIENDS,
        birthdayShowYear: false,
        nearbyDiscoverable: false,
        shareBattery: true,
        shareActivity: true,
        shareOnlineStatus: true,
        sharePlaceLabels: true,
        shareNowPlaying: true,
        recordHistory: true,
        locationHistoryDays: 30,
        shareViews: true,
      },
      appearance: {
        theme: "system",
        mapStyle: "tokuly",
        accentColor: "#633ee8",
        dopamineLevel: 3,
        sounds: true,
        haptics: true,
        distanceUnit: "km",
        autoplay: true,
        customColors: { light: { bg: "#ffffff" }, dark: { bg: "#000000" } },
      },
    }),
    preferences: create(PreferencesSchema, {
      categories: [
        {
          category: "social",
          label: "ともだち",
          description: "リクエストなど",
          inbox: true,
          push: true,
          inboxLocked: false,
        },
        {
          category: "system",
          label: "システム",
          description: "セキュリティ通知",
          inbox: true,
          push: true,
          inboxLocked: true,
        },
      ],
      quietHours: { enabled: false, startMinute: 1320, endMinute: 420 },
      pushPause: { paused: false },
      timeZone: "Asia/Tokyo",
      quietNow: false,
      pushPreview: minor ? PushPreview.SENDER_ONLY : PushPreview.FULL,
    }),
    sessions: [
      {
        id: "sess_other",
        deviceName: "Old Android",
        platform: Platform.ANDROID,
        current: false,
        lastActiveSec: 1700000000n,
      },
      {
        id: "sess_current",
        deviceName: "iPhone 17",
        platform: Platform.IOS,
        current: true,
        lastActiveSec: 1700005000n,
      },
    ],
    passkeys: [{ id: "pk_1", name: "MacBook Pro" }],
    events: [{ id: "ev_1", type: "SIGN_IN", deviceName: "iPhone 17" }],
    privacyUpdateCalls: [],
    failPreferencesWith404: false,
    forceSettingsError: false,
  };
}

function startMockServer(state: MockServerState) {
  return Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(req) {
      const url = new URL(req.url);
      if (req.headers.get("authorization") !== "Bearer tok_alice") {
        return connectError(401, "unauthenticated", "bad token", "UNAUTHENTICATED");
      }

      switch (url.pathname) {
        case "/tokuly.identity.v1.AccountService/GetMe":
          return protoOk(GetMeResponseSchema, {
            me: {
              user: {
                id: "u_alice",
                handle: "alice",
                displayName: "Alice",
                avatarVideoUrl: "",
                verified: false,
                deleted: false,
                bot: false,
              },
              email: state.email,
              emailVerified: true,
              bio: "",
              totpEnabled: state.totpEnabled,
              passkeyCount: state.passkeys.length,
              hasPassword: state.hasPassword,
              roles: [],
              deletionScheduledAt:
                state.deletionScheduledAtMs > 0
                  ? { seconds: BigInt(Math.floor(state.deletionScheduledAtMs / 1000)), nanos: 0 }
                  : undefined,
              birthdate: state.minor ? "2010-06-01" : "1995-05-10",
              features: {},
              locale: "ja",
              timeZone: "Asia/Tokyo",
              bot: false,
              schoolName: "",
              minor: state.minor,
              tooYoung: false,
            },
          });

        case "/tokuly.identity.v1.AccountService/GetSettings":
          if (state.forceSettingsError) {
            return connectError(500, "internal", "database down");
          }
          return protoOk(GetSettingsResponseSchema, { settings: state.settings });

        case "/tokuly.identity.v1.AccountService/UpdateSettings": {
          const body = await decodeReq(req, UpdateSettingsRequestSchema);
          if (body.privacy) {
            state.privacyUpdateCalls.push(body.privacy);
            if (
              state.minor &&
              (body.privacy.friendRequestsFrom === Audience.EVERYONE ||
                body.privacy.discoverableTo === Audience.EVERYONE)
            ) {
              return connectError(400, "invalid_argument", "restricted", "SETTING_RESTRICTED");
            }
            state.settings.privacy = body.privacy;
          }
          if (body.appearance) {
            state.settings.appearance = body.appearance;
          }
          return protoOk(UpdateSettingsResponseSchema, { settings: state.settings });
        }

        case "/tokuly.notify.v1.PreferencesService/GetPreferences":
          if (state.failPreferencesWith404) {
            return connectError(404, "not_found", "not implemented");
          }
          return protoOk(GetPreferencesResponseSchema, { preferences: state.preferences });

        case "/tokuly.notify.v1.PreferencesService/UpdatePreferences": {
          const body = await decodeReq(req, UpdatePreferencesRequestSchema);
          state.preferences.categories = state.preferences.categories.map((c) => {
            const patch = body.categories.find((p) => p.category === c.category);
            if (!patch) return c;
            return create(CategoryPreferenceSchema, {
              category: c.category,
              label: c.label,
              description: c.description,
              inbox: patch.inbox ?? c.inbox,
              push: patch.push ?? c.push,
              inboxLocked: c.inboxLocked,
            });
          });
          if (body.quietHours) {
            state.preferences.quietHours = body.quietHours;
          }
          if (body.pushPreview !== PushPreview.UNSPECIFIED) {
            state.preferences.pushPreview = body.pushPreview;
          }
          return protoOk(UpdatePreferencesResponseSchema, { preferences: state.preferences });
        }

        case "/tokuly.notify.v1.PreferencesService/PausePush": {
          const body = await decodeReq(req, PausePushRequestSchema);
          state.preferences.pushPause = create(PushPauseSchema, {
            paused: true,
            until: body.durationSeconds > 0 ? { seconds: 1800000000n, nanos: 0 } : undefined,
          });
          return protoOk(PausePushResponseSchema, { preferences: state.preferences });
        }

        case "/tokuly.notify.v1.PreferencesService/ResumePush":
          state.preferences.pushPause = create(PushPauseSchema, { paused: false });
          return protoOk(ResumePushResponseSchema, { preferences: state.preferences });

        case "/tokuly.identity.v1.AccountService/ChangePassword": {
          const body = await decodeReq(req, ChangePasswordRequestSchema);
          if (body.currentPassword !== "secret123") {
            return connectError(400, "invalid_argument", "wrong pw", "INVALID_CREDENTIALS");
          }
          return protoOk(ChangePasswordResponseSchema, {});
        }

        case "/tokuly.identity.v1.AccountService/ChangeEmail": {
          const body = await decodeReq(req, ChangeEmailRequestSchema);
          if (body.currentPassword !== "secret123") {
            return connectError(400, "invalid_argument", "wrong pw", "INVALID_CREDENTIALS");
          }
          if (body.newEmail === "taken@example.com") {
            return connectError(409, "already_exists", "taken", "EMAIL_TAKEN");
          }
          return protoOk(ChangeEmailResponseSchema, {});
        }

        case "/tokuly.identity.v1.AccountService/ListSessions":
          return protoOk(ListSessionsResponseSchema, {
            sessions: state.sessions.map((s) => ({
              id: s.id,
              client: {
                platform: s.platform,
                deviceName: s.deviceName,
                appVersion: "1.0",
                deviceId: s.id,
                locale: "ja",
                timeZone: "Asia/Tokyo",
              },
              ip: "203.0.113.10",
              location: "Tokyo",
              lastActiveAt: { seconds: s.lastActiveSec, nanos: 0 },
              current: s.current,
              addedBySwitch: false,
              parked: false,
            })),
          });

        case "/tokuly.identity.v1.AccountService/RevokeSession": {
          const body = await decodeReq(req, RevokeSessionRequestSchema);
          const idx = state.sessions.findIndex((s) => s.id === body.sessionId);
          if (idx === -1) {
            return connectError(404, "not_found", "missing", "SESSION_NOT_FOUND");
          }
          state.sessions.splice(idx, 1);
          return protoOk(RevokeSessionResponseSchema, {});
        }

        case "/tokuly.identity.v1.AccountService/ListPasskeys":
          return protoOk(ListPasskeysResponseSchema, {
            passkeys: state.passkeys.map((pk) => ({
              id: pk.id,
              name: pk.name,
              createdAt: { seconds: 1700000000n, nanos: 0 },
              lastUsedAt: { seconds: 1700001000n, nanos: 0 },
            })),
          });

        case "/tokuly.identity.v1.AccountService/DeletePasskey": {
          const body = await decodeReq(req, DeletePasskeyRequestSchema);
          state.passkeys = state.passkeys.filter((pk) => pk.id !== body.passkeyId);
          return protoOk(DeletePasskeyResponseSchema, {});
        }

        case "/tokuly.identity.v1.AccountService/BeginTotpSetup":
          return protoOk(BeginTotpSetupResponseSchema, {
            secret: "JBSWY3DPEHPK3PXP",
            otpauthUrl: "otpauth://totp/Tokuly:alice?secret=JBSWY3DPEHPK3PXP",
          });

        case "/tokuly.identity.v1.AccountService/EnableTotp": {
          const body = await decodeReq(req, EnableTotpRequestSchema);
          if (body.code !== "123456") {
            return connectError(400, "invalid_argument", "bad code", "INVALID_TOTP");
          }
          if (body.currentPassword !== "secret123") {
            return connectError(400, "invalid_argument", "bad pw", "INVALID_CREDENTIALS");
          }
          state.totpEnabled = true;
          return protoOk(EnableTotpResponseSchema, {
            recoveryCodes: ["AAAA-1111", "BBBB-2222"],
          });
        }

        case "/tokuly.identity.v1.AccountService/DisableTotp": {
          const body = await decodeReq(req, DisableTotpRequestSchema);
          if (body.code !== "654321") {
            return connectError(400, "invalid_argument", "bad code", "INVALID_TOTP");
          }
          state.totpEnabled = false;
          return protoOk(DisableTotpResponseSchema, {});
        }

        case "/tokuly.identity.v1.AccountService/ListSecurityEvents":
          return protoOk(ListSecurityEventsResponseSchema, {
            events: state.events.map((ev) => ({
              id: ev.id,
              type: ev.type,
              ip: "203.0.113.10",
              deviceName: ev.deviceName,
              location: "Tokyo",
              createdAt: { seconds: 1700002000n, nanos: 0 },
            })),
            page: { nextCursor: "", hasMore: false },
          });

        case "/tokuly.identity.v1.AccountService/RequestAccountDeletion": {
          const body = await decodeReq(req, RequestAccountDeletionRequestSchema);
          if (body.currentPassword !== "secret123") {
            return connectError(400, "invalid_argument", "bad pw", "INVALID_CREDENTIALS");
          }
          state.deletionScheduledAtMs = 1800000000 * 1000;
          return protoOk(RequestAccountDeletionResponseSchema, {
            deletionScheduledAt: { seconds: 1800000000n, nanos: 0 },
          });
        }

        case "/tokuly.identity.v1.AccountService/CancelAccountDeletion":
          state.deletionScheduledAtMs = 0;
          return protoOk(CancelAccountDeletionResponseSchema, {});

        case "/tokuly.identity.v1.AccountService/RequestDataExport":
          return protoOk(RequestDataExportResponseSchema, { exportId: "exp_9001" });

        default:
          return connectError(404, "not_found", "unknown route");
      }
    },
  });
}

describe("settingsHandlers", () => {
  let server: ReturnType<typeof Bun.serve> | null = null;

  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  afterEach(() => {
    if (server) {
      server.stop(true);
      server = null;
    }
    runForget();
  });

  it("loads combined settings, handles authGen<=0, 404 preferences fallback, and server errors", async () => {
    const state = createInitialMockState(false);
    server = startMockServer(state);
    const store = makeAuthedStore(`http://127.0.0.1:${server.port}`);

    const gated = await settingsHandlers.settingsLoadAll([0], store);
    expect(gated.error).toBe("");
    expect(gated.accountId).toBe("");
    expect(gated.notifyCategories).toEqual([]);

    const unauth = await settingsHandlers.settingsLoadAll([1], createMemoryStore());
    expect(unauth.error).toContain("ログイン");

    const loaded = await settingsHandlers.settingsLoadAll([1], store);
    expect(loaded.error).toBe("");
    expect(loaded.handle).toBe("alice");
    expect(loaded.friendRequestsFrom).toBe(Audience.EVERYONE);
    expect(loaded.accentColor).toBe("#633ee8");
    expect(loaded.notifyCategories).toHaveLength(2);
    expect(loaded.pushPreview).toBe(PushPreview.FULL);

    state.failPreferencesWith404 = true;
    const withDefaultNotify = await settingsHandlers.settingsLoadAll([1], store);
    expect(withDefaultNotify.error).toBe("");
    expect(withDefaultNotify.notifyCategories.length).toBeGreaterThan(2);

    state.forceSettingsError = true;
    const errored = await settingsHandlers.settingsLoadAll([1], store);
    expect(errored.error).toBe("database down");
  });

  it("updates privacy sequentially without clobbering and enforces minor restrictions", async () => {
    const state = createInitialMockState(true);
    server = startMockServer(state);
    const store = makeAuthedStore(`http://127.0.0.1:${server.port}`);

    await settingsHandlers.settingsLoadAll([1], store);

    // Minor cannot widen friendRequestsFrom or discoverableTo to EVERYONE.
    const blockedReq = await settingsHandlers.settingsUpdatePrivacy(
      ["friendRequestsFrom", Audience.EVERYONE, false, true],
      store,
    );
    expect(blockedReq.ok).toBe(false);
    expect(blockedReq.error).toContain("18歳未満");

    const blockedDiscover = await settingsHandlers.settingsUpdatePrivacy(
      ["discoverableTo", Audience.EVERYONE, false, false],
      store,
    );
    // Still enforced via cachedMinor from GetMe even if argIsMinor was false!
    expect(blockedDiscover.ok).toBe(false);

    // Switching birthdayVisibleTo to EVERYONE when birthdayShowYear=true clears birthdayShowYear safely,
    // while explicitly turning birthdayShowYear=true when birthdayVisibleTo=EVERYONE is refused.
    const pubBday = await settingsHandlers.settingsUpdatePrivacy(
      ["birthdayVisibleTo", Audience.EVERYONE, false, true],
      store,
    );
    expect(pubBday.ok).toBe(true);
    const blockedYear = await settingsHandlers.settingsUpdatePrivacy(
      ["birthdayShowYear", 0, true, true],
      store,
    );
    expect(blockedYear.ok).toBe(false);

    // Concurrent updates serialize cleanly and preserve both changes.
    const [r1, r2] = await Promise.all([
      settingsHandlers.settingsUpdatePrivacy(["shareBattery", 0, false, true], store),
      settingsHandlers.settingsUpdatePrivacy(["shareActivity", 0, false, true], store),
    ]);
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(state.settings.privacy?.shareBattery).toBe(false);
    expect(state.settings.privacy?.shareActivity).toBe(false);

    // runForget() clears cachedMinor so an adult account afterward is not mistakenly blocked.
    runForget();
    state.minor = false;
    const adultRes = await settingsHandlers.settingsUpdatePrivacy(
      ["friendRequestsFrom", Audience.EVERYONE, false, false],
      store,
    );
    expect(adultRes.ok).toBe(true);
    expect(state.settings.privacy?.friendRequestsFrom).toBe(Audience.EVERYONE);
  });

  it("validates and updates appearance and notification preferences", async () => {
    const state = createInitialMockState(false);
    server = startMockServer(state);
    const store = makeAuthedStore(`http://127.0.0.1:${server.port}`);

    await settingsHandlers.settingsLoadAll([1], store);

    const badColor = await settingsHandlers.settingsUpdateAppearance(
      ["accentColor", "purple", 0, false],
      store,
    );
    expect(badColor.ok).toBe(false);

    const badDopamine = await settingsHandlers.settingsUpdateAppearance(
      ["dopamineLevel", "", 9, false],
      store,
    );
    expect(badDopamine.ok).toBe(false);

    const okTheme = await settingsHandlers.settingsUpdateAppearance(
      ["theme", "dark", 0, false],
      store,
    );
    const okColor = await settingsHandlers.settingsUpdateAppearance(
      ["accentColor", "#EC4899", 0, false],
      store,
    );
    const okLevel = await settingsHandlers.settingsUpdateAppearance(
      ["dopamineLevel", "", 5, false],
      store,
    );
    expect(okTheme.ok).toBe(true);
    expect(okColor.ok).toBe(true);
    expect(okLevel.ok).toBe(true);
    expect(state.settings.appearance?.theme).toBe("dark");
    expect(state.settings.appearance?.accentColor).toBe("#ec4899");
    expect(state.settings.appearance?.dopamineLevel).toBe(5);
    expect(state.settings.appearance?.customColors?.light.bg).toBe("#ffffff");

    // Notification preferences: locked inbox cannot be disabled.
    const lockedInbox = await settingsHandlers.settingsUpdateNotifications(
      ["category_inbox", "system", false, 0, 0, 0],
      store,
    );
    expect(lockedInbox.ok).toBe(false);

    const toggleChatPush = await settingsHandlers.settingsUpdateNotifications(
      ["category_push", "social", false, 0, 0, 0],
      store,
    );
    expect(toggleChatPush.ok).toBe(true);
    expect(state.preferences.categories[0]?.push).toBe(false);

    const badQuiet = await settingsHandlers.settingsUpdateNotifications(
      ["quiet_hours", "", true, 1600, 420, 0],
      store,
    );
    expect(badQuiet.ok).toBe(false);

    const okQuiet = await settingsHandlers.settingsUpdateNotifications(
      ["quiet_hours", "", true, 1380, 420, 0],
      store,
    );
    expect(okQuiet.ok).toBe(true);
    expect(state.preferences.quietHours?.enabled).toBe(true);
    expect(state.preferences.quietHours?.startMinute).toBe(1380);

    const paused = await settingsHandlers.settingsUpdateNotifications(
      ["pause_push", "", true, 3600, 0, 0],
      store,
    );
    expect(paused.ok).toBe(true);
    expect(state.preferences.pushPause?.paused).toBe(true);

    const resumed = await settingsHandlers.settingsUpdateNotifications(
      ["resume_push", "", false, 0, 0, 0],
      store,
    );
    expect(resumed.ok).toBe(true);
    expect(state.preferences.pushPause?.paused).toBe(false);
  });

  it("handles password/email changes, security management, TOTP, deletion, and data export", async () => {
    const state = createInitialMockState(false);
    server = startMockServer(state);
    const store = makeAuthedStore(`http://127.0.0.1:${server.port}`);

    await settingsHandlers.settingsLoadAll([1], store);

    expect((await settingsHandlers.settingsChangePassword(["secret123", "short"], store)).ok).toBe(
      false,
    );
    expect((await settingsHandlers.settingsChangePassword(["wrong", "newpass123"], store)).ok).toBe(
      false,
    );
    expect(
      (await settingsHandlers.settingsChangePassword(["secret123", "newpass123"], store)).ok,
    ).toBe(true);

    expect(
      (await settingsHandlers.settingsChangeEmail(["not-an-email", "secret123"], store)).ok,
    ).toBe(false);
    const takenEmail = await settingsHandlers.settingsChangeEmail(
      ["taken@example.com", "secret123"],
      store,
    );
    expect(takenEmail.ok).toBe(false);
    expect(takenEmail.error).toContain("すでに使われています");
    expect(
      (await settingsHandlers.settingsChangeEmail(["new@example.com", "secret123"], store)).ok,
    ).toBe(true);

    const sec = await settingsHandlers.settingsLoadSecurity([1], store);
    expect(sec.error).toBe("");
    expect(sec.sessions).toHaveLength(2);
    expect(sec.sessions[0]?.current).toBe(true);
    expect(sec.sessions[0]?.platformLabel).toBe("iPhone / iPad");
    expect(sec.passkeys).toHaveLength(1);
    expect(sec.events[0]?.typeLabel).toBe("ログインしました");

    expect((await settingsHandlers.settingsRevokeSession(["sess_other"], store)).ok).toBe(true);
    expect((await settingsHandlers.settingsRevokeSession(["sess_other"], store)).ok).toBe(false);
    expect((await settingsHandlers.settingsDeletePasskey(["pk_1"], store)).ok).toBe(true);

    const beg = await settingsHandlers.settingsBeginTotp([], store);
    expect(beg.ok).toBe(true);
    expect(beg.secret).toBe("JBSWY3DPEHPK3PXP");

    expect((await settingsHandlers.settingsEnableTotp(["12", "secret123"], store)).ok).toBe(false);
    const en = await settingsHandlers.settingsEnableTotp(["123456", "secret123"], store);
    expect(en.ok).toBe(true);
    expect(en.recoveryCodes).toEqual(["AAAA-1111", "BBBB-2222"]);

    expect((await settingsHandlers.settingsDisableTotp(["000000"], store)).ok).toBe(false);
    expect((await settingsHandlers.settingsDisableTotp(["654321"], store)).ok).toBe(true);
    expect(state.totpEnabled).toBe(false);

    const del = await settingsHandlers.settingsRequestDeletion(["secret123", "break"], store);
    expect(del.ok).toBe(true);
    expect(del.deletionScheduledAtMs).toBe(1800000000 * 1000);
    expect(del.deletionScheduledAtText).not.toBe("");

    expect((await settingsHandlers.settingsCancelDeletion([], store)).ok).toBe(true);
    expect(state.deletionScheduledAtMs).toBe(0);

    const exp = await settingsHandlers.settingsRequestExport([], store);
    expect(exp.ok).toBe(true);
    expect(exp.exportId).toBe("exp_9001");
  });
});
