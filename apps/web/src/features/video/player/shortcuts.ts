/** What a key press asks of the player. */
export type PlayerCommand =
  | { type: "toggle" }
  | { type: "seekBy"; seconds: number }
  /** 0…1 of the video's length (the digit keys). */
  | { type: "seekToFraction"; fraction: number }
  | { type: "volumeBy"; delta: number }
  | { type: "mute" }
  | { type: "fullscreen" }
  | { type: "theatre" }
  | { type: "captions" }
  | { type: "rateBy"; delta: number }
  | { type: "pip" };

/**
 * The player's keys (react-hotkeys-hook names) and what each asks of it, the
 * way people know them from other video sites: k plays and pauses, j / l ten
 * seconds, arrows five seconds and volume, f fullscreen, m mute, t theatre,
 * c captions, i picture-in-picture, `<` / `>` speed. Matched as typed.
 */
export const PLAYER_KEYS: Record<string, PlayerCommand> = {
  k: { type: "toggle" },
  j: { type: "seekBy", seconds: -10 },
  l: { type: "seekBy", seconds: 10 },
  left: { type: "seekBy", seconds: -5 },
  right: { type: "seekBy", seconds: 5 },
  up: { type: "volumeBy", delta: 0.05 },
  down: { type: "volumeBy", delta: -0.05 },
  home: { type: "seekToFraction", fraction: 0 },
  end: { type: "seekToFraction", fraction: 1 },
  f: { type: "fullscreen" },
  m: { type: "mute" },
  t: { type: "theatre" },
  c: { type: "captions" },
  i: { type: "pip" },
  "<": { type: "rateBy", delta: -0.25 },
  ">": { type: "rateBy", delta: 0.25 },
};

/**
 * Keys matched by where they are on the keyboard: space plays and pauses, and
 * the digit row and the keypad jump to tenths of the video, also on layouts
 * where the digits need Shift.
 */
export const PLAYER_POSITION_KEYS: Record<string, PlayerCommand> = {
  space: { type: "toggle" },
  ...Object.fromEntries(
    Array.from({ length: 10 }, (_, digit) => [
      String(digit),
      { type: "seekToFraction", fraction: digit / 10 },
    ]),
  ),
};

/** Widgets that use the arrow keys, space or letters themselves. */
const BUSY_WIDGET =
  "[role='dialog'], [role='menu'], [role='listbox'], [role='tablist'], [role='slider']:not([data-player-scrubber]), [role='radiogroup']";
const ACTIVATABLE =
  "button, a[href], summary, [role='button'], [role='tab'], [role='switch'], [role='option'], [role='menuitem']";

/**
 * Whether a key press is not the player's (form fields and editable text are
 * left alone by `useHotkeys` itself): a combination with Ctrl, Cmd or Alt
 * (the browser's), one inside a widget with keys of its own, or the space or
 * Enter that presses a focused button.
 */
export function playerIgnoresKey(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return true;
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return false;
  if (target.closest(BUSY_WIDGET)) return true;
  return (event.key === " " || event.key === "Enter") && target.closest(ACTIVATABLE) !== null;
}

/** Playback speeds offered in the menu. */
export const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

/** The next speed up or down from `rate`, staying inside what the menu offers. */
export function stepRate(rate: number, delta: number): number {
  const next = Math.round((rate + delta) * 100) / 100;
  return Math.min(RATES[RATES.length - 1] ?? 2, Math.max(RATES[0] ?? 0.25, next));
}
