import type { QueryClient } from "@tanstack/query-core";
import type { quest } from "@tokuly/api";
import { forgetQueries, pushToAll, withoutUser } from "../query";
import { questKeys } from "./keys";

/**
 * A friendship ended: they leave the friends' leaderboards at once, their
 * quest profile, badges and the streak with them go, and the streaks, the
 * leaderboards, season and badge owners are read again.
 */
export function forgetUserQuest(queryClient: QueryClient, userId: string): Promise<void> {
  pushToAll<quest.GetLeaderboardResponse>(queryClient, questKeys.leaderboards, (board) => {
    const entries = withoutUser(board.entries, userId);
    return entries === board.entries ? board : { ...board, entries };
  });
  return forgetQueries(queryClient, [
    questKeys.profile(userId),
    questKeys.userBadges(userId),
    // The streak with them, and every list of streaks.
    questKeys.streaks,
    questKeys.leaderboards,
    questKeys.season,
    questKeys.badges,
  ]);
}
