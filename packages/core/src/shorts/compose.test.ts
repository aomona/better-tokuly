import { common } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  circleOf,
  DEFAULT_SETTINGS,
  type SoundChoice,
  soundInput,
  VISIBILITIES,
  validateCreateSearch,
  visibilityKey,
} from "./compose";

describe("soundInput", () => {
  it("leaves an unnamed own sound to the server", () => {
    expect(soundInput({ kind: "own", title: "  " })).toBeUndefined();
  });

  it("names an own sound, trimmed", () => {
    expect(soundInput({ kind: "own", title: " 夏の音 " })).toEqual({
      sound: { case: "originalTitle", value: "夏の音" },
    });
  });

  it("points at an existing sound by its id", () => {
    const choice = { kind: "existing", sound: { id: "s1" } } as SoundChoice;
    expect(soundInput(choice)).toEqual({ sound: { case: "soundId", value: "s1" } });
  });

  it("sends an external track only with a title", () => {
    expect(soundInput({ kind: "external", title: "", artist: "a" })).toBeUndefined();
    expect(soundInput({ kind: "external", title: " t ", artist: " a " })).toEqual({
      sound: { case: "external", value: { title: "t", artist: "a" } },
    });
  });
});

describe("audiences", () => {
  it("names every audience, and an unknown one as the narrowest", () => {
    for (const [value, key] of VISIBILITIES) expect(visibilityKey(value)).toBe(key);
    expect(visibilityKey(999 as common.Visibility)).toBe("private");
  });

  it("sends a circle only for the circle audience", () => {
    const settings = { ...DEFAULT_SETTINGS, circleId: "c1" };
    expect(circleOf(settings)).toBe("");
    expect(circleOf({ ...settings, visibility: common.Visibility.CIRCLE })).toBe("c1");
  });
});

describe("validateCreateSearch", () => {
  it("keeps what a link asks for, and a remix defaults to a remix, not a duet", () => {
    expect(validateCreateSearch({ remix: "s", kind: "duet", tag: "ねこ", junk: 1 })).toEqual({
      remix: "s",
      kind: "duet",
      tag: "ねこ",
    });
    expect(validateCreateSearch({ remix: "s" })).toEqual({ remix: "s", kind: "remix" });
    expect(validateCreateSearch({ sound: "", clip: 3 })).toEqual({});
  });
});
