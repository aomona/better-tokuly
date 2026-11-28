import { create, type MessageInitShape } from "@bufbuild/protobuf";
import { live } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  activeHighlights,
  addChatMessages,
  chatBlockReason,
  chatLineRights,
  chatTextParts,
  countdownParts,
  exactCoins,
  giftAttempt,
  giftEntry,
  maskSecret,
  maskUrl,
  mentionOf,
  mergePoll,
  newIdempotencyKey,
  parseCoins,
  pollShares,
  pollVisible,
  removeChatMessage,
  removeChatUser,
  sameGift,
  slowModeWait,
  tierFor,
} from "./model";

const tier = (level: number, minCoins: bigint, gradientColors: string[] = []) =>
  create(live.GiftTierSchema, { level, minCoins, backgroundColor: "#111111", gradientColors });

const TIERS = [tier(1, 10n), tier(2, 50n), tier(3, 100n), tier(12, 50_000n)];

const line = (id: string, offsetMs: number, userId = "u1", coins?: bigint, untilSeconds = 0) =>
  create(live.ChatMessageSchema, {
    id,
    offsetMs: BigInt(offsetMs),
    author: { user: { id: userId } },
    gift:
      coins === undefined
        ? undefined
        : { coins, highlightedUntil: { seconds: BigInt(untilSeconds), nanos: 0 } },
  });

describe("gift tiers", () => {
  it("puts a gift in the highest tier it reaches", () => {
    expect(tierFor(TIERS, 10)?.level).toBe(1);
    expect(tierFor(TIERS, 99n)?.level).toBe(2);
    expect(tierFor(TIERS, 100)?.level).toBe(3);
    expect(tierFor(TIERS, 100_000)?.level).toBe(12);
  });

  it("has no tier below the smallest gift", () => {
    expect(tierFor(TIERS, 9)).toBeUndefined();
  });

  it("shows amounts exactly, never rounded", () => {
    expect(exactCoins(12_345n, "ja")).toBe("12,345");
    expect(exactCoins(1_000_000, "en")).toBe("1,000,000");
    expect(exactCoins(12_345_678_901_234_567_890n, "en")).toBe("12,345,678,901,234,567,890");
    expect(exactCoins(12_345_678_901_234_567_890n, "ja")).toBe("12,345,678,901,234,567,890");
    expect(exactCoins(-12_345n, "en")).toBe("-12,345");
  });

  it("reads typed amounts", () => {
    expect(parseCoins("1,000")).toBe(1000n);
    expect(parseCoins(" 50 ")).toBe(50n);
    expect(parseCoins("0")).toBeNull();
    expect(parseCoins("12.5")).toBeNull();
    expect(parseCoins("abc")).toBeNull();
  });

  it("keeps the key only for a repeat of exactly the same gift", () => {
    let counter = 0;
    const next = () => `key-${++counter}-abcdefgh`;
    const first = giftAttempt(null, 10n, "がんばれ", next);
    expect(giftAttempt(first, 10n, "がんばれ", next)).toBe(first);
    expect(giftAttempt(first, 20n, "がんばれ", next).key).not.toBe(first.key);
    expect(giftAttempt(first, 10n, "ちがう", next).key).not.toBe(first.key);
    expect(giftAttempt(null, 10n, "がんばれ", next).key).not.toBe(first.key);
  });

  it("notices when the server answers with another gift", () => {
    const attempt = { key: "k", coins: 20n, message: "b" };
    expect(sameGift(attempt, { coins: 20n, message: "b" })).toBe(true);
    expect(sameGift(attempt, { coins: 10n, message: "a" })).toBe(false);
  });

  it("makes idempotency keys the server accepts", () => {
    const key = newIdempotencyKey(() => "0199aaaa-bbbb-7ccc-8ddd-eeeeeeeeeeee");
    expect(key).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });
});

