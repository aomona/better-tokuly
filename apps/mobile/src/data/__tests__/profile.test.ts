import { beforeEach, describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  OpenDirectRequestSchema,
  OpenDirectResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/chat/v1/chat_pb.ts";
import {
  ImageSchema,
  Visibility,
} from "../../../../../packages/api/src/gen/tokuly/common/v1/common_pb.ts";
import {
  Audience,
  BloodType,
  GetMeResponseSchema,
  GetProfileResponseSchema,
  GetProfileViewsResponseSchema,
  GetSettingsResponseSchema,
  ListProfilePromptsResponseSchema,
  type Me,
  MeSchema,
  OshiSchema,
  PinnedSongSchema,
  PinSongRequestSchema,
  PinSongResponseSchema,
  ProfileLinkSchema,
  ProfileQaCardSchema,
  ProfileTagCategory,
  ProfileThemeStyle,
  RecheckProfileLinksResponseSchema,
  RecordProfileViewRequestSchema,
  RecordProfileViewResponseSchema,
  Relationship,
  SetStatusRequestSchema,
  SetStatusResponseSchema,
  SuggestProfileTagsRequestSchema,
  SuggestProfileTagsResponseSchema,
  UpdateProfileExtrasRequestSchema,
  UpdateProfileExtrasResponseSchema,
  UpdateProfileRequestSchema,
  UpdateProfileResponseSchema,
  UpdateSettingsRequestSchema,
  UpdateSettingsResponseSchema,
  Zodiac,
} from "../../../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import {
  AssetKind,
  AssetStatus,
  BatchGetAssetsRequestSchema,
  BatchGetAssetsResponseSchema,
  GetAssetRequestSchema,
  GetAssetResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/media/v1/media_pb.ts";
import {
  GetUserTimelineRequestSchema,
  GetUserTimelineResponseSchema,
  HideRenotesFromRequestSchema,
  HideRenotesFromResponseSchema,
  ShowRenotesFromRequestSchema,
  ShowRenotesFromResponseSchema,
  UserTimelineFilter,
} from "../../../../../packages/api/src/gen/tokuly/notes/v1/notes_pb.ts";
import {
  BlockUserRequestSchema,
  BlockUserResponseSchema,
  CancelFollowRequestRequestSchema,
  CancelFollowRequestResponseSchema,
  CancelFriendRequestRequestSchema,
  CancelFriendRequestResponseSchema,
  FollowList,
  FollowRequestDirection,
  FollowRequestSchema,
  FollowResponseSchema,
  FollowState,
  FriendRequestDirection,
  GetFollowSettingsResponseSchema,
  GetFollowSummaryResponseSchema,
  GetFriendshipResponseSchema,
  ListFollowRequestsRequestSchema,
  ListFollowRequestsResponseSchema,
  ListFollowsRequestSchema,
  ListFollowsResponseSchema,
  ListFriendRequestsRequestSchema,
  ListFriendRequestsResponseSchema,
  ListFriendsRequestSchema,
  ListFriendsResponseSchema,
  RemoveFollowerRequestSchema,
  RemoveFollowerResponseSchema,
  RemoveFriendRequestSchema,
  RemoveFriendResponseSchema,
  RespondFollowRequestRequestSchema,
  RespondFollowRequestResponseSchema,
  RespondFriendRequestRequestSchema,
  RespondFriendRequestResponseSchema,
  SendFriendRequestRequestSchema,
  SendFriendRequestResponseSchema,
  UnblockUserRequestSchema,
  UnblockUserResponseSchema,
  UnfollowRequestSchema,
  UnfollowResponseSchema,
  UpdateFollowPrefsRequestSchema,
  UpdateFollowPrefsResponseSchema,
  UpdateFollowSettingsRequestSchema,
  UpdateFollowSettingsResponseSchema,
  UpdateFriendPrefsRequestSchema,
  UpdateFriendPrefsResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/social/v1/social_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getProfileRuntimeSnapshotForTests, profileHandlers } from "../features/profile.ts";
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

describe("profile data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports the complete uniquely prefixed profileHandlers set and stays Exact-portable", () => {
    expect(Object.keys(profileHandlers).sort()).toEqual([
      "profileAddTag",
      "profileCancelFollowRequest",
      "profileCheckAsset",
      "profileDeleteQaCard",
      "profileFriendAction",
      "profileLoadFollows",
      "profileLoadMe",
      "profileLoadTagSuggestions",
      "profileLoadUser",
      "profileLoadUserFriends",
      "profileLoadUserMedia",
      "profileMoveQaCard",
      "profilePinSong",
      "profileRecheckLinks",
      "profileRemoveFollower",
      "profileRemoveLink",
      "profileRemoveOshi",
      "profileRemoveTag",
      "profileRespondFollowRequest",
      "profileSaveLink",
      "profileSaveOshi",
      "profileSaveQaCard",
      "profileSetBlock",
      "profileSetMute",
      "profileSetStatus",
      "profileStartDirectChat",
      "profileToggleFollow",
      "profileToggleLockAccount",
      "profileUpdateBasic",
      "profileUpdateExtras",
      "profileUpdateFieldVisibility",
    ]);

    const src = readFileSync(resolve(import.meta.dir, "../features/profile.ts"), "utf8");
    expect(src).not.toMatch(/\bDate\.now\b/);
    expect(src).not.toMatch(/\bsetInterval\b/);
    expect(src).not.toMatch(/\bsetTimeout\b/);
    expect(src).not.toMatch(/\bwindow\b/);
    expect(src).not.toMatch(/\bdocument\b/);
    expect(src).not.toMatch(/\bBuffer\b/);
    expect(src).not.toMatch(/\bprocess\b/);
    expect(src).not.toMatch(/["']node:/);
  });

  it("loads and updates own profile, status, extras, links, Q&A cards, oshi, tags, and pinned song", async () => {
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    let locked = false;
    let rechecked = 0;

    const currentMe: Me = create(MeSchema, {
      user: {
        id: "u_me",
        handle: "me",
        displayName: "Me Initial",
        avatar: { assetId: "asset_av_1", url: "https://cdn.example/av1.png" },
        verified: true,
        deleted: false,
        bot: false,
      },
      bio: "Hello bio",
      banner: { assetId: "asset_bn_1", url: "https://cdn.example/bn1.png" },
      schoolName: "さくら高校",
      birthdate: "2000-04-01",
      minor: false,
      locale: "ja",
      timeZone: "Asia/Tokyo",
      status: { emoji: "✨", text: "げんき", setAt: ts },
      extras: {
        mbti: "ENFP",
        bloodType: BloodType.O,
        pronouns: "she/her",
        zodiac: Zodiac.ARIES,
        longBio: "Long bio",
        theme: { color: "#633ee8", style: ProfileThemeStyle.POP },
        oshi: [{ id: "oshi_1", name: "推しA", emoji: "🌟", url: "https://example.com/oshi1" }],
        tags: [{ category: ProfileTagCategory.MUSIC, name: "ボカロ" }],
        links: [{ id: "link_1", title: "Blog", url: "https://blog.example.com", verified: true }],
        qaCards: [
          {
            id: "qa_1",
            promptId: "prompt_1",
            question: { ja: "好きな食べ物は？", en: "Favorite food?" },
            answer: "ラーメン",
            hidden: false,
            audience: { visibility: Visibility.PUBLIC, circleId: "" },
          },
          {
            id: "qa_2",
            promptId: "",
            question: { ja: "座右の銘", en: "Motto" },
            answer: "継続は力なり",
            hidden: false,
            audience: { visibility: Visibility.FRIENDS, circleId: "" },
          },
        ],
        visibility: {
          mbti: Visibility.PUBLIC,
          bloodType: Visibility.PUBLIC,
          pronouns: Visibility.PUBLIC,
          zodiac: Visibility.PRIVATE,
          oshi: Visibility.PUBLIC,
          tags: Visibility.PUBLIC,
          links: Visibility.PUBLIC,
          longBio: Visibility.PUBLIC,
          pinnedSong: Visibility.PUBLIC,
        },
      },
    });

    let currentSettingsPrivacy = {
      friendRequestsFrom: Audience.EVERYONE,
      friendListVisibleTo: Audience.FRIENDS,
      footprintsVisibleTo: Audience.FRIENDS,
      nearbyDiscoverable: false,
      shareBattery: true,
      shareActivity: true,
      shareOnlineStatus: true,
      sharePlaceLabels: true,
      shareNowPlaying: true,
      locationHistoryDays: 30,
      recordHistory: true,
      shareViews: true,
      directMessagesFrom: Audience.FRIENDS,
      callsFrom: Audience.FRIENDS,
      defaultNoteVisibility: Visibility.PUBLIC,
      birthdayVisibleTo: Audience.FRIENDS,
      birthdayShowYear: false,
      discoverableTo: Audience.EVERYONE,
    };

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.identity.v1.AccountService/GetMe") {
          const bytes = toBinary(
            GetMeResponseSchema,
            create(GetMeResponseSchema, { me: currentMe }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.AccountService/GetSettings") {
          const bytes = toBinary(
            GetSettingsResponseSchema,
            create(GetSettingsResponseSchema, {
              settings: { privacy: currentSettingsPrivacy },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.AccountService/UpdateSettings") {
          const decoded = fromBinary(UpdateSettingsRequestSchema, raw);
          if (decoded.privacy) {
            currentSettingsPrivacy = {
              ...currentSettingsPrivacy,
              birthdayVisibleTo: decoded.privacy.birthdayVisibleTo,
              birthdayShowYear: decoded.privacy.birthdayShowYear,
            };
          }
          const bytes = toBinary(
            UpdateSettingsResponseSchema,
            create(UpdateSettingsResponseSchema, {
              settings: { privacy: currentSettingsPrivacy },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.ProfileService/GetProfile") {
          const bytes = toBinary(
            GetProfileResponseSchema,
            create(GetProfileResponseSchema, {
              profile: {
                user: currentMe.user,
                bio: currentMe.bio,
                schoolName: currentMe.schoolName,
                stats: {
                  friendCount: 12,
                  followerCount: 34,
                  followingCount: 20,
                  noteCount: 88,
                  introCount: 3,
                  bumpCount: 5,
                  profileViewCount: 999n,
                  exploredPercent: 42.5,
                  daysSinceJoined: 100,
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.ProfileService/ListProfilePrompts") {
          const bytes = toBinary(
            ListProfilePromptsResponseSchema,
            create(ListProfilePromptsResponseSchema, {
              prompts: [
                {
                  id: "prompt_1",
                  question: { ja: "好きな食べ物は？", en: "Favorite food?" },
                  group: "likes",
                  emoji: "🍜",
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.ProfileService/GetProfileViews") {
          const bytes = toBinary(
            GetProfileViewsResponseSchema,
            create(GetProfileViewsResponseSchema, {
              total: 1024n,
              last24h: 17,
              viewers: [],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/GetFollowSettings") {
          const bytes = toBinary(
            GetFollowSettingsResponseSchema,
            create(GetFollowSettingsResponseSchema, {
              settings: { locked },
              pendingRequestCount: 2,
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/UpdateFollowSettings") {
          const decoded = fromBinary(UpdateFollowSettingsRequestSchema, raw);
          locked = Boolean(decoded.settings?.locked);
          const bytes = toBinary(
            UpdateFollowSettingsResponseSchema,
            create(UpdateFollowSettingsResponseSchema, {
              settings: { locked },
              approvedRequestCount: 0,
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.ProfileService/SuggestProfileTags") {
          const decoded = fromBinary(SuggestProfileTagsRequestSchema, raw);
          const bytes = toBinary(
            SuggestProfileTagsResponseSchema,
            create(SuggestProfileTagsResponseSchema, {
              suggestions: [{ name: `${decoded.query || "J-POP"}`, count: 42 }],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.media.v1.MediaService/GetAsset") {
          const decoded = fromBinary(GetAssetRequestSchema, raw);
          const bytes = toBinary(
            GetAssetResponseSchema,
            create(GetAssetResponseSchema, {
              asset: {
                id: decoded.assetId,
                kind: AssetKind.IMAGE,
                status: AssetStatus.READY,
                url: `https://cdn.example/${decoded.assetId}.png`,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.AccountService/UpdateProfile") {
          const decoded = fromBinary(UpdateProfileRequestSchema, raw);
          if (decoded.bio !== undefined) currentMe.bio = decoded.bio;
          if (decoded.schoolName !== undefined) currentMe.schoolName = decoded.schoolName;
          if (decoded.bannerAssetId === "") {
            currentMe.banner = undefined;
          } else if (decoded.bannerAssetId) {
            currentMe.banner = create(ImageSchema, {
              assetId: decoded.bannerAssetId,
              url: `https://cdn.example/${decoded.bannerAssetId}.png`,
            });
          }
          if (decoded.displayName !== undefined) {
            currentMe.user!.displayName = decoded.displayName;
          }
          if (decoded.handle !== undefined) {
            currentMe.user!.handle = decoded.handle;
          }
          if (decoded.avatarAssetId === "") {
            currentMe.user!.avatar = undefined;
          } else if (decoded.avatarAssetId) {
            currentMe.user!.avatar = create(ImageSchema, {
              assetId: decoded.avatarAssetId,
              url: `https://cdn.example/${decoded.avatarAssetId}.png`,
            });
          }
          const bytes = toBinary(
            UpdateProfileResponseSchema,
            create(UpdateProfileResponseSchema, { me: currentMe }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.AccountService/SetStatus") {
          const decoded = fromBinary(SetStatusRequestSchema, raw);
          currentMe.status = create(SetStatusResponseSchema, {
            status: { emoji: decoded.emoji, text: decoded.text },
          }).status;
          const bytes = toBinary(
            SetStatusResponseSchema,
            create(SetStatusResponseSchema, {
              status: { emoji: decoded.emoji, text: decoded.text },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.AccountService/UpdateProfileExtras") {
          const decoded = fromBinary(UpdateProfileExtrasRequestSchema, raw);
          const extras = currentMe.extras!;
          if (decoded.mbti !== undefined) extras.mbti = decoded.mbti;
          if (decoded.bloodType !== undefined) extras.bloodType = decoded.bloodType;
          if (decoded.pronouns !== undefined) extras.pronouns = decoded.pronouns;
          if (decoded.longBio !== undefined) extras.longBio = decoded.longBio;
          if (decoded.theme) extras.theme = decoded.theme;
          if (decoded.visibility) extras.visibility = decoded.visibility;
          if (decoded.links) {
            extras.links = decoded.links.items.map((l, i) =>
              create(ProfileLinkSchema, {
                id: `link_${i + 1}`,
                title: l.title || "example.com",
                url: l.url,
                verified: false,
              }),
            );
          }
          if (decoded.tags) {
            extras.tags = decoded.tags.items;
          }
          if (decoded.oshi) {
            extras.oshi = decoded.oshi.items.map((o, i) =>
              create(OshiSchema, {
                id: o.id || `oshi_${i + 1}`,
                name: o.name,
                url: o.url,
                emoji: o.emoji,
              }),
            );
          }
          if (decoded.qaCards) {
            extras.qaCards = decoded.qaCards.items.map((c, i) =>
              create(ProfileQaCardSchema, {
                id: c.id || `qa_${i + 1}`,
                promptId: c.promptId,
                question: {
                  ja: c.question || "好きな食べ物は？",
                  en: c.question || "Favorite food?",
                },
                answer: c.answer,
                hidden: c.hidden,
                audience: c.audience,
              }),
            );
          }
          const bytes = toBinary(
            UpdateProfileExtrasResponseSchema,
            create(UpdateProfileExtrasResponseSchema, { extras }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.AccountService/PinSong") {
          const decoded = fromBinary(PinSongRequestSchema, raw);
          const song = decoded.clear
            ? undefined
            : create(PinnedSongSchema, {
                provider: "spotify",
                trackId: "trk_1",
                title: "夜に駆ける",
                artist: "YOASOBI",
                album: "THE BOOK",
                artworkUrl: "https://cdn.example/song.png",
                trackUrl: decoded.track || "https://open.spotify.com/track/1",
              });
          currentMe.extras!.pinnedSong = song;
          const bytes = toBinary(PinSongResponseSchema, create(PinSongResponseSchema, { song }));
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.AccountService/RecheckProfileLinks") {
          rechecked += 1;
          const bytes = toBinary(
            RecheckProfileLinksResponseSchema,
            create(RecheckProfileLinksResponseSchema, {}),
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
      const store = createAuthedStore(`http://127.0.0.1:${server.port}`);

      const meRes = await profileHandlers.profileLoadMe([1, false], store);
      assertJsonSafeFlatValue(meRes);
      expect(meRes.found).toBe(true);
      expect(meRes.displayName).toBe("Me Initial");
      expect(meRes.profileViewTotal).toBe(1024);
      expect(meRes.qaCards).toHaveLength(2);
      expect(meRes.prompts).toHaveLength(1);
      expect(getProfileRuntimeSnapshotForTests().cachedCardCount).toBe(2);

      // Asset check
      const assetRes = await profileHandlers.profileCheckAsset(["asset_av_2"], store);
      assertJsonSafeFlatValue(assetRes);
      expect(assetRes.ok).toBe(true);
      expect(assetRes.url).toBe("https://cdn.example/asset_av_2.png");

      // Update basic profile (new avatar, clear banner)
      const updBasic = await profileHandlers.profileUpdateBasic(
        ["Me Updated", "me", "New Bio", "つばさ高校", "asset_av_2", "", false, true, 1000],
        store,
      );
      assertJsonSafeFlatValue(updBasic);
      expect(updBasic.ok).toBe(true);
      expect(updBasic.displayName).toBe("Me Updated");
      expect(updBasic.avatarUrl).toBe("https://cdn.example/asset_av_2.png");
      expect(updBasic.bannerUrl).toBe("");

      // Status update
      const statusRes = await profileHandlers.profileSetStatus(
        ["☕", "カフェなう", 3600, 1000],
        store,
      );
      assertJsonSafeFlatValue(statusRes);
      expect(statusRes.ok).toBe(true);
      expect(statusRes.emoji).toBe("☕");

      // Extras + birthday visibility update
      const extRes = await profileHandlers.profileUpdateExtras(
        [
          "infj-t",
          BloodType.A,
          "彼女",
          "長い自己紹介",
          "#ec4899",
          ProfileThemeStyle.PASTEL,
          Audience.EVERYONE,
          true,
          false,
          1000,
        ],
        store,
      );
      expect(extRes).toEqual({ ok: true, error: "" });
      expect(currentMe.extras?.mbti).toBe("INFJ-T");
      expect(currentSettingsPrivacy.birthdayVisibleTo).toBe(Audience.EVERYONE);
      expect(currentSettingsPrivacy.birthdayShowYear).toBe(true);

      // Add, remove, recheck links
      const linkAdd = await profileHandlers.profileSaveLink(
        ["GitHub", "https://github.com/tokuly", "", Visibility.PUBLIC, false, 1000],
        store,
      );
      expect(linkAdd.ok).toBe(true);
      expect(currentMe.extras?.links).toHaveLength(2);

      const linkDel = await profileHandlers.profileRemoveLink(["link_1", 1000], store);
      expect(linkDel.ok).toBe(true);
      expect(currentMe.extras?.links).toHaveLength(1);

      const recheckRes = await profileHandlers.profileRecheckLinks([1000], store);
      expect(recheckRes.ok).toBe(true);
      expect(rechecked).toBe(1);

      // Q&A card move, add, delete
      const moveRes = await profileHandlers.profileMoveQaCard(["qa_2", "up", 1000], store);
      expect(moveRes.ok).toBe(true);
      expect(currentMe.extras?.qaCards[0]?.id).toBe("qa_2");

      const addCardRes = await profileHandlers.profileSaveQaCard(
        ["", "", "休日の過ごし方", "散歩とカフェ巡り", false, Visibility.PUBLIC, "", 1000],
        store,
      );
      expect(addCardRes.ok).toBe(true);
      expect(currentMe.extras?.qaCards).toHaveLength(3);

      const delCardRes = await profileHandlers.profileDeleteQaCard(["qa_1", 1000], store);
      expect(delCardRes.ok).toBe(true);
      expect(currentMe.extras?.qaCards).toHaveLength(2);

      // Oshi & tags & tag suggestions & pin song
      const oshiAdd = await profileHandlers.profileSaveOshi(
        ["", "推しB", "💫", "https://example.com/oshi2", "", false, 1000],
        store,
      );
      expect(oshiAdd.ok).toBe(true);
      expect(currentMe.extras?.oshi).toHaveLength(2);

      const oshiDel = await profileHandlers.profileRemoveOshi(["oshi_1", 1000], store);
      expect(oshiDel.ok).toBe(true);
      expect(currentMe.extras?.oshi).toHaveLength(1);

      const sugRes = await profileHandlers.profileLoadTagSuggestions(
        [1, ProfileTagCategory.MUSIC, "ロック"],
        store,
      );
      assertJsonSafeFlatValue(sugRes);
      expect(sugRes.suggestions[0]?.name).toBe("ロック");

      const tagAdd = await profileHandlers.profileAddTag(
        [ProfileTagCategory.GAMES, "マイクラ", 1000],
        store,
      );
      expect(tagAdd.ok).toBe(true);
      expect(currentMe.extras?.tags).toHaveLength(2);

      const tagDel = await profileHandlers.profileRemoveTag(
        [ProfileTagCategory.MUSIC, "ボカロ", 1000],
        store,
      );
      expect(tagDel.ok).toBe(true);
      expect(currentMe.extras?.tags).toHaveLength(1);

      const pinRes = await profileHandlers.profilePinSong(
        ["https://open.spotify.com/track/1", false, 1000],
        store,
      );
      expect(pinRes.ok).toBe(true);
      expect(currentMe.extras?.pinnedSong?.title).toBe("夜に駆ける");

      const lockRes = await profileHandlers.profileToggleLockAccount([true, 1000], store);
      expect(lockRes.ok).toBe(true);
      expect(locked).toBe(true);
    } finally {
      server.stop(true);
    }
  });

  it("loads user profile, friends, media, follows, and executes follow/friend/mute/block/chat actions", async () => {
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    let followState = FollowState.NONE;
    let relationship = Relationship.NONE;
    let muted = false;
    let blocked = false;
    let viewedUserId = "";

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.identity.v1.ProfileService/GetProfile") {
          const bytes = toBinary(
            GetProfileResponseSchema,
            create(GetProfileResponseSchema, {
              profile: {
                user: {
                  id: "u_alice",
                  handle: "alice",
                  displayName: "Alice",
                  avatar: { url: "https://cdn.example/alice.png" },
                  verified: true,
                },
                bio: "Alice bio",
                relationship,
                distanceMeters: 240,
                schoolName: "あおば高校",
                bestFriend: false,
                mutualFriendCount: 2,
                mutualFriends: [{ id: "u_bob", handle: "bob", displayName: "Bob" }],
                birthday: { month: 5, day: 12, year: 2002 },
                status: { emoji: "🎵", text: "練習中" },
                stats: {
                  friendCount: 10,
                  followerCount: 55,
                  followingCount: 21,
                  noteCount: 15,
                  profileViewCount: 300n,
                  daysSinceJoined: 45,
                },
                cards: [
                  {
                    kind: "quest.level",
                    title: { ja: "レベル", en: "Level" },
                    text: { ja: "Lv.7", en: "Lv.7" },
                    emoji: "⭐",
                    path: "/quest",
                    order: 1,
                  },
                ],
                extras: {
                  mbti: "ENFP",
                  bloodType: BloodType.B,
                  pronouns: "she/her",
                  zodiac: Zodiac.TAURUS,
                  longBio: "Hello long bio",
                  links: [
                    { id: "l1", title: "Site", url: "https://alice.example.com", verified: true },
                  ],
                  qaCards: [
                    {
                      id: "q1",
                      question: { ja: "趣味は？", en: "Hobby?" },
                      answer: "写真撮影",
                    },
                  ],
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.identity.v1.ProfileService/RecordProfileView") {
          const decoded = fromBinary(RecordProfileViewRequestSchema, raw);
          viewedUserId = decoded.userId;
          const bytes = toBinary(
            RecordProfileViewResponseSchema,
            create(RecordProfileViewResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/GetFollowSummary") {
          const bytes = toBinary(
            GetFollowSummaryResponseSchema,
            create(GetFollowSummaryResponseSchema, {
              summary: {
                userId: "u_alice",
                followerCount: 55,
                followingCount: 21,
                locked: false,
                relation: {
                  following: followState,
                  followsYou: true,
                  friends: relationship === Relationship.FRIENDS,
                  self: false,
                  blocked,
                },
                prefs: { muted },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteService/GetUserTimeline") {
          const decoded = fromBinary(GetUserTimelineRequestSchema, raw);
          const bytes = toBinary(
            GetUserTimelineResponseSchema,
            create(GetUserTimelineResponseSchema, {
              pinnedNotes:
                decoded.filter === UserTimelineFilter.MEDIA
                  ? []
                  : [
                      {
                        id: "n_pin",
                        author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                        text: "ピン留めノート",
                        pinned: true,
                        createdAt: ts,
                        visibility: Visibility.PUBLIC,
                      },
                    ],
              entries:
                decoded.filter === UserTimelineFilter.MEDIA
                  ? [
                      {
                        note: {
                          id: "n_media_1",
                          author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                          text: "きれいな空！",
                          createdAt: ts,
                          attachments: [
                            {
                              assetId: "asset_pic_1",
                              kind: AssetKind.IMAGE,
                              url: "",
                            },
                          ],
                          attachmentDetails: [
                            { assetId: "asset_pic_1", altText: "青空の写真", sensitive: false },
                          ],
                        },
                      },
                      {
                        note: {
                          id: "n_media_2",
                          author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                          text: "センシティブ動画",
                          contentWarning: true,
                          createdAt: ts,
                          attachments: [
                            {
                              assetId: "asset_vid_1",
                              kind: AssetKind.VIDEO,
                              url: "https://cdn.example/vid.mp4",
                              video: { durationSeconds: 65 },
                            },
                          ],
                          attachmentDetails: [
                            { assetId: "asset_vid_1", altText: "動画", sensitive: true },
                          ],
                        },
                      },
                    ]
                  : [
                      {
                        note: {
                          id: "n_cw",
                          author: { id: "u_alice", handle: "alice", displayName: "Alice" },
                          text: "ネタバレ感想",
                          contentWarning: true,
                          contentWarningText: "映画ネタバレ",
                          createdAt: ts,
                          visibility: Visibility.PUBLIC,
                        },
                      },
                    ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.media.v1.MediaService/BatchGetAssets") {
          const decoded = fromBinary(BatchGetAssetsRequestSchema, raw);
          const bytes = toBinary(
            BatchGetAssetsResponseSchema,
            create(BatchGetAssetsResponseSchema, {
              assets: decoded.assetIds.map((id) => ({
                id,
                url: `https://cdn.example/${id}.jpg`,
                image: { url: `https://cdn.example/${id}_thumb.jpg` },
              })),
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/Follow") {
          fromBinary(FollowRequestSchema, raw);
          followState = FollowState.FOLLOWING;
          const bytes = toBinary(
            FollowResponseSchema,
            create(FollowResponseSchema, { state: FollowState.FOLLOWING }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/Unfollow") {
          fromBinary(UnfollowRequestSchema, raw);
          followState = FollowState.NONE;
          const bytes = toBinary(UnfollowResponseSchema, create(UnfollowResponseSchema, {}));
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/UpdateFollowPrefs") {
          const decoded = fromBinary(UpdateFollowPrefsRequestSchema, raw);
          muted = Boolean(decoded.muted);
          const bytes = toBinary(
            UpdateFollowPrefsResponseSchema,
            create(UpdateFollowPrefsResponseSchema, { prefs: { muted } }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteMuteService/HideRenotesFrom") {
          fromBinary(HideRenotesFromRequestSchema, raw);
          muted = true;
          const bytes = toBinary(
            HideRenotesFromResponseSchema,
            create(HideRenotesFromResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.notes.v1.NoteMuteService/ShowRenotesFrom") {
          fromBinary(ShowRenotesFromRequestSchema, raw);
          muted = false;
          const bytes = toBinary(
            ShowRenotesFromResponseSchema,
            create(ShowRenotesFromResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/SendFriendRequest") {
          fromBinary(SendFriendRequestRequestSchema, raw);
          relationship = Relationship.REQUEST_SENT;
          const bytes = toBinary(
            SendFriendRequestResponseSchema,
            create(SendFriendRequestResponseSchema, { relationship }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/ListFriendRequests") {
          const decoded = fromBinary(ListFriendRequestsRequestSchema, raw);
          const bytes = toBinary(
            ListFriendRequestsResponseSchema,
            create(ListFriendRequestsResponseSchema, {
              requests:
                decoded.direction === FriendRequestDirection.OUTGOING
                  ? [
                      {
                        id: "fr_out_1",
                        to: { id: "u_alice", handle: "alice", displayName: "Alice" },
                      },
                    ]
                  : [
                      {
                        id: "fr_in_1",
                        from: { id: "u_alice", handle: "alice", displayName: "Alice" },
                      },
                    ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/CancelFriendRequest") {
          fromBinary(CancelFriendRequestRequestSchema, raw);
          relationship = Relationship.NONE;
          const bytes = toBinary(
            CancelFriendRequestResponseSchema,
            create(CancelFriendRequestResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/RespondFriendRequest") {
          fromBinary(RespondFriendRequestRequestSchema, raw);
          relationship = Relationship.FRIENDS;
          const bytes = toBinary(
            RespondFriendRequestResponseSchema,
            create(RespondFriendRequestResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/GetFriendship") {
          const bytes = toBinary(
            GetFriendshipResponseSchema,
            create(GetFriendshipResponseSchema, {
              friendship: {
                friend: { nickname: "アリちゃん", favorite: true, muted },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/UpdateFriendPrefs") {
          const decoded = fromBinary(UpdateFriendPrefsRequestSchema, raw);
          muted = Boolean(decoded.muted);
          const bytes = toBinary(
            UpdateFriendPrefsResponseSchema,
            create(UpdateFriendPrefsResponseSchema, { friend: { muted } }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/RemoveFriend") {
          fromBinary(RemoveFriendRequestSchema, raw);
          relationship = Relationship.NONE;
          const bytes = toBinary(
            RemoveFriendResponseSchema,
            create(RemoveFriendResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/BlockUser") {
          fromBinary(BlockUserRequestSchema, raw);
          blocked = true;
          relationship = Relationship.BLOCKED;
          const bytes = toBinary(BlockUserResponseSchema, create(BlockUserResponseSchema, {}));
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/UnblockUser") {
          fromBinary(UnblockUserRequestSchema, raw);
          blocked = false;
          relationship = Relationship.NONE;
          const bytes = toBinary(UnblockUserResponseSchema, create(UnblockUserResponseSchema, {}));
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.chat.v1.ConversationService/OpenDirect") {
          const decoded = fromBinary(OpenDirectRequestSchema, raw);
          const bytes = toBinary(
            OpenDirectResponseSchema,
            create(OpenDirectResponseSchema, {
              conversation: { id: `dm_${decoded.userId}` },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FriendService/ListFriends") {
          fromBinary(ListFriendsRequestSchema, raw);
          const bytes = toBinary(
            ListFriendsResponseSchema,
            create(ListFriendsResponseSchema, {
              total: 2,
              friends: [
                {
                  user: { id: "u_bob", handle: "bob", displayName: "Bob", bot: false },
                  bestFriendRank: 1,
                  online: true,
                },
                {
                  user: { id: "u_bot", handle: "tokulybot", displayName: "Tokuly Bot", bot: true },
                  bestFriendRank: 0,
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

        if (url.pathname === "/tokuly.social.v1.FollowService/ListFollows") {
          const decoded = fromBinary(ListFollowsRequestSchema, raw);
          const bytes = toBinary(
            ListFollowsResponseSchema,
            create(ListFollowsResponseSchema, {
              total: 1,
              entries: [
                {
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  relation: {
                    following: FollowState.FOLLOWING,
                    followsYou: true,
                    friends: decoded.list === FollowList.MUTUALS,
                  },
                  followedAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/ListFollowRequests") {
          const decoded = fromBinary(ListFollowRequestsRequestSchema, raw);
          const bytes = toBinary(
            ListFollowRequestsResponseSchema,
            create(ListFollowRequestsResponseSchema, {
              incomingCount: 1,
              requests:
                decoded.direction === FollowRequestDirection.INCOMING
                  ? [
                      {
                        id: "freq_in_1",
                        from: { id: "u_carol", handle: "carol", displayName: "Carol" },
                        knownFollowerCount: 2,
                      },
                    ]
                  : [
                      {
                        id: "freq_out_1",
                        to: { id: "u_dave", handle: "dave", displayName: "Dave" },
                      },
                    ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/GetFollowSettings") {
          const bytes = toBinary(
            GetFollowSettingsResponseSchema,
            create(GetFollowSettingsResponseSchema, {
              settings: { locked: true },
              pendingRequestCount: 1,
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/RespondFollowRequest") {
          fromBinary(RespondFollowRequestRequestSchema, raw);
          const bytes = toBinary(
            RespondFollowRequestResponseSchema,
            create(RespondFollowRequestResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/CancelFollowRequest") {
          fromBinary(CancelFollowRequestRequestSchema, raw);
          const bytes = toBinary(
            CancelFollowRequestResponseSchema,
            create(CancelFollowRequestResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.social.v1.FollowService/RemoveFollower") {
          fromBinary(RemoveFollowerRequestSchema, raw);
          const bytes = toBinary(
            RemoveFollowerResponseSchema,
            create(RemoveFollowerResponseSchema, {}),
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
      const store = createAuthedStore(`http://127.0.0.1:${server.port}`);

      // Load public user profile as adult
      const uAdult = await profileHandlers.profileLoadUser([1, "@Alice", false, "notes"], store);
      assertJsonSafeFlatValue(uAdult);
      expect(uAdult.found).toBe(true);
      expect(uAdult.handle).toBe("alice");
      expect(viewedUserId).toBe("u_alice");
      expect(uAdult.distanceMeters).toBe(240);
      expect(uAdult.birthdayLabel).toBe("2002年5月12日");
      expect(uAdult.notes).toHaveLength(2);
      expect(uAdult.notes[1]?.text).toBe("ネタバレ感想");

      // Load user profile as minor -> redacts exact distance, hides birth year, masks CW text
      const uMinor = await profileHandlers.profileLoadUser([1, "alice", true, "notes"], store);
      expect(uMinor.distanceMeters).toBe(-1);
      expect(uMinor.distanceLabel).toBe("");
      expect(uMinor.birthdayLabel).toBe("5月12日");
      expect(uMinor.notes[1]?.text).toContain("未成年保護のため内容を伏せています");

      // Follow & unfollow
      const fOn = await profileHandlers.profileToggleFollow(
        ["u_alice", "alice", "follow", 1000],
        store,
      );
      expect(fOn).toEqual({ ok: true, followState: FollowState.FOLLOWING, error: "" });
      const mOn = await profileHandlers.profileSetMute(
        ["u_alice", true, 3600, false, true, 1000],
        store,
      );
      expect(mOn).toEqual({ ok: true, muted: true, error: "" });
      expect(getProfileRuntimeSnapshotForTests().mutedUserCount).toBe(1);
      const fOff = await profileHandlers.profileToggleFollow(
        ["u_alice", "alice", "unfollow", 1000],
        store,
      );
      expect(fOff).toEqual({ ok: true, followState: FollowState.NONE, error: "" });

      // Mute fallback via NoteMuteService when not following / not friend
      const mFallback = await profileHandlers.profileSetMute(
        ["u_alice", false, 0, false, false, 1000],
        store,
      );
      expect(mFallback).toEqual({ ok: true, muted: false, error: "" });

      // Friend lifecycle: add -> cancel -> accept -> remove
      const frAdd = await profileHandlers.profileFriendAction(
        ["u_alice", "alice", "add", "よろしく", 1000],
        store,
      );
      expect(frAdd).toEqual({ ok: true, relationship: Relationship.REQUEST_SENT, error: "" });
      const frCancel = await profileHandlers.profileFriendAction(
        ["u_alice", "alice", "cancel", "", 1000],
        store,
      );
      expect(frCancel).toEqual({ ok: true, relationship: Relationship.NONE, error: "" });
      const frAccept = await profileHandlers.profileFriendAction(
        ["u_alice", "alice", "accept", "", 1000],
        store,
      );
      expect(frAccept).toEqual({ ok: true, relationship: Relationship.FRIENDS, error: "" });
      const frRemove = await profileHandlers.profileFriendAction(
        ["u_alice", "alice", "remove", "", 1000],
        store,
      );
      expect(frRemove).toEqual({ ok: true, relationship: Relationship.NONE, error: "" });

      // Direct chat launch
      const dmRes = await profileHandlers.profileStartDirectChat(["u_alice", 1000], store);
      expect(dmRes).toEqual({ ok: true, conversationId: "dm_u_alice", error: "" });

      // Block & unblock -> blocked hides bio, notes, extras
      const blkOn = await profileHandlers.profileSetBlock(["u_alice", true, 1000], store);
      expect(blkOn).toEqual({ ok: true, blocked: true, error: "" });
      const uBlocked = await profileHandlers.profileLoadUser([1, "alice", false, "notes"], store);
      expect(uBlocked.isBlocked).toBe(true);
      expect(uBlocked.bio).toBe("");
      expect(uBlocked.notes).toHaveLength(0);
      const blkOff = await profileHandlers.profileSetBlock(["u_alice", false, 1000], store);
      expect(blkOff).toEqual({ ok: true, blocked: false, error: "" });

      // User friends (adult sees bot, minor filters bot)
      const ufAdult = await profileHandlers.profileLoadUserFriends([1, "alice", "", false], store);
      assertJsonSafeFlatValue(ufAdult);
      expect(ufAdult.friends).toHaveLength(2);
      const ufMinor = await profileHandlers.profileLoadUserFriends([1, "alice", "", true], store);
      expect(ufMinor.friends).toHaveLength(1);
      expect(ufMinor.friends[0]?.handle).toBe("bob");

      // User media (hydrates BatchGetAssets, masks sensitive for minor)
      const mediaAdult = await profileHandlers.profileLoadUserMedia(
        [1, "alice", "all", false],
        store,
      );
      assertJsonSafeFlatValue(mediaAdult);
      expect(mediaAdult.totalCount).toBe(2);
      expect(mediaAdult.imageCount).toBe(1);
      expect(mediaAdult.videoCount).toBe(1);
      expect(mediaAdult.items[0]?.previewUrl).toBe("https://cdn.example/asset_pic_1_thumb.jpg");
      expect(mediaAdult.items[1]?.sensitiveMasked).toBe(false);
      expect(mediaAdult.items[1]?.durationLabel).toBe("1:05");

      const mediaMinor = await profileHandlers.profileLoadUserMedia(
        [1, "alice", "video", true],
        store,
      );
      expect(mediaMinor.items).toHaveLength(1);
      expect(mediaMinor.items[0]?.sensitiveMasked).toBe(true);
      expect(mediaMinor.items[0]?.url).toBe("");
      expect(mediaMinor.items[0]?.previewUrl).toBe("");

      // Follows & requests
      const followsRes = await profileHandlers.profileLoadFollows(
        [1, "", "following", "", false],
        store,
      );
      assertJsonSafeFlatValue(followsRes);
      expect(followsRes.entries).toHaveLength(1);
      expect(followsRes.locked).toBe(true);

      const reqsRes = await profileHandlers.profileLoadFollows(
        [1, "", "requests", "", false],
        store,
      );
      assertJsonSafeFlatValue(reqsRes);
      expect(reqsRes.incomingRequests).toHaveLength(1);
      expect(reqsRes.outgoingRequests).toHaveLength(1);

      expect(
        await profileHandlers.profileRespondFollowRequest(["freq_in_1", true, 1000], store),
      ).toEqual({ ok: true, error: "" });
      expect(await profileHandlers.profileCancelFollowRequest(["freq_out_1", 1000], store)).toEqual(
        { ok: true, error: "" },
      );
      expect(await profileHandlers.profileRemoveFollower(["u_carol", 1000], store)).toEqual({
        ok: true,
        error: "",
      });

      // runForget() resets all in-memory profile state cleanly
      runForget();
      expect(getProfileRuntimeSnapshotForTests()).toEqual({
        ownerKey: "",
        hasCachedExtras: false,
        cachedLinkCount: 0,
        cachedCardCount: 0,
        cachedTagCount: 0,
        cachedOshiCount: 0,
        mutedUserCount: 0,
      });
    } finally {
      server.stop(true);
    }
  });

  it("enforces isMinor safety rules, private lists, and error handling cleanly", async () => {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.identity.v1.ProfileService/GetProfile") {
          return new Response(
            toBinary(
              GetProfileResponseSchema,
              create(GetProfileResponseSchema, {
                profile: {
                  user: { id: "u_private", handle: "priv", displayName: "Private User" },
                  relationship: Relationship.NONE,
                },
              }),
            ).slice(),
            { status: 200, headers: { "content-type": "application/proto" } },
          );
        }
        if (url.pathname === "/tokuly.social.v1.FriendService/ListFriends") {
          return connectError(403, "permission_denied", "private", "FRIEND_LIST_PRIVATE");
        }
        if (url.pathname === "/tokuly.social.v1.FollowService/ListFollows") {
          return connectError(403, "permission_denied", "private", "FOLLOW_LIST_PRIVATE");
        }
        if (url.pathname === "/tokuly.social.v1.FollowService/GetFollowSummary") {
          return connectError(404, "not_found", "not found", "USER_NOT_FOUND");
        }
        return connectError(500, "internal", "server error");
      },
    });

    try {
      const store = createAuthedStore(`http://127.0.0.1:${server.port}`);

      // Minor cannot share birth year when birthday is EVERYONE
      const bdayErr = await profileHandlers.profileUpdateExtras(
        ["ENFP", BloodType.A, "", "", "", 0, Audience.EVERYONE, true, true, 1000],
        store,
      );
      expect(bdayErr.ok).toBe(false);
      expect(bdayErr.error).toContain("18歳未満");

      // Minor cannot set zodiac visibility to PUBLIC
      const zodiacErr = await profileHandlers.profileUpdateFieldVisibility(
        ["zodiac", Visibility.PUBLIC, true, 1000],
        store,
      );
      expect(zodiacErr.ok).toBe(false);
      expect(zodiacErr.error).toContain("18歳未満");

      // Minor cannot add non-HTTPS links
      const httpLinkErr = await profileHandlers.profileSaveLink(
        ["Unsafe", "http://example.com", "", Visibility.PUBLIC, true, 1000],
        store,
      );
      expect(httpLinkErr.ok).toBe(false);
      expect(httpLinkErr.error).toContain("https://");

      // Client validation checks
      const emptyNameErr = await profileHandlers.profileUpdateBasic(
        ["  ", "me", "", "", "", "", false, false, 1000],
        store,
      );
      expect(emptyNameErr.ok).toBe(false);
      const badTagErr = await profileHandlers.profileAddTag([1, "#invalid", 1000], store);
      expect(badTagErr.ok).toBe(false);

      // Private friend & follow lists map cleanly without crashing
      const privFriends = await profileHandlers.profileLoadUserFriends(
        [1, "priv", "", false],
        store,
      );
      expect(privFriends.isPrivate).toBe(true);
      expect(privFriends.error).toBe("");

      const privFollows = await profileHandlers.profileLoadFollows(
        [1, "priv", "followers", "", false],
        store,
      );
      expect(privFollows.isPrivate).toBe(true);
      expect(privFollows.error).toBe("");

      // Unauthenticated store returns friendly login errors
      const anonStore = createMemoryStore();
      const anonMe = await profileHandlers.profileLoadMe([1, false], anonStore);
      expect(anonMe.found).toBe(false);
      expect(anonMe.error).toBe("ログインが必要です。");
    } finally {
      server.stop(true);
    }
  });
});
