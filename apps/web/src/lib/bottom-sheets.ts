import { type RefCallback, type RefObject, useCallback, useSyncExternalStore } from "react";

/**
 * The sheets standing on the bottom of the screen right now (a `Dialog` on a
 * phone, the pickers, the map's sheets), so that toasts rise above them rather
 * than lying on their buttons. A sheet takes part with `ref={useStandsOnBottom()}`.
 */

const sheets = new Map<HTMLElement, number>();
const listeners = new Set<() => void>();
let clearance = 0;

function update(): void {
  const next = Math.max(0, ...sheets.values());
  if (next === clearance) return;
  clearance = next;
  for (const listener of listeners) listener();
}

/** How far up from the bottom edge the sheet reaches where it rests. */
function measure(sheet: HTMLElement): void {
  if (!sheets.has(sheet)) return;
  // Sliding in or out, it is not where it will rest: measure once it is there.
  // (An animation that has finished but holds its last frame is listed too: not moving.)
  const moving = sheet.getAnimations().filter((animation) => animation.playState === "running");
  if (moving.length > 0) {
    void Promise.allSettled(moving.map((animation) => animation.finished)).then(() =>
      measure(sheet),
    );
    return;
  }
  sheets.set(sheet, Math.round(window.innerHeight - sheet.getBoundingClientRect().top));
  update();
}

function standsOnBottom(sheet: HTMLElement): () => void {
  sheets.set(sheet, 0);
  const observer = new ResizeObserver(() => measure(sheet));
  observer.observe(sheet);
  const onResize = () => measure(sheet);
  window.addEventListener("resize", onResize);
  // A sheet first measured in its starting style (below the screen, its slide-in not begun, so
  // nothing is running yet) is measured again where the slide-in ends: moving does not resize it.
  const onArrived = (event: Event) => event.target === sheet && measure(sheet);
  sheet.addEventListener("transitionend", onArrived);
  sheet.addEventListener("animationend", onArrived);
  return () => {
    observer.disconnect();
    window.removeEventListener("resize", onResize);
    sheet.removeEventListener("transitionend", onArrived);
    sheet.removeEventListener("animationend", onArrived);
    sheets.delete(sheet);
    update();
  };
}

/**
 * The ref of a sheet on the bottom of the screen: it counts for as long as it
 * is mounted. `ref`, when given, is kept pointing at it too.
 */
export function useStandsOnBottom<T extends HTMLElement>(
  ref?: RefObject<T | null>,
): RefCallback<T> {
  return useCallback(
    (sheet: T) => {
      if (ref) ref.current = sheet;
      const release = standsOnBottom(sheet);
      return () => {
        if (ref) ref.current = null;
        release();
      };
    },
    [ref],
  );
}

/** How far up from the bottom edge the open sheets reach, in pixels (0 with none open). */
export function useBottomSheetHeight(): number {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => clearance,
    () => 0,
  );
}
