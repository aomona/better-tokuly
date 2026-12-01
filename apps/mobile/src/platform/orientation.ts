import * as ScreenOrientation from "expo-screen-orientation";
import { useEffect } from "react";
import { useWindowDimensions } from "react-native";

/**
 * The short side, in dp, from which a window is no longer a phone's: Android's
 * medium width class (an unfolded foldable, a tablet, an iPad).
 */
export const LARGE_WINDOW = 600;

/** Whether a window is a phone's (a folded foldable and a Flip's cover screen too): kept upright. */
export const keepsUpright = (window: { width: number; height: number }) =>
  Math.min(window.width, window.height) < LARGE_WINDOW;

/**
 * Keeps the app upright on a phone and lets it turn on a large window,
 * following the window rather than the device: unfolding a foldable unlocks
 * it, folding it locks it again. The app declares no orientation of its own
 * (`app.config.ts`), so a large screen is never letterboxed.
 */
export function useOrientationByWindow(): void {
  const upright = keepsUpright(useWindowDimensions());
  useEffect(() => {
    const change = upright
      ? ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP)
      : ScreenOrientation.unlockAsync();
    // Refused on an iPad in split view: it is not the app's to turn.
    change.catch(() => {});
  }, [upright]);
}
