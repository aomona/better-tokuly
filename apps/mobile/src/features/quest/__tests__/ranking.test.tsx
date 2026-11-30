import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, quest } from "@tokuly/api";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { api } from "#/lib/api";
// The app sets its strings up at start; this screen alone loads nothing that does.
import "#/lib/i18n";
import { testQueryClient } from "#/testing/query";
import { RankingScreen } from "../ranking-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const { WEEK, SEASON } = quest.LeaderboardPeriod;
const boards = [
  create(quest.LeaderboardSchema, {
    key: "xp",
    emoji: "⚡",
    name: { ja: "XP", en: "XP" },
    unit: { ja: "XP", en: "XP" },
    periods: [WEEK, SEASON],
  }),
  create(quest.LeaderboardSchema, {
    key: "streak",
    emoji: "🔥",
    name: { ja: "ストリーク", en: "Streaks" },
    unit: { ja: "日", en: "days" },
    periods: [quest.LeaderboardPeriod.ALL_TIME],
  }),
];

/** One account's leaderboards; every board read is listed. */
function rankingOf() {
  const asked: { board: string; period: number }[] = [];
  const client = {
    service: () => ({
      listLeaderboards: async () => ({ boards }),
      getLeaderboard: async ({ board, period }: { board: string; period: number }) => {
        asked.push({ board, period });
        return {
          entries: [
            {
              rank: 1,
              value: 320n,
              level: 4,
              user: { id: "u1", handle: "aoi", displayName: "あおい" },
            },
            {
              rank: 2,
              value: 120n,
              level: 2,
              me: true,
              user: { id: "me", handle: "me", displayName: "わたし" },
            },
          ],
        };
      },
      getSeason: async () => ({
        season: {
          name: { ja: "12月シーズン", en: "December" },
          startsOn: "2026-12-01",
          endsOn: "2026-12-31",
          xp: 120n,
          rank: 2,
          groupSize: 2,
          badgeRank: 3,
        },
      }),
      listSeasonResults: async () => ({ seasons: [] }),
    }),
  };
  jest.mocked(api).mockReturnValue(client as never);
  return asked;
}

function show(children: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

afterEach(() => jest.clearAllMocks());

describe("the ranking", () => {
  it("shows the season, and the week's board with the player marked", async () => {
    const asked = rankingOf();
    await show(<RankingScreen />);
    expect(await screen.findByText("12月シーズン")).toBeTruthy();
    expect(screen.getByText("2位 / 2人")).toBeTruthy();
    expect(screen.getByText("いまバッジ圏内!このままキープしよう!")).toBeTruthy();
    expect(await screen.findByText("あおい")).toBeTruthy();
    expect(screen.getByText("🥇")).toBeTruthy();
    expect(screen.getByText("じぶん")).toBeTruthy();
    expect(asked).toEqual([{ board: "xp", period: WEEK }]);
  });

  it("switches the period and the board", async () => {
    const asked = rankingOf();
    await show(<RankingScreen />);
    await fireEvent.press(await screen.findByTestId("ranking-period-season"));
    await waitFor(() => expect(asked.at(-1)).toEqual({ board: "xp", period: SEASON }));
    await fireEvent.press(screen.getByTestId("ranking-board-streak"));
    await waitFor(() =>
      expect(asked.at(-1)).toEqual({ board: "streak", period: quest.LeaderboardPeriod.ALL_TIME }),
    );
  });
});
