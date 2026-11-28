import type { QueryClient } from "@tanstack/query-core";
import { geo } from "@tokuly/api";
import { forgetQueries, pushTo, withoutUser } from "../query";
import { footprintKeys } from "./keys";

/**
 * A friendship ended: they leave the friends' leaderboards at once, their
 * footprints go, and the leaderboards are read again.
 */
export function forgetUserFootprints(queryClient: QueryClient, userId: string): Promise<void> {
  const friendsBoards = queryClient.getQueryCache().findAll({
    queryKey: ["geo", "footprints", "leaderboard"],
    predicate: (query) => query.queryKey[4] === geo.LeaderboardScope.FRIENDS,
  });
  for (const { queryKey } of friendsBoards)
    pushTo<geo.GetLeaderboardResponse>(queryClient, queryKey, (board) => {
      const entries = withoutUser(board.entries, userId);
      return entries === board.entries ? board : { ...board, entries };
    });
  return forgetQueries(queryClient, [
    footprintKeys.stats(userId),
    ["geo", "footprints", "cells", userId],
    ["geo", "footprints", "leaderboard"],
  ]);
}
