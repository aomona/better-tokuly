import { quest } from "@tokuly/api";
import type { ClientSource } from "../query";
import { questKeys as keys } from "./keys";

type Leaderboards = ClientSource<typeof quest.LeaderboardService>;

/**
 * Rankings and seasons, the same on every app: boards of XP (by week,
 * season or all time) and of the longest streak, among the player and their
 * friends only; and the season, a calendar month of XP whose best few win
 * its badge.
 */
export const rankingQueries = {
  /** The boards there are, with the periods each has. */
  boards: (client: Leaderboards) => ({
    queryKey: keys.boards,
    queryFn: async () => (await client().listLeaderboards({})).boards,
    staleTime: 10 * 60_000,
  }),
  /** One board for one period: the top 100 and where the player stands. */
  board: (client: Leaderboards, board: string, period: quest.LeaderboardPeriod) => ({
    queryKey: keys.leaderboard(board, period),
    queryFn: () => client().getLeaderboard({ board, period, limit: 100 }),
  }),
  /** The season that is running, and the player in it. */
  season: (client: Leaderboards) => ({
    queryKey: keys.season,
    queryFn: async () => (await client().getSeason({})).season,
  }),
  /** How earlier seasons ended for the player, newest first, in pages. */
  seasonResults: (client: Leaderboards) => ({
    queryKey: keys.seasonResults,
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listSeasonResults({ page: { cursor: pageParam, limit: 12 } }),
    initialPageParam: "",
    getNextPageParam: (last: quest.ListSeasonResultsResponse) =>
      last.page?.hasMore ? last.page.nextCursor : undefined,
  }),
};

/** A board period by the key of its label (`ranking.periods.*`) and back. */
export const PERIOD_KEY = {
  [quest.LeaderboardPeriod.UNSPECIFIED]: "allTime",
  [quest.LeaderboardPeriod.WEEK]: "week",
  [quest.LeaderboardPeriod.SEASON]: "season",
  [quest.LeaderboardPeriod.ALL_TIME]: "allTime",
} as const;
export type PeriodKey = (typeof PERIOD_KEY)[quest.LeaderboardPeriod];

/** The board and period asked for, or the first board and its first period. */
export function chosenBoard(
  boards: quest.Leaderboard[] | undefined,
  boardKey: string | undefined,
  periodKey: PeriodKey | undefined,
): { board: quest.Leaderboard; period: quest.LeaderboardPeriod } | undefined {
  const board = boards?.find((item) => item.key === boardKey) ?? boards?.[0];
  const period = board?.periods.find((item) => PERIOD_KEY[item] === periodKey) ?? board?.periods[0];
  return board && period !== undefined ? { board, period } : undefined;
}

/**
 * The rows of a board: its entries, then the player below a gap when they
 * are not among them; `lonely` when nobody but the player is on it (no
 * ranking yet).
 */
export function boardRows(data: quest.GetLeaderboardResponse | undefined): {
  rows: quest.LeaderboardEntry[];
  gap: boolean;
  lonely: boolean;
} {
  const entries = data?.entries ?? [];
  const mine = data?.me;
  const listed = entries.some((entry) => entry.me);
  const extra = mine?.user && !listed ? [mine] : [];
  return {
    rows: [...entries, ...extra],
    gap: extra.length > 0 && entries.length > 0,
    lonely: data !== undefined && entries.filter((entry) => !entry.me).length === 0,
  };
}

/** Where the player stands in the season: whether there is a badge to win, and whether they would win it now. */
export function seasonStanding(season: quest.Season): "noContest" | "winning" | "chasing" {
  if (season.badgeRank <= 0) return "noContest";
  return season.rank > 0 && season.rank <= season.badgeRank ? "winning" : "chasing";
}

/** The medal of the top three, else the rank; "–" when unranked. */
export function rankMark(rank: number): string {
  if (rank <= 0) return "–";
  return ["🥇", "🥈", "🥉"][rank - 1] ?? String(rank);
}
