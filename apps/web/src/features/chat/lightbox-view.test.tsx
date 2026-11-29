// @vitest-environment jsdom
import { create } from "@bufbuild/protobuf";
import { media } from "@tokuly/api";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LightboxVideo } from "./lightbox-view";

vi.mock("#/lib/hls", () => ({ loadHls: vi.fn() }));
vi.mock("#/lib/load-module", () => ({ loadModule: () => () => {} }));
vi.mock("#/lib/use-translation", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root;
let host: HTMLDivElement;
const play = vi.fn(() => Promise.resolve());
const pause = vi.fn();

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  play.mockClear();
  pause.mockClear();
  Object.assign(HTMLMediaElement.prototype, { play, pause });
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const clip = create(media.AttachmentSchema, {
  kind: media.AssetKind.VIDEO,
  url: "https://media.test/clip.mp4",
  video: { mp4Url: "https://media.test/clip.mp4" },
});

/** The slide inside a stand-in for the lightbox, which hears what reaches it. */
function show(current: boolean, heard: { pointer: number; keys: string[] }) {
  act(() =>
    root.render(
      <div onPointerDown={() => heard.pointer++} onKeyDown={(event) => heard.keys.push(event.key)}>
        <LightboxVideo attachment={clip} current={current} />
      </div>,
    ),
  );
  return host.querySelector("video") as HTMLVideoElement;
}

describe("LightboxVideo", () => {
  it("plays only while it is the slide on screen", () => {
    const heard = { pointer: 0, keys: [] as string[] };
    show(false, heard);
    expect(play).not.toHaveBeenCalled();
    expect(host.querySelector("video")?.autoplay).toBe(false);
    show(true, heard);
    expect(play).toHaveBeenCalledTimes(1);
    show(false, heard);
    expect(pause).toHaveBeenCalled();
  });

  it("keeps a drag on its control bar and its own keys from the lightbox, but not Escape", () => {
    const heard = { pointer: 0, keys: [] as string[] };
    const video = show(true, heard);
    video.getBoundingClientRect = () => ({ top: 0, bottom: 300, left: 0, right: 400 }) as DOMRect;
    const pointer = (clientY: number) =>
      act(() => {
        video.dispatchEvent(new MouseEvent("pointerdown", { clientY, bubbles: true }));
      });
    pointer(290); // on the control bar
    expect(heard.pointer).toBe(0);
    pointer(100); // on the picture: a swipe may start here
    expect(heard.pointer).toBe(1);
    for (const key of ["ArrowRight", " ", "Escape"])
      act(() => {
        video.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
      });
    expect(heard.keys).toEqual(["Escape"]);
  });
});
