import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { Visibility } from "../../../../../packages/api/src/gen/tokuly/common/v1/common_pb.ts";
import {
  ClipStatus,
  DeleteClipRequestSchema,
  DeleteClipResponseSchema,
  GetClipRequestSchema,
  GetClipResponseSchema,
  ListClipsRequestSchema,
  ListClipsResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/live/v1/live_pb.ts";
import {
  AddPlaylistItemRequestSchema,
  AddPlaylistItemResponseSchema,
  ChannelSectionKind,
  ChannelVideoSort,
  CreateChannelRequestSchema,
  CreateChannelResponseSchema,
  CreatePartyRequestSchema,
  CreatePartyResponseSchema,
  CreateVideoRequestSchema,
  CreateVideoResponseSchema,
  GetChannelPageRequestSchema,
  GetChannelPageResponseSchema,
  GetHomeFeedResponseSchema,
  GetPartyRequestSchema,
  GetPartyResponseSchema,
  GetSubscriptionsFeedResponseSchema,
  GetVideoRequestSchema,
  GetVideoResponseSchema,
  JoinPartyRequestSchema,
  JoinPartyResponseSchema,
  LeavePartyRequestSchema,
  LeavePartyResponseSchema,
  ListChannelVideosRequestSchema,
  ListChannelVideosResponseSchema,
  ListMyChannelsResponseSchema,
  ListRecommendedChannelsResponseSchema,
  ListRelatedVideosRequestSchema,
  ListRelatedVideosResponseSchema,
  ListSubscriptionsResponseSchema,
  ListTrendingRequestSchema,
  ListTrendingResponseSchema,
  NotificationLevel,
  PartyRole,
  PlaybackBlock,
  PlaylistKind,
  ProcessingState,
  PublishVideoRequestSchema,
  PublishVideoResponseSchema,
  RateVideoRequestSchema,
  RateVideoResponseSchema,
  Rating,
  RemovePlaylistItemRequestSchema,
  RemovePlaylistItemResponseSchema,
  SendPartyMessageRequestSchema,
  SendPartyMessageResponseSchema,
  SetPartyPlaybackRequestSchema,
  SetPartyPlaybackResponseSchema,
  SubscribeRequestSchema,
  SubscribeResponseSchema,
  SubtitleFormat,
  UnsubscribeRequestSchema,
  UnsubscribeResponseSchema,
  VideoCategory,
  VideoStatus,
} from "../../../../../packages/api/src/gen/tokuly/video/v1/video_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getVideoRuntimeSnapshotForTests, videoHandlers } from "../features/video.ts";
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
  token = "tok_video_test",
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
      refreshToken: "ref_video_test",
      sessionId: "sess_v1",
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

function connectErrorResponse(
  status: number,
  connectCode: string,
  message: string,
  tokulyCode = "",
): Response {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (tokulyCode) {
    headers["x-tokuly-error"] = tokulyCode;
  }
  return new Response(JSON.stringify({ code: connectCode, message }), { status, headers });
}

describe("video data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports all required uniquely prefixed videoHandlers", () => {
    const keys = Object.keys(videoHandlers);
    for (const k of keys) {
      expect(k.startsWith("video")).toBe(true);
    }
    expect(keys).toEqual(
      expect.arrayContaining([
        "videoLoadFeed",
        "videoLoadDetail",
        "videoCreate",
        "videoLoadParty",
        "videoJoinParty",
        "videoLeaveParty",
        "videoLoadClips",
        "videoLoadClipDetail",
        "videoLoadChannels",
        "videoLoadChannelDetail",
        "videoToggleSubscribe",
      ]),
    );
  });

  it("loads feeds, enforces minor age filtering, loads video detail, and toggles rating/watch-later", async () => {
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    let currentRating = Rating.NONE;
    let currentLikes = 42n;
    let inWatchLater = false;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_video_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        const samplePublic = {
          id: "vid_1",
          shortId: "v1short0001",
          title: "東京さんぽ Vlog",
          thumbnail: { url: "/media/thumb_1.jpg" },
          durationSeconds: 185,
          channel: {
            id: "ch_1",
            handle: "sora_ch",
            name: "Sora Channel",
            icon: { url: "/media/ch_1.png" },
            verified: true,
            subscriberCount: 15200n,
          },
          viewCount: 9876n,
          likeCount: currentLikes,
          commentCount: 12n,
          publishedAt: ts,
          visibility: Visibility.PUBLIC,
          status: VideoStatus.PUBLISHED,
          processing: ProcessingState.READY,
          category: VideoCategory.DAILY_LIFE,
          ageRestricted: false,
          watched: false,
          resumePositionSeconds: 45,
        };

        const sampleAgeRestricted = {
          id: "vid_18",
          shortId: "v18short001",
          title: "18+ Night Talk",
          thumbnail: { url: "https://cdn.example/thumb_18.jpg" },
          durationSeconds: 3600,
          channel: {
            id: "ch_2",
            handle: "night_ch",
            name: "Night Radio",
            verified: false,
            subscriberCount: 300n,
          },
          viewCount: 500n,
          likeCount: 10n,
          commentCount: 2n,
          publishedAt: ts,
          visibility: Visibility.PUBLIC,
          status: VideoStatus.PUBLISHED,
          processing: ProcessingState.READY,
          category: VideoCategory.TALK,
          ageRestricted: true,
          watched: false,
          resumePositionSeconds: 0,
        };

        if (url.pathname === "/tokuly.video.v1.VideoFeedService/GetHomeFeed") {
          calls.push({ path: url.pathname, body: {} });
          const bytes = toBinary(
            GetHomeFeedResponseSchema,
            create(GetHomeFeedResponseSchema, {
              videos: [samplePublic, sampleAgeRestricted],
              page: { nextCursor: "cur_2", hasMore: true },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.VideoFeedService/GetSubscriptionsFeed") {
          calls.push({ path: url.pathname, body: {} });
          const bytes = toBinary(
            GetSubscriptionsFeedResponseSchema,
            create(GetSubscriptionsFeedResponseSchema, {
              videos: [samplePublic],
              page: { nextCursor: "", hasMore: false },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.VideoFeedService/ListTrending") {
          const decoded = fromBinary(ListTrendingRequestSchema, raw);
          calls.push({ path: url.pathname, body: { category: decoded.category } });
          const bytes = toBinary(
            ListTrendingResponseSchema,
            create(ListTrendingResponseSchema, {
              videos: [samplePublic],
              page: { nextCursor: "", hasMore: false },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.VideoService/GetVideo") {
          const decoded = fromBinary(GetVideoRequestSchema, raw);
          calls.push({ path: url.pathname, body: { videoId: decoded.videoId } });
          const target = decoded.videoId === "vid_18" ? sampleAgeRestricted : samplePublic;
          const bytes = toBinary(
            GetVideoResponseSchema,
            create(GetVideoResponseSchema, {
              video: {
                summary: target,
                description: "渋谷から代々木公園までお散歩しました！",
                tags: ["tokyo", "vlog"],
                game: "",
                chapters: [
                  { startSeconds: 0, title: "オープニング" },
                  { startSeconds: 65, title: "カフェ到着" },
                ],
                commentsEnabled: true,
                playback: {
                  durationSeconds: target.durationSeconds,
                  width: 1920,
                  height: 1080,
                  frameRate: 60,
                  hlsUrl: "/media/vid_1/master.m3u8",
                  mp4Url: "/media/vid_1/1080p.mp4",
                  poster: { url: "/media/poster_1.jpg" },
                  hasAudio: true,
                  loudnessLufs: -14.0,
                  renditions: [
                    {
                      name: "1080p",
                      width: 1920,
                      height: 1080,
                      bitrateKbps: 4500,
                      codec: "h264",
                      url: "/media/vid_1/1080p.m3u8",
                    },
                    {
                      name: "720p",
                      width: 1280,
                      height: 720,
                      bitrateKbps: 2400,
                      codec: "h264",
                      url: "/media/vid_1/720p.m3u8",
                    },
                  ],
                },
                playbackBlock: PlaybackBlock.UNSPECIFIED,
                subtitles: [
                  {
                    id: "sub_ja",
                    language: "ja",
                    label: "日本語",
                    url: "/media/vid_1/ja.vtt",
                    isDefault: true,
                    originalFormat: SubtitleFormat.VTT,
                    cueCount: 28,
                    createdAt: ts,
                  },
                ],
                viewer: {
                  isOwner: false,
                  rating: currentRating,
                  inWatchLater,
                  subscribed: false,
                  notificationLevel: NotificationLevel.UNSPECIFIED,
                },
                allowLink: false,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.VideoFeedService/ListRelatedVideos") {
          const decoded = fromBinary(ListRelatedVideosRequestSchema, raw);
          calls.push({ path: url.pathname, body: { videoId: decoded.videoId } });
          const bytes = toBinary(
            ListRelatedVideosResponseSchema,
            create(ListRelatedVideosResponseSchema, {
              videos: [sampleAgeRestricted],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.VideoService/RateVideo") {
          const decoded = fromBinary(RateVideoRequestSchema, raw);
          currentRating = decoded.rating;
          currentLikes = decoded.rating === Rating.LIKE ? 43n : 42n;
          const bytes = toBinary(
            RateVideoResponseSchema,
            create(RateVideoResponseSchema, {
              rating: currentRating,
              likeCount: currentLikes,
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.PlaylistService/AddPlaylistItem") {
          const decoded = fromBinary(AddPlaylistItemRequestSchema, raw);
          expect(decoded.playlistId).toBe("WL");
          inWatchLater = true;
          const bytes = toBinary(
            AddPlaylistItemResponseSchema,
            create(AddPlaylistItemResponseSchema, {}),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.PlaylistService/RemovePlaylistItem") {
          const decoded = fromBinary(RemovePlaylistItemRequestSchema, raw);
          expect(decoded.playlistId).toBe("WL");
          inWatchLater = false;
          const bytes = toBinary(
            RemovePlaylistItemResponseSchema,
            create(RemovePlaylistItemResponseSchema, {}),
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

      const homeAdult = await videoHandlers.videoLoadFeed(["home", 0, false, 1], store);
      assertJsonSafeFlatValue(homeAdult);
      expect(homeAdult.error).toBe("");
      expect(homeAdult.videos).toHaveLength(2);
      expect(homeAdult.videos[0]).toMatchObject({
        id: "vid_1",
        title: "東京さんぽ Vlog",
        thumbnailUrl: `${origin}/media/thumb_1.jpg`,
        durationLabel: "3:05",
        channelName: "Sora Channel",
        viewCount: 9876,
      });

      const homeMinor = await videoHandlers.videoLoadFeed(["home", 0, true, 1], store);
      assertJsonSafeFlatValue(homeMinor);
      expect(homeMinor.videos).toHaveLength(1);
      expect(homeMinor.videos[0]?.id).toBe("vid_1");

      const trending = await videoHandlers.videoLoadFeed(
        ["trending", VideoCategory.DAILY_LIFE, false, 1],
        store,
      );
      expect(trending.videos).toHaveLength(1);

      const subs = await videoHandlers.videoLoadFeed(["subscriptions", 0, false, 1], store);
      expect(subs.videos).toHaveLength(1);

      const detailAdult = await videoHandlers.videoLoadDetail(["vid_1", false, 1], store);
      assertJsonSafeFlatValue(detailAdult);
      expect(detailAdult.found).toBe(true);
      expect(detailAdult.playbackBlocked).toBe(false);
      expect(detailAdult.playbackUrl).toBe(`${origin}/media/vid_1/master.m3u8`);
      expect(detailAdult.resolutionLabel).toBe("1920x1080 · 60fps");
      expect(detailAdult.renditions).toHaveLength(2);
      expect(detailAdult.subtitles[0]).toMatchObject({
        id: "sub_ja",
        language: "ja",
        label: "日本語",
        formatLabel: "WebVTT",
        isDefault: true,
      });
      expect(detailAdult.chapters[1]).toMatchObject({
        timeLabel: "1:05",
        title: "カフェ到着",
      });
      expect(detailAdult.related).toHaveLength(1);

      const detailMinorBlocked = await videoHandlers.videoLoadDetail(["vid_18", true, 1], store);
      assertJsonSafeFlatValue(detailMinorBlocked);
      expect(detailMinorBlocked.found).toBe(true);
      expect(detailMinorBlocked.playbackBlocked).toBe(true);
      expect(detailMinorBlocked.playbackUrl).toBe("");
      expect(detailMinorBlocked.related).toHaveLength(0);

      const rateRes = await videoHandlers.videoRate(["vid_1", Rating.LIKE], store);
      assertJsonSafeFlatValue(rateRes);
      expect(rateRes).toEqual({ ok: true, rating: Rating.LIKE, likeCount: 43, error: "" });

      const wlAdd = await videoHandlers.videoToggleWatchLater(["vid_1", true], store);
      expect(wlAdd).toEqual({ ok: true, error: "" });
      const wlRm = await videoHandlers.videoToggleWatchLater(["vid_1", false], store);
      expect(wlRm).toEqual({ ok: true, error: "" });
    } finally {
      server.stop(true);
    }
  });

  it("handles video creation, channel creation/listing/subscription, watch parties, and clips", async () => {
    const ts = create(TimestampSchema, { seconds: 1700002400n, nanos: 0 });
    let partyMemberCount = 1;
    let partyPlaying = true;
    let partyPosition = 12.5;
    let partyRate = 1.0;
    let subscribed = false;

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.video.v1.ChannelService/ListMyChannels") {
          const bytes = toBinary(
            ListMyChannelsResponseSchema,
            create(ListMyChannelsResponseSchema, {
              maxChannels: 5,
              channels: [
                {
                  summary: {
                    id: "ch_mine",
                    handle: "mych",
                    name: "My Channel",
                    verified: false,
                    subscriberCount: 12n,
                  },
                  description: "自分のチャンネル",
                  videoCount: 3n,
                  viewCount: 120n,
                  viewer: {
                    isOwner: true,
                    isDefault: true,
                    subscribed: false,
                    notificationLevel: NotificationLevel.UNSPECIFIED,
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

        if (url.pathname === "/tokuly.video.v1.ChannelService/CreateChannel") {
          const decoded = fromBinary(CreateChannelRequestSchema, raw);
          const bytes = toBinary(
            CreateChannelResponseSchema,
            create(CreateChannelResponseSchema, {
              channel: {
                summary: {
                  id: "ch_new",
                  handle: decoded.handle,
                  name: decoded.name,
                  subscriberCount: 0n,
                },
                description: decoded.description,
                viewer: { isOwner: true, isDefault: false },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.VideoService/CreateVideo") {
          const decoded = fromBinary(CreateVideoRequestSchema, raw);
          expect(decoded.channelId).toBe("ch_mine");
          expect(decoded.assetId).toBe("asset_vid_99");
          expect(decoded.tags).toEqual(["music", "live"]);
          const bytes = toBinary(
            CreateVideoResponseSchema,
            create(CreateVideoResponseSchema, {
              video: {
                summary: {
                  id: "vid_new_1",
                  shortId: "vnew0000001",
                  title: decoded.title,
                  status: VideoStatus.DRAFT,
                  processing: ProcessingState.READY,
                  visibility: decoded.visibility,
                  category: decoded.category,
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.VideoService/PublishVideo") {
          const decoded = fromBinary(PublishVideoRequestSchema, raw);
          const bytes = toBinary(
            PublishVideoResponseSchema,
            create(PublishVideoResponseSchema, {
              video: {
                summary: {
                  id: decoded.videoId,
                  shortId: "vnew0000001",
                  title: "New Music Video",
                  status: VideoStatus.PUBLISHED,
                  processing: ProcessingState.READY,
                  visibility: decoded.visibility ?? Visibility.PUBLIC,
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.WatchPartyService/CreateParty") {
          const decoded = fromBinary(CreatePartyRequestSchema, raw);
          const bytes = toBinary(
            CreatePartyResponseSchema,
            create(CreatePartyResponseSchema, {
              session: {
                party: {
                  id: "party_1",
                  code: "WP7777",
                  inviteUrl: "https://tokuly.example/party/WP7777",
                  video: {
                    id: decoded.videoId,
                    shortId: "v1short0001",
                    title: "一緒に見る動画",
                  },
                  playback: {
                    playing: true,
                    positionSeconds: decoded.positionSeconds,
                    rate: 1,
                    sequence: 1n,
                    updatedAt: ts,
                  },
                  allowGuests: Boolean(decoded.allowGuests),
                  memberCount: 1,
                  maxMembers: 100,
                  createdAt: ts,
                },
                self: {
                  id: "mem_host",
                  name: "Me",
                  role: PartyRole.HOST,
                  isGuest: false,
                  joinedAt: ts,
                },
                members: [
                  {
                    id: "mem_host",
                    user: { id: "u_me", handle: "me", displayName: "Me" },
                    name: "Me",
                    role: PartyRole.HOST,
                    isGuest: false,
                    joinedAt: ts,
                  },
                ],
                recentMessages: [],
                realtimeTopic: "party:party_1",
                serverTime: ts,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.WatchPartyService/JoinParty") {
          const decoded = fromBinary(JoinPartyRequestSchema, raw);
          partyMemberCount = 2;
          const bytes = toBinary(
            JoinPartyResponseSchema,
            create(JoinPartyResponseSchema, {
              session: {
                party: {
                  id: "party_1",
                  code: decoded.code,
                  inviteUrl: "https://tokuly.example/party/WP7777",
                  video: { id: "vid_1", shortId: "v1short0001", title: "一緒に見る動画" },
                  playback: {
                    playing: partyPlaying,
                    positionSeconds: partyPosition,
                    rate: partyRate,
                    sequence: 2n,
                    updatedAt: ts,
                  },
                  allowGuests: true,
                  memberCount: partyMemberCount,
                  maxMembers: 100,
                },
                self: {
                  id: "mem_guest",
                  name: decoded.guestName || "Guest",
                  role: PartyRole.MEMBER,
                  isGuest: Boolean(decoded.guestName),
                  joinedAt: ts,
                },
                members: [
                  { id: "mem_host", name: "Host", role: PartyRole.HOST, isGuest: false },
                  {
                    id: "mem_guest",
                    name: decoded.guestName || "Guest",
                    role: PartyRole.MEMBER,
                    isGuest: Boolean(decoded.guestName),
                  },
                ],
                recentMessages: [
                  {
                    id: "pm_1",
                    sender: { id: "mem_host", name: "Host", role: PartyRole.HOST },
                    text: "ようこそ！",
                    sentAt: ts,
                  },
                ],
                realtimeTopic: "party:party_1:secret",
                serverTime: ts,
                guestToken: "gtok_99",
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.WatchPartyService/GetParty") {
          const decoded = fromBinary(GetPartyRequestSchema, raw);
          expect(decoded.partyId).toBe("party_1");
          const bytes = toBinary(
            GetPartyResponseSchema,
            create(GetPartyResponseSchema, {
              session: {
                party: {
                  id: "party_1",
                  code: "WP7777",
                  inviteUrl: "https://tokuly.example/party/WP7777",
                  video: { id: "vid_1", shortId: "v1short0001", title: "一緒に見る動画" },
                  playback: {
                    playing: partyPlaying,
                    positionSeconds: partyPosition,
                    rate: partyRate,
                    sequence: 3n,
                    updatedAt: ts,
                  },
                  allowGuests: true,
                  memberCount: partyMemberCount,
                  maxMembers: 100,
                },
                self: { id: "mem_host", name: "Me", role: PartyRole.HOST, isGuest: false },
                members: [
                  { id: "mem_host", name: "Me", role: PartyRole.HOST, isGuest: false },
                  { id: "mem_guest", name: "Guest", role: PartyRole.MEMBER, isGuest: true },
                ],
                recentMessages: [
                  {
                    id: "pm_1",
                    sender: { id: "mem_host", name: "Me", role: PartyRole.HOST },
                    text: "開始します",
                    sentAt: ts,
                  },
                ],
                realtimeTopic: "party:party_1",
                serverTime: ts,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.WatchPartyService/SetPartyPlayback") {
          const decoded = fromBinary(SetPartyPlaybackRequestSchema, raw);
          partyPlaying = decoded.playing;
          partyPosition = decoded.positionSeconds;
          partyRate = decoded.rate;
          const bytes = toBinary(
            SetPartyPlaybackResponseSchema,
            create(SetPartyPlaybackResponseSchema, {
              playback: {
                playing: partyPlaying,
                positionSeconds: partyPosition,
                rate: partyRate,
                sequence: 4n,
              },
              serverTime: ts,
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.WatchPartyService/SendPartyMessage") {
          const decoded = fromBinary(SendPartyMessageRequestSchema, raw);
          const bytes = toBinary(
            SendPartyMessageResponseSchema,
            create(SendPartyMessageResponseSchema, {
              message: { id: "pm_2", text: decoded.text, sentAt: ts },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.WatchPartyService/LeaveParty") {
          const decoded = fromBinary(LeavePartyRequestSchema, raw);
          expect(decoded.partyId).toBe("party_1");
          const bytes = toBinary(LeavePartyResponseSchema, create(LeavePartyResponseSchema, {}));
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.ClipService/ListClips") {
          const decoded = fromBinary(ListClipsRequestSchema, raw);
          expect(decoded.filter.case).toBe("creatorId");
          expect(decoded.filter.value).toBe("u_me");
          const bytes = toBinary(
            ListClipsResponseSchema,
            create(ListClipsResponseSchema, {
              clips: [
                {
                  id: "clip_1",
                  shortId: "clp00000001",
                  title: "神プレイ切り抜き",
                  creator: { id: "u_me", handle: "me", displayName: "Me" },
                  channel: { id: "ch_1", handle: "sora_ch", name: "Sora Channel" },
                  videoId: "vid_1",
                  sourceTitle: "長時間配信アーカイブ",
                  startSeconds: 120,
                  durationSeconds: 30,
                  status: ClipStatus.READY,
                  playback: {
                    width: 1280,
                    height: 720,
                    frameRate: 60,
                    hlsUrl: "/media/clip_1.m3u8",
                    mp4Url: "/media/clip_1.mp4",
                  },
                  thumbnail: { url: "/media/clip_1.jpg" },
                  visibility: Visibility.PUBLIC,
                  likeCount: 88n,
                  createdAt: ts,
                  canDelete: true,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.ClipService/GetClip") {
          const decoded = fromBinary(GetClipRequestSchema, raw);
          const bytes = toBinary(
            GetClipResponseSchema,
            create(GetClipResponseSchema, {
              clip: {
                id: decoded.clipId,
                shortId: "clp00000001",
                title: "神プレイ切り抜き",
                creator: { id: "u_me", handle: "me", displayName: "Me" },
                channel: { id: "ch_1", handle: "sora_ch", name: "Sora Channel" },
                videoId: "vid_1",
                sourceTitle: "長時間配信アーカイブ",
                startSeconds: 120,
                durationSeconds: 30,
                status: ClipStatus.READY,
                playback: {
                  width: 1280,
                  height: 720,
                  frameRate: 60,
                  hlsUrl: "/media/clip_1.m3u8",
                  mp4Url: "/media/clip_1.mp4",
                },
                visibility: Visibility.PUBLIC,
                likeCount: 88n,
                createdAt: ts,
                canDelete: true,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.ClipService/DeleteClip") {
          const decoded = fromBinary(DeleteClipRequestSchema, raw);
          expect(decoded.clipId).toBe("clip_1");
          const bytes = toBinary(DeleteClipResponseSchema, create(DeleteClipResponseSchema, {}));
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.ChannelService/ListSubscriptions") {
          const bytes = toBinary(
            ListSubscriptionsResponseSchema,
            create(ListSubscriptionsResponseSchema, {
              subscriptions: [
                {
                  channel: {
                    id: "ch_sub_1",
                    handle: "sub_ch",
                    name: "Subscribed Channel",
                    verified: true,
                    subscriberCount: 25000n,
                  },
                  notificationLevel: NotificationLevel.ALL,
                  subscribedAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.ChannelService/ListRecommendedChannels") {
          const bytes = toBinary(
            ListRecommendedChannelsResponseSchema,
            create(ListRecommendedChannelsResponseSchema, {
              channels: [
                {
                  id: "ch_rec_1",
                  handle: "rec_ch",
                  name: "Recommended Channel",
                  verified: false,
                  subscriberCount: 3400n,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.ChannelService/GetChannelPage") {
          const decoded = fromBinary(GetChannelPageRequestSchema, raw);
          const bytes = toBinary(
            GetChannelPageResponseSchema,
            create(GetChannelPageResponseSchema, {
              channel: {
                summary: {
                  id: decoded.channelId,
                  handle: "rec_ch",
                  name: "Recommended Channel",
                  verified: true,
                  subscriberCount: subscribed ? 3401n : 3400n,
                },
                description: "毎日配信しています！",
                banner: { url: "/media/banner_1.jpg" },
                links: [{ title: "公式サイト", url: "https://example.com" }],
                videoCount: 45n,
                viewCount: 99000n,
                createdAt: ts,
                viewer: {
                  isOwner: false,
                  subscribed,
                  notificationLevel: subscribed
                    ? NotificationLevel.ALL
                    : NotificationLevel.UNSPECIFIED,
                },
              },
              sections: [
                {
                  kind: ChannelSectionKind.PLAYLISTS,
                  playlists: [
                    {
                      id: "pl_1",
                      shortId: "pl000000001",
                      title: "まとめ再生リスト",
                      description: "人気回まとめ",
                      itemCount: 10,
                      visibility: Visibility.PUBLIC,
                      kind: PlaylistKind.CUSTOM,
                    },
                  ],
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.ChannelService/ListChannelVideos") {
          const decoded = fromBinary(ListChannelVideosRequestSchema, raw);
          expect(decoded.sort).toBe(ChannelVideoSort.POPULAR);
          const bytes = toBinary(
            ListChannelVideosResponseSchema,
            create(ListChannelVideosResponseSchema, {
              videos: [
                {
                  id: "vid_ch_1",
                  shortId: "vch00000001",
                  title: "チャンネル人気動画",
                  durationSeconds: 420,
                  viewCount: 55000n,
                  ageRestricted: false,
                },
                {
                  id: "vid_ch_18",
                  shortId: "vch00000018",
                  title: "年齢制限テスト",
                  durationSeconds: 300,
                  viewCount: 100n,
                  ageRestricted: true,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.ChannelService/Subscribe") {
          const decoded = fromBinary(SubscribeRequestSchema, raw);
          subscribed = true;
          const bytes = toBinary(
            SubscribeResponseSchema,
            create(SubscribeResponseSchema, {
              channel: {
                summary: {
                  id: decoded.channelId,
                  handle: "rec_ch",
                  name: "Recommended Channel",
                  subscriberCount: 3401n,
                },
                viewer: {
                  subscribed: true,
                  notificationLevel: decoded.notificationLevel,
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.video.v1.ChannelService/Unsubscribe") {
          const decoded = fromBinary(UnsubscribeRequestSchema, raw);
          subscribed = false;
          const bytes = toBinary(
            UnsubscribeResponseSchema,
            create(UnsubscribeResponseSchema, {
              channel: {
                summary: {
                  id: decoded.channelId,
                  handle: "rec_ch",
                  name: "Recommended Channel",
                  subscriberCount: 3400n,
                },
                viewer: {
                  subscribed: false,
                  notificationLevel: NotificationLevel.UNSPECIFIED,
                },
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

      // Local validation on videoCreate
      const emptyTitle = await videoHandlers.videoCreate(["ch_mine", "asset_1", "  "], store);
      expect(emptyTitle.ok).toBe(false);
      expect(emptyTitle.error).toContain("タイトル");

      const emptyAsset = await videoHandlers.videoCreate(["ch_mine", "", "Valid Title"], store);
      expect(emptyAsset.ok).toBe(false);
      expect(emptyAsset.error).toContain("アセットID");

      const myChannels = await videoHandlers.videoLoadMyChannels([], store);
      assertJsonSafeFlatValue(myChannels);
      expect(myChannels.channels).toHaveLength(1);

      const newCh = await videoHandlers.videoCreateChannel(["@second", "Second Ch"], store);
      assertJsonSafeFlatValue(newCh);
      expect(newCh).toEqual({
        ok: true,
        channelId: "ch_new",
        handle: "second",
        name: "Second Ch",
        error: "",
      });

      const created = await videoHandlers.videoCreate(
        [
          "ch_mine",
          "asset_vid_99",
          "New Music Video",
          "テスト説明",
          VideoCategory.MUSIC,
          Visibility.PUBLIC,
          "music, live",
          "",
          false,
          true,
          true,
        ],
        store,
      );
      assertJsonSafeFlatValue(created);
      expect(created).toEqual({
        ok: true,
        videoId: "vid_new_1",
        shortId: "vnew0000001",
        title: "New Music Video",
        statusLabel: "公開中",
        error: "",
      });

      // Watch party lifecycle
      const createdParty = await videoHandlers.videoCreateParty(["vid_1", true, 12.5], store);
      assertJsonSafeFlatValue(createdParty);
      expect(createdParty).toMatchObject({
        ok: true,
        partyId: "party_1",
        code: "WP7777",
        videoId: "vid_1",
      });
      expect(getVideoRuntimeSnapshotForTests().activeVideoPartyPairs).toContainEqual([
        "vid_1",
        "party_1",
      ]);

      const joinedParty = await videoHandlers.videoJoinParty(["WP7777", "ゲスト太郎"], store);
      assertJsonSafeFlatValue(joinedParty);
      expect(joinedParty.ok).toBe(true);
      expect(getVideoRuntimeSnapshotForTests().guestPartyIds).toContain("party_1");

      // Load party using videoId (resolved via runtimeState) or partyId
      const loadedParty = await videoHandlers.videoLoadParty(["vid_1", 1], store);
      assertJsonSafeFlatValue(loadedParty);
      expect(loadedParty.found).toBe(true);
      expect(loadedParty.canControlPlayback).toBe(true);
      expect(loadedParty.members).toHaveLength(2);
      expect(loadedParty.messages[0]?.text).toBe("開始します");

      const syncPlay = await videoHandlers.videoSetPartyPlayback(
        ["party_1", false, 40, 1.5],
        store,
      );
      expect(syncPlay).toEqual({ ok: true, error: "" });

      const sendMsg = await videoHandlers.videoSendPartyMessage(["party_1", "いいね！"], store);
      expect(sendMsg).toEqual({ ok: true, error: "" });

      const leftParty = await videoHandlers.videoLeaveParty(["party_1"], store);
      expect(leftParty).toEqual({ ok: true, error: "" });
      expect(getVideoRuntimeSnapshotForTests().guestPartyIds).toEqual([]);

      // Clips
      const clips = await videoHandlers.videoLoadClips(["creator", "", false, 1], store);
      assertJsonSafeFlatValue(clips);
      expect(clips.clips).toHaveLength(1);
      expect(clips.clips[0]).toMatchObject({
        id: "clip_1",
        title: "神プレイ切り抜き",
        startLabel: "2:00",
        durationLabel: "0:30",
        playbackUrl: `${origin}/media/clip_1.m3u8`,
      });

      const clipDetail = await videoHandlers.videoLoadClipDetail(["clip_1", false, 1], store);
      assertJsonSafeFlatValue(clipDetail);
      expect(clipDetail.found).toBe(true);
      expect(clipDetail.resolutionLabel).toBe("1280x720 · 60fps");

      const clipDel = await videoHandlers.videoDeleteClip(["clip_1"], store);
      expect(clipDel).toEqual({ ok: true, error: "" });

      // Channels & subscribe
      const allChannels = await videoHandlers.videoLoadChannels(["all", 1], store);
      assertJsonSafeFlatValue(allChannels);
      expect(allChannels.channels.map((c) => c.id)).toEqual(["ch_sub_1", "ch_rec_1"]);
      expect(allChannels.channels[0]?.subscribed).toBe(true);

      const chDetailMinor = await videoHandlers.videoLoadChannelDetail(
        ["ch_rec_1", "popular", true, 1],
        store,
      );
      assertJsonSafeFlatValue(chDetailMinor);
      expect(chDetailMinor.found).toBe(true);
      expect(chDetailMinor.videos).toHaveLength(1);
      expect(chDetailMinor.playlists).toHaveLength(1);
      expect(chDetailMinor.links[0]?.title).toBe("公式サイト");

      const subOn = await videoHandlers.videoToggleSubscribe(
        ["ch_rec_1", true, NotificationLevel.ALL, "vid_1"],
        store,
      );
      assertJsonSafeFlatValue(subOn);
      expect(subOn).toEqual({
        ok: true,
        subscribed: true,
        notificationLevel: NotificationLevel.ALL,
        subscriberCount: 3401,
        error: "",
      });

      const subOff = await videoHandlers.videoToggleSubscribe(["ch_rec_1", false], store);
      expect(subOff).toEqual({
        ok: true,
        subscribed: false,
        notificationLevel: NotificationLevel.UNSPECIFIED,
        subscriberCount: 3400,
        error: "",
      });

      // Forget clears runtime state
      runForget();
      expect(getVideoRuntimeSnapshotForTests()).toEqual({
        accountId: "",
        guestPartyIds: [],
        activeVideoPartyPairs: [],
        subscribedChannelIds: [],
      });
    } finally {
      server.stop(true);
    }
  });

  it("maps Connect errors and unauthenticated sessions gracefully and rethrows bake errors", async () => {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.video.v1.VideoService/GetVideo") {
          return connectErrorResponse(404, "not_found", "missing", "VIDEO_NOT_FOUND");
        }
        if (url.pathname === "/tokuly.video.v1.WatchPartyService/JoinParty") {
          return connectErrorResponse(400, "failed_precondition", "full", "PARTY_FULL");
        }
        return connectErrorResponse(500, "internal", "boom");
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const unauthedStore = createMemoryStore();
      const unauthedFeed = await videoHandlers.videoLoadFeed(["home", 0, false, 1], unauthedStore);
      assertJsonSafeFlatValue(unauthedFeed);
      expect(unauthedFeed.videos).toEqual([]);
      expect(unauthedFeed.error).not.toBe("");

      const authedStore = createAuthedStore(origin);
      const missingVideo = await videoHandlers.videoLoadDetail(
        ["missing_id", false, 1],
        authedStore,
      );
      assertJsonSafeFlatValue(missingVideo);
      expect(missingVideo.found).toBe(false);
      expect(missingVideo.error).toBe("動画が見つかりませんでした。");

      const fullParty = await videoHandlers.videoJoinParty(["FULL1", ""], authedStore);
      assertJsonSafeFlatValue(fullParty);
      expect(fullParty.ok).toBe(false);
      expect(fullParty.error).toBe("ウォッチパーティーの定員に達しています。");

      // Bake error must propagate
      const originalFetch = globalThis.fetch;
      globalThis.fetch = (async () => {
        throw Object.assign(new Error("bake boundary"), { code: "bake" });
      }) as unknown as typeof fetch;
      try {
        await expect(
          videoHandlers.videoLoadFeed(["home", 0, false, 1], authedStore),
        ).rejects.toMatchObject({
          code: "bake",
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    } finally {
      server.stop(true);
    }
  });
});
