import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import type { Store } from "../../../app.contract.d.ts";
import { SubjectType, UserSummarySchema } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  AuthorizedAppSchema,
  GetMiniAppRequestSchema,
  GetMiniAppResponseSchema,
  GetMiniAppReviewRequestSchema,
  GetMiniAppReviewResponseSchema,
  GetPublicAppRequestSchema,
  GetPublicAppResponseSchema,
  GrantMiniAppRequestSchema,
  GrantMiniAppResponseSchema,
  ListAuthorizedAppsResponseSchema,
  ListMiniAppReviewsResponseSchema,
  ListMiniAppScopesResponseSchema,
  ListMiniAppsRequestSchema,
  ListMiniAppsResponseSchema,
  MiniAppManifestSchema,
  MiniAppReviewSchema,
  MiniAppReviewState,
  MiniAppSchema,
  MiniAppScopeSchema,
  PublicAppSchema,
  ReviewMiniAppRequestSchema,
  ReviewMiniAppResponseSchema,
  RevokeAuthorizedAppRequestSchema,
  RevokeAuthorizedAppResponseSchema,
  RevokeMiniAppGrantRequestSchema,
  RevokeMiniAppGrantResponseSchema,
  ScopeInfoSchema,
  StartMiniAppSignInRequestSchema,
  StartMiniAppSignInResponseSchema,
  SubmitMiniAppRequestSchema,
  SubmitMiniAppResponseSchema,
} from "../../../gen/tokuly/dev/v1/dev_pb.ts";
import {
  CommentSchema,
  CommentStatus,
  CreateCommentRequestSchema,
  CreateCommentResponseSchema,
  CreateReportRequestSchema,
  CreateReportResponseSchema,
  DeleteCommentRequestSchema,
  DeleteCommentResponseSchema,
  GetEngagementResponseSchema,
  ListCommentsResponseSchema,
  ReactionKind,
  RemoveReactionRequestSchema,
  RemoveReactionResponseSchema,
  ReportCategory,
  ReportSchema,
  ReportStatus,
  SetReactionRequestSchema,
  SetReactionResponseSchema,
  SubjectEngagementSchema,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
import {
  getMiniAppsRuntimeSnapshotForTests,
  miniappsClearRecent,
  miniappsDeleteReview,
  miniappsGrantScopes,
  miniappsHandlers,
  miniappsInstallApp,
  miniappsLaunchSession,
  miniappsLoadDetail,
  miniappsLoadHome,
  miniappsLoadPerms,
  miniappsLoadStore,
  miniappsModerateReview,
  miniappsReportApp,
  miniappsRevokePermission,
  miniappsStartSignIn,
  miniappsSubmitManifestReview,
  miniappsSubmitReview,
  miniappsToggleLike,
  miniappsTogglePin,
  miniappsUninstallApp,
} from "../features/miniapps.ts";
import { runForget, runForgetUser } from "../lifecycle.ts";
import type { AnySourceHandler } from "../registry.ts";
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

function createAuthedStore(serverUrl: string, accountId = "u_alice", token = "tok_alice"): Store {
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
      updatedAt: 1_700_000_000_000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function protoOk(bytes: Uint8Array): Response {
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

function assertJsonSafe(value: unknown, path = "root"): void {
  expect(typeof value).not.toBe("bigint");
  expect(value).not.toBeUndefined();
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertJsonSafe(value[i], `${path}[${i}]`);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafe(v, `${path}.${k}`);
    }
  }
}

function sampleTs(seconds = 1_764_600_000n) {
  return create(TimestampSchema, { seconds, nanos: 0 });
}

function makeUser(id: string, handle: string, displayName: string, verified: boolean) {
  return create(UserSummarySchema, {
    id,
    handle,
    displayName,
    verified,
    deleted: false,
    bot: false,
    avatarVideoUrl: "",
  });
}

function makeMiniApp(opts: {
  appId: string;
  name: string;
  launchUrl: string;
  origin: string;
  scopes: string[];
  developerVerified: boolean;
  developerHandle?: string;
  developerName?: string;
}) {
  return create(MiniAppSchema, {
    appId: opts.appId,
    name: opts.name,
    launchUrl: opts.launchUrl,
    origin: opts.origin,
    scopes: opts.scopes.map((s) =>
      create(MiniAppScopeSchema, {
        scope: s,
        description: { ja: `${s} 権限の説明`, en: `${s} scope description` },
      }),
    ),
    developer: makeUser(
      `dev_${opts.appId}`,
      opts.developerHandle ?? "devstudio",
      opts.developerName ?? "Dev Studio",
      opts.developerVerified,
    ),
  });
}

describe("miniapps feature data handlers", () => {
  const servers: Array<ReturnType<typeof Bun.serve>> = [];

  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  afterEach(() => {
    while (servers.length > 0) {
      servers.pop()?.stop(true);
    }
  });

  it("exports uniquely prefixed miniappsHandlers assignable to AnySourceHandler", () => {
    const asRegistry: Record<string, AnySourceHandler> = miniappsHandlers;
    const keys = Object.keys(asRegistry);
    expect(keys.length).toBeGreaterThanOrEqual(16);
    for (const key of keys) {
      expect(key.startsWith("miniapps")).toBe(true);
    }
    expect(keys).toEqual([
      "miniappsLoadHome",
      "miniappsLoadStore",
      "miniappsLoadPerms",
      "miniappsLoadDetail",
      "miniappsInstallApp",
      "miniappsUninstallApp",
      "miniappsTogglePin",
      "miniappsClearRecent",
      "miniappsGrantScopes",
      "miniappsRevokePermission",
      "miniappsLaunchSession",
      "miniappsStartSignIn",
      "miniappsToggleLike",
      "miniappsSubmitReview",
      "miniappsDeleteReview",
      "miniappsReportApp",
      "miniappsModerateReview",
      "miniappsSubmitManifestReview",
    ]);
  });

  it("returns clean unauthenticated fallbacks without network calls", async () => {
    const store = createMemoryStore();
    const home = await miniappsLoadHome([false, 1], store);
    expect(home.error).toContain("ログインが必要");
    expect(home.installed).toEqual([]);
    assertJsonSafe(home);

    const catalog = await miniappsLoadStore(["", "all", false, "", 1], store);
    expect(catalog.error).toContain("ログインが必要");
    expect(catalog.apps).toEqual([]);
    assertJsonSafe(catalog);

    const perms = await miniappsLoadPerms([false, "", 1], store);
    expect(perms.error).toContain("ログインが必要");
    expect(perms.items).toEqual([]);
    assertJsonSafe(perms);

    const detail = await miniappsLoadDetail(["app_1", false, 1], store);
    expect(detail.found).toBe(false);
    expect(detail.error).toContain("ログインが必要");
    assertJsonSafe(detail);

    const launch = await miniappsLaunchSession(["app_1", "/", false, 1_764_600_000_000], store);
    expect(launch.ok).toBe(false);
    expect(launch.error).toContain("ログインが必要");
    assertJsonSafe(launch);
  });

  it("enforces isMinor safety rules across store, install, grant, launch, and permissions", async () => {
    const appSafe = makeMiniApp({
      appId: "app_warikan",
      name: "割り勘電卓",
      launchUrl: "https://warikan.example.com/index.html",
      origin: "https://warikan.example.com",
      scopes: ["profile", "friends"],
      developerVerified: true,
    });
    const appUnverified = makeMiniApp({
      appId: "app_unverified",
      name: "非公式ツール",
      launchUrl: "https://unverified.example.com/",
      origin: "https://unverified.example.com",
      scopes: ["profile"],
      developerVerified: false,
    });
    const appAgeRestricted = makeMiniApp({
      appId: "app_r18",
      name: "アダルト18+ラウンジ",
      launchUrl: "https://adult.example.com/",
      origin: "https://adult.example.com",
      scopes: ["profile"],
      developerVerified: true,
    });
    const appFinancial = makeMiniApp({
      appId: "app_pay",
      name: "コイン決済ウォレット",
      launchUrl: "https://pay.example.com/",
      origin: "https://pay.example.com",
      scopes: ["profile", "wallet:write"],
      developerVerified: true,
    });
    const appInsecureHttp = makeMiniApp({
      appId: "app_http",
      name: "テストHTTPアプリ",
      launchUrl: "http://insecure.example.com/",
      origin: "http://insecure.example.com",
      scopes: ["profile"],
      developerVerified: true,
    });

    const allApps = [appSafe, appUnverified, appAgeRestricted, appFinancial, appInsecureHttp];
    let grantCalls = 0;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const path = new URL(req.url).pathname;
        const body = new Uint8Array(await req.arrayBuffer());

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/ListMiniAppScopes")) {
          return protoOk(
            toBinary(
              ListMiniAppScopesResponseSchema,
              create(ListMiniAppScopesResponseSchema, {
                scopes: [
                  create(MiniAppScopeSchema, {
                    scope: "profile",
                    description: { ja: "表示名とミニアプリ用ID", en: "Profile" },
                  }),
                  create(MiniAppScopeSchema, {
                    scope: "friends",
                    description: { ja: "選んだともだち", en: "Friends" },
                  }),
                ],
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/ListMiniApps")) {
          const decoded = fromBinary(ListMiniAppsRequestSchema, body);
          const q = decoded.query.trim().toLowerCase();
          const filtered = q ? allApps.filter((a) => a.name.toLowerCase().includes(q)) : allApps;
          return protoOk(
            toBinary(
              ListMiniAppsResponseSchema,
              create(ListMiniAppsResponseSchema, { miniApps: filtered }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/GetMiniApp")) {
          const decoded = fromBinary(GetMiniAppRequestSchema, body);
          const found = allApps.find((a) => a.appId === decoded.appId);
          if (!found) {
            return connectError(404, "not_found", "not found", "MINI_APP_NOT_FOUND");
          }
          return protoOk(
            toBinary(
              GetMiniAppResponseSchema,
              create(GetMiniAppResponseSchema, {
                miniApp: found,
                grantedScopes: found.appId === "app_warikan" ? ["profile"] : [],
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/GrantMiniApp")) {
          grantCalls += 1;
          const decoded = fromBinary(GrantMiniAppRequestSchema, body);
          return protoOk(
            toBinary(
              GrantMiniAppResponseSchema,
              create(GrantMiniAppResponseSchema, { grantedScopes: decoded.scopes }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.AuthorizationService/ListAuthorizedApps")) {
          return protoOk(
            toBinary(
              ListAuthorizedAppsResponseSchema,
              create(ListAuthorizedAppsResponseSchema, {
                apps: [
                  create(AuthorizedAppSchema, {
                    app: create(PublicAppSchema, {
                      id: "oauth_wallet_1",
                      name: "外部決済サービス",
                      description: "コイン決済連携",
                      homepageUrl: "https://billing.example.com",
                      owner: makeUser("u_fin", "finapp", "FinApp", false),
                      userCount: 120,
                    }),
                    scopes: [
                      create(ScopeInfoSchema, {
                        scope: "wallet:write",
                        domain: "wallet",
                        write: true,
                        sensitive: true,
                        description: { ja: "ウォレット残高の操作", en: "Wallet write" },
                      }),
                    ],
                    authorizedAt: sampleTs(1_764_500_000n),
                    lastUsedAt: sampleTs(1_764_550_000n),
                  }),
                ],
              }),
            ),
          );
        }

        return connectError(404, "unimplemented", `unhandled ${path}`);
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);

    // Adult sees all 5 apps in store
    const adultStore = await miniappsLoadStore(["", "all", false, "", 1], store);
    expect(adultStore.error).toBe("");
    expect(adultStore.apps).toHaveLength(5);
    expect(adultStore.filteredMinorCount).toBe(0);
    assertJsonSafe(adultStore);

    // Minor only sees verified, non-age-restricted, non-financial apps (app_warikan and app_http remain, 3 filtered)
    const minorStore = await miniappsLoadStore(["", "all", true, "", 1], store);
    expect(minorStore.error).toBe("");
    expect(minorStore.filteredMinorCount).toBe(3);
    expect(minorStore.apps.map((a) => a.id)).toEqual(["app_warikan", "app_http"]);
    assertJsonSafe(minorStore);

    // Minor blocked from installing unverified, age-restricted, and financial apps
    const blockUnverified = await miniappsInstallApp(
      ["app_unverified", true, 1_764_600_000_000],
      store,
    );
    expect(blockUnverified.ok).toBe(false);
    expect(blockUnverified.error).toContain("未認証");

    const blockAge = await miniappsInstallApp(["app_r18", true, 1_764_600_000_000], store);
    expect(blockAge.ok).toBe(false);
    expect(blockAge.error).toContain("年齢制限");

    const blockFinancial = await miniappsInstallApp(["app_pay", true, 1_764_600_000_000], store);
    expect(blockFinancial.ok).toBe(false);
    expect(blockFinancial.error).toContain("決済");

    const blockHttp = await miniappsInstallApp(["app_http", true, 1_764_600_000_000], store);
    expect(blockHttp.ok).toBe(false);
    expect(blockHttp.error).toContain("https://");

    // Minor cannot grant financial scopes or launch insecure http:// URLs
    const grantFinFail = await miniappsGrantScopes(["app_pay", "wallet:write", true], store);
    expect(grantFinFail.ok).toBe(false);
    expect(grantCalls).toBe(0);

    const launchHttpFail = await miniappsLaunchSession(
      ["app_http", "/", true, 1_764_600_000_000],
      store,
    );
    expect(launchHttpFail.ok).toBe(false);
    expect(launchHttpFail.error).toContain("https://");

    // Minor CAN install and launch safe verified https:// app
    const okInstall = await miniappsInstallApp(["app_warikan", true, 1_764_600_000_000], store);
    expect(okInstall.ok).toBe(true);
    const okLaunch = await miniappsLaunchSession(
      ["app_warikan", "/?total=2400", true, 1_764_600_005_000],
      store,
    );
    expect(okLaunch.ok).toBe(true);
    expect(okLaunch.resolvedUrl).toBe("https://warikan.example.com/?total=2400");
    assertJsonSafe(okLaunch);

    // Minor permissions screen still shows flagged OAuth permissions so minor can revoke them
    const minorPerms = await miniappsLoadPerms([true, "", 1], store);
    expect(minorPerms.error).toBe("");
    expect(minorPerms.minorFlaggedCount).toBeGreaterThanOrEqual(1);
    const flagged = minorPerms.items.find((i) => i.appId === "oauth_wallet_1");
    expect(flagged?.minorFlagged).toBe(true);
    expect(flagged?.hasFinancialScope).toBe(true);
    assertJsonSafe(minorPerms);
  });

  it("supports catalog search, categories, install/pin/uninstall, launch validation, sign-in, reviews, moderation, and revocation", async () => {
    const installedGrants = new Map<string, string[]>([["app_game", ["profile", "account"]]]);
    let oauthApps = [
      create(AuthorizedAppSchema, {
        app: create(PublicAppSchema, {
          id: "oauth_1",
          name: "外部ダッシュボード",
          description: "データ分析連携",
          homepageUrl: "https://dash.example.com",
          privacyPolicyUrl: "https://dash.example.com/privacy",
          owner: makeUser("u_owner1", "dashdev", "Dash Dev", true),
          userCount: 45,
          createdAt: sampleTs(1_764_100_000n),
        }),
        scopes: [
          create(ScopeInfoSchema, {
            scope: "notes:read",
            domain: "notes",
            write: false,
            sensitive: false,
            description: { ja: "ノートの閲覧", en: "Read notes" },
          }),
        ],
        authorizedAt: sampleTs(1_764_200_000n),
        lastUsedAt: sampleTs(1_764_500_000n),
      }),
    ];
    const comments: Array<{ id: string; text: string; userId: string }> = [
      { id: "cmt_1", text: "★★★★★ 割り勘が秒で終わって最高！", userId: "u_bob" },
    ];
    let allowModQueue = false;
    let liked = false;
    let likeCount = 7;
    let lastReportSubjectType = 0;
    let lastReportCategory = 0;
    let lastReviewNote = "";
    let lastModApproved = false;
    let lastSignInChallenge = "";
    let lastListQuery = "";

    const appGame = makeMiniApp({
      appId: "app_game",
      name: "みんなでクイズゲーム",
      launchUrl: "https://quiz.example.com/play",
      origin: "https://quiz.example.com",
      scopes: ["profile", "friends", "account"],
      developerVerified: true,
    });
    const appSplit = makeMiniApp({
      appId: "app_split",
      name: "スマート割り勘",
      launchUrl: "https://split.example.com/app",
      origin: "https://split.example.com",
      scopes: ["profile"],
      developerVerified: true,
    });
    const appAccount = makeMiniApp({
      appId: "app_sso",
      name: "外部ノート連携",
      launchUrl: "https://notes-ext.example.com/",
      origin: "https://notes-ext.example.com",
      scopes: ["account"],
      developerVerified: false,
    });
    const allApps = [appGame, appSplit, appAccount];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const path = new URL(req.url).pathname;
        const body = new Uint8Array(await req.arrayBuffer());

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/ListMiniAppScopes")) {
          return protoOk(
            toBinary(
              ListMiniAppScopesResponseSchema,
              create(ListMiniAppScopesResponseSchema, { scopes: [] }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/ListMiniApps")) {
          const decoded = fromBinary(ListMiniAppsRequestSchema, body);
          lastListQuery = decoded.query;
          const q = decoded.query.trim().toLowerCase();
          const filtered = q ? allApps.filter((a) => a.name.toLowerCase().includes(q)) : allApps;
          return protoOk(
            toBinary(
              ListMiniAppsResponseSchema,
              create(ListMiniAppsResponseSchema, {
                miniApps: filtered,
                page: { nextCursor: q ? "" : "next_p2", hasMore: !q },
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/GetMiniApp")) {
          const decoded = fromBinary(GetMiniAppRequestSchema, body);
          const found = allApps.find((a) => a.appId === decoded.appId);
          if (!found) {
            return connectError(404, "not_found", "miniapp not found", "MINI_APP_NOT_FOUND");
          }
          return protoOk(
            toBinary(
              GetMiniAppResponseSchema,
              create(GetMiniAppResponseSchema, {
                miniApp: found,
                grantedScopes: installedGrants.get(found.appId) ?? [],
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.AuthorizationService/GetPublicApp")) {
          const decoded = fromBinary(GetPublicAppRequestSchema, body);
          return protoOk(
            toBinary(
              GetPublicAppResponseSchema,
              create(GetPublicAppResponseSchema, {
                app: create(PublicAppSchema, {
                  id: decoded.appId,
                  name: "みんなでクイズゲーム",
                  description: "友達とリアルタイムでクイズ対決ができるミニアプリです。",
                  homepageUrl: "https://quiz.example.com",
                  privacyPolicyUrl: "https://quiz.example.com/privacy",
                  userCount: 320,
                  createdAt: sampleTs(1_764_000_000n),
                }),
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/GetMiniAppReview")) {
          const decoded = fromBinary(GetMiniAppReviewRequestSchema, body);
          return protoOk(
            toBinary(
              GetMiniAppReviewResponseSchema,
              create(GetMiniAppReviewResponseSchema, {
                review: create(MiniAppReviewSchema, {
                  appId: decoded.appId,
                  state: MiniAppReviewState.APPROVED,
                  revision: 3,
                  reviewNote: "",
                  submittedAt: sampleTs(1_764_050_000n),
                  approvedAt: sampleTs(1_764_060_000n),
                }),
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/SubmitMiniApp")) {
          const decoded = fromBinary(SubmitMiniAppRequestSchema, body);
          return protoOk(
            toBinary(
              SubmitMiniAppResponseSchema,
              create(SubmitMiniAppResponseSchema, {
                review: create(MiniAppReviewSchema, {
                  appId: decoded.appId,
                  state: MiniAppReviewState.IN_REVIEW,
                  revision: 4,
                }),
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/GrantMiniApp")) {
          const decoded = fromBinary(GrantMiniAppRequestSchema, body);
          const merged = [
            ...new Set([...(installedGrants.get(decoded.appId) ?? []), ...decoded.scopes]),
          ];
          installedGrants.set(decoded.appId, merged);
          return protoOk(
            toBinary(
              GrantMiniAppResponseSchema,
              create(GrantMiniAppResponseSchema, { grantedScopes: merged }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/RevokeMiniAppGrant")) {
          const decoded = fromBinary(RevokeMiniAppGrantRequestSchema, body);
          installedGrants.delete(decoded.appId);
          return protoOk(
            toBinary(
              RevokeMiniAppGrantResponseSchema,
              create(RevokeMiniAppGrantResponseSchema, {}),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppService/StartMiniAppSignIn")) {
          const decoded = fromBinary(StartMiniAppSignInRequestSchema, body);
          lastSignInChallenge = decoded.codeChallenge;
          return protoOk(
            toBinary(
              StartMiniAppSignInResponseSchema,
              create(StartMiniAppSignInResponseSchema, { code: "code_one_time_123" }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppReviewService/ListMiniAppReviews")) {
          if (!allowModQueue) {
            return connectError(403, "permission_denied", "moderator only", "FORBIDDEN");
          }
          return protoOk(
            toBinary(
              ListMiniAppReviewsResponseSchema,
              create(ListMiniAppReviewsResponseSchema, {
                reviews: [
                  create(MiniAppReviewSchema, {
                    appId: "app_pending_9",
                    state: MiniAppReviewState.IN_REVIEW,
                    revision: 2,
                    submittedAt: sampleTs(1_764_550_000n),
                    app: create(PublicAppSchema, {
                      id: "app_pending_9",
                      name: "審査待ちアプリ",
                      owner: makeUser("u_other", "otherdev", "Other Dev", true),
                    }),
                    draft: create(MiniAppManifestSchema, {
                      name: "新着スタンプメーカー",
                      launchUrl: "https://maker.example.com/launch",
                      scopes: ["profile"],
                    }),
                  }),
                ],
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.MiniAppReviewService/ReviewMiniApp")) {
          const decoded = fromBinary(ReviewMiniAppRequestSchema, body);
          lastModApproved = decoded.approve;
          lastReviewNote = decoded.note;
          return protoOk(
            toBinary(
              ReviewMiniAppResponseSchema,
              create(ReviewMiniAppResponseSchema, {
                review: create(MiniAppReviewSchema, {
                  appId: decoded.appId,
                  revision: decoded.revision,
                  state: decoded.approve
                    ? MiniAppReviewState.APPROVED
                    : MiniAppReviewState.REJECTED,
                  reviewNote: decoded.note,
                }),
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.AuthorizationService/ListAuthorizedApps")) {
          return protoOk(
            toBinary(
              ListAuthorizedAppsResponseSchema,
              create(ListAuthorizedAppsResponseSchema, { apps: oauthApps }),
            ),
          );
        }

        if (path.endsWith("/tokuly.dev.v1.AuthorizationService/RevokeAuthorizedApp")) {
          const decoded = fromBinary(RevokeAuthorizedAppRequestSchema, body);
          oauthApps = oauthApps.filter((a) => a.app?.id !== decoded.appId);
          return protoOk(
            toBinary(
              RevokeAuthorizedAppResponseSchema,
              create(RevokeAuthorizedAppResponseSchema, {}),
            ),
          );
        }

        if (path.endsWith("/tokuly.engagement.v1.EngagementService/GetEngagement")) {
          return protoOk(
            toBinary(
              GetEngagementResponseSchema,
              create(GetEngagementResponseSchema, {
                engagement: create(SubjectEngagementSchema, {
                  interactionsEnabled: true,
                  commentCount: BigInt(comments.length),
                  reactions: {
                    likeCount: BigInt(likeCount),
                    viewerReaction: liked ? { kind: ReactionKind.LIKE, emoji: "" } : undefined,
                  },
                }),
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.engagement.v1.CommentService/ListComments")) {
          return protoOk(
            toBinary(
              ListCommentsResponseSchema,
              create(ListCommentsResponseSchema, {
                commentsEnabled: true,
                totalCount: BigInt(comments.length),
                comments: comments.map((c) =>
                  create(CommentSchema, {
                    id: c.id,
                    text: c.text,
                    status: CommentStatus.PUBLISHED,
                    likeCount: 1n,
                    createdAt: sampleTs(),
                    author: {
                      user: makeUser(
                        c.userId,
                        c.userId === "u_alice" ? "alice" : "bob",
                        c.userId === "u_alice" ? "Alice" : "Bob",
                        false,
                      ),
                    },
                  }),
                ),
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.engagement.v1.CommentService/CreateComment")) {
          const decoded = fromBinary(CreateCommentRequestSchema, body);
          const id = `cmt_${comments.length + 1}`;
          comments.unshift({ id, text: decoded.text, userId: "u_alice" });
          return protoOk(
            toBinary(
              CreateCommentResponseSchema,
              create(CreateCommentResponseSchema, {
                comment: create(CommentSchema, { id, text: decoded.text }),
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.engagement.v1.CommentService/DeleteComment")) {
          const decoded = fromBinary(DeleteCommentRequestSchema, body);
          const idx = comments.findIndex((c) => c.id === decoded.commentId);
          if (idx >= 0) comments.splice(idx, 1);
          return protoOk(
            toBinary(
              DeleteCommentResponseSchema,
              create(DeleteCommentResponseSchema, { removedCount: 1 }),
            ),
          );
        }

        if (path.endsWith("/tokuly.engagement.v1.ReactionService/SetReaction")) {
          fromBinary(SetReactionRequestSchema, body);
          liked = true;
          likeCount += 1;
          return protoOk(
            toBinary(
              SetReactionResponseSchema,
              create(SetReactionResponseSchema, {
                reactions: { likeCount: BigInt(likeCount) },
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.engagement.v1.ReactionService/RemoveReaction")) {
          fromBinary(RemoveReactionRequestSchema, body);
          liked = false;
          likeCount = Math.max(0, likeCount - 1);
          return protoOk(
            toBinary(
              RemoveReactionResponseSchema,
              create(RemoveReactionResponseSchema, {
                reactions: { likeCount: BigInt(likeCount) },
              }),
            ),
          );
        }

        if (path.endsWith("/tokuly.engagement.v1.ReportService/CreateReport")) {
          const decoded = fromBinary(CreateReportRequestSchema, body);
          lastReportSubjectType = decoded.subject?.type ?? 0;
          lastReportCategory = decoded.category;
          return protoOk(
            toBinary(
              CreateReportResponseSchema,
              create(CreateReportResponseSchema, {
                report: create(ReportSchema, {
                  id: "rep_app_1",
                  status: ReportStatus.SUBMITTED,
                }),
              }),
            ),
          );
        }

        return connectError(404, "unimplemented", `unhandled ${path}`);
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);

    // 1. Store search & category filtering
    const storeAll = await miniappsLoadStore(["", "all", false, "", 1], store);
    expect(storeAll.apps).toHaveLength(3);
    expect(storeAll.hasMore).toBe(true);
    expect(storeAll.nextCursor).toBe("next_p2");
    expect(storeAll.categories.find((c) => c.key === "games")?.count).toBe(1);
    assertJsonSafe(storeAll);

    const storeGames = await miniappsLoadStore(["", "games", false, "", 1], store);
    expect(storeGames.apps.map((a) => a.id)).toEqual(["app_game"]);

    const storeSearch = await miniappsLoadStore(["  割り勘  ", "all", false, "", 1], store);
    expect(lastListQuery).toBe("割り勘");
    expect(storeSearch.apps.map((a) => a.id)).toEqual(["app_split"]);

    // 2. Install & Pin
    const installed = await miniappsInstallApp(["app_game", false, 1_764_600_000_000], store);
    expect(installed.ok).toBe(true);
    const pinned = await miniappsTogglePin(["app_game"], store);
    expect(pinned.ok).toBe(true);
    expect(pinned.active).toBe(true);

    // 3. Detail + Launch session + Card path validation + PKCE Sign-In
    const detail = await miniappsLoadDetail(["app_game", false, 1], store);
    expect(detail.found).toBe(true);
    expect(detail.description).toContain("クイズ対決");
    expect(detail.userCount).toBe(320);
    expect(detail.manifestReview.stateCode).toBe("approved");
    expect(detail.likeCount).toBe(7);
    expect(detail.reviews).toHaveLength(1);
    expect(detail.app.pinned).toBe(true);
    assertJsonSafe(detail);

    // Reject off-origin / backslash card paths
    const badPath = await miniappsLaunchSession(
      ["app_game", "//evil.example.com/phish", false, 1_764_600_010_000],
      store,
    );
    expect(badPath.ok).toBe(false);
    expect(badPath.error).toContain("同一オリジン");

    const launched = await miniappsLaunchSession(
      ["app_game", "/room?id=42", false, 1_764_600_020_000],
      store,
    );
    expect(launched.ok).toBe(true);
    expect(launched.resolvedUrl).toBe("https://quiz.example.com/room?id=42");
    expect(launched.cspRule).toBe("frame-src https://quiz.example.com");
    expect(launched.signInReady).toBe(true);
    expect(launched.launchCount).toBe(1);
    assertJsonSafe(launched);

    const badSignIn = await miniappsStartSignIn(["app_game", "short", false], store);
    expect(badSignIn.ok).toBe(false);

    const signIn = await miniappsStartSignIn(
      ["app_game", "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk", false],
      store,
    );
    expect(signIn.ok).toBe(true);
    expect(signIn.code).toBe("code_one_time_123");
    expect(lastSignInChallenge).toBe("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk");

    // 4. Grant scopes + Home launcher shelves + Moderation queue
    const granted = await miniappsGrantScopes(["app_split", "profile", false], store);
    expect(granted.ok).toBe(true);

    const nonModHome = await miniappsLoadHome([false, 1], store);
    expect(nonModHome.canModerate).toBe(false);
    expect(nonModHome.installedCount).toBe(2);
    expect(nonModHome.pinnedCount).toBe(1);
    expect(nonModHome.recentCount).toBe(1);
    assertJsonSafe(nonModHome);

    allowModQueue = true;
    const modHome = await miniappsLoadHome([false, 1], store);
    expect(modHome.canModerate).toBe(true);
    expect(modHome.pendingReviewCount).toBe(1);
    expect(modHome.reviewQueue[0]?.draftName).toBe("新着スタンプメーカー");
    assertJsonSafe(modHome);

    const modRejectEmpty = await miniappsModerateReview(["app_pending_9", 2, false, ""], store);
    expect(modRejectEmpty.ok).toBe(false);
    expect(modRejectEmpty.error).toContain("審査理由");

    const modApprove = await miniappsModerateReview(["app_pending_9", 2, true, "確認済み"], store);
    expect(modApprove.ok).toBe(true);
    expect(lastModApproved).toBe(true);
    expect(lastReviewNote).toBe("確認済み");

    const submitManifest = await miniappsSubmitManifestReview(["app_game"], store);
    expect(submitManifest.ok).toBe(true);

    // 5. Like, Review comment submit/delete, Report app
    const likedRes = await miniappsToggleLike(["app_game", false], store);
    expect(likedRes.ok).toBe(true);
    expect(likedRes.active).toBe(true);

    const emptyReview = await miniappsSubmitReview(["app_game", 5, "   "], store);
    expect(emptyReview.ok).toBe(false);

    const postedReview = await miniappsSubmitReview(["app_game", 4, "友達と盛り上がった！"], store);
    expect(postedReview.ok).toBe(true);
    expect(postedReview.targetId).toBe("cmt_2");

    const afterPostDetail = await miniappsLoadDetail(["app_game", false, 1], store);
    expect(afterPostDetail.viewerLiked).toBe(true);
    expect(afterPostDetail.reviews[0]?.text).toBe("★★★★☆ 友達と盛り上がった！");
    expect(afterPostDetail.reviews[0]?.isAuthor).toBe(true);

    const deletedReview = await miniappsDeleteReview(["cmt_2"], store);
    expect(deletedReview.ok).toBe(true);

    const reported = await miniappsReportApp(["app_game", "spam", "誤認を招く表現がある"], store);
    expect(reported.ok).toBe(true);
    expect(lastReportSubjectType).toBe(SubjectType.APP);
    expect(lastReportCategory).toBe(ReportCategory.SPAM);

    // 6. Permissions screen & Revoke OAuth + MiniApp grants
    const permsBefore = await miniappsLoadPerms([false, "", 1], store);
    expect(permsBefore.oauthCount).toBe(1);
    expect(permsBefore.miniappGrantCount).toBe(2);
    expect(permsBefore.items.map((i) => i.appId)).toContain("oauth_1");
    expect(permsBefore.items.map((i) => i.appId)).toContain("app_game");
    assertJsonSafe(permsBefore);

    const revokeOAuth = await miniappsRevokePermission(["oauth_1", "oauth"], store);
    expect(revokeOAuth.ok).toBe(true);

    const revokeMini = await miniappsRevokePermission(["app_split", "miniapp"], store);
    expect(revokeMini.ok).toBe(true);

    const permsAfter = await miniappsLoadPerms([false, "", 1], store);
    expect(permsAfter.oauthCount).toBe(0);
    expect(permsAfter.miniappGrantCount).toBe(1);

    // 7. Uninstall & Clear recents
    const uninstalled = await miniappsUninstallApp(["app_game"], store);
    expect(uninstalled.ok).toBe(true);
    expect(getMiniAppsRuntimeSnapshotForTests().installedIds).not.toContain("app_game");
    expect(getMiniAppsRuntimeSnapshotForTests().pinnedIds).not.toContain("app_game");

    const clearedRecent = await miniappsClearRecent(["app_game"], store);
    expect(clearedRecent.ok).toBe(true);
    expect(getMiniAppsRuntimeSnapshotForTests().recentIds).toEqual([]);

    // 8. runForget & runForgetUser clear in-memory runtime state cleanly
    expect(getMiniAppsRuntimeSnapshotForTests().cachedAppIds.length).toBeGreaterThan(0);
    runForget();
    const afterForget = getMiniAppsRuntimeSnapshotForTests();
    expect(afterForget.accountKey).toBe("");
    expect(afterForget.cachedAppIds).toEqual([]);
    expect(afterForget.installedIds).toEqual([]);
    expect(afterForget.reportedIds).toEqual([]);

    await miniappsLoadDetail(["app_split", false, 1], store);
    expect(getMiniAppsRuntimeSnapshotForTests().accountKey).toContain("u_alice");
    await runForgetUser(server.url.origin, "u_alice");
    expect(getMiniAppsRuntimeSnapshotForTests().accountKey).toBe("");
  });

  it("maps domain errors, offline failures, and rethrows bake errors", async () => {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch() {
        return connectError(409, "failed_precondition", "review outdated", "REVIEW_OUTDATED");
      },
    });
    servers.push(server);

    const store = createAuthedStore(server.url.origin);
    const modFail = await miniappsModerateReview(["app_1", 1, true, ""], store);
    expect(modFail.ok).toBe(false);
    expect(modFail.error).toContain("リビジョンが更新");
    assertJsonSafe(modFail);

    // Offline server test
    const deadStore = createAuthedStore("http://127.0.0.1:1");
    const offlineDetail = await miniappsLoadDetail(["app_1", false, 1], deadStore);
    expect(offlineDetail.found).toBe(false);
    expect(offlineDetail.error.length).toBeGreaterThan(0);
    assertJsonSafe(offlineDetail);

    // Bake error propagation check
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (() =>
      Promise.reject({ code: "bake", message: "bake abort" })) as unknown as typeof fetch;
    try {
      await expect(miniappsLoadStore(["", "all", false, "", 1], store)).rejects.toMatchObject({
        code: "bake",
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
