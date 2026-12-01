import { timestampMs } from "@bufbuild/protobuf/wkt";
import { describe, expect, it } from "vitest";
import { emptyThreadPoll, pollInput, pollReady } from "./poll-draft";

describe("a thread's poll", () => {
  it("needs two different options", () => {
    expect(pollReady(emptyThreadPoll())).toBe(false);
    expect(pollReady({ ...emptyThreadPoll(), options: ["カレー", " カレー "] })).toBe(false);
    expect(pollReady({ ...emptyThreadPoll(), options: ["カレー", "ラーメン", ""] })).toBe(true);
  });

  it("sends the filled options and a deadline counted from now", () => {
    const input = pollInput({ options: [" カレー", "", "ラーメン"], multiple: true, hours: 24 }, 0);
    expect(input.options).toEqual(["カレー", "ラーメン"]);
    expect(input.multipleChoice).toBe(true);
    expect(timestampMs(input.closesAt!)).toBe(24 * 3_600_000);
    expect(pollInput(emptyThreadPoll()).closesAt).toBeUndefined();
  });
});
