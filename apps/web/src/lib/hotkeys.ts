import type { Options } from "react-hotkeys-hook";
import { isInputMethodKey } from "#/lib/input-method";

// The app's shortcuts come from here, so react-hotkeys-hook and these options are one chunk.
export { type Options as HotkeyOptions, useHotkeys } from "react-hotkeys-hook";

/**
 * A dialog, an alert or a menu is open: its keys are its own. One on its way
 * out (`data-ending-style`) is already closed.
 */
export function overlayOpen(): boolean {
  return (
    document.querySelector(
      ":is([role='dialog'], [role='alertdialog'], [role='menu']):not([data-ending-style])",
    ) !== null
  );
}

/** Ctrl, Cmd or Alt is held: the key belongs to the browser or the system. */
export const withModifier = (event: KeyboardEvent): boolean =>
  event.ctrlKey || event.metaKey || event.altKey;

/**
 * The options of a screen's one-key shortcuts (`useHotkeys`). The key is
 * matched as typed (`?`, `[` and `{` on any layout, with or without Shift).
 * Like every `useHotkeys` call by default, nothing fires while something is
 * being typed into (form fields, editable text). Nothing fires either with
 * Ctrl, Cmd or Alt held, while an input method is composing, after another
 * handler took the key, or while a dialog or menu is open.
 */
export const SCREEN_KEYS = {
  useKey: true,
  ignoreModifiers: true,
  preventDefault: true,
  ignoreEventWhen: (event) =>
    event.defaultPrevented || isInputMethodKey(event) || withModifier(event) || overlayOpen(),
} satisfies Options;
