import type { QueryClient } from "@tanstack/query-core";
import type { quest } from "@tokuly/api";
import { pushTo, reread } from "../query";
import { questKeys as keys } from "./keys";

/**
 * The quest caches kept in step with what the caller does and what realtime
 * announces (`docs/domains/realtime.md#client-contract`, rule 2): every change goes
 * through `pushTo`, so a read in flight does not undo it, and what only has
 * to be read again is `reread`. A level is versioned by `totalXp`, which
 * only grows: an older level never replaces a newer one.
 */

type MissionList = quest.ListMissionsResponse;
type Progress = quest.Progress | undefined;

const totalXp = (progress: quest.Progress) => progress.level?.totalXp ?? -1n;

/** The progress with `level` in it (and today's XP with it), unless it already holds a later one. */
function withLevel(
  known: quest.Progress,
  level: quest.LevelProgress,
  xpToday?: number,
): quest.Progress {
  if (totalXp(known) > level.totalXp) return known;
  return { ...known, level, xpToday: xpToday ?? known.xpToday };
}

/** Puts a mission the server returned in its slot of today's or this week's list. */
const inSlot = (known: quest.ListMissionsResponse, mission: quest.Mission) => ({
  ...known,
  daily: known.daily.map((item) => (item.id === mission.id ? mission : item)),
  weekly: known.weekly?.id === mission.id ? mission : known.weekly,
});

/**
 * Shows a claim the server answered: the mission claimed (and gone from the
 * older unclaimed ones), the day's bonus and the level after it. The list is
 * read again; the coins are the wallet's to show.
 */
export function showClaim(
  queryClient: QueryClient,
  response: quest.ClaimMissionResponse,
  asked: quest.Mission,
): void {
  const mission = response.mission ?? asked;
  pushTo<MissionList>(queryClient, keys.missions, (known) => ({
    ...inSlot(known, mission),
    unclaimed: known.unclaimed.filter((item) => item.id !== mission.id),
    dailyBonus: response.dailyBonus ?? known.dailyBonus,
  }));
  const progress = response.progress;
  if (progress) {
    pushTo<Progress>(queryClient, keys.progress, (known) =>
      totalXp(known) > totalXp(progress) ? known : progress,
    );
    // Nothing loaded yet: the answer is the first progress there is.
    if (!queryClient.getQueryData(keys.progress)) queryClient.setQueryData(keys.progress, progress);
  }
  void reread(queryClient, [keys.missions]);
}

/** Shows the mission that took a rerolled one's slot, and the rerolls left. */
export function showReroll(queryClient: QueryClient, response: quest.RerollMissionResponse): void {
  const mission = response.mission;
  if (!mission) return;
  pushTo<MissionList>(queryClient, keys.missions, (known) => ({
    ...inSlot(known, mission),
    rerollsLeft: response.rerollsLeft,
  }));
}

/** What changes for every view of badges when the caller's showcase or title changes. */
export function badgesChanged(queryClient: QueryClient): void {
  void reread(queryClient, [keys.badges, keys.progress, keys.profiles]);
}

/**
 * Applies one realtime quest event to the query cache: what is on screen
 * moves at once, and what the event only hints at is read again.
 */
export function applyQuestEvent(queryClient: QueryClient, event: quest.QuestEvent): void {
  const setLevel = (level: quest.LevelProgress | undefined, xpToday?: number) => {
    if (level)
      pushTo<Progress>(queryClient, keys.progress, (known) => withLevel(known, level, xpToday));
  };
  switch (event.event.case) {
    case "xpGained": {
      const gained = event.event.value;
      setLevel(gained.level, gained.xpToday);
      // Per-source numbers, mission progress and rankings follow the XP.
      void reread(queryClient, [
        keys.progress,
        keys.missions,
        keys.history,
        keys.leaderboards,
        keys.season,
      ]);
      return;
    }
    case "levelUp":
      setLevel(event.event.value.progress);
      void reread(queryClient, [keys.profiles]);
      return;
    case "badgeUnlocked":
      badgesChanged(queryClient);
      return;
    case "missionCompleted": {
      const mission = event.event.value;
      pushTo<MissionList>(queryClient, keys.missions, (known) => inSlot(known, mission));
      void reread(queryClient, [keys.missions]);
      return;
    }
    case "streakChanged":
      void reread(queryClient, [keys.streaks, keys.profiles, keys.leaderboards]);
      return;
    default:
      return;
  }
}
