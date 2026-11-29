import { DotLottie } from "@lottiefiles/dotlottie-web";
import wasmUrl from "@lottiefiles/dotlottie-web/dotlottie-player.wasm?url";
import { useEffect, useRef, useState } from "react";

// The player's WebAssembly comes from this origin (a hashed file under `/assets/`, which the
// service worker keeps), never from the CDN the library falls back to.
DotLottie.setWasmUrl(wasmUrl);

/**
 * A dotLottie (or Lottie JSON) animation on a canvas that fills its box,
 * played by LottieFiles' player. It loops while `playing`; otherwise it rests
 * on a frame from the middle of the animation (the start of a sticker
 * animation is often empty).
 */
export default function LottiePlayer({
  url,
  playing,
  label,
  className,
  onError,
}: {
  url: string;
  playing: boolean;
  label: string;
  className?: string;
  onError?(): void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<DotLottie | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const player = new DotLottie({
      canvas,
      src: url,
      loop: true,
      // Sharp on dense screens, but never more pixels than a stamp is worth.
      renderConfig: {
        autoResize: true,
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      },
    });
    player.addEventListener("load", () => setReady(true));
    player.addEventListener("loadError", () => onError?.());
    playerRef.current = player;
    return () => {
      player.destroy();
      playerRef.current = null;
      setReady(false);
    };
  }, [url, onError]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !ready) return;
    if (playing) {
      player.play();
    } else {
      player.pause();
      player.setFrame(Math.floor(player.totalFrames / 2));
    }
  }, [ready, playing]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      data-ready={ready ? "" : undefined}
      className={className}
    />
  );
}
