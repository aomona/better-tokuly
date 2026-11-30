import { type common, plans } from "@tokuly/api";
import { listOf, readStorage } from "@tokuly/core/stored";
import * as v from "valibot";

/**
 * What only the browser keeps of ひま: the audience chosen last time. When a
 * status runs, ends and how it reads are `@tokuly/core/plans`' (`free.ts`).
 */

/** Per account: several people may use one browser, and their audiences are their own. */
const AUDIENCE_PREFIX = "tokuly.plans.freeAudience.";
const audienceKey = (userId: string) => `${AUDIENCE_PREFIX}${userId}`;

/** What is remembered: only the audiences that are not the default. */
const RememberedAudience = v.object({
  audience: v.picklist([plans.FreeAudience.BEST_FRIENDS, plans.FreeAudience.CHOSEN]),
  chosenIds: v.fallback(listOf(v.string()), []),
});

/** The audience this account chose last time, so setting a status again stays two taps. */
export function rememberedAudience(userId: string): {
  audience: plans.FreeAudience;
  chosenIds: string[];
} {
  const stored = readStorage(() => window.localStorage, audienceKey(userId), RememberedAudience);
  if (stored) return stored;
  return { audience: plans.FreeAudience.FRIENDS, chosenIds: [] };
}

export function rememberAudience(
  userId: string,
  audience: plans.FreeAudience,
  chosen: common.UserSummary[],
): void {
  try {
    window.localStorage.setItem(
      audienceKey(userId),
      JSON.stringify({ audience, chosenIds: chosen.map((user) => user.id) }),
    );
  } catch {
    // Not remembered, then.
  }
}
