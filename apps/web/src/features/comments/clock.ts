import { durationClock } from "@tokuly/core/format";
/** A moment of a video as a clock: `0:07`, `12:34`, `1:02:03`. */
export function formatClock(seconds: number): string {
  return durationClock(Math.floor(seconds));
}
