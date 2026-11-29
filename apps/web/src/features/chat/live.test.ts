import { afterEach, describe, expect, it } from "vitest";
import { useLive } from "./live";

afterEach(() => useLive.getState().reset());

describe("the conversations being read", () => {
  it("holds each one for as long as a screen reads it", () => {
    const { startReading, stopReading } = useLive.getState();
    // Two deck columns on the same conversation, and a third on another.
    startReading("c1");
    startReading("c1");
    startReading("c2");
    expect(useLive.getState().readingIds).toEqual(["c1", "c1", "c2"]);

    stopReading("c1");
    expect(useLive.getState().readingIds).toEqual(["c1", "c2"]);
    stopReading("c1");
    stopReading("c3");
    expect(useLive.getState().readingIds).toEqual(["c2"]);
  });
});
