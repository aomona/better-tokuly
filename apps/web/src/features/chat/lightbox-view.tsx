import { media } from "@tokuly/api";
import { ChevronLeft, ChevronRight, Download, MessageSquareShare, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import YetAnotherLightbox, { type SlideImage } from "yet-another-react-lightbox";
import Captions from "yet-another-react-lightbox/plugins/captions";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/captions.css";
import "yet-another-react-lightbox/plugins/counter.css";
import { loadHls } from "#/lib/hls";
import { loadModule } from "#/lib/load-module";
import { useTranslation } from "#/lib/use-translation";
import type { LightboxProps } from "./lightbox";
import { pictureOf } from "./media-parts";

const round =
  "grid size-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/25";

/**
 * Photos and videos full screen, on yet-another-react-lightbox: swipe or the
 * arrow keys move between them, a pull down closes, a double tap, a pinch or
 * the wheel zooms a photo (the Zoom plugin). The toolbar saves the file or
 * jumps to its message; videos are our own slide (MP4, or HLS where needed).
 */
export function LightboxView({
  items,
  index,
  onIndexChange,
  onClose,
  onShowInChat,
}: LightboxProps) {
  const { t } = useTranslation("chat");
  const open = index !== null && items.length > 0;
  // The last one stays up while the viewer fades out.
  const [current, setCurrent] = useState(index ?? 0);
  if (index !== null && index !== current) setCurrent(index);
  const item = items[Math.min(current, Math.max(0, items.length - 1))];

  const slides: SlideImage[] = items.map((entry) => ({
    src:
      entry.attachment.kind === media.AssetKind.VIDEO
        ? (entry.attachment.video?.poster?.url ?? "")
        : entry.attachment.url || pictureOf(entry.attachment)?.url || "",
    alt: entry.caption ?? "",
    description: entry.caption,
  }));
  const video = item?.attachment.kind === media.AssetKind.VIDEO;
  const downloadUrl = !item
    ? undefined
    : video
      ? item.attachment.video?.mp4Url || item.attachment.url
      : item.attachment.url || pictureOf(item.attachment)?.url;

  return (
    <YetAnotherLightbox
      open={open}
      close={onClose}
      index={current}
      slides={slides}
      plugins={[Captions, Counter, Zoom]}
      carousel={{ finite: true }}
      controller={{ closeOnPullDown: true }}
      on={{ view: ({ index: shown }) => shown !== current && onIndexChange(shown) }}
      labels={{
        Lightbox: t("media.viewer"),
        Close: t("actions.close"),
        Previous: t("media.previous"),
        Next: t("media.next"),
      }}
      styles={{ container: { backgroundColor: "rgb(0 0 0 / 0.95)" } }}
      counter={{ container: { style: { top: 0, fontWeight: 700 } } }}
      captions={{ descriptionTextAlign: "center" }}
      toolbar={{
        buttons: [
          item?.messageId && onShowInChat && (
            <button
              key="show-in-chat"
              type="button"
              aria-label={t("media.showInChat")}
              title={t("media.showInChat")}
              className={round}
              onClick={() => {
                onClose();
                onShowInChat(item.messageId!);
              }}
            >
              <MessageSquareShare className="size-5" />
            </button>
          ),
          downloadUrl && (
            <a
              key="save"
              href={downloadUrl}
              download={item?.attachment.fileName || true}
              target="_blank"
              rel="noreferrer"
              aria-label={t("media.save")}
              title={t("media.save")}
              className={round}
            >
              <Download className="size-5" />
            </a>
          ),
          <button
            key="close"
            type="button"
            aria-label={t("actions.close")}
            className={round}
            onClick={onClose}
          >
            <X className="size-5" />
          </button>,
        ],
      }}
      // The arrows on wide screens only: on a phone, a swipe.
      className="[&_.yarl\_\_navigation\_next]:hidden [&_.yarl\_\_navigation\_prev]:hidden md:[&_.yarl\_\_navigation\_next]:block md:[&_.yarl\_\_navigation\_prev]:block"
      render={{
        // A double tap, a pinch or the wheel zooms: the toolbar keeps to saving and closing.
        buttonZoom: () => null,
        iconPrev: () => (
          <span className={round}>
            <ChevronLeft className="size-6" />
          </span>
        ),
        iconNext: () => (
          <span className={round}>
            <ChevronRight className="size-6" />
          </span>
        ),
        slide: ({ slide, offset }) => {
          const entry = items[slides.indexOf(slide as SlideImage)];
          return entry?.attachment.kind === media.AssetKind.VIDEO ? (
            <LightboxVideo key={entry.key} attachment={entry.attachment} current={offset === 0} />
          ) : undefined;
        },
      }}
    />
  );
}

/** How tall the browser's control bar is at most: a drag that starts there moves its sliders. */
const CONTROLS_PX = 40;
/** What a focused video does itself (seek, volume, play); Escape still closes the lightbox. */
const VIDEO_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "Home", "End"]);

/**
 * A video with the browser's controls. Short clips play as MP4; longer ones
 * stream (HLS). As yet-another-react-lightbox's own Video plugin does: it
 * plays only while it is the slide on screen (the lightbox keeps its
 * neighbours mounted), and a drag on its control bar or a key pressed on it
 * is the video's, not a swipe or a step to another slide.
 */
export function LightboxVideo({
  attachment,
  current,
}: {
  attachment: media.Attachment;
  /** It is the slide on screen. */
  current: boolean;
}) {
  const element = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = element.current;
    if (!video) return;
    if (current) void video.play()?.catch(() => {});
    else video.pause();
  }, [current]);
  const info = attachment.video;
  const direct =
    info?.mp4Url || (attachment.url && !attachment.url.includes(".m3u8") ? attachment.url : "");
  const stream = direct ? "" : info?.hlsUrl || attachment.url;

  useEffect(() => {
    const video = element.current;
    if (!video || !stream) return;
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = stream;
      return;
    }
    let player: { destroy(): void } | undefined;
    // There is no plain file to fall back to: the player's code is asked for again once the
    // device is back online.
    const stop = loadModule(loadHls, ({ default: Hls }) => {
      if (!Hls.isSupported()) return;
      const hls = new Hls();
      hls.loadSource(stream);
      hls.attachMedia(video);
      player = hls;
    });
    return () => {
      stop();
      player?.destroy();
    };
  }, [stream]);

  return (
    <video
      ref={element}
      src={direct || undefined}
      poster={info?.poster?.url}
      controls
      playsInline
      className="size-full object-contain"
      onPointerDown={(event) => {
        if (event.currentTarget.getBoundingClientRect().bottom - event.clientY < CONTROLS_PX)
          event.stopPropagation();
      }}
      onKeyDown={(event) => VIDEO_KEYS.has(event.key) && event.stopPropagation()}
    />
  );
}
