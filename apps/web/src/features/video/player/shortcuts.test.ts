// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { PLAYER_KEYS, PLAYER_POSITION_KEYS, playerIgnoresKey, stepRate } from "./shortcuts";

/** A key press as the player's hotkeys see it. */
const press = (key: string, init: Partial<KeyboardEvent> & { target?: Element } = {}) =>
  ({ key, defaultPrevented: false, ...init }) as KeyboardEvent;

describe("player shortcuts", () => {
  it("maps the keys people know from other video sites", () => {
    expect(PLAYER_POSITION_KEYS.space).toEqual({ type: "toggle" });
    expect(PLAYER_KEYS.k).toEqual({ type: "toggle" });
    expect(PLAYER_KEYS.j).toEqual({ type: "seekBy", seconds: -10 });
    expect(PLAYER_KEYS.l).toEqual({ type: "seekBy", seconds: 10 });
    expect(PLAYER_KEYS.left).toEqual({ type: "seekBy", seconds: -5 });
    expect(PLAYER_KEYS.right).toEqual({ type: "seekBy", seconds: 5 });
    expect(PLAYER_KEYS.up).toEqual({ type: "volumeBy", delta: 0.05 });
    expect(PLAYER_KEYS.f).toEqual({ type: "fullscreen" });
    expect(PLAYER_KEYS.m).toEqual({ type: "mute" });
    expect(PLAYER_KEYS.t).toEqual({ type: "theatre" });
    expect(PLAYER_KEYS.c).toEqual({ type: "captions" });
    expect(PLAYER_KEYS[">"]).toEqual({ type: "rateBy", delta: 0.25 });
  });

  it("jumps to tenths of the video with the digits", () => {
    expect(PLAYER_POSITION_KEYS["0"]).toEqual({ type: "seekToFraction", fraction: 0 });
    expect(PLAYER_POSITION_KEYS["7"]).toEqual({ type: "seekToFraction", fraction: 0.7 });
    expect(PLAYER_KEYS.home).toEqual({ type: "seekToFraction", fraction: 0 });
  });

  it("leaves browser shortcuts and the keys of other widgets alone", () => {
    expect(playerIgnoresKey(press("f", { ctrlKey: true }))).toBe(true);
    expect(playerIgnoresKey(press("l", { metaKey: true }))).toBe(true);
    expect(playerIgnoresKey(press("ArrowLeft", { altKey: true }))).toBe(true);
    expect(playerIgnoresKey(press("f"))).toBe(false);
    expect(playerIgnoresKey(press("f", { defaultPrevented: true }))).toBe(true);
    const menu = document.createElement("div");
    menu.setAttribute("role", "menu");
    const item = menu.appendChild(document.createElement("span"));
    expect(playerIgnoresKey(press("ArrowDown", { target: item }))).toBe(true);
    // Space and Enter on a focused button press it.
    const button = document.createElement("button");
    expect(playerIgnoresKey(press(" ", { target: button }))).toBe(true);
    expect(playerIgnoresKey(press("k", { target: button }))).toBe(false);
  });

  it("steps the speed inside what the menu offers", () => {
    expect(stepRate(1, 0.25)).toBe(1.25);
    expect(stepRate(1, -0.25)).toBe(0.75);
    expect(stepRate(2, 0.25)).toBe(2);
    expect(stepRate(0.25, -0.25)).toBe(0.25);
  });
});
