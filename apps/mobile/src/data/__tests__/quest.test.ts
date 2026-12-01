import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  BadgeRarity,
  BadgeTier,
  ClaimMissionRequestSchema,
  ClaimMissionResponseSchema,
  GetBadgeRequestSchema,
  GetBadgeResponseSchema,
  GetLeaderboardRequestSchema,
  GetLeaderboardResponseSchema,
  GetProgressResponseSchema,
  GetSeasonResponseSchema,
  LeaderboardPeriod,
  ListBadgeCatalogResponseSchema,
  ListLeaderboardsResponseSchema,
  ListMissionsResponseSchema,
  ListStreaksResponseSchema,
  ListUserBadgesRequestSchema,
  ListUserBadgesResponseSchema,
  MissionDifficulty,
  MissionPeriod,
  MissionState,
  RerollMissionRequestSchema,
  RerollMissionResponseSchema,
  RestoreStreakRequestSchema,
  RestoreStreakResponseSchema,
  SetShowcaseRequestSchema,
  SetShowcaseResponseSchema,
  SetTitleRequestSchema,
  SetTitleResponseSchema,
  StreakState,
  StreakTurn,
} from "../../../../../packages/api/src/gen/tokuly/quest/v1/quest_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getQuestRuntimeSnapshotForTests, questHandlers } from "../features/quest.ts";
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

