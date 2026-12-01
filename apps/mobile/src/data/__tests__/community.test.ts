import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { SubjectType } from "../../../../../packages/api/src/gen/tokuly/common/v1/common_pb.ts";
import {
  AttendanceStatus,
  BanMemberRequestSchema,
  BanMemberResponseSchema,
  CancelEventRequestSchema,
  CancelEventResponseSchema,
  CancelJoinRequestRequestSchema,
  CancelJoinRequestResponseSchema,
  CheckHandleRequestSchema,
  CheckHandleResponseSchema,
  ClearTimeoutRequestSchema,
  ClearTimeoutResponseSchema,
  CommunityCategory,
  CommunityVisibility,
  CreateChannelRequestSchema,
  CreateChannelResponseSchema,
  CreateCommunityRequestSchema,
  CreateCommunityResponseSchema,
  CreateEventRequestSchema,
  CreateEventResponseSchema,
  CreateInviteRequestSchema,
  CreateInviteResponseSchema,
  CreateReplyRequestSchema,
  CreateReplyResponseSchema,
  CreateThreadRequestSchema,
  CreateThreadResponseSchema,
  DeleteReplyRequestSchema,
  DeleteReplyResponseSchema,
  DeleteThreadRequestSchema,
  DeleteThreadResponseSchema,
  DirectorySort,
  GetCommunityRequestSchema,
  GetCommunityResponseSchema,
  GetSafetySettingsRequestSchema,
  GetSafetySettingsResponseSchema,
  GetThreadRequestSchema,
  GetThreadResponseSchema,
  HiddenReason,
  JoinCommunityRequestSchema,
  JoinCommunityResponseSchema,
  LeaveCommunityRequestSchema,
  LeaveCommunityResponseSchema,
  ListAnnouncementsRequestSchema,
  ListAnnouncementsResponseSchema,
  ListBansRequestSchema,
  ListBansResponseSchema,
  ListChannelsRequestSchema,
  ListChannelsResponseSchema,
  ListDirectoryRequestSchema,
  ListDirectoryResponseSchema,
  ListEventsRequestSchema,
  ListEventsResponseSchema,
  ListFriendsCommunitiesResponseSchema,
  ListInvitesRequestSchema,
  ListInvitesResponseSchema,
  ListJoinRequestsRequestSchema,
  ListJoinRequestsResponseSchema,
  ListMembersRequestSchema,
  ListMembersResponseSchema,
  ListModerationLogRequestSchema,
  ListModerationLogResponseSchema,
  ListMyCommunitiesResponseSchema,
  ListPopularTagsResponseSchema,
  ListRepliesRequestSchema,
  ListRepliesResponseSchema,
  ListReviewQueueRequestSchema,
  ListReviewQueueResponseSchema,
  ListSchoolCommunitiesResponseSchema,
  ListThreadsRequestSchema,
  ListThreadsResponseSchema,
  ListTrendingResponseSchema,
  LockThreadRequestSchema,
  LockThreadResponseSchema,
  MarkReadRequestSchema,
  MarkReadResponseSchema,
  MemberRole,
  MembershipStatus,
  ModerationAction,
  NotificationLevel,
  Permission,
  PinThreadRequestSchema,
  PinThreadResponseSchema,
  PostingPolicy,
  PostState,
  PreviewInviteRequestSchema,
  PreviewInviteResponseSchema,
  RemoveMemberRequestSchema,
  RemoveMemberResponseSchema,
  RespondJoinRequestRequestSchema,
  RespondJoinRequestResponseSchema,
  ReviewDecision,
  ReviewPostRequestSchema,
  ReviewPostResponseSchema,
  RevokeInviteRequestSchema,
  RevokeInviteResponseSchema,
  RsvpAnswer,
  RsvpRequestSchema,
  RsvpResponseSchema,
  SetAnnouncementRequestSchema,
  SetAnnouncementResponseSchema,
  SetMemberRoleRequestSchema,
  SetMemberRoleResponseSchema,
  TimeoutMemberRequestSchema,
  TimeoutMemberResponseSchema,
  UnbanMemberRequestSchema,
  UnbanMemberResponseSchema,
  UpdateCommunityRequestSchema,
  UpdateCommunityResponseSchema,
  UpdateMembershipRequestSchema,
  UpdateMembershipResponseSchema,
  UpdateSafetySettingsRequestSchema,
  UpdateSafetySettingsResponseSchema,
  VotePollRequestSchema,
  VotePollResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/community/v1/community_pb.ts";
import {
  CreateReportRequestSchema,
  CreateReportResponseSchema,
  ReactionKind,
  RemoveReactionRequestSchema,
  RemoveReactionResponseSchema,
  SetReactionRequestSchema,
  SetReactionResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/engagement/v1/engagement_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { communityHandlers, getCommunityRuntimeSnapshotForTests } from "../features/community.ts";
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
  token = "tok_comm_test",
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
      refreshToken: "ref_comm",
      sessionId: "sess_comm",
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

describe("community data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports uniquely prefixed communityHandlers", () => {
    const keys = Object.keys(communityHandlers).sort();
    for (const k of keys) {
      expect(k.startsWith("community")).toBe(true);
    }
    const required = [
      "communityLoadDiscovery",
      "communityPreviewInvite",
      "communityCheckHandle",
      "communityCreate",
      "communityLoadDetail",
      "communityJoin",
      "communityLeave",
      "communityCancelJoinRequest",
      "communityUpdateMembership",
      "communityCreateThread",
      "communityCreateReply",
      "communityDeleteThread",
      "communityDeleteReply",
      "communityReactPost",
      "communityPinThread",
      "communityLockThread",
      "communitySetAnnouncement",
      "communityVotePoll",
      "communityMarkRead",
      "communityCreateEvent",
      "communityRsvpEvent",
      "communityCancelEvent",
      "communityLoadMod",
      "communityRespondJoinRequest",
      "communitySetMemberRole",
      "communityKickMember",
      "communityBanMember",
      "communityUnbanMember",
      "communityTimeoutMember",
      "communityReviewPost",
      "communityReportPost",
      "communityUpdateRules",
      "communityUpdateSafety",
      "communityCreateInvite",
      "communityRevokeInvite",
      "communityCreateChannel",
    ];
    for (const r of required) {
      expect(keys).toContain(r);
    }
  });

  it("loads discovery, directory search, categories, invite preview, and creates community with minor guards", async () => {
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    const createRequests: Array<{
      name: string;
      handle: string;
      visibility: CommunityVisibility;
      category: CommunityCategory;
    }> = [];
    const directoryQueries: Array<{
      query: string;
      category: CommunityCategory;
      sort: DirectorySort;
    }> = [];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.community.v1.CommunityService/ListMyCommunities") {
          return protoRes(ListMyCommunitiesResponseSchema, {
            communities: [
              {
                id: "comm_1",
                handle: "tennis_club",
                name: "テニス部",
                description: "放課後コートで練習しよう",
                category: CommunityCategory.CLUB,
                visibility: CommunityVisibility.RESTRICTED,
                schoolName: "さくら高校",
                memberCount: 24,
                maxMembers: 200,
                threadCount: 12,
                tags: ["テニス", "部活"],
                createdAt: ts,
                lastActivityAt: ts,
                viewer: {
                  status: MembershipStatus.MEMBER,
                  role: MemberRole.ADMIN,
                  permissions: [Permission.POST, Permission.MODERATE_CONTENT],
                  hasUnread: true,
                },
              },
            ],
            requested: [
              {
                id: "comm_req_1",
                handle: "study_math",
                name: "数学研究会",
                category: CommunityCategory.STUDY,
                visibility: CommunityVisibility.RESTRICTED,
                memberCount: 8,
                viewer: { status: MembershipStatus.REQUESTED },
              },
            ],
            maxOwned: 5,
            ownedCount: 1,
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityDiscoveryService/ListDirectory") {
          const decoded = fromBinary(ListDirectoryRequestSchema, raw);
          directoryQueries.push({
            query: decoded.query,
            category: decoded.category,
            sort: decoded.sort,
          });
          return protoRes(ListDirectoryResponseSchema, {
            communities: [
              {
                id: "comm_dir_1",
                handle: "tokuly_tech",
                name: "テック雑談",
                description: "開発やガジェットの話",
                category: CommunityCategory.TECH,
                visibility: CommunityVisibility.PUBLIC,
                memberCount: 120,
                threadCount: 45,
                tags: ["tech"],
              },
              {
                id: "comm_adult_1",
                handle: "late_night",
                name: "深夜大人の部屋",
                description: "年齢制限あり",
                category: CommunityCategory.OTHER,
                visibility: CommunityVisibility.PUBLIC,
                memberCount: 50,
                tags: ["r18", "adult"],
              },
            ],
            page: { nextCursor: "dir_next", hasMore: true },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityDiscoveryService/ListTrending") {
          return protoRes(ListTrendingResponseSchema, {
            communities: [
              {
                id: "comm_trend_1",
                handle: "oshi_fes",
                name: "推し活広場",
                category: CommunityCategory.OSHI,
                visibility: CommunityVisibility.PUBLIC,
                memberCount: 88,
              },
            ],
          });
        }

        if (
          url.pathname === "/tokuly.community.v1.CommunityDiscoveryService/ListFriendsCommunities"
        ) {
          return protoRes(ListFriendsCommunitiesResponseSchema, {
            communities: [
              {
                community: {
                  id: "comm_fr_1",
                  handle: "boardgames",
                  name: "ボドゲ会",
                  category: CommunityCategory.GAME,
                  visibility: CommunityVisibility.PUBLIC,
                  memberCount: 16,
                },
                friends: [{ id: "u_alice", handle: "alice", displayName: "Alice" }],
                friendCount: 3,
              },
            ],
          });
        }

        if (
          url.pathname === "/tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities"
        ) {
          return protoRes(ListSchoolCommunitiesResponseSchema, {
            schoolName: "さくら高校",
            communities: [
              {
                id: "comm_sch_1",
                handle: "sakura_3b",
                name: "3年B組",
                category: CommunityCategory.SCHOOL,
                visibility: CommunityVisibility.RESTRICTED,
                schoolName: "さくら高校",
                memberCount: 32,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityDiscoveryService/ListPopularTags") {
          return protoRes(ListPopularTagsResponseSchema, {
            tags: [{ tag: "文化祭", communityCount: 9 }],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/PreviewInvite") {
          const decoded = fromBinary(PreviewInviteRequestSchema, raw);
          if (decoded.inviteCode === "BAD") {
            return connectErr(404, "not_found", "Invalid invite", "INVITE_INVALID");
          }
          return protoRes(PreviewInviteResponseSchema, {
            community: {
              id: "comm_inv_1",
              handle: "secret_club",
              name: "ひみつの天文部",
              category: CommunityCategory.CLUB,
              visibility: CommunityVisibility.HIDDEN,
              memberCount: 11,
            },
            inviter: { id: "u_alice", handle: "alice", displayName: "Alice" },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/CheckHandle") {
          const decoded = fromBinary(CheckHandleRequestSchema, raw);
          return protoRes(CheckHandleResponseSchema, {
            available: decoded.handle !== "taken",
            reason: decoded.handle === "taken" ? "HANDLE_TAKEN" : "",
            normalized: decoded.handle.toLowerCase(),
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/CreateCommunity") {
          const decoded = fromBinary(CreateCommunityRequestSchema, raw);
          createRequests.push({
            name: decoded.name,
            handle: decoded.handle,
            visibility: decoded.visibility,
            category: decoded.category,
          });
          return protoRes(CreateCommunityResponseSchema, {
            community: {
              id: `comm_created_${createRequests.length}`,
              handle: decoded.handle,
              name: decoded.name,
              description: decoded.description,
              category: decoded.category,
              visibility: decoded.visibility,
              schoolName: decoded.schoolName,
              tags: decoded.tags,
              memberCount: 1,
              createdAt: ts,
              viewer: {
                status: MembershipStatus.MEMBER,
                role: MemberRole.OWNER,
                permissions: [Permission.MANAGE_COMMUNITY, Permission.POST],
              },
            },
          });
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      // Auth gen <= 0 returns empty cleanly without RPC
      const uninit = await communityHandlers.communityLoadDiscovery([0], store);
      expect(uninit.joined).toEqual([]);
      expect(uninit.error).toBe("");

      // Adult discovery includes adult-tagged community
      const adultDisc = await communityHandlers.communityLoadDiscovery(
        [1, "discover", "tech", "tech", "new", false],
        store,
      );
      assertJsonSafeFlatValue(adultDisc);
      expect(adultDisc.error).toBe("");
      expect(adultDisc.joined).toHaveLength(1);
      expect(adultDisc.joined[0]!.hasUnread).toBe(true);
      expect(adultDisc.requested).toHaveLength(1);
      expect(adultDisc.directory).toHaveLength(2);
      expect(adultDisc.friendsCommunities[0]!.friendsSummary).toContain("Alice");
      expect(adultDisc.schoolName).toBe("さくら高校");
      expect(adultDisc.popularTags[0]).toEqual({ tag: "文化祭", communityCount: 9 });
      expect(directoryQueries[0]).toEqual({
        query: "tech",
        category: CommunityCategory.TECH,
        sort: DirectorySort.NEW,
      });

      // Minor discovery filters out adult-tagged communities
      const minorDisc = await communityHandlers.communityLoadDiscovery(
        [1, "discover", "", "all", "members", true],
        store,
      );
      assertJsonSafeFlatValue(minorDisc);
      expect(minorDisc.directory.map((c) => c.id)).toEqual(["comm_dir_1"]);

      // Invite preview works with URL or code and surfaces INVITE_INVALID
      const prevOk = await communityHandlers.communityPreviewInvite(
        ["https://tokuly.app/join/INV123"],
        store,
      );
      expect(prevOk.ok).toBe(true);
      expect(prevOk.community.name).toBe("ひみつの天文部");
      expect(prevOk.inviterDisplayName).toBe("Alice");
      const prevBad = await communityHandlers.communityPreviewInvite(["BAD"], store);
      expect(prevBad.ok).toBe(false);
      expect(prevBad.error).toContain("招待コードが無効");

      // Handle availability check
      const hFree = await communityHandlers.communityCheckHandle(["new_club"], store);
      expect(hFree.ok).toBe(true);
      expect(hFree.available).toBe(true);
      const hTaken = await communityHandlers.communityCheckHandle(["taken"], store);
      expect(hTaken.ok).toBe(false);
      expect(hTaken.error).toContain("すでに使われています");

      // Minor visibility / adult guard: blocks adult flag/tag before RPC
      const blockedAdult = await communityHandlers.communityCreate(
        [
          "大人の部",
          "adult_room",
          "説明",
          "other",
          "public",
          "r18",
          "",
          "",
          "",
          true,
          false,
          true,
          true,
        ],
        store,
      );
      expect(blockedAdult.ok).toBe(false);
      expect(blockedAdult.minorGuarded).toBe(true);
      expect(blockedAdult.error).toContain("未成年保護モード");
      expect(createRequests).toHaveLength(0);

      // Minor visibility guard: HIDDEN clamps to RESTRICTED safely
      const clampedHidden = await communityHandlers.communityCreate(
        [
          "クラス部屋",
          "class_3b",
          "3B連絡用",
          "school",
          "hidden",
          "#連絡",
          "さくら高校",
          "仲良く: ルール",
          "組番号は？",
          true,
          false,
          true,
          false,
        ],
        store,
      );
      assertJsonSafeFlatValue(clampedHidden);
      expect(clampedHidden.ok).toBe(true);
      expect(clampedHidden.minorGuarded).toBe(true);
      expect(clampedHidden.visibilityKey).toBe("restricted");
      expect(createRequests[0]!.visibility).toBe(CommunityVisibility.RESTRICTED);

      // Adult can create HIDDEN community
      const adultHidden = await communityHandlers.communityCreate(
        [
          "秘密のゲーム会",
          "secret_games",
          "招待のみ",
          "game",
          "hidden",
          "",
          "",
          "",
          "",
          false,
          true,
          false,
          false,
        ],
        store,
      );
      expect(adultHidden.ok).toBe(true);
      expect(adultHidden.visibilityKey).toBe("hidden");
      expect(createRequests[1]!.visibility).toBe(CommunityVisibility.HIDDEN);
    } finally {
      await server.stop(true);
    }
  });

  it("loads community detail, joins/leaves, posts/reacts/pins/polls on board, and creates/RSVPs events", async () => {
    const ts = create(TimestampSchema, { seconds: 1700001000n, nanos: 0 });
    const futureTs = create(TimestampSchema, { seconds: 1800000000n, nanos: 0 });
    let memberStatus = MembershipStatus.NONE;
    let threadPinned = false;
    let threadLocked = false;
    let threadAnnounced = false;
    let likeCount = 2n;
    let myRsvp = AttendanceStatus.UNSPECIFIED;
    let createdEventStartSeconds = 0n;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.community.v1.CommunityService/GetCommunity") {
          const decoded = fromBinary(GetCommunityRequestSchema, raw);
          if (decoded.communityId === "missing_comm") {
            return connectErr(404, "not_found", "Missing", "COMMUNITY_NOT_FOUND");
          }
          return protoRes(GetCommunityResponseSchema, {
            community: {
              id: "comm_1",
              handle: "tennis_club",
              name: "テニス部",
              description: "みんなで練習",
              category: CommunityCategory.CLUB,
              visibility: CommunityVisibility.PUBLIC,
              memberCount: 25,
              threadCount: 2,
              rules: [{ title: "あいさつ", body: "練習前は挨拶しよう" }],
              joinQuestions: ["ラケット持ってる？"],
              settings: { membersCanInvite: true, membersCanCreateEvents: true },
              owner: { id: "u_owner", handle: "captain", displayName: "部長" },
              viewer: {
                status: memberStatus,
                role:
                  memberStatus === MembershipStatus.MEMBER
                    ? MemberRole.ADMIN
                    : MemberRole.UNSPECIFIED,
                permissions:
                  memberStatus === MembershipStatus.MEMBER
                    ? [
                        Permission.POST,
                        Permission.CREATE_EVENT,
                        Permission.MODERATE_CONTENT,
                        Permission.MANAGE_MEMBERS,
                        Permission.ANNOUNCE,
                      ]
                    : [],
                notificationLevel: NotificationLevel.ALL,
                showOnProfile: true,
              },
            },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/JoinCommunity") {
          fromBinary(JoinCommunityRequestSchema, raw);
          memberStatus = MembershipStatus.MEMBER;
          return protoRes(JoinCommunityResponseSchema, {
            status: MembershipStatus.MEMBER,
            community: { id: "comm_1", handle: "tennis_club", name: "テニス部" },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/LeaveCommunity") {
          fromBinary(LeaveCommunityRequestSchema, raw);
          memberStatus = MembershipStatus.NONE;
          return protoRes(LeaveCommunityResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/CancelJoinRequest") {
          fromBinary(CancelJoinRequestRequestSchema, raw);
          return protoRes(CancelJoinRequestResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/UpdateMembership") {
          const decoded = fromBinary(UpdateMembershipRequestSchema, raw);
          expect(decoded.notificationLevel).toBe(NotificationLevel.MENTIONS);
          return protoRes(UpdateMembershipResponseSchema, {
            viewer: {
              status: MembershipStatus.MEMBER,
              notificationLevel: NotificationLevel.MENTIONS,
              showOnProfile: false,
            },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/ListChannels") {
          fromBinary(ListChannelsRequestSchema, raw);
          return protoRes(ListChannelsResponseSchema, {
            channels: [
              {
                id: "ch_general",
                communityId: "comm_1",
                name: "雑談",
                emoji: "💬",
                posting: PostingPolicy.EVERYONE,
                canPost: true,
              },
              {
                id: "ch_anon",
                communityId: "comm_1",
                name: "相談箱",
                emoji: "🎭",
                anonymous: true,
                posting: PostingPolicy.EVERYONE,
                canPost: true,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/ListThreads") {
          fromBinary(ListThreadsRequestSchema, raw);
          return protoRes(ListThreadsResponseSchema, {
            pinned: threadPinned
              ? [
                  {
                    id: "th_1",
                    shortId: "short_th1",
                    communityId: "comm_1",
                    channelId: "ch_general",
                    title: "今週末の練習試合",
                    body: "9時にコート集合！",
                    author: { id: "u_me", handle: "me", displayName: "Me" },
                    pinned: true,
                    locked: threadLocked,
                    announcement: threadAnnounced,
                    likeCount,
                    replyCount: 1,
                    createdAt: ts,
                    lastActivityAt: ts,
                    viewer: { mine: true, canDelete: true, canModerate: true, canReply: true },
                  },
                ]
              : [],
            threads: [
              ...(threadPinned
                ? []
                : [
                    {
                      id: "th_1",
                      shortId: "short_th1",
                      communityId: "comm_1",
                      channelId: "ch_general",
                      title: "今週末の練習試合",
                      body: "9時にコート集合！",
                      author: { id: "u_me", handle: "me", displayName: "Me" },
                      pinned: false,
                      locked: threadLocked,
                      announcement: threadAnnounced,
                      likeCount,
                      replyCount: 1,
                      createdAt: ts,
                      lastActivityAt: ts,
                      viewer: { mine: true, canDelete: true, canModerate: true, canReply: true },
                      poll: {
                        options: [
                          { id: "opt_1", text: "午前", voteCount: 3 },
                          { id: "opt_2", text: "午後", voteCount: 1 },
                        ],
                        voterCount: 4,
                        resultsVisible: true,
                        myOptionIds: ["opt_1"],
                      },
                    },
                  ]),
              {
                id: "th_anon",
                shortId: "short_anon",
                communityId: "comm_1",
                channelId: "ch_anon",
                title: "匿名の質問",
                body: "ラケットのおすすめは？",
                pseudonym: {
                  name: { ja: "あおいペンギン", en: "Blue Penguin" },
                  emoji: "🐧",
                  tag: "k3f9",
                },
                createdAt: ts,
                lastActivityAt: ts,
                viewer: { mine: false, canModerate: true, canReply: true },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/ListAnnouncements") {
          fromBinary(ListAnnouncementsRequestSchema, raw);
          return protoRes(ListAnnouncementsResponseSchema, { threads: [] });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/GetThread") {
          const decoded = fromBinary(GetThreadRequestSchema, raw);
          return protoRes(GetThreadResponseSchema, {
            thread: {
              id: decoded.threadId,
              shortId: "short_th1",
              communityId: "comm_1",
              channelId: "ch_general",
              title: "今週末の練習試合",
              body: "9時にコート集合！",
              author: { id: "u_me", handle: "me", displayName: "Me" },
              pinned: threadPinned,
              locked: threadLocked,
              likeCount,
              replyCount: 1,
              createdAt: ts,
            },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/ListReplies") {
          fromBinary(ListRepliesRequestSchema, raw);
          return protoRes(ListRepliesResponseSchema, {
            replies: [
              {
                id: "rep_1",
                threadId: "th_1",
                number: 1,
                body: "了解です！",
                author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                likeCount: 1n,
                createdAt: ts,
                viewer: { mine: false, canDelete: true },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/CreateThread") {
          const decoded = fromBinary(CreateThreadRequestSchema, raw);
          expect(decoded.channelId).toBe("ch_general");
          expect(decoded.poll?.options).toEqual(["賛成", "反対"]);
          return protoRes(CreateThreadResponseSchema, {
            thread: {
              id: "th_new",
              shortId: "short_new",
              communityId: "comm_1",
              channelId: decoded.channelId,
              title: decoded.title,
              body: decoded.body,
            },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/CreateReply") {
          const decoded = fromBinary(CreateReplyRequestSchema, raw);
          return protoRes(CreateReplyResponseSchema, {
            reply: { id: "rep_new", threadId: decoded.threadId, body: decoded.body, number: 2 },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/PinThread") {
          const decoded = fromBinary(PinThreadRequestSchema, raw);
          threadPinned = decoded.pinned;
          return protoRes(PinThreadResponseSchema, {
            thread: { id: decoded.threadId, pinned: threadPinned },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/LockThread") {
          const decoded = fromBinary(LockThreadRequestSchema, raw);
          threadLocked = decoded.locked;
          return protoRes(LockThreadResponseSchema, {
            thread: { id: decoded.threadId, locked: threadLocked },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/SetAnnouncement") {
          const decoded = fromBinary(SetAnnouncementRequestSchema, raw);
          threadAnnounced = decoded.announcement;
          return protoRes(SetAnnouncementResponseSchema, {
            thread: { id: decoded.threadId, announcement: threadAnnounced },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/VotePoll") {
          const decoded = fromBinary(VotePollRequestSchema, raw);
          expect(decoded.optionIds).toEqual(["opt_2"]);
          return protoRes(VotePollResponseSchema, {
            poll: { voterCount: 5, myOptionIds: ["opt_2"] },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/MarkRead") {
          fromBinary(MarkReadRequestSchema, raw);
          return protoRes(MarkReadResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/DeleteThread") {
          fromBinary(DeleteThreadRequestSchema, raw);
          return protoRes(DeleteThreadResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/DeleteReply") {
          fromBinary(DeleteReplyRequestSchema, raw);
          return protoRes(DeleteReplyResponseSchema, {});
        }

        if (url.pathname === "/tokuly.engagement.v1.ReactionService/SetReaction") {
          const decoded = fromBinary(SetReactionRequestSchema, raw);
          expect(decoded.subject?.type).toBe(SubjectType.COMMUNITY_THREAD);
          if (decoded.reaction?.kind === ReactionKind.LIKE) {
            likeCount += 1n;
          }
          return protoRes(SetReactionResponseSchema, {
            reactions: { likeCount },
          });
        }

        if (url.pathname === "/tokuly.engagement.v1.ReactionService/RemoveReaction") {
          fromBinary(RemoveReactionRequestSchema, raw);
          likeCount = likeCount > 0n ? likeCount - 1n : 0n;
          return protoRes(RemoveReactionResponseSchema, {
            reactions: { likeCount },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityEventService/ListEvents") {
          fromBinary(ListEventsRequestSchema, raw);
          return protoRes(ListEventsResponseSchema, {
            events: [
              {
                id: "ev_1",
                communityId: "comm_1",
                title: "合同練習会",
                description: "ラケット持参",
                startsAt: futureTs,
                place: { name: "第1コート", address: "さくら市1-2" },
                capacity: 10,
                goingCount: 4,
                interestedCount: 2,
                viewer: { status: myRsvp, canManage: true },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityEventService/CreateEvent") {
          const decoded = fromBinary(CreateEventRequestSchema, raw);
          createdEventStartSeconds = decoded.startsAt?.seconds ?? 0n;
          return protoRes(CreateEventResponseSchema, {
            event: {
              id: "ev_new",
              communityId: decoded.communityId,
              title: decoded.title,
              viewer: { status: AttendanceStatus.GOING, canManage: true },
            },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityEventService/Rsvp") {
          const decoded = fromBinary(RsvpRequestSchema, raw);
          myRsvp =
            decoded.answer === RsvpAnswer.GOING
              ? AttendanceStatus.GOING
              : decoded.answer === RsvpAnswer.INTERESTED
                ? AttendanceStatus.INTERESTED
                : AttendanceStatus.NOT_GOING;
          return protoRes(RsvpResponseSchema, {
            event: { id: decoded.eventId, viewer: { status: myRsvp } },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityEventService/CancelEvent") {
          fromBinary(CancelEventRequestSchema, raw);
          return protoRes(CancelEventResponseSchema, { event: { id: "ev_1", cancelled: true } });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/ListMembers") {
          fromBinary(ListMembersRequestSchema, raw);
          return protoRes(ListMembersResponseSchema, {
            members: [
              {
                user: { id: "u_me", handle: "me", displayName: "Me" },
                role: MemberRole.ADMIN,
                joinedAt: ts,
              },
              {
                user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                role: MemberRole.MEMBER,
                joinedAt: ts,
                timeoutUntil: futureTs,
                timeoutReason: "連投注意",
              },
            ],
          });
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      // Missing community maps cleanly
      const missing = await communityHandlers.communityLoadDetail([1, "missing_comm"], store);
      expect(missing.found).toBe(false);
      expect(missing.error).toBe("コミュニティが見つかりませんでした。");

      // Join -> update membership -> load full detail
      const joined = await communityHandlers.communityJoin(["comm_1", "", "持ってます"], store);
      expect(joined.ok).toBe(true);
      expect(joined.status).toBe("member");

      const updMem = await communityHandlers.communityUpdateMembership(
        ["comm_1", "mentions", false],
        store,
      );
      expect(updMem.ok).toBe(true);

      const detail = await communityHandlers.communityLoadDetail(
        [1, "comm_1", "", "hot", "th_1", false, "", "", false, 1750000000000],
        store,
      );
      assertJsonSafeFlatValue(detail);
      expect(detail.found).toBe(true);
      expect(detail.canRead).toBe(true);
      expect(detail.channels).toHaveLength(2);
      expect(detail.threads).toHaveLength(2);
      expect(detail.threads[1]!.isAnonymous).toBe(true);
      expect(detail.threads[1]!.pseudonymLabel).toContain("あおいペンギン");
      expect(detail.selectedThreadFound).toBe(true);
      expect(detail.replies).toHaveLength(1);
      expect(detail.events).toHaveLength(1);
      expect(detail.members).toHaveLength(2);
      expect(detail.members[1]!.timedOut).toBe(true);

      // Board create thread (resolving default channel automatically) + poll
      const newThread = await communityHandlers.communityCreateThread(
        ["comm_1", "", "ランチ会どうする？", "みんなで決めよう", "#連絡", "賛成\n反対", false],
        store,
      );
      expect(newThread.ok).toBe(true);
      expect(newThread.threadId).toBe("th_new");

      // Reply, react (like + emoji), pin, lock, announce, votePoll, markRead
      const newReply = await communityHandlers.communityCreateReply(
        ["th_1", "参加します！"],
        store,
      );
      expect(newReply.ok).toBe(true);

      const liked = await communityHandlers.communityReactPost(
        ["thread", "th_1", "like", "", false],
        store,
      );
      expect(liked.ok).toBe(true);
      expect(liked.liked).toBe(true);
      expect(liked.likeCount).toBe(3);

      const emojied = await communityHandlers.communityReactPost(
        ["thread", "th_1", "emoji", "👍", false],
        store,
      );
      expect(emojied.ok).toBe(true);
      expect(emojied.emoji).toBe("👍");

      expect((await communityHandlers.communityPinThread(["th_1", true], store)).ok).toBe(true);
      expect((await communityHandlers.communityLockThread(["th_1", true], store)).ok).toBe(true);
      expect((await communityHandlers.communitySetAnnouncement(["th_1", true], store)).ok).toBe(
        true,
      );
      expect((await communityHandlers.communityVotePoll(["th_1", "opt_2"], store)).ok).toBe(true);
      expect((await communityHandlers.communityMarkRead(["community", "comm_1"], store)).ok).toBe(
        true,
      );

      // Create event using nowMs fallback + RSVP + cancel
      const evCreated = await communityHandlers.communityCreateEvent(
        ["comm_1", "新人歓迎会", "お菓子持参", "", "", false, "部室", "", "", 20, 1750000000000],
        store,
      );
      assertJsonSafeFlatValue(evCreated);
      expect(evCreated.ok).toBe(true);
      expect(evCreated.eventId).toBe("ev_new");
      expect(createdEventStartSeconds).toBe(1750003600n);

      const rsvpRes = await communityHandlers.communityRsvpEvent(["ev_1", "going"], store);
      expect(rsvpRes.ok).toBe(true);
      expect(rsvpRes.rsvpStatus).toBe("going");

      expect((await communityHandlers.communityCancelEvent(["ev_1", "雨天中止"], store)).ok).toBe(
        true,
      );

      // Delete reply & thread
      expect((await communityHandlers.communityDeleteReply(["rep_1"], store)).ok).toBe(true);
      expect((await communityHandlers.communityDeleteThread(["th_1"], store)).ok).toBe(true);

      // Leave & cancel request
      expect((await communityHandlers.communityLeave(["comm_1"], store)).ok).toBe(true);
      expect((await communityHandlers.communityCancelJoinRequest(["comm_1"], store)).ok).toBe(true);

      // Verify runtime snapshot before & after runForget()
      const snapBefore = getCommunityRuntimeSnapshotForTests();
      expect(snapBefore.likedPostKeys).toContain("thread:th_1");
      expect(snapBefore.deletedThreadIds).toContain("th_1");
      runForget();
      const snapAfter = getCommunityRuntimeSnapshotForTests();
      expect(snapAfter.cachedCommunityCount).toBe(0);
      expect(snapAfter.likedPostKeys).toEqual([]);
      expect(snapAfter.deletedThreadIds).toEqual([]);
    } finally {
      await server.stop(true);
    }
  });

  it("loads moderation console and executes join request, role/kick/ban/timeout, review, rules/safety, invite, and channel actions", async () => {
    const ts = create(TimestampSchema, { seconds: 1700002000n, nanos: 0 });
    const actionsSeen: string[] = [];

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.community.v1.CommunityService/GetCommunity") {
          return protoRes(GetCommunityResponseSchema, {
            community: {
              id: "comm_mod_1",
              handle: "mod_club",
              name: "運営テスト部",
              visibility: CommunityVisibility.RESTRICTED,
              rules: [{ title: "仲良く", body: "暴言禁止" }],
              memberCount: 15,
              viewer: {
                status: MembershipStatus.MEMBER,
                role: MemberRole.OWNER,
                permissions: [
                  Permission.MANAGE_MEMBERS,
                  Permission.MODERATE_CONTENT,
                  Permission.MANAGE_SAFETY,
                  Permission.MANAGE_COMMUNITY,
                  Permission.MANAGE_CHANNELS,
                  Permission.VIEW_MODERATION_LOG,
                  Permission.MANAGE_ROLES,
                  Permission.CREATE_INVITE,
                ],
                pendingRequestCount: 1,
                reviewQueueCount: 1,
              },
            },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/ListJoinRequests") {
          fromBinary(ListJoinRequestsRequestSchema, raw);
          return protoRes(ListJoinRequestsResponseSchema, {
            requests: [
              {
                id: "jreq_1",
                communityId: "comm_mod_1",
                user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                answers: [{ question: "きっかけは？", answer: "友達の紹介" }],
                createdAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/ListMembers") {
          fromBinary(ListMembersRequestSchema, raw);
          return protoRes(ListMembersResponseSchema, {
            members: [
              { user: { id: "u_me", handle: "me", displayName: "Me" }, role: MemberRole.OWNER },
              {
                user: { id: "u_carol", handle: "carol", displayName: "Carol" },
                role: MemberRole.MEMBER,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/ListBans") {
          fromBinary(ListBansRequestSchema, raw);
          return protoRes(ListBansResponseSchema, {
            bans: [
              {
                user: { id: "u_spam", handle: "spammer", displayName: "Spammer" },
                reason: "スパム投稿",
                bannedBy: { id: "u_me", handle: "me", displayName: "Me" },
                createdAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/ListReviewQueue") {
          fromBinary(ListReviewQueueRequestSchema, raw);
          return protoRes(ListReviewQueueResponseSchema, {
            items: [
              {
                post: {
                  case: "thread",
                  value: {
                    id: "th_hidden_1",
                    title: "怪しいリンク",
                    body: "クリックしてね",
                    author: { id: "u_carol", handle: "carol", displayName: "Carol" },
                    state: PostState.HIDDEN,
                  },
                },
                reason: HiddenReason.REPORTS,
                reportCount: 4,
                hiddenAt: ts,
                threadTitle: "怪しいリンク",
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/GetSafetySettings") {
          fromBinary(GetSafetySettingsRequestSchema, raw);
          return protoRes(GetSafetySettingsResponseSchema, {
            settings: {
              mutedWords: ["NGワード1", "禁止語"],
              autoHideReports: 3,
              effectiveAutoHideReports: 3,
            },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/ListModerationLog") {
          fromBinary(ListModerationLogRequestSchema, raw);
          return protoRes(ListModerationLogResponseSchema, {
            entries: [
              {
                id: "log_1",
                action: ModerationAction.MEMBER_BANNED,
                actor: { id: "u_me", handle: "me", displayName: "Me" },
                targetUser: { id: "u_spam", handle: "spammer", displayName: "Spammer" },
                reason: "スパム",
                createdAt: ts,
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/ListInvites") {
          fromBinary(ListInvitesRequestSchema, raw);
          return protoRes(ListInvitesResponseSchema, {
            invites: [
              {
                id: "inv_1",
                communityId: "comm_mod_1",
                code: "JOIN2026",
                url: "https://tokuly.app/join/JOIN2026",
                useCount: 2,
                maxUses: 10,
                note: "新歓用",
                creator: { id: "u_me", handle: "me", displayName: "Me" },
              },
            ],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/ListChannels") {
          return protoRes(ListChannelsResponseSchema, {
            channels: [{ id: "ch_1", name: "一般", emoji: "💬", posting: PostingPolicy.EVERYONE }],
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/RespondJoinRequest") {
          const decoded = fromBinary(RespondJoinRequestRequestSchema, raw);
          actionsSeen.push(`req:${decoded.requestId}:${decoded.approve}`);
          return protoRes(RespondJoinRequestResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/SetMemberRole") {
          const decoded = fromBinary(SetMemberRoleRequestSchema, raw);
          actionsSeen.push(`role:${decoded.userId}:${decoded.role}`);
          return protoRes(SetMemberRoleResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/RemoveMember") {
          const decoded = fromBinary(RemoveMemberRequestSchema, raw);
          actionsSeen.push(`kick:${decoded.userId}`);
          return protoRes(RemoveMemberResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/BanMember") {
          const decoded = fromBinary(BanMemberRequestSchema, raw);
          actionsSeen.push(`ban:${decoded.userId}:${decoded.reason}`);
          return protoRes(BanMemberResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/UnbanMember") {
          const decoded = fromBinary(UnbanMemberRequestSchema, raw);
          actionsSeen.push(`unban:${decoded.userId}`);
          return protoRes(UnbanMemberResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/TimeoutMember") {
          const decoded = fromBinary(TimeoutMemberRequestSchema, raw);
          actionsSeen.push(`timeout:${decoded.userId}:${decoded.durationSeconds}`);
          return protoRes(TimeoutMemberResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/ClearTimeout") {
          const decoded = fromBinary(ClearTimeoutRequestSchema, raw);
          actionsSeen.push(`cleartimeout:${decoded.userId}`);
          return protoRes(ClearTimeoutResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityModerationService/ReviewPost") {
          const decoded = fromBinary(ReviewPostRequestSchema, raw);
          actionsSeen.push(`review:${decoded.decision}`);
          if (
            decoded.decision === ReviewDecision.RESTORE &&
            decoded.post?.post.case === "replyId"
          ) {
            return connectErr(409, "failed_precondition", "Conflict", "CONFLICT_OF_INTEREST");
          }
          return protoRes(ReviewPostResponseSchema, {});
        }

        if (url.pathname === "/tokuly.engagement.v1.ReportService/CreateReport") {
          const decoded = fromBinary(CreateReportRequestSchema, raw);
          actionsSeen.push(`report:${decoded.subject?.type}:${decoded.subject?.id}`);
          return protoRes(CreateReportResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/UpdateCommunity") {
          const decoded = fromBinary(UpdateCommunityRequestSchema, raw);
          expect(decoded.rules?.rules).toHaveLength(2);
          actionsSeen.push("rules");
          return protoRes(UpdateCommunityResponseSchema, {
            community: { id: "comm_mod_1", rules: decoded.rules?.rules ?? [] },
          });
        }

        if (
          url.pathname === "/tokuly.community.v1.CommunityModerationService/UpdateSafetySettings"
        ) {
          const decoded = fromBinary(UpdateSafetySettingsRequestSchema, raw);
          expect(decoded.mutedWords?.values).toEqual(["スパム", "宣伝"]);
          expect(decoded.autoHideReports).toBe(5);
          actionsSeen.push("safety");
          return protoRes(UpdateSafetySettingsResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/CreateInvite") {
          fromBinary(CreateInviteRequestSchema, raw);
          return protoRes(CreateInviteResponseSchema, {
            invite: { id: "inv_new", code: "NEW999", url: "https://tokuly.app/join/NEW999" },
          });
        }

        if (url.pathname === "/tokuly.community.v1.CommunityService/RevokeInvite") {
          fromBinary(RevokeInviteRequestSchema, raw);
          actionsSeen.push("revoke");
          return protoRes(RevokeInviteResponseSchema, {});
        }

        if (url.pathname === "/tokuly.community.v1.CommunityBoardService/CreateChannel") {
          fromBinary(CreateChannelRequestSchema, raw);
          actionsSeen.push("channel");
          return protoRes(CreateChannelResponseSchema, {});
        }

        return connectErr(404, "not_found", `Unhandled ${url.pathname}`);
      },
    });

    try {
      const store = createAuthedStore(server.url.origin);

      const mod = await communityHandlers.communityLoadMod([1, "comm_mod_1", false, 0], store);
      assertJsonSafeFlatValue(mod);
      expect(mod.found).toBe(true);
      expect(mod.isStaff).toBe(true);
      expect(mod.joinRequests).toHaveLength(1);
      expect(mod.joinRequests[0]!.answersSummary).toContain("友達の紹介");
      expect(mod.bans).toHaveLength(1);
      expect(mod.reviewQueue).toHaveLength(1);
      expect(mod.reviewQueue[0]!.reasonLabel).toBe("通報 4件");
      expect(mod.modLog).toHaveLength(1);
      expect(mod.invites).toHaveLength(1);
      expect(mod.rulesText).toBe("仲良く: 暴言禁止");
      expect(mod.mutedWordsCsv).toBe("NGワード1, 禁止語");

      // Execute mod actions
      expect(
        (await communityHandlers.communityRespondJoinRequest(["jreq_1", true], store)).ok,
      ).toBe(true);
      expect(
        (
          await communityHandlers.communitySetMemberRole(
            ["comm_mod_1", "u_carol", "moderator"],
            store,
          )
        ).ok,
      ).toBe(true);
      expect(
        (
          await communityHandlers.communityTimeoutMember(
            ["comm_mod_1", "u_carol", 3600, "冷却"],
            store,
          )
        ).ok,
      ).toBe(true);
      expect(
        (await communityHandlers.communityTimeoutMember(["comm_mod_1", "u_carol", 0], store)).ok,
      ).toBe(true);
      expect(
        (await communityHandlers.communityKickMember(["comm_mod_1", "u_carol", "規約違反"], store))
          .ok,
      ).toBe(true);
      expect(
        (
          await communityHandlers.communityBanMember(
            ["comm_mod_1", "u_carol", "重大違反", 86400, 1750000000000],
            store,
          )
        ).ok,
      ).toBe(true);
      expect(
        (await communityHandlers.communityUnbanMember(["comm_mod_1", "u_spam"], store)).ok,
      ).toBe(true);

      // Review queue & conflict-of-interest error handling
      expect(
        (
          await communityHandlers.communityReviewPost(
            ["thread", "th_hidden_1", "remove", "危険"],
            store,
          )
        ).ok,
      ).toBe(true);
      const conflictRes = await communityHandlers.communityReviewPost(
        ["reply", "rep_own", "restore"],
        store,
      );
      expect(conflictRes.ok).toBe(false);
      expect(conflictRes.error).toContain("自分自身の投稿");

      // Report post, rules, safety, invites, channels
      expect(
        (
          await communityHandlers.communityReportPost(
            ["thread", "th_1", "harassment", "迷惑"],
            store,
          )
        ).ok,
      ).toBe(true);
      expect(
        (
          await communityHandlers.communityUpdateRules(
            ["comm_mod_1", "ルール1: 内容1\nルール2"],
            store,
          )
        ).ok,
      ).toBe(true);
      expect(
        (await communityHandlers.communityUpdateSafety(["comm_mod_1", "スパム, 宣伝", 5], store))
          .ok,
      ).toBe(true);

      const inv = await communityHandlers.communityCreateInvite(
        ["comm_mod_1", 10, 3600, "テスト"],
        store,
      );
      expect(inv.ok).toBe(true);
      expect(inv.code).toBe("NEW999");

      expect((await communityHandlers.communityRevokeInvite(["inv_1"], store)).ok).toBe(true);
      expect(
        (
          await communityHandlers.communityCreateChannel(
            ["comm_mod_1", "質問", "Q&A", "❓", false, false],
            store,
          )
        ).ok,
      ).toBe(true);

      expect(actionsSeen).toContain("req:jreq_1:true");
      expect(actionsSeen).toContain(`role:u_carol:${MemberRole.MODERATOR}`);
      expect(actionsSeen).toContain("timeout:u_carol:3600");
      expect(actionsSeen).toContain("cleartimeout:u_carol");
      expect(actionsSeen).toContain("kick:u_carol");
      expect(actionsSeen).toContain("ban:u_carol:重大違反");
      expect(actionsSeen).toContain("unban:u_spam");
      expect(actionsSeen).toContain(`review:${ReviewDecision.REMOVE}`);
      expect(actionsSeen).toContain(`report:${SubjectType.COMMUNITY_THREAD}:th_1`);
      expect(actionsSeen).toContain("rules");
      expect(actionsSeen).toContain("safety");
      expect(actionsSeen).toContain("revoke");
      expect(actionsSeen).toContain("channel");
    } finally {
      await server.stop(true);
    }
  });

  it("handles unauthenticated stores and offline server errors deterministically without crashes", async () => {
    const emptyStore = createMemoryStore();
    const unauthDisc = await communityHandlers.communityLoadDiscovery([1], emptyStore);
    assertJsonSafeFlatValue(unauthDisc);
    expect(unauthDisc.error).toBe("ログインが必要です。");

    const unauthDetail = await communityHandlers.communityLoadDetail([1, "comm_1"], emptyStore);
    assertJsonSafeFlatValue(unauthDetail);
    expect(unauthDetail.found).toBe(false);
    expect(unauthDetail.error).toBe("ログインが必要です。");

    const unauthMod = await communityHandlers.communityLoadMod([1, "comm_1"], emptyStore);
    assertJsonSafeFlatValue(unauthMod);
    expect(unauthMod.found).toBe(false);
    expect(unauthMod.error).toBe("ログインが必要です。");

    const unauthCreate = await communityHandlers.communityCreate(["部活", "club1"], emptyStore);
    expect(unauthCreate.ok).toBe(false);
    expect(unauthCreate.error).toBe("ログインが必要です。");

    // Offline / unreachable server returns safe flat error shape
    const offlineServer = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch: () => new Response(""),
    });
    const deadOrigin = offlineServer.url.origin;
    await offlineServer.stop(true);

    const offlineStore = createAuthedStore(deadOrigin);
    const offlineDisc = await communityHandlers.communityLoadDiscovery([1], offlineStore);
    assertJsonSafeFlatValue(offlineDisc);
    expect(offlineDisc.error.length).toBeGreaterThan(0);

    const offlineDetail = await communityHandlers.communityLoadDetail([1, "comm_1"], offlineStore);
    assertJsonSafeFlatValue(offlineDetail);
    expect(offlineDetail.found).toBe(false);
    expect(offlineDetail.error.length).toBeGreaterThan(0);

    const offlineJoin = await communityHandlers.communityJoin(["comm_1"], offlineStore);
    assertJsonSafeFlatValue(offlineJoin);
    expect(offlineJoin.ok).toBe(false);
    expect(offlineJoin.error.length).toBeGreaterThan(0);
  });
});
