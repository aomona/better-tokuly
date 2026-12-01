import { tintIsLight, tintOf } from "@tokuly/core/plans";
import { INK_ON_BRIGHT } from "#/lib/theme";

/**
 * A countdown's card colours: its own tint (`@tokuly/core/plans`) as a fill
 * class and the ink written on it, or the quiet look of a day that passed.
 * (A text colour does not pass down to the texts inside in React Native.)
 */
export function countdownLook(
  id: string,
  passed: boolean,
  softInk: string,
): { fill: string; ink: string } {
  if (passed) return { fill: "bg-surface-2", ink: softInk };
  const tint = tintOf(id);
  return {
    fill: tint.split(" ")[0] ?? "bg-lime",
    ink: tintIsLight(tint) ? INK_ON_BRIGHT : "#ffffff",
  };
}
