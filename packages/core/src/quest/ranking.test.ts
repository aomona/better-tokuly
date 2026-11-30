import { create, quest } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { boardRows, chosenBoard, rankMark, seasonStanding } from "./ranking";

const { WEEK, SEASON } = quest.LeaderboardPeriod;
const boards = [
  create(quest.LeaderboardSchema, { key: "xp", periods: [WEEK, SEASON] }),
  create(quest.LeaderboardSchema, { key: "streak", periods: [] }),
];

describe("rankings", () => {
  it("choose the board and period asked for, else the first", () => {
    expect(chosenBoard(boards, "xp", "season")).toEqual({ board: boards[0], period: SEASON });
    expect(chosenBoard(boards, undefined, undefined)).toEqual({ board: boards[0], period: WEEK });
    expect(chosenBoard(boards, "streak", undefined)).toBeUndefined();
    expect(chosenBoard(undefined, "xp", "week")).toBeUndefined();
  });

  it("list the player below the top when they are not in it, and know when they are alone", () => {
    const friend = { rank: 1, user: { id: "u1" } };
    const me = { rank: 120, me: true, user: { id: "me" } };
    const shown = boardRows(create(quest.GetLeaderboardResponseSchema, { entries: [friend], me }));
    expect(shown.rows.map((row) => row.user?.id)).toEqual(["u1", "me"]);
    expect([shown.gap, shown.lonely]).toEqual([true, false]);
    const alone = boardRows(
      create(quest.GetLeaderboardResponseSchema, { entries: [{ ...me, rank: 1 }], me }),
    );
    expect([alone.rows.length, alone.gap, alone.lonely]).toEqual([1, false, true]);
  });

  it("say where the player stands in the season", () => {
    expect(seasonStanding(create(quest.SeasonSchema, { badgeRank: 0 }))).toBe("noContest");
    expect(seasonStanding(create(quest.SeasonSchema, { badgeRank: 3, rank: 2 }))).toBe("winning");
    expect(seasonStanding(create(quest.SeasonSchema, { badgeRank: 3, rank: 5 }))).toBe("chasing");
    expect([rankMark(1), rankMark(3), rankMark(4), rankMark(0)]).toEqual(["🥇", "🥉", "4", "–"]);
  });
});
