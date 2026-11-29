import { describe, expect, it } from "vitest";
import { isInputMethodKey } from "./input-method";

/** An Enter as the browser reports it. */
const enter = (isComposing: boolean, keyCode: number) =>
  ({ key: "Enter", isComposing, keyCode }) as KeyboardEvent;

describe("a key that belongs to the input method", () => {
  it("is one pressed while it composes, or Safari's Enter that confirms after it has ended", () => {
    expect(isInputMethodKey(enter(true, 229))).toBe(true);
    expect(isInputMethodKey(enter(false, 229))).toBe(true);
    expect(isInputMethodKey(enter(false, 13))).toBe(false);
  });

  it("is read the same from React's event", () => {
    expect(isInputMethodKey({ nativeEvent: enter(false, 229), keyCode: 229 })).toBe(true);
    expect(isInputMethodKey({ nativeEvent: enter(false, 13), keyCode: 13 })).toBe(false);
  });
});
