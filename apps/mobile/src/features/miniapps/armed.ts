import { useEffect, useState } from "react";
import { AppState } from "react-native";

/** How long a sheet must have been in front before a button that hands something over works. */
export const ARM_DELAY_MS = 600;

/**
 * Whether a button that hands something over (allow, give, send) may be
 * pressed yet. The mini app chooses when its sheets appear, so it could time
 * one under a tap meant for itself: the button works only once the sheet has
 * been in front for `delayMs`, counted from when the button appears and again
 * whenever the app comes back to the foreground.
 */
export function useArmed(delayMs = ARM_DELAY_MS): boolean {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const rearm = (state: string | null | undefined) => {
      clearTimeout(timer);
      setArmed(false);
      // Not "background" or "inactive" (iOS starts "unknown").
      if (state !== "background" && state !== "inactive")
        timer = setTimeout(() => setArmed(true), delayMs);
    };
    rearm(AppState.currentState);
    const subscription = AppState.addEventListener("change", rearm);
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [delayMs]);
  return armed;
}