describe("gift entry", () => {
  const stream = (init: MessageInitShape<typeof live.StreamSchema>) =>
    create(live.StreamSchema, init);
  const { LIVE, UPCOMING, ENDED } = live.StreamStatus;

  it("offers viewers the gift button only on a stream on air that takes gifts", () => {
    expect(giftEntry(stream({ summary: { status: LIVE }, giftsEnabled: true }))).toBe("send");
    expect(giftEntry(stream({ summary: { status: LIVE }, giftsEnabled: false }))).toBe("none");
    expect(giftEntry(stream({ summary: { status: UPCOMING }, giftsEnabled: true }))).toBe("none");
  });

  it("tells the owner when gifts are on but they cannot receive any yet", () => {
    const owned = (status: live.StreamStatus, giftsEnabled: boolean, giftsAgeRestricted: boolean) =>
      stream({
        summary: { status },
        giftsEnabled,
        viewer: { isOwner: true },
        studio: { giftsAgeRestricted },
      });
    expect(giftEntry(owned(LIVE, true, true))).toBe("age-restricted");
    expect(giftEntry(owned(UPCOMING, true, true))).toBe("age-restricted");
    expect(giftEntry(owned(LIVE, false, true))).toBe("none");
    expect(giftEntry(owned(ENDED, true, true))).toBe("none");
    expect(giftEntry(owned(LIVE, true, false))).toBe("none");
  });
});

describe("chat list", () => {
  it("keeps lines in stream order and replaces a repeated one", () => {
    const first = addChatMessages([], [line("b", 2000), line("a", 1000)]);
    expect(first.map((message) => message.id)).toEqual(["a", "b"]);
    const again = addChatMessages(first, [line("b", 2000), line("c", 3000)]);
    expect(again.map((message) => message.id)).toEqual(["a", "b", "c"]);
  });

  it("forgets the oldest lines past the limit", () => {
    const lines = Array.from({ length: 5 }, (_, index) => line(`m${index}`, index));
    expect(addChatMessages([], lines, 3).map((message) => message.id)).toEqual(["m2", "m3", "m4"]);
  });

  it("removes one line, or everything a person wrote", () => {
    const lines = [line("a", 1, "u1"), line("b", 2, "u2"), line("c", 3, "u1")];
    expect(removeChatMessage(lines, "b").map((message) => message.id)).toEqual(["a", "c"]);
    expect(removeChatMessage(lines, "zz")).toBe(lines);
    expect(removeChatUser(lines, "u1").map((message) => message.id)).toEqual(["b"]);
  });

  it("shows only gifts that are still highlighted, biggest first", () => {
    const gifts = [
      line("a", 1, "u1", 100n, 200),
      line("b", 2, "u2", 500n, 200),
      line("c", 3, "u3", 900n, 50),
    ];
    expect(activeHighlights(gifts, 100_000).map((message) => message.id)).toEqual(["b", "a"]);
  });

  it("counts down slow mode", () => {
    expect(slowModeWait(30, 10_000, 15_000)).toBe(25);
    expect(slowModeWait(30, 10_000, 40_000)).toBe(0);
    expect(slowModeWait(0, 10_000, 11_000)).toBe(0);
    expect(slowModeWait(30, null, 11_000)).toBe(0);
  });
});

describe("polls", () => {
  const poll = (votes: bigint[], viewerChoice = 0) =>
    create(live.PollSchema, {
      id: "p1",
      options: votes.map((voteCount) => ({ text: "x", voteCount })),
      totalVotes: votes.reduce((sum, count) => sum + count, 0n),
      viewerChoice,
    });

  it("turns votes into percent", () => {
    expect(pollShares(poll([3n, 1n]))).toEqual([75, 25]);
    expect(pollShares(poll([0n, 0n]))).toEqual([0, 0]);
  });

  it("keeps the viewer's vote when a push arrives without it", () => {
    expect(mergePoll(poll([1n, 0n], 1), poll([2n, 1n])).viewerChoice).toBe(1);
    expect(mergePoll(undefined, poll([2n, 1n])).viewerChoice).toBe(0);
  });

  it("keeps a closed poll on screen for a moment", () => {
    const closed = create(live.PollSchema, { id: "p", endedAt: { seconds: 100n, nanos: 0 } });
    expect(pollVisible(undefined, 0)).toBe(false);
    expect(pollVisible(create(live.PollSchema, { id: "p" }), 0)).toBe(true);
    expect(pollVisible(closed, 110_000)).toBe(true);
    expect(pollVisible(closed, 121_000)).toBe(false);
  });
});

describe("countdown", () => {
  it("splits what is left", () => {
    expect(countdownParts(90_061_000, 0)).toMatchObject({
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
    });
    expect(countdownParts(0, 5000).total).toBe(0);
  });
});

