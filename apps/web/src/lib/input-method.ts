/**
 * Whether a key press belongs to the input method (a Japanese keyboard turning
 * kana into kanji), not to the page: the Enter that confirms a conversion must
 * not send, search or pick. `isComposing` covers the keys while it composes;
 * Safari sends the confirming Enter after `compositionend`, with `isComposing`
 * false and `keyCode` 229 ("being processed by the input method"), which every
 * browser sets on such keys.
 *
 *   if (isInputMethodKey(event)) return;
 */
export function isInputMethodKey(
  event: KeyboardEvent | { nativeEvent: KeyboardEvent; keyCode: number },
): boolean {
  const native = "nativeEvent" in event ? event.nativeEvent : event;
  return native.isComposing || native.keyCode === 229;
}
