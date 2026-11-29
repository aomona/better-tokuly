/**
 * WebVTT files read by the browser's own parser: a hidden `metadata` track
 * on the player's `<video>`. The browser loads it like any media file
 * (`scriptUrl` gives the address), keeps its cues and says when the ones on
 * screen change (`cuechange`); nothing is drawn by it.
 */
export function loadTextTrack(
  media: HTMLMediaElement,
  url: string,
): { loaded: Promise<TextTrack>; release(): void } {
  const element = document.createElement("track");
  element.kind = "metadata";
  element.src = url;
  const loaded = new Promise<TextTrack>((resolve, reject) => {
    element.addEventListener("load", () => resolve(element.track), { once: true });
    element.addEventListener("error", () => reject(new Error(`could not load ${url}`)), {
      once: true,
    });
  });
  media.append(element);
  // A disabled track is never fetched; a hidden one is, and stays off the picture.
  element.track.mode = "hidden";
  return { loaded, release: () => element.remove() };
}

/** A cue's text without its markup (`<v Name>`, `<i>`, `&amp;`), as the browser reads it. */
export function cueText(cue: TextTrackCue): string {
  return "getCueAsHTML" in cue ? ((cue as VTTCue).getCueAsHTML().textContent ?? "") : "";
}
