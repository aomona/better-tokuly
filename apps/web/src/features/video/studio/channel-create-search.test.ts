import { describe, expect, it } from "vitest";
import { afterChannelCreation, validateNewChannelSearch } from "./channel-create-search";

describe("the next screen after channel creation", () => {
  it("returns to video upload or live setup", () => {
    expect(afterChannelCreation(validateNewChannelSearch({ resume: "video" }))).toEqual({
      to: "/studio/upload",
    });
    expect(afterChannelCreation(validateNewChannelSearch({ resume: "live" }))).toEqual({
      to: "/studio/live/new",
    });
  });

  it("passes the original inputs back to the short composer", () => {
    expect(
      afterChannelCreation(
        validateNewChannelSearch({ resume: "shorts", sound: "s1", tag: "散歩", clip: "c1" }),
      ),
    ).toEqual({
      to: "/shorts/new",
      search: { sound: "s1", tag: "散歩", clip: "c1" },
    });
  });

  it("uses the studio for an absent or unknown intent", () => {
    expect(afterChannelCreation(validateNewChannelSearch({ resume: "/settings" }))).toEqual({
      to: "/studio",
    });
    expect(afterChannelCreation({})).toEqual({ to: "/studio" });
  });
});