describe("who may write", () => {
  const viewer = (fields: MessageInitShape<typeof live.StreamViewerStateSchema>) =>
    create(live.StreamViewerStateSchema, { canChat: false, ...fields });

  it("says why the server refuses, until a timeout runs out", () => {
    expect(chatBlockReason(undefined, 0)).toBe("");
    expect(chatBlockReason(viewer({ canChat: true }), 0)).toBe("");
    expect(chatBlockReason(viewer({ chatBlockReason: "SUBSCRIBERS_ONLY" }), 0)).toBe(
      "SUBSCRIBERS_ONLY",
    );
    const timedOut = viewer({
      chatBlockReason: "CHAT_TIMED_OUT",
      chatBlockedUntil: { seconds: 100n, nanos: 0 },
    });
    expect(chatBlockReason(timedOut, 99_000)).toBe("CHAT_TIMED_OUT");
    expect(chatBlockReason(timedOut, 100_000)).toBe("");
  });

  it("marks mentions, the reader's own too", () => {
    expect(chatTextParts("hi @mina and @MeMe!", "meme")).toEqual([
      { text: "hi ", mention: false, mine: false },
      { text: "@mina", mention: true, mine: false },
      { text: " and ", mention: false, mine: false },
      { text: "@MeMe", mention: true, mine: true },
      { text: "!", mention: false, mine: false },
    ]);
  });

  it("replies to a person, never to the streamer's channel", () => {
    const toUser = create(live.ChatMessageSchema, { author: { user: { handle: "mina" } } });
    const toChannel = create(live.ChatMessageSchema, { author: { channel: { name: "ch" } } });
    expect(mentionOf(toUser)).toBe("@mina ");
    expect(mentionOf(toChannel)).toBe("");
  });
});

describe("chat line rights", () => {
  const line = (role: live.ChatRole, authorId: string, kind = live.ChatMessageKind.TEXT) =>
    create(live.ChatMessageSchema, { id: "m", role, kind, author: { user: { id: authorId } } });
  const owner = create(live.StreamViewerStateSchema, { isOwner: true, isModerator: true });
  const moderator = create(live.StreamViewerStateSchema, { isModerator: true });
  const viewer = create(live.StreamViewerStateSchema, {});

  it("lets the streamer pin, delete and restrict anyone's lines but their own restriction", () => {
    expect(chatLineRights(line(live.ChatRole.VIEWER, "v"), owner, "o")).toEqual({
      pin: true,
      delete: true,
      restrict: true,
    });
    expect(chatLineRights(line(live.ChatRole.MODERATOR, "m"), owner, "o").restrict).toBe(true);
    expect(chatLineRights(line(live.ChatRole.OWNER, "o"), owner, "o")).toEqual({
      pin: true,
      delete: true,
      restrict: false,
    });
  });

  it("keeps a moderator off the streamer and other moderators", () => {
    expect(chatLineRights(line(live.ChatRole.OWNER, "o"), moderator, "m").delete).toBe(false);
    expect(chatLineRights(line(live.ChatRole.MODERATOR, "m2"), moderator, "m").restrict).toBe(
      false,
    );
  });

  it("lets a viewer delete only their own lines, never a gift, and pin nothing", () => {
    expect(chatLineRights(line(live.ChatRole.VIEWER, "v"), viewer, "v")).toEqual({
      pin: false,
      delete: true,
      restrict: false,
    });
    expect(
      chatLineRights(line(live.ChatRole.VIEWER, "v", live.ChatMessageKind.GIFT), viewer, "v")
        .delete,
    ).toBe(false);
    expect(
      chatLineRights(line(live.ChatRole.VIEWER, "x", live.ChatMessageKind.NOTICE), owner, "o").pin,
    ).toBe(false);
  });
});

describe("secrets", () => {
  it("masks without leaking the length", () => {
    expect(maskSecret("abc")).toBe(maskSecret("a-much-longer-secret"));
    expect(maskSecret("")).toBe("");
  });

  it("keeps the host of a URL readable and hides the rest", () => {
    const masked = maskUrl("rtmp://live.example:1935/live/abc?token=SECRET");
    expect(masked.startsWith("rtmp://live.example:1935/")).toBe(true);
    expect(masked).not.toContain("SECRET");
    expect(masked).not.toContain("abc");
  });
});
