import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { Visibility } from "../../../../../packages/api/src/gen/tokuly/common/v1/common_pb.ts";
import {
  ArchiveStatus,
  ChatMessageKind,
  ChatNoticeKind,
  ChatRole,
  CreateStreamRequestSchema,
  CreateStreamResponseSchema,
  EndReason,
  EndStreamRequestSchema,
  EndStreamResponseSchema,
  GetGiftTiersResponseSchema,
  GetIngestInfoRequestSchema,
  GetIngestInfoResponseSchema,
  GetStreamRequestSchema,
  GetStreamResponseSchema,
  LinkPolicy,
  ListChatMessagesRequestSchema,
  ListChatMessagesResponseSchema,
  ListFriendStreamsResponseSchema,
  ListLiveStreamsRequestSchema,
  ListLiveStreamsResponseSchema,
  ListSubscribedStreamsResponseSchema,
  ListTopSupportersRequestSchema,
  ListTopSupportersResponseSchema,
  ListUpcomingStreamsRequestSchema,
  ListUpcomingStreamsResponseSchema,
  SendChatMessageRequestSchema,
  SendChatMessageResponseSchema,
  SendGiftRequestSchema,
  SendGiftResponseSchema,
  StartStreamRequestSchema,
  StartStreamResponseSchema,
  StreamStatus,
  VotePollRequestSchema,
  VotePollResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/live/v1/live_pb.ts";
import { VideoCategory } from "../../../../../packages/api/src/gen/tokuly/video/v1/video_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getLiveRuntimeSnapshotForTests, liveHandlers } from "../features/live.ts";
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
      sessionId: "sess_live_1",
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

describe("live data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports the complete set of uniquely prefixed liveHandlers", () => {
    expect(Object.keys(liveHandlers).sort()).toEqual([
      "liveEndStream",
      "liveLoadDetail",
      "liveLoadList",
      "liveSendChat",
      "liveSendGift",
      "liveStartStream",
      "liveVotePoll",
    ]);
  });

  it("loads live/upcoming lists, room detail, chat, polls, gifts, and studio stream lifecycle via Connect protobuf", async () => {
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    const futureTs = create(TimestampSchema, { seconds: 1700010000n, nanos: 0 });

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/ListFriendStreams") {
          const bytes = toBinary(
            ListFriendStreamsResponseSchema,
            create(ListFriendStreamsResponseSchema, {
              streams: [
                {
                  id: "stream_friend_1",
                  shortId: "fr1",
                  title: "ともだち雑談枠",
                  channel: { id: "ch_friend", handle: "alice", name: "Alice Ch" },
                  status: StreamStatus.LIVE,
                  visibility: Visibility.FRIENDS,
                  category: VideoCategory.TALK,
                  viewerCount: 15n,
                  peakViewerCount: 20n,
                  likeCount: 8n,
                  lowLatency: true,
                  startedAt: ts,
                },
                {
                  id: "stream_friend_upcoming",
                  shortId: "fru1",
                  title: "ともだち夜の予定",
                  channel: { id: "ch_friend", handle: "alice", name: "Alice Ch" },
                  status: StreamStatus.UPCOMING,
                  visibility: Visibility.FRIENDS,
                  category: VideoCategory.TALK,
                  scheduledAt: futureTs,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/ListSubscribedStreams") {
          const bytes = toBinary(
            ListSubscribedStreamsResponseSchema,
            create(ListSubscribedStreamsResponseSchema, {
              streams: [
                // Duplicate of friend stream should be deduplicated
                {
                  id: "stream_friend_1",
                  shortId: "fr1",
                  title: "ともだち雑談枠",
                  channel: { id: "ch_friend", handle: "alice", name: "Alice Ch" },
                  status: StreamStatus.LIVE,
                  visibility: Visibility.FRIENDS,
                },
                {
                  id: "stream_sub_1",
                  shortId: "sub1",
                  title: "登録チャンネルの音楽配信",
                  channel: { id: "ch_sub", handle: "band", name: "Band Ch" },
                  status: StreamStatus.LIVE,
                  visibility: Visibility.PUBLIC,
                  category: VideoCategory.MUSIC,
                  viewerCount: 120n,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/ListLiveStreams") {
          const decoded = fromBinary(ListLiveStreamsRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { category: decoded.category, game: decoded.game },
          });
          const bytes = toBinary(
            ListLiveStreamsResponseSchema,
            create(ListLiveStreamsResponseSchema, {
              streams: [
                {
                  id: "stream_pub_1",
                  shortId: "pub1",
                  title: "放課後ゲーム実況",
                  channel: { id: "ch_pub", handle: "gamer", name: "Gamer Ch", verified: true },
                  status: StreamStatus.LIVE,
                  visibility: Visibility.PUBLIC,
                  category: VideoCategory.GAMING,
                  game: "Tokuly Quest",
                  viewerCount: 420n,
                  peakViewerCount: 512n,
                  likeCount: 99n,
                  lowLatency: true,
                  startedAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/ListUpcomingStreams") {
          const decoded = fromBinary(ListUpcomingStreamsRequestSchema, raw);
          calls.push({ path: url.pathname, body: { category: decoded.category } });
          const bytes = toBinary(
            ListUpcomingStreamsResponseSchema,
            create(ListUpcomingStreamsResponseSchema, {
              streams: [
                {
                  id: "stream_up_1",
                  shortId: "up1",
                  title: "明日のギター弾き語り",
                  channel: { id: "ch_music", handle: "singer", name: "Singer Ch" },
                  status: StreamStatus.UPCOMING,
                  visibility: Visibility.PUBLIC,
                  category: VideoCategory.MUSIC,
                  game: "",
                  scheduledAt: futureTs,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/GetStream") {
          const decoded = fromBinary(GetStreamRequestSchema, raw);
          calls.push({ path: url.pathname, body: { streamId: decoded.streamId } });
          const bytes = toBinary(
            GetStreamResponseSchema,
            create(GetStreamResponseSchema, {
              stream: {
                summary: {
                  id: "stream_pub_1",
                  shortId: "pub1",
                  title: "放課後ゲーム実況",
                  channel: {
                    id: "ch_pub",
                    handle: "gamer",
                    name: "Gamer Ch",
                    verified: true,
                    subscriberCount: 3000n,
                  },
                  status: StreamStatus.LIVE,
                  visibility: Visibility.PUBLIC,
                  category: VideoCategory.GAMING,
                  game: "Tokuly Quest",
                  viewerCount: 420n,
                  peakViewerCount: 512n,
                  likeCount: 99n,
                  lowLatency: true,
                  startedAt: ts,
                },
                description: "初見歓迎！コメントしてね。",
                tags: ["ゲーム", "#初見歓迎"],
                dvrEnabled: true,
                autoArchive: true,
                giftsEnabled: true,
                archiveStatus: ArchiveStatus.NONE,
                chat: {
                  enabled: true,
                  slowModeSeconds: 5,
                  linkPolicy: LinkPolicy.BLOCK,
                  stampsEnabled: true,
                },
                playback: {
                  hlsUrl: "https://media.example/live/pub1/index.m3u8",
                  whepUrl: "https://media.example/whep/pub1",
                },
                pinnedMessage: {
                  id: "msg_pin",
                  streamId: "stream_pub_1",
                  kind: ChatMessageKind.TEXT,
                  author: { channel: { id: "ch_pub", handle: "gamer", name: "Gamer Ch" } },
                  role: ChatRole.OWNER,
                  text: "ルールを守って楽しく観よう！",
                },
                highlightedGifts: [
                  {
                    id: "msg_hg_1",
                    streamId: "stream_pub_1",
                    kind: ChatMessageKind.GIFT,
                    author: { user: { id: "u_bob", handle: "bob", displayName: "Bob" } },
                    role: ChatRole.VIEWER,
                    text: "ナイスプレイ！",
                    gift: { giftId: "g_0", coins: 500n, tier: 4 },
                  },
                ],
                activePoll: {
                  id: "poll_1",
                  streamId: "stream_pub_1",
                  question: "次のステージはどれ？",
                  options: [
                    { text: "森ステージ", voteCount: 6n },
                    { text: "海ステージ", voteCount: 4n },
                  ],
                  totalVotes: 10n,
                  viewerChoice: 0,
                  endsAt: futureTs,
                },
                viewer: {
                  isOwner: true,
                  isModerator: true,
                  subscribed: false,
                  reminderSet: false,
                  canChat: true,
                  chatBlockReason: "",
                },
                studio: {
                  encoderConnected: true,
                  encoderProtocol: "webrtc",
                  autoStart: true,
                  giftCoins: 1500n,
                  giftCount: 3n,
                  giftsAgeRestricted: false,
                },
                realtimeTopic: "live:stream_pub_1",
                reportIntervalSeconds: 15,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveChatService/ListChatMessages") {
          const decoded = fromBinary(ListChatMessagesRequestSchema, raw);
          calls.push({ path: url.pathname, body: { streamId: decoded.streamId } });
          const bytes = toBinary(
            ListChatMessagesResponseSchema,
            create(ListChatMessagesResponseSchema, {
              messages: [
                {
                  id: "msg_1",
                  streamId: "stream_pub_1",
                  kind: ChatMessageKind.TEXT,
                  author: { user: { id: "u_alice", handle: "alice", displayName: "Alice" } },
                  role: ChatRole.MODERATOR,
                  text: "こんにちは！",
                  offsetMs: 12000n,
                  createdAt: ts,
                },
                {
                  id: "msg_2",
                  streamId: "stream_pub_1",
                  kind: ChatMessageKind.NOTICE,
                  role: ChatRole.VIEWER,
                  notice: {
                    kind: ChatNoticeKind.RAID,
                    channel: { id: "ch_other", handle: "other", name: "Other Ch" },
                    viewerCount: 32n,
                  },
                  createdAt: ts,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveGiftService/GetGiftTiers") {
          const bytes = toBinary(
            GetGiftTiersResponseSchema,
            create(GetGiftTiersResponseSchema, {
              minCoins: 100n,
              maxCoins: 50000n,
              platformFeePercent: 30,
              tiers: [
                {
                  level: 1,
                  minCoins: 100n,
                  color: "blue",
                  backgroundColor: "#1565c0",
                  textColor: "#ffffff",
                  maxMessageLength: 50,
                  highlightSeconds: 60,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveGiftService/ListTopSupporters") {
          const decoded = fromBinary(ListTopSupportersRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { streamId: decoded.streamId, limit: decoded.limit },
          });
          const bytes = toBinary(
            ListTopSupportersResponseSchema,
            create(ListTopSupportersResponseSchema, {
              supporters: [
                {
                  user: { id: "u_bob", handle: "bob", displayName: "Bob" },
                  coins: 1200n,
                  giftCount: 2n,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/GetIngestInfo") {
          const decoded = fromBinary(GetIngestInfoRequestSchema, raw);
          calls.push({ path: url.pathname, body: { streamId: decoded.streamId } });
          const bytes = toBinary(
            GetIngestInfoResponseSchema,
            create(GetIngestInfoResponseSchema, {
              ingest: {
                streamName: "live_pub1",
                streamKey: "secret_should_not_leak",
                rtmpServerUrl: "rtmp://ingest.example/live",
                rtmpStreamKey: "secret_rtmp_key",
                whipUrl: "https://ingest.example/whip/live_pub1",
                whipBearerToken: "secret_whip_token",
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/CreateStream") {
          const decoded = fromBinary(CreateStreamRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              title: decoded.title,
              description: decoded.description,
              category: decoded.category,
              visibility: decoded.visibility,
              game: decoded.game,
              tags: decoded.tags,
              giftsEnabled: decoded.giftsEnabled,
              lowLatency: decoded.lowLatency,
            },
          });
          const bytes = toBinary(
            CreateStreamResponseSchema,
            create(CreateStreamResponseSchema, {
              stream: {
                summary: {
                  id: "stream_created_1",
                  shortId: "cr1",
                  title: decoded.title,
                  status: StreamStatus.UPCOMING,
                  visibility: decoded.visibility,
                },
                giftsEnabled: Boolean(decoded.giftsEnabled),
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/StartStream") {
          const decoded = fromBinary(StartStreamRequestSchema, raw);
          calls.push({ path: url.pathname, body: { streamId: decoded.streamId } });
          const bytes = toBinary(
            StartStreamResponseSchema,
            create(StartStreamResponseSchema, {
              stream: {
                summary: {
                  id: decoded.streamId,
                  shortId: "cr1",
                  title: "テスト配信",
                  status: StreamStatus.LIVE,
                },
                giftsEnabled: true,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveStreamService/EndStream") {
          const decoded = fromBinary(EndStreamRequestSchema, raw);
          calls.push({ path: url.pathname, body: { streamId: decoded.streamId } });
          const bytes = toBinary(
            EndStreamResponseSchema,
            create(EndStreamResponseSchema, {
              stream: {
                summary: {
                  id: decoded.streamId,
                  shortId: "cr1",
                  title: "テスト配信",
                  status: StreamStatus.ENDED,
                },
                studio: {
                  endReason: EndReason.STREAMER,
                },
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveChatService/SendChatMessage") {
          const decoded = fromBinary(SendChatMessageRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { streamId: decoded.streamId, text: decoded.text, stampId: decoded.stampId },
          });
          const bytes = toBinary(
            SendChatMessageResponseSchema,
            create(SendChatMessageResponseSchema, {
              message: {
                id: "msg_sent_1",
                streamId: decoded.streamId,
                kind: ChatMessageKind.TEXT,
                text: decoded.text,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LivePollService/VotePoll") {
          const decoded = fromBinary(VotePollRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { pollId: decoded.pollId, option: decoded.option },
          });
          const bytes = toBinary(
            VotePollResponseSchema,
            create(VotePollResponseSchema, {
              poll: {
                id: decoded.pollId,
                viewerChoice: decoded.option,
                totalVotes: 11n,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.live.v1.LiveGiftService/SendGift") {
          const decoded = fromBinary(SendGiftRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: {
              streamId: decoded.streamId,
              coins: Number(decoded.coins),
              message: decoded.message,
              idempotencyKey: decoded.idempotencyKey,
            },
          });
          expect(decoded.idempotencyKey).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
          const bytes = toBinary(
            SendGiftResponseSchema,
            create(SendGiftResponseSchema, {
              gift: {
                id: "gift_sent_1",
                streamId: decoded.streamId,
                coins: decoded.coins,
                tier: 4,
                message: decoded.message,
              },
              balance: 4500n,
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

      // 1. liveLoadList ("now" and "upcoming")
      const nowList = await liveHandlers.liveLoadList(
        ["now", VideoCategory.GAMING, "Tokuly", 1],
        store,
      );
      assertJsonSafeFlatValue(nowList);
      expect(nowList.error).toBe("");
      expect(nowList.friendStreams).toHaveLength(1);
      expect(nowList.subscribedStreams).toHaveLength(1); // stream_friend_1 deduplicated
      expect(nowList.streams).toHaveLength(1);
      expect(nowList.streams[0]).toMatchObject({
        id: "stream_pub_1",
        status: "live",
        viewerCount: 420,
        categoryLabel: "ゲーム",
        game: "Tokuly Quest",
        lowLatency: true,
      });

      const upcomingList = await liveHandlers.liveLoadList(["upcoming", 0, "", 1], store);
      assertJsonSafeFlatValue(upcomingList);
      expect(upcomingList.error).toBe("");
      expect(upcomingList.friendStreams[0]?.id).toBe("stream_friend_upcoming");
      expect(upcomingList.streams[0]?.status).toBe("upcoming");

      // 2. liveLoadDetail (adult)
      const detailAdult = await liveHandlers.liveLoadDetail(["stream_pub_1", false, 1], store);
      assertJsonSafeFlatValue(detailAdult);
      expect(detailAdult.found).toBe(true);
      expect(detailAdult.error).toBe("");
      expect(detailAdult.viewerCount).toBe(420);
      expect(detailAdult.hasPlayback).toBe(true);
      expect(detailAdult.whipUrl).toBe("https://ingest.example/whip/live_pub1");
      expect(JSON.stringify(detailAdult)).not.toContain("secret_should_not_leak");
      expect(JSON.stringify(detailAdult)).not.toContain("secret_whip_token");
      expect(detailAdult.giftsAllowed).toBe(true);
      expect(detailAdult.giftsMinorBlocked).toBe(false);
      expect(detailAdult.giftTiers).toHaveLength(1);
      expect(detailAdult.highlightedGifts).toHaveLength(1);
      expect(detailAdult.topSupporters[0]).toMatchObject({ handle: "bob", coins: 1200 });
      expect(detailAdult.pollOptions[0]).toMatchObject({ index: 1, percent: 60, voteCount: 6 });
      expect(detailAdult.messages[1]?.noticeText).toContain("32人がレイド");

      // 3. liveLoadDetail (isMinor === true hides gifts & emits minor notice)
      const detailMinor = await liveHandlers.liveLoadDetail(["stream_pub_1", true, 1], store);
      assertJsonSafeFlatValue(detailMinor);
      expect(detailMinor.found).toBe(true);
      expect(detailMinor.giftsMinorBlocked).toBe(true);
      expect(detailMinor.giftsAllowed).toBe(false);
      expect(detailMinor.giftTiers).toEqual([]);
      expect(detailMinor.highlightedGifts).toEqual([]);
      expect(detailMinor.giftsSafetyNotice).toContain("未成年保護モード");

      // 4. liveSendChat
      const chatRes = await liveHandlers.liveSendChat(
        ["stream_pub_1", "応援してます！", ""],
        store,
      );
      assertJsonSafeFlatValue(chatRes);
      expect(chatRes).toEqual({
        ok: true,
        messageId: "msg_sent_1",
        text: "応援してます！",
        error: "",
      });

      // 5. liveVotePoll
      const voteRes = await liveHandlers.liveVotePoll(["poll_1", 1], store);
      assertJsonSafeFlatValue(voteRes);
      expect(voteRes).toEqual({
        ok: true,
        pollId: "poll_1",
        viewerChoice: 1,
        totalVotes: 11,
        error: "",
      });

      // 6. liveSendGift (blocked for minor WITHOUT RPC call, allowed for adult)
      const beforeGiftCalls = calls.length;
      const minorGiftRes = await liveHandlers.liveSendGift(
        ["stream_pub_1", 500, "応援", true],
        store,
      );
      assertJsonSafeFlatValue(minorGiftRes);
      expect(minorGiftRes.ok).toBe(false);
      expect(minorGiftRes.error).toContain("未成年保護モード");
      expect(calls.length).toBe(beforeGiftCalls);

      const adultGiftRes = await liveHandlers.liveSendGift(
        ["stream_pub_1", 500, "がんばれ！", false],
        store,
      );
      assertJsonSafeFlatValue(adultGiftRes);
      expect(adultGiftRes).toEqual({
        ok: true,
        giftId: "gift_sent_1",
        coins: 500,
        balance: 4500,
        error: "",
      });

      // 7. liveStartStream create (isMinor forces giftsEnabled=false) + start + end
      const minorCreateRes = await liveHandlers.liveStartStream(
        [
          "create",
          "",
          "未成年テスト配信",
          "雑談しよう",
          VideoCategory.TALK,
          Visibility.PUBLIC,
          "",
          "#雑談, 初見歓迎",
          true,
          true,
          true,
          true,
          false,
          true,
        ],
        store,
      );
      assertJsonSafeFlatValue(minorCreateRes);
      expect(minorCreateRes.ok).toBe(true);
      expect(minorCreateRes.streamId).toBe("stream_created_1");
      expect(calls.at(-2)?.body).toMatchObject({
        title: "未成年テスト配信",
        tags: ["雑談", "初見歓迎"],
        giftsEnabled: false,
      });

      const startRes = await liveHandlers.liveStartStream(["stream_created_1"], store);
      assertJsonSafeFlatValue(startRes);
      expect(startRes.ok).toBe(true);
      expect(startRes.status).toBe("live");
      expect(getLiveRuntimeSnapshotForTests().activeStreamId).toBe("stream_created_1");

      const endRes = await liveHandlers.liveEndStream(["stream_created_1"], store);
      assertJsonSafeFlatValue(endRes);
      expect(endRes).toEqual({
        ok: true,
        streamId: "stream_created_1",
        status: "ended",
        statusLabel: "終了",
        endReasonLabel: "配信者が終了しました",
        error: "",
      });
      expect(getLiveRuntimeSnapshotForTests().activeStreamId).toBe("");

      // 8. runForget clears in-memory state cleanly
      expect(getLiveRuntimeSnapshotForTests().knownStreamIds.length).toBeGreaterThan(0);
      runForget();
      expect(getLiveRuntimeSnapshotForTests()).toEqual({
        accountId: "",
        activeStreamId: "",
        knownStreamIds: [],
        giftSeq: 0,
        lastGiftId: "",
      });
    } finally {
      server.stop(true);
    }
  });

  it("handles validation errors, unauthenticated stores, and localized Tokuly RPC errors cleanly", async () => {
    const emptyStore = createMemoryStore();
    const unauthList = await liveHandlers.liveLoadList(["now", 0, "", 1], emptyStore);
    assertJsonSafeFlatValue(unauthList);
    expect(unauthList.streams).toEqual([]);
    expect(unauthList.error.length).toBeGreaterThan(0);

    const emptyDetail = await liveHandlers.liveLoadDetail(["", false, 1], emptyStore);
    expect(emptyDetail.found).toBe(false);
    expect(emptyDetail.error.length).toBeGreaterThan(0);

    const invalidChat = await liveHandlers.liveSendChat(["s1", "   ", ""], emptyStore);
    expect(invalidChat.ok).toBe(false);
    const longChat = await liveHandlers.liveSendChat(["s1", "あ".repeat(201), ""], emptyStore);
    expect(longChat.ok).toBe(false);

    const invalidVote = await liveHandlers.liveVotePoll(["p1", 0], emptyStore);
    expect(invalidVote.ok).toBe(false);

    const invalidGift = await liveHandlers.liveSendGift(["s1", 0, "", false], emptyStore);
    expect(invalidGift.ok).toBe(false);

    const invalidStart = await liveHandlers.liveStartStream(
      ["create", "", "   ", "", 0, 1, "", "", true, true, true, true, true, false],
      emptyStore,
    );
    expect(invalidStart.ok).toBe(false);

    const invalidEnd = await liveHandlers.liveEndStream(["   "], emptyStore);
    expect(invalidEnd.ok).toBe(false);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.live.v1.LiveGiftService/SendGift") {
          return new Response(
            JSON.stringify({ code: "failed_precondition", message: "INSUFFICIENT_COINS" }),
            {
              status: 400,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "INSUFFICIENT_COINS",
              },
            },
          );
        }
        if (url.pathname === "/tokuly.live.v1.LivePollService/VotePoll") {
          return new Response(
            JSON.stringify({ code: "already_exists", message: "ALREADY_VOTED" }),
            {
              status: 409,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "ALREADY_VOTED",
              },
            },
          );
        }
        return new Response(JSON.stringify({ code: "not_found", message: "STREAM_NOT_FOUND" }), {
          status: 404,
          headers: {
            "content-type": "application/json",
            "x-tokuly-error": "STREAM_NOT_FOUND",
          },
        });
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      const missingDetail = await liveHandlers.liveLoadDetail(["missing_id", false, 1], store);
      expect(missingDetail.found).toBe(false);
      expect(missingDetail.error).toBe("この配信は見つかりませんでした。");

      const votedTwice = await liveHandlers.liveVotePoll(["poll_1", 2], store);
      expect(votedTwice).toEqual({
        ok: false,
        pollId: "poll_1",
        viewerChoice: 0,
        totalVotes: 0,
        error: "すでに投票済みです。",
      });

      const noCoins = await liveHandlers.liveSendGift(["s1", 1000, "応援", false], store);
      expect(noCoins).toEqual({
        ok: false,
        giftId: "",
        coins: 0,
        balance: 0,
        error: "コインが不足しています。",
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
      await expect(liveHandlers.liveLoadList(["now", 0, "", 1], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(liveHandlers.liveLoadDetail(["s1", false, 1], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(liveHandlers.liveStartStream(["s1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(liveHandlers.liveEndStream(["s1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(liveHandlers.liveSendChat(["s1", "hello", ""], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(liveHandlers.liveVotePoll(["p1", 1], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        liveHandlers.liveSendGift(["s1", 100, "hi", false], store),
      ).rejects.toMatchObject({
        code: "bake",
      });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
