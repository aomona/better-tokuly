/** A frame of the seek-preview track: a region of a sprite sheet. */
export interface StoryboardFrame {
  start: number;
  end: number;
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What a seek-preview frame is read from: a cue of the track (`VTTCue`). */
export interface StoryboardCue {
  startTime: number;
  endTime: number;
  text: string;
}

/**
 * The frames of a seek-preview track: each cue names a sprite sheet and a
 * region of it (`sprite_001.webp#xywh=160,0,160,90`), relative to the
 * track's own URL.
 */
export function storyboardFrames(
  cues: readonly StoryboardCue[],
  trackUrl: string,
): StoryboardFrame[] {
  const frames: StoryboardFrame[] = [];
  for (const cue of cues) {
    const match = /^(.*)#xywh=(\d+),(\d+),(\d+),(\d+)$/.exec(cue.text.trim());
    if (!match) continue;
    let url: string;
    try {
      url = new URL(match[1] ?? "", trackUrl).href;
    } catch {
      continue;
    }
    frames.push({
      start: cue.startTime,
      end: cue.endTime,
      url,
      x: Number(match[2]),
      y: Number(match[3]),
      width: Number(match[4]),
      height: Number(match[5]),
    });
  }
  return frames;
}

/** The preview frame for `time`; the last one stands in for anything past the end. */
export function frameAt(frames: StoryboardFrame[], time: number): StoryboardFrame | undefined {
  return (
    frames.find((frame) => time >= frame.start && time < frame.end) ??
    (frames.length > 0 && time >= (frames.at(-1)?.end ?? 0) ? frames.at(-1) : undefined)
  );
}