describe("quest data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports the complete set of uniquely prefixed questHandlers", () => {
    expect(Object.keys(questHandlers).sort()).toEqual([
      "questClaimMission",
      "questLoadBadges",
      "questLoadDashboard",
      "questLoadDetail",
      "questLoadLeaderboard",
      "questLoadMissions",
      "questRerollMission",
      "questRestoreStreak",
      "questToggleBadgeEquip",
      "questToggleBadgeTitle",
    ]);
  });

  it("loads dashboard, missions, badges, leaderboards, details and executes mutations via Connect protobuf", async () => {
    const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
    let showcaseKeys = ["chatter_gold"];
    let titleBadgeKey = "chatter_gold";

    const ts = create(TimestampSchema, { seconds: 1700000000n, nanos: 0 });
    const laterTs = create(TimestampSchema, { seconds: 1700086400n, nanos: 0 });

    const allBadgesMap = new Map([
      [
        "chatter_gold",
        {
          key: "chatter_gold",
          family: "chat",
          line: "chatter",
          tier: BadgeTier.GOLD,
          name: { ja: "おしゃべり名人", en: "Chatter Gold" },
          description: { ja: "メッセージを1000通送る", en: "Send 1000 messages" },
          emoji: "💬",
          secret: false,
          title: { ja: "トーク王", en: "Talk King" },
          rarity: BadgeRarity.RARE,
          ownerShare: 0.085,
          owned: true,
          earnedAt: ts,
          progress: 1000n,
          target: 1000n,
          times: 1,
        },
      ],
      [
        "explorer_silver",
        {
          key: "explorer_silver",
          family: "explore",
          line: "explorer",
          tier: BadgeTier.SILVER,
          name: { ja: "街の探検家", en: "Explorer Silver" },
          description: { ja: "スポットを50か所めぐる", en: "Visit 50 places" },
          emoji: "🧭",
          secret: false,
          title: { ja: "冒険者", en: "Adventurer" },
          rarity: BadgeRarity.UNCOMMON,
          ownerShare: 0.22,
          owned: true,
          earnedAt: ts,
          progress: 50n,
          target: 50n,
          times: 1,
        },
      ],
      [
        "study_gold",
        {
          key: "study_gold",
          family: "study",
          line: "study",
          tier: BadgeTier.GOLD,
          name: { ja: "集中マスター", en: "Focus Master" },
          description: { ja: "勉強タイマーを合計600分達成", en: "Study 600 min" },
          emoji: "📚",
          secret: false,
          rarity: BadgeRarity.EPIC,
          ownerShare: 0.032,
          owned: false,
          progress: 300n,
          target: 600n,
          times: 0,
        },
      ],
      [
        "secret_opaque_1",
        {
          key: "secret_opaque_1",
          family: "secret",
          line: "",
          tier: BadgeTier.UNSPECIFIED,
          emoji: "",
          secret: true,
          rarity: BadgeRarity.LEGENDARY,
          ownerShare: 0.002,
          owned: false,
          progress: 0n,
          target: 0n,
          times: 0,
        },
      ],
    ]);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        if (url.pathname === "/tokuly.quest.v1.QuestService/GetProgress") {
          const bytes = toBinary(
            GetProgressResponseSchema,
            create(GetProgressResponseSchema, {
              progress: {
                level: {
                  level: 7,
                  totalXp: 2450n,
                  xpIntoLevel: 150n,
                  xpForNextLevel: 400n,
                },
                xpToday: 95,
                today: "2026-12-01",
                timeZone: "Asia/Tokyo",
                dayResetsAt: laterTs,
                title: {
                  badgeKey: titleBadgeKey,
                  text: titleBadgeKey ? { ja: "トーク王", en: "Talk King" } : undefined,
                },
                badgeCount: 2,
                activeDays: 18,
                sources: [
                  {
                    source: {
                      key: "chat",
                      name: { ja: "チャット", en: "Chat" },
                      emoji: "💬",
                      dailyCap: 100,
                    },
                    xpToday: 60,
                    capped: false,
                  },
                ],
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.MissionService/ListMissions") {
          const bytes = toBinary(
            ListMissionsResponseSchema,
            create(ListMissionsResponseSchema, {
              rerollsLeft: 1,
              dailyResetsAt: laterTs,
              weeklyResetsAt: laterTs,
              dailyBonus: {
                reward: { coins: 50, xp: 100 },
                claimed: 1,
                required: 3,
                granted: false,
              },
              daily: [
                {
                  id: "m_daily_1",
                  key: "send_messages_5",
                  period: MissionPeriod.DAILY,
                  difficulty: MissionDifficulty.EASY,
                  title: { ja: "メッセージを5回送る", en: "Send 5 messages" },
                  description: { ja: "ともだちに5通送ろう", en: "Send 5 messages to friends" },
                  emoji: "💬",
                  progress: 5n,
                  target: 5n,
                  state: MissionState.COMPLETED,
                  reward: { coins: 20, xp: 40 },
                  periodStart: "2026-12-01",
                  endsAt: laterTs,
                  path: "/chat",
                },
                {
                  id: "m_daily_2",
                  key: "study_15m",
                  period: MissionPeriod.DAILY,
                  difficulty: MissionDifficulty.NORMAL,
                  title: { ja: "15分勉強しよう", en: "Study 15 min" },
                  description: { ja: "タイマーで15分記録しよう", en: "Log 15m study" },
                  emoji: "📚",
                  progress: 5n,
                  target: 15n,
                  state: MissionState.ACTIVE,
                  reward: { coins: 30, xp: 60 },
                  periodStart: "2026-12-01",
                  endsAt: laterTs,
                  path: "/study",
                },
              ],
              weekly: {
                id: "m_weekly_1",
                key: "weekly_stamps_10",
                period: MissionPeriod.WEEKLY,
                difficulty: MissionDifficulty.HARD,
                title: { ja: "スタンプを10個集める", en: "Collect 10 stamps" },
                description: { ja: "今週中にスタンプを10回押そう", en: "Collect 10 stamps" },
                emoji: "📮",
                progress: 4n,
                target: 10n,
                state: MissionState.ACTIVE,
                reward: { coins: 120, xp: 250 },
                periodStart: "2026-11-30",
                endsAt: laterTs,
                path: "/stamps",
              },
              unclaimed: [
                {
                  id: "m_unclaimed_1",
                  key: "event_winter_1",
                  period: MissionPeriod.UNSPECIFIED,
                  difficulty: MissionDifficulty.NORMAL,
                  title: { ja: "冬イベント達成報酬", en: "Winter event reward" },
                  description: { ja: "イベント期間中にチェックイン", en: "Winter check-in" },
                  emoji: "❄️",
                  progress: 1n,
                  target: 1n,
                  state: MissionState.COMPLETED,
                  reward: { coins: 80, xp: 150 },
                  periodStart: "2026-11-29",
                  endsAt: laterTs,
                  path: "",
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.MissionService/ClaimMission") {
          const decoded = fromBinary(ClaimMissionRequestSchema, raw);
          calls.push({ path: url.pathname, body: { missionId: decoded.missionId } });
          const bytes = toBinary(
            ClaimMissionResponseSchema,
            create(ClaimMissionResponseSchema, {
              granted: true,
              mission: {
                id: decoded.missionId,
                key: "send_messages_5",
                state: MissionState.CLAIMED,
              },
              reward: {
                coins: 20,
                xp: 40,
                badge: {
                  key: "explorer_silver",
                  name: { ja: "街の探検家", en: "Explorer Silver" },
                },
              },
              bonus: { coins: 50, xp: 100 },
              progress: {
                level: { level: 8, totalXp: 2590n, xpIntoLevel: 90n, xpForNextLevel: 450n },
                xpToday: 235,
              },
              dailyBonus: {
                claimed: 3,
                required: 3,
                granted: true,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.MissionService/RerollMission") {
          const decoded = fromBinary(RerollMissionRequestSchema, raw);
          calls.push({ path: url.pathname, body: { missionId: decoded.missionId } });
          const bytes = toBinary(
            RerollMissionResponseSchema,
            create(RerollMissionResponseSchema, {
              rerollsLeft: 0,
              mission: {
                id: decoded.missionId,
                key: "send_stamp_3",
                title: { ja: "スタンプを3回送る", en: "Send 3 stamps" },
                rerolled: true,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.BadgeService/ListBadgeCatalog") {
          const bytes = toBinary(
            ListBadgeCatalogResponseSchema,
            create(ListBadgeCatalogResponseSchema, {
              ownedCount: 2,
              totalCount: 4,
              families: [
                {
                  key: "chat",
                  name: { ja: "チャット", en: "Chat" },
                  emoji: "💬",
                  ownedCount: 1,
                  badges: [allBadgesMap.get("chatter_gold")!],
                },
                {
                  key: "explore",
                  name: { ja: "おでかけ", en: "Explore" },
                  emoji: "🧭",
                  ownedCount: 1,
                  badges: [allBadgesMap.get("explorer_silver")!],
                },
                {
                  key: "study",
                  name: { ja: "べんきょう", en: "Study" },
                  emoji: "📚",
                  ownedCount: 0,
                  badges: [allBadgesMap.get("study_gold")!],
                },
                {
                  key: "secret",
                  name: { ja: "シークレット", en: "Secret" },
                  emoji: "🔮",
                  ownedCount: 0,
                  badges: [allBadgesMap.get("secret_opaque_1")!],
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.BadgeService/ListUserBadges") {
          const decoded = fromBinary(ListUserBadgesRequestSchema, raw);
          calls.push({ path: url.pathname, body: { userId: decoded.userId } });
          const earned = [allBadgesMap.get("chatter_gold")!, allBadgesMap.get("explorer_silver")!];
          const showcase = showcaseKeys
            .map((k) => allBadgesMap.get(k) ?? { key: k, owned: true })
            .filter(Boolean);
          const bytes = toBinary(
            ListUserBadgesResponseSchema,
            create(ListUserBadgesResponseSchema, {
              badges: earned,
              showcase,
              title: titleBadgeKey
                ? {
                    badgeKey: titleBadgeKey,
                    text:
                      titleBadgeKey === "explorer_silver"
                        ? { ja: "冒険者", en: "Adventurer" }
                        : { ja: "トーク王", en: "Talk King" },
                  }
                : undefined,
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.BadgeService/GetBadge") {
          const decoded = fromBinary(GetBadgeRequestSchema, raw);
          calls.push({ path: url.pathname, body: { key: decoded.key } });
          const badge = allBadgesMap.get(decoded.key);
          if (!badge) {
            return new Response(JSON.stringify({ code: "not_found", message: "BADGE_NOT_FOUND" }), {
              status: 404,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "BADGE_NOT_FOUND",
              },
            });
          }
          const bytes = toBinary(
            GetBadgeResponseSchema,
            create(GetBadgeResponseSchema, {
              badge,
              friendOwnerCount: 2,
              friendOwners: [
                { id: "u_alice", handle: "alice", displayName: "Alice" },
                { id: "u_bob", handle: "bob", displayName: "" },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.BadgeService/SetShowcase") {
          const decoded = fromBinary(SetShowcaseRequestSchema, raw);
          calls.push({ path: url.pathname, body: { badgeKeys: decoded.badgeKeys } });
          showcaseKeys = [...decoded.badgeKeys];
          const bytes = toBinary(
            SetShowcaseResponseSchema,
            create(SetShowcaseResponseSchema, {
              showcase: showcaseKeys.map((k) => allBadgesMap.get(k) ?? { key: k, owned: true }),
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.BadgeService/SetTitle") {
          const decoded = fromBinary(SetTitleRequestSchema, raw);
          calls.push({ path: url.pathname, body: { badgeKey: decoded.badgeKey } });
          titleBadgeKey = decoded.badgeKey;
          const bytes = toBinary(
            SetTitleResponseSchema,
            create(SetTitleResponseSchema, {
              title: titleBadgeKey
                ? {
                    badgeKey: titleBadgeKey,
                    text:
                      titleBadgeKey === "explorer_silver"
                        ? { ja: "冒険者", en: "Adventurer" }
                        : { ja: "トーク王", en: "Talk King" },
                  }
                : undefined,
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.StreakService/ListStreaks") {
          const bytes = toBinary(
            ListStreaksResponseSchema,
            create(ListStreaksResponseSchema, {
              restore: { costCoins: 100, available: true, availableAgainOn: "" },
              streaks: [
                {
                  friend: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  days: 12,
                  bestDays: 15,
                  state: StreakState.ACTIVE,
                  waitingOn: StreakTurn.MINE,
                  expiresAt: laterTs,
                  nextMilestone: 30,
                  startedOn: "2026-11-19",
                },
                {
                  friend: { id: "u_carol", handle: "carol", displayName: "Carol" },
                  days: 0,
                  bestDays: 9,
                  state: StreakState.LOST,
                  waitingOn: StreakTurn.BOTH,
                  lostDays: 9,
                  lostAt: ts,
                  restorableUntil: laterTs,
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.StreakService/RestoreStreak") {
          const decoded = fromBinary(RestoreStreakRequestSchema, raw);
          calls.push({ path: url.pathname, body: { userId: decoded.userId } });
          const bytes = toBinary(
            RestoreStreakResponseSchema,
            create(RestoreStreakResponseSchema, {
              coinsSpent: 100,
              streak: {
                friend: { id: decoded.userId, handle: "carol", displayName: "Carol" },
                days: 9,
                bestDays: 9,
                state: StreakState.ACTIVE,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.LeaderboardService/ListLeaderboards") {
          const bytes = toBinary(
            ListLeaderboardsResponseSchema,
            create(ListLeaderboardsResponseSchema, {
              boards: [
                {
                  key: "xp",
                  name: { ja: "獲得XP", en: "XP" },
                  emoji: "⚡",
                  unit: { ja: "XP", en: "XP" },
                  periods: [
                    LeaderboardPeriod.WEEK,
                    LeaderboardPeriod.SEASON,
                    LeaderboardPeriod.ALL_TIME,
                  ],
                },
                {
                  key: "global",
                  name: { ja: "全体XP", en: "Global XP" },
                  emoji: "🌍",
                  unit: { ja: "XP", en: "XP" },
                  periods: [LeaderboardPeriod.ALL_TIME],
                },
                {
                  key: "streak",
                  name: { ja: "最長ストリーク", en: "Best Streak" },
                  emoji: "🔥",
                  unit: { ja: "日", en: "days" },
                  periods: [LeaderboardPeriod.ALL_TIME],
                },
              ],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.LeaderboardService/GetLeaderboard") {
          const decoded = fromBinary(GetLeaderboardRequestSchema, raw);
          calls.push({
            path: url.pathname,
            body: { board: decoded.board, period: decoded.period, limit: decoded.limit },
          });
          const bytes = toBinary(
            GetLeaderboardResponseSchema,
            create(GetLeaderboardResponseSchema, {
              board: {
                key: decoded.board,
                name: {
                  ja:
                    decoded.board === "streak"
                      ? "最長ストリーク"
                      : decoded.board === "global"
                        ? "全体XP"
                        : "獲得XP",
                  en: decoded.board,
                },
                emoji: decoded.board === "streak" ? "🔥" : "🏆",
                unit: { ja: decoded.board === "streak" ? "日" : "XP", en: "pts" },
              },
              period: decoded.period,
              periodStart: "2026-11-30",
              periodEnd: "2026-12-06",
              rankedCount: 3,
              entries: [
                {
                  rank: 1,
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  value: decoded.board === "streak" ? 15n : 800n,
                  me: false,
                  level: 9,
                  title: { badgeKey: "chatter_gold", text: { ja: "トーク王", en: "Talk King" } },
                },
              ],
              me: {
                rank: 2,
                user: { id: "u_me", handle: "me", displayName: "Me" },
                value: decoded.board === "streak" ? 12n : 450n,
                me: true,
                level: 7,
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }

        if (url.pathname === "/tokuly.quest.v1.LeaderboardService/GetSeason") {
          const bytes = toBinary(
            GetSeasonResponseSchema,
            create(GetSeasonResponseSchema, {
              season: {
                id: "2026-12",
                name: { ja: "2026年12月シーズン", en: "Dec 2026" },
                startsOn: "2026-12-01",
                endsOn: "2026-12-31",
                xp: 450n,
                rank: 2,
                groupSize: 6,
                badgeRank: 2,
                badge: { key: "season_2026_12", name: { ja: "冬星バッジ", en: "Winter Star" } },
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

      // 1. Dashboard
      const dash = await questHandlers.questLoadDashboard([1, false], store);
      assertJsonSafeFlatValue(dash);
      expect(dash.error).toBe("");
      expect(dash.level).toBe(7);
      expect(dash.totalXp).toBe(2450);
      expect(dash.xpToNextLevel).toBe(250);
      expect(dash.xpToday).toBe(95);
      expect(dash.titleText).toBe("トーク王");
      expect(dash.currentStreakDays).toBe(12);
      expect(dash.bestStreakDays).toBe(15);
      expect(dash.activeStreakCount).toBe(1);
      expect(dash.lostStreakCount).toBe(1);
      expect(dash.restoreCostCoins).toBe(100);
      expect(dash.restoreAvailable).toBe(true);
      expect(dash.dailyClaimedCount).toBe(1);
      expect(dash.dailyRequiredCount).toBe(3);
      expect(dash.claimableCount).toBe(2);
      expect(dash.activeMissions[0]?.id).toBe("m_unclaimed_1");
      expect(dash.featuredBadges[0]?.key).toBe("chatter_gold");

      // 2. Missions filter tabs (daily / weekly / event)
      const dailyMissions = await questHandlers.questLoadMissions([1, "daily"], store);
      assertJsonSafeFlatValue(dailyMissions);
      expect(dailyMissions.category).toBe("daily");
      expect(dailyMissions.dailyCount).toBe(2);
      expect(dailyMissions.weeklyCount).toBe(1);
      expect(dailyMissions.eventCount).toBe(1);
      expect(dailyMissions.missions.map((m) => m.id)).toEqual(["m_daily_1", "m_daily_2"]);
      expect(dailyMissions.missions[1]?.path).toBe("/school/study");

      const weeklyMissions = await questHandlers.questLoadMissions([1, "weekly"], store);
      expect(weeklyMissions.missions.map((m) => m.id)).toEqual(["m_weekly_1"]);

      const eventMissions = await questHandlers.questLoadMissions([1, "event"], store);
      expect(eventMissions.missions.map((m) => m.id)).toEqual(["m_unclaimed_1"]);
      expect(eventMissions.seasonName).toBe("2026年12月シーズン");

      // 3. Claim & reroll missions
      const claimRes = await questHandlers.questClaimMission(["m_daily_1"], store);
      assertJsonSafeFlatValue(claimRes);
      expect(claimRes.ok).toBe(true);
      expect(claimRes.granted).toBe(true);
      expect(claimRes.rewardCoins).toBe(20);
      expect(claimRes.bonusCoins).toBe(50);
      expect(claimRes.dailyBonusGranted).toBe(true);
      expect(claimRes.newLevel).toBe(8);
      expect(claimRes.unlockedBadgeKey).toBe("explorer_silver");

      const rerollRes = await questHandlers.questRerollMission(["m_daily_2"], store);
      assertJsonSafeFlatValue(rerollRes);
      expect(rerollRes.ok).toBe(true);
      expect(rerollRes.rerollsLeft).toBe(0);
      expect(rerollRes.newTitle).toBe("スタンプを3回送る");

      // 4. Badges catalog, filter, equip, title
      const allBadges = await questHandlers.questLoadBadges([1, "all"], store);
      assertJsonSafeFlatValue(allBadges);
      expect(allBadges.ownedCount).toBe(2);
      expect(allBadges.totalCount).toBe(4);
      expect(allBadges.badges).toHaveLength(4);
      const secretBadge = allBadges.badges.find((b) => b.key === "secret_opaque_1");
      expect(secretBadge?.hiddenSecret).toBe(true);
      expect(secretBadge?.name).toBe("シークレットバッジ");
      expect(secretBadge?.emoji).toBe("❓");

      const earnedBadges = await questHandlers.questLoadBadges([1, "earned"], store);
      expect(earnedBadges.badges.every((b) => b.owned)).toBe(true);
      expect(earnedBadges.badges).toHaveLength(2);

      const lockedBadges = await questHandlers.questLoadBadges([1, "locked"], store);
      expect(lockedBadges.badges.every((b) => !b.owned)).toBe(true);
      expect(lockedBadges.badges).toHaveLength(2);

      const equipRes = await questHandlers.questToggleBadgeEquip(["explorer_silver", true], store);
      assertJsonSafeFlatValue(equipRes);
      expect(equipRes.ok).toBe(true);
      expect(equipRes.equipped).toBe(true);
      expect(equipRes.showcaseCount).toBe(2);

      const unequipRes = await questHandlers.questToggleBadgeEquip(["explorer_silver"], store);
      expect(unequipRes.ok).toBe(true);
      expect(unequipRes.equipped).toBe(false);
      expect(unequipRes.showcaseCount).toBe(1);

      const titleRes = await questHandlers.questToggleBadgeTitle(["explorer_silver", true], store);
      assertJsonSafeFlatValue(titleRes);
      expect(titleRes.ok).toBe(true);
      expect(titleRes.wearing).toBe(true);
      expect(titleRes.titleText).toBe("冒険者");

      const removeTitleRes = await questHandlers.questToggleBadgeTitle(["explorer_silver"], store);
      expect(removeTitleRes.ok).toBe(true);
      expect(removeTitleRes.wearing).toBe(false);

      // 5. Leaderboard scopes & minor safety
      const friendsLb = await questHandlers.questLoadLeaderboard(
        [1, "friends", "week", false],
        store,
      );
      assertJsonSafeFlatValue(friendsLb);
      expect(friendsLb.effectiveScope).toBe("friends");
      expect(friendsLb.minorRestricted).toBe(false);
      expect(friendsLb.entries).toHaveLength(2);
      expect(friendsLb.meRank).toBe(2);
      expect(friendsLb.seasonStanding).toBe("winning");

      const globalLb = await questHandlers.questLoadLeaderboard(
        [1, "global", "all_time", false],
        store,
      );
      expect(globalLb.effectiveScope).toBe("global");
      expect(globalLb.boardKey).toBe("global");

      // Minor safety: requesting global leaderboard as minor falls back to friends-only
      const minorLb = await questHandlers.questLoadLeaderboard(
        [1, "global", "all_time", true],
        store,
      );
      expect(minorLb.minorRestricted).toBe(true);
      expect(minorLb.effectiveScope).toBe("friends");
      expect(minorLb.boardKey).toBe("xp");

      const streakLb = await questHandlers.questLoadLeaderboard(
        [1, "streak", "all_time", false],
        store,
      );
      expect(streakLb.boardKey).toBe("streak");
      expect(streakLb.unitLabel).toBe("日");

      // 6. Detail (badge + mission fallback + not found)
      const badgeDetail = await questHandlers.questLoadDetail([1, "chatter_gold"], store);
      assertJsonSafeFlatValue(badgeDetail);
      expect(badgeDetail.found).toBe(true);
      expect(badgeDetail.itemKind).toBe("badge");
      expect(badgeDetail.title).toBe("おしゃべり名人");
      expect(badgeDetail.equipped).toBe(true);
      expect(badgeDetail.friendOwners).toHaveLength(2);
      expect(badgeDetail.friendOwners[1]?.displayName).toBe("@bob");

      const missionDetail = await questHandlers.questLoadDetail([1, "m_daily_1"], store);
      assertJsonSafeFlatValue(missionDetail);
      expect(missionDetail.found).toBe(true);
      expect(missionDetail.itemKind).toBe("mission");
      expect(missionDetail.canClaim).toBe(true);
      expect(missionDetail.rewardCoins).toBe(20);

      const missingDetail = await questHandlers.questLoadDetail([1, "does_not_exist"], store);
      expect(missingDetail.found).toBe(false);
      expect(missingDetail.error).toBe("");

      // 7. Restore streak
      const restoreRes = await questHandlers.questRestoreStreak(["u_carol"], store);
      assertJsonSafeFlatValue(restoreRes);
      expect(restoreRes.ok).toBe(true);
      expect(restoreRes.days).toBe(9);
      expect(restoreRes.coinsSpent).toBe(100);

      // 8. runForget clears runtime state
      expect(getQuestRuntimeSnapshotForTests().accountId).toBe("u_me");
      expect(getQuestRuntimeSnapshotForTests().cachedMissionIds.length).toBeGreaterThan(0);
      runForget();
      expect(getQuestRuntimeSnapshotForTests()).toEqual({
        accountId: "",
        level: 0,
        xpToday: 0,
        showcaseKeys: [],
        activeTitleBadgeKey: "",
        cachedMissionIds: [],
        lastLeaderboardScope: "",
      });
    } finally {
      server.stop(true);
    }
  });

  it("enforces showcase max limit (5), unauthenticated handling, validation, and Tokuly error codes", async () => {
    const emptyStore = createMemoryStore();
    const unauthDash = await questHandlers.questLoadDashboard([1, false], emptyStore);
    assertJsonSafeFlatValue(unauthDash);
    expect(unauthDash.error.length).toBeGreaterThan(0);

    const unauthMissions = await questHandlers.questLoadMissions([1, "daily"], emptyStore);
    expect(unauthMissions.error.length).toBeGreaterThan(0);

    const unauthBadges = await questHandlers.questLoadBadges([1, "all"], emptyStore);
    expect(unauthBadges.error.length).toBeGreaterThan(0);

    const unauthLb = await questHandlers.questLoadLeaderboard(
      [1, "friends", "week", false],
      emptyStore,
    );
    expect(unauthLb.error.length).toBeGreaterThan(0);

    const emptyClaim = await questHandlers.questClaimMission([""], emptyStore);
    expect(emptyClaim.ok).toBe(false);
    expect(emptyClaim.error.length).toBeGreaterThan(0);

    const emptyReroll = await questHandlers.questRerollMission([""], emptyStore);
    expect(emptyReroll.ok).toBe(false);

    const emptyEquip = await questHandlers.questToggleBadgeEquip([""], emptyStore);
    expect(emptyEquip.ok).toBe(false);

    const emptyTitle = await questHandlers.questToggleBadgeTitle([""], emptyStore);
    expect(emptyTitle.ok).toBe(false);

    const emptyDetail = await questHandlers.questLoadDetail([1, ""], emptyStore);
    expect(emptyDetail.found).toBe(false);
    expect(emptyDetail.error.length).toBeGreaterThan(0);

    const emptyRestore = await questHandlers.questRestoreStreak([""], emptyStore);
    expect(emptyRestore.ok).toBe(false);

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.quest.v1.BadgeService/ListUserBadges") {
          const bytes = toBinary(
            ListUserBadgesResponseSchema,
            create(ListUserBadgesResponseSchema, {
              showcase: [{ key: "b1" }, { key: "b2" }, { key: "b3" }, { key: "b4" }, { key: "b5" }],
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }
        if (url.pathname === "/tokuly.quest.v1.MissionService/ClaimMission") {
          return new Response(
            JSON.stringify({ code: "failed_precondition", message: "MISSION_NOT_COMPLETED" }),
            {
              status: 400,
              headers: {
                "content-type": "application/json",
                "x-tokuly-error": "MISSION_NOT_COMPLETED",
              },
            },
          );
        }
        if (url.pathname === "/tokuly.quest.v1.StreakService/RestoreStreak") {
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
        return new Response(
          JSON.stringify({ code: "failed_precondition", message: "NO_REROLL_LEFT" }),
          {
            status: 400,
            headers: {
              "content-type": "application/json",
              "x-tokuly-error": "NO_REROLL_LEFT",
            },
          },
        );
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      const fullEquip = await questHandlers.questToggleBadgeEquip(["b6", true], store);
      expect(fullEquip.ok).toBe(false);
      expect(fullEquip.showcaseCount).toBe(5);
      expect(fullEquip.error).toContain("最大5個");

      const claimErr = await questHandlers.questClaimMission(["m_1"], store);
      expect(claimErr.ok).toBe(false);
      expect(claimErr.error).toBe("ミッションの達成条件をまだ満たしていません。");

      const restoreErr = await questHandlers.questRestoreStreak(["u_alice"], store);
      expect(restoreErr.ok).toBe(false);
      expect(restoreErr.error).toBe("コインが足りません。");

      const rerollErr = await questHandlers.questRerollMission(["m_1"], store);
      expect(rerollErr.ok).toBe(false);
      expect(rerollErr.error).toBe("本日の入れ替え回数はすでに使い切っています。");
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
      await expect(questHandlers.questLoadDashboard([1, false], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(questHandlers.questLoadMissions([1, "daily"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(questHandlers.questClaimMission(["m_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(questHandlers.questRerollMission(["m_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(questHandlers.questLoadBadges([1, "all"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(questHandlers.questToggleBadgeEquip(["b_1", true], store)).rejects.toMatchObject(
        { code: "bake" },
      );
      await expect(questHandlers.questToggleBadgeTitle(["b_1", true], store)).rejects.toMatchObject(
        { code: "bake" },
      );
      await expect(
        questHandlers.questLoadLeaderboard([1, "friends", "week", false], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(questHandlers.questLoadDetail([1, "b_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(questHandlers.questRestoreStreak(["u_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
