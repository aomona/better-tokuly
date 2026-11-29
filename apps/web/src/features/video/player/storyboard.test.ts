import { describe, expect, it } from "vitest";
import { frameAt, storyboardFrames } from "./storyboard";

/** Cues as the browser reads them from a seek-preview track. */
const cue = (startTime: number, endTime: number, text: string) => ({ startTime, endTime, text });

describe("the seek-preview track", () => {
  it("reads a seek-preview track relative to its own address", () => {
    const track = [
      cue(0, 10, "sprite_001.webp#xywh=0,0,160,90"),
      cue(10, 20, "sprite_001.webp#xywh=160,0,160,90"),
      cue(20, 30, "not a frame"),
    ];
    const frames = storyboardFrames(
      track,
      "https://media.example/video/abc/storyboard/storyboard.vtt",
    );
    expect(frames).toEqual([
      {
        start: 0,
        end: 10,
        url: "https://media.example/video/abc/storyboard/sprite_001.webp",
        x: 0,
        y: 0,
        width: 160,
        height: 90,
      },
      {
        start: 10,
        end: 20,
        url: "https://media.example/video/abc/storyboard/sprite_001.webp",
        x: 160,
        y: 0,
        width: 160,
        height: 90,
      },
    ]);
    expect(frameAt(frames, 3)?.x).toBe(0);
    expect(frameAt(frames, 10)?.x).toBe(160);
    // Past the last frame, the last one stands in.
    expect(frameAt(frames, 45)?.x).toBe(160);
    expect(frameAt([], 3)).toBeUndefined();
  });
});
