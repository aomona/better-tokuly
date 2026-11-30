import { ask, toMillis } from "@tokuly/api";
import { durationClock } from "../format/clock";
import type { ClientSource } from "../query";
import { askKeys } from "./keys";

type Compliments = ClientSource<typeof ask.ComplimentService>;

/**
 * Compliment polls, the same on every app: a round of questions about
 * friends, each answered by picking one of four (or shuffled, or skipped),
 * then a cool-down until the next round. The server keeps the round; the
 * apps show it and count the cool-down down.
 */
export const complimentQueries = {
  /** The round as it stands: never kept, so a visit always starts from the server's. */
  round: (client: Compliments) => ({
    queryKey: askKeys.round,
    queryFn: async () => (await client().getRound({})).round!,
    staleTime: 0,
    gcTime: 0,
  }),
};

/** How long a pick is celebrated before the next poll comes in (at the app's normal liveliness). */
export const PICK_HOLD_MS = 650;

/** After the server answered "still cooling down" to a start, the clock stays up at least this long. */
export const STILL_COOLING_MS = 3000;

/** Whether `next` is the end of the round `previous` was in: the reward is celebrated then. */
export function roundFinished(previous: ask.Round | undefined, next: ask.Round): boolean {
  return next.state === ask.RoundState.COOLDOWN && previous?.state === ask.RoundState.ACTIVE;
}

/**
 * When the next round opens on the server's clock: when the server says,
 * or later if a start was just answered "not yet" (`coolingUntil`).
 */
export function roundOpensAt(round: ask.Round, coolingUntil = 0): number {
  return Math.max(toMillis(round.nextRoundAt), coolingUntil);
}

/** After a start found the round still cooling down: until when the clock stays up. */
export function stillCooling(round: ask.Round, serverNowMs: number): number {
  return Math.max(toMillis(round.nextRoundAt), serverNowMs + STILL_COOLING_MS);
}

/** A countdown as a clock: "59:07", or "1:02:03" from an hour up. Never negative. */
export function countdownClock(ms: number): string {
  return durationClock(Math.ceil(ms / 1000), { padMinutes: true });
}
