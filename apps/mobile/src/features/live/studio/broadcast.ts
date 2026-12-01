import { type MediaStream, mediaDevices } from "@livekit/react-native-webrtc";
import { live } from "@tokuly/api";
import { type MediaSession, MediaSessionError, publishOverWhip } from "@tokuly/webrtc/session";
import { create } from "zustand";
import { type Account, ensureActive, isActive } from "#/features/session/account";
import { giveBackVoice, takeVoice, type VoiceHolder } from "#/lib/livekit";
import { captureAllowed } from "./permissions";

/**
 * Going live from the phone: the camera and microphone are captured here and
 * sent to the media server over WebRTC (WHIP) with the stream's key, as the
 * web's browser publisher does. One broadcast at a time (one camera, one
 * microphone), and it belongs to the account that started it: when that
 * account leaves the device the capture and the session end.
 */

/** Why there is no picture; the screen words it (`live:publish.<problem>`). */
export type CaptureProblem = "denied" | "noDevice" | "captureFailed";

export type Phase = "idle" | "opening" | "ready" | "connecting" | "publishing";

interface BroadcastState {
  phase: Phase;
  /** The stream being sent to; empty while nothing is open. */
  streamId: string;
  media: MediaStream | null;
  front: boolean;
  muted: boolean;
  problem: CaptureProblem | "";
  /** The connection broke while publishing, or the server refused it (`HTTP status`; 0: unreachable). */
  lost: "" | "unreachable" | "refused" | "lost";
}

const IDLE: BroadcastState = {
  phase: "idle",
  streamId: "",
  media: null,
  front: true,
  muted: false,
  problem: "",
  lost: "",
};

export const useBroadcast = create<BroadcastState>(() => IDLE);
const set = useBroadcast.setState;

/** The camera and microphone are the voice's holder too: a call or a room lets go when a broadcast opens. */
const voice: VoiceHolder = { name: "broadcast", letGo: () => closeBroadcast() };

let session: MediaSession | null = null;
let abort: AbortController | null = null;
/** The account the open capture belongs to. */
let owner: Account | null = null;

/** Whether `account` is the one the open capture belongs to (accounts are captured afresh per call). */
const owns = (account: Account) => owner?.sessionId === account.sessionId;

function stopTracks(media: MediaStream | null): void {
  for (const track of media?.getTracks() ?? []) track.stop();
}

function videoConstraints(front: boolean) {
  return { facingMode: front ? "user" : "environment", width: 720, height: 1280, frameRate: 30 };
}

function problemOf(error: unknown): CaptureProblem {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError")
    return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "noDevice";
  return "captureFailed";
}

/** Opens the camera and microphone for `streamId`, as `account`: the preview the broadcast starts from. */
export async function openBroadcast(account: Account, streamId: string): Promise<void> {
  await closeBroadcast();
  owner = account;
  set({ ...IDLE, phase: "opening", streamId });
  try {
    if (!(await captureAllowed()))
      throw Object.assign(new Error("denied"), { name: "NotAllowedError" });
    await takeVoice(voice);
    const media = await mediaDevices.getUserMedia({
      audio: true,
      video: videoConstraints(true),
    });
    if (!owns(account) || !isActive(account)) return stopTracks(media);
    set({ phase: "ready", media });
  } catch (error) {
    if (!owns(account)) return;
    giveBackVoice(voice);
    set({ ...IDLE, streamId, problem: problemOf(error) });
  }
}

/** Sends the open capture to the stream's media server. The key is asked for now and kept nowhere. */
export async function startPublishing(account: Account): Promise<void> {
  const { media, streamId, phase } = useBroadcast.getState();
  if (!media || phase !== "ready" || !owns(account)) return;
  const controller = new AbortController();
  abort = controller;
  set({ phase: "connecting", lost: "" });
  try {
    const { ingest } = await account.api
      .service(live.LiveStreamService)
      .getIngestInfo({ streamId });
    ensureActive(account);
    if (!ingest) throw new MediaSessionError(0);
    // The shared handshake is typed for the browser's `MediaStream`; the phone's is the same object to WebRTC.
    const opened = await publishOverWhip(
      ingest.whipUrl,
      ingest.whipBearerToken,
      media as unknown as globalThis.MediaStream,
      controller.signal,
    );
    if (controller.signal.aborted || !isActive(account)) return opened.close();
    session = opened;
    set({ phase: "publishing" });
    opened.connection.addEventListener("connectionstatechange", () => {
      const state = opened.connection.connectionState;
      if (session !== opened || (state !== "failed" && state !== "closed")) return;
      // The capture stays: the person can send again without opening the camera anew.
      stopSession();
      set({ phase: "ready", lost: "lost" });
    });
  } catch (error) {
    if (controller.signal.aborted || !owns(account)) return;
    set({
      phase: "ready",
      lost: error instanceof MediaSessionError && error.status !== 0 ? "refused" : "unreachable",
    });
  }
}

function stopSession(): void {
  abort?.abort();
  abort = null;
  session?.close();
  session = null;
}

/** Stops sending; the preview stays. */
export function stopPublishing(): void {
  const { phase } = useBroadcast.getState();
  if (phase !== "publishing" && phase !== "connecting") return;
  stopSession();
  set({ phase: "ready" });
}

/** Mutes or unmutes the microphone, on air or not. */
export function setMuted(muted: boolean): void {
  for (const track of useBroadcast.getState().media?.getAudioTracks() ?? []) track.enabled = !muted;
  set({ muted });
}

/** The other camera, on the same track: a running broadcast goes on. */
export function flipCamera(): void {
  const { media, front } = useBroadcast.getState();
  const track = media?.getVideoTracks()[0] as { _switchCamera?(): void } | undefined;
  track?._switchCamera?.();
  set({ front: !front });
}

/** Ends the broadcast and lets go of the camera and microphone. */
export async function closeBroadcast(): Promise<void> {
  stopSession();
  stopTracks(useBroadcast.getState().media);
  giveBackVoice(voice);
  owner = null;
  set(IDLE);
}

/** The account leaves the device: its broadcast ends with it, whatever screen is up. */
export function endBroadcastOf(account: Account): Promise<void> {
  return owns(account) ? closeBroadcast() : Promise.resolve();
}
