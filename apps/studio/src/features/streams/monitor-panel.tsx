import type { live } from "@tokuly/api";
import { type MediaSession, watchOverWhep } from "@tokuly/webrtc";
import type Hls from "hls.js";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconButton } from "#/components/button";
import { cn } from "#/lib/cn";

type Transport = "webrtc" | "hls";

/** How long after a failed attempt the monitor tries again (a playlist takes a moment to exist). */
const RETRY_MS = 3000;

/**
 * The streamer's monitor: the stream as a viewer gets it, from the media
 * server's playback URLs (`Stream.playback`, the owner's as soon as the
 * encoder is connected), not from the camera or OBS. A viewer starts on
 * WebRTC (WHEP) when the stream is low latency and on Low-Latency HLS
 * otherwise; the streamer can switch to compare, and sees how far behind
 * the picture is. Silent unless turned up, so it does not echo.
 */
export function MonitorPanel({ stream }: { stream: live.Stream }) {
  const { t } = useTranslation("studio");
  const playback = stream.playback;
  const lowLatency = Boolean(stream.summary?.lowLatency) && Boolean(playback?.whepUrl);
  const [transport, setTransport] = useState<Transport>(lowLatency ? "webrtc" : "hls");
  const [muted, setMuted] = useState(true);
  const [latency, setLatency] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  // The URLs a session opened with; newer ones (a renewed token) are used by the next attempt.
  const latest = useRef(playback);
  latest.current = playback;
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = video.current;
    const urls = latest.current;
    if (!element || !urls) return;
    const abort = new AbortController();
    let session: MediaSession | undefined;
    let hls: Hls | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const again = () => {
      if (abort.signal.aborted) return;
      setPlaying(false);
      retry = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
    };
    const start = () => {
      void element.play().then(
        () => setPlaying(true),
        () => {},
      );
    };
    setLatency(null);
    setPlaying(false);

    if (transport === "webrtc") {
      watchOverWhep(
        urls.whepUrl,
        urls.token,
        (media) => {
          if (element.srcObject !== media) element.srcObject = media;
          start();
        },
        abort.signal,
      )
        .then((opened) => {
          if (abort.signal.aborted) return opened.close();
          session = opened;
          setLatency(0);
          opened.connection.addEventListener("connectionstatechange", () => {
            const state = opened.connection.connectionState;
            if (state === "failed" || state === "closed" || state === "disconnected") again();
          });
        })
        .catch(again);
    } else {
      void import("hls.js").then(({ default: HlsPlayer }) => {
        if (abort.signal.aborted) return;
        if (!HlsPlayer.isSupported()) {
          // A webview without Media Source that plays HLS itself: the live edge minus the picture.
          element.src = urls.hlsUrl;
          element.addEventListener("error", again, { once: true });
          start();
          timer = setInterval(() => {
            const ranges = element.seekable;
            if (ranges.length > 0) setLatency(ranges.end(ranges.length - 1) - element.currentTime);
          }, 1000);
          return;
        }
        const player = new HlsPlayer({ lowLatencyMode: true, backBufferLength: 30 });
        hls = player;
        player.on(HlsPlayer.Events.MANIFEST_PARSED, start);
        player.on(HlsPlayer.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          player.destroy();
          hls = null;
          again();
        });
        player.loadSource(urls.hlsUrl);
        player.attachMedia(element);
        timer = setInterval(() => {
          if (Number.isFinite(player.latency) && player.latency > 0) setLatency(player.latency);
        }, 1000);
      }, again);
    }

    return () => {
      abort.abort();
      clearTimeout(retry);
      clearInterval(timer);
      session?.close();
      hls?.destroy();
      element.srcObject = null;
      element.removeAttribute("src");
      element.load();
    };
  }, [transport, attempt]);

  const latencyText =
    transport === "webrtc"
      ? t("live:player.latencyRealtime")
      : latency === null
        ? t("live:player.latencyUnknown")
        : t("live:player.latencySeconds", { count: Math.max(1, Math.round(latency)) });

  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-4" data-testid="monitor">
      <header>
        <h2 className="font-black">{t("monitor.title")}</h2>
        <p className="mt-1 text-sm text-ink-soft">{t("monitor.lead")}</p>
      </header>
      <div className="relative aspect-video overflow-hidden rounded-control bg-black">
        <video
          ref={video}
          className="size-full object-contain"
          muted={muted}
          playsInline
          aria-label={t("monitor.title")}
          data-testid="monitor-video"
          data-transport={transport}
          data-playing={playing}
        />
        {!playing && (
          <p className="absolute inset-0 grid place-items-center p-4 text-center text-sm font-bold text-white/80">
            {t("monitor.connecting")}
          </p>
        )}
        <span
          className="absolute top-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-black text-white"
          data-testid="monitor-latency"
        >
          {latencyText}
        </span>
        <IconButton
          label={muted ? t("live:player.soundOn") : t("live:player.soundOff")}
          className="absolute right-2 bottom-2 bg-black/60 text-white hover:bg-black/80"
          onClick={() => setMuted(!muted)}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </IconButton>
      </div>
      <fieldset className="flex flex-wrap items-center gap-2" aria-label={t("monitor.transport")}>
        <span className="text-xs font-bold text-ink-soft">{t("monitor.transport")}</span>
        {(
          [
            { value: "webrtc", label: t("monitor.webrtc"), disabled: !playback?.whepUrl },
            { value: "hls", label: t("monitor.hls"), disabled: !playback?.hlsUrl },
          ] as const
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            disabled={option.disabled}
            aria-pressed={transport === option.value}
            onClick={() => setTransport(option.value)}
            className={cn(
              "h-8 rounded-full border-2 px-3 text-xs font-black disabled:opacity-40",
              transport === option.value
                ? "border-ink bg-sun text-[#17122b]"
                : "border-line text-ink-soft hover:text-ink",
            )}
          >
            {option.label}
          </button>
        ))}
        <span className="text-xs text-ink-faint">
          {lowLatency ? t("monitor.viewersWebrtc") : t("monitor.viewersHls")}
        </span>
      </fieldset>
    </section>
  );
}
