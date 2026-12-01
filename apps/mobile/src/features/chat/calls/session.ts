import type { QueryClient } from "@tanstack/react-query";
import { chat, errorReason } from "@tokuly/api";
import { patchConversation, readConversation } from "@tokuly/core/chat";
import {
  type LocalVideoTrack,
  type Room,
  RoomEvent,
  Track,
  type TrackPublishOptions,
  type VideoCaptureOptions,
  VideoPresets,
} from "livekit-client";
import { Alert } from "react-native";
import { create } from "zustand";
import { type Account, currentAccount } from "#/features/session/account";
import { errorMessage } from "#/lib/errors";
import i18n from "#/lib/i18n";
import { closeRoom, openRoom } from "#/lib/livekit";
import { useLive } from "../live";

/**
 * The call this phone is in. There is at most one: its state lives here, its
 * LiveKit connection in this module, and the call screen (drawn over every
 * screen, `call-host.tsx`) shows both, so a call goes on while the person
 * looks elsewhere in the app. It belongs to the account that started or
 * answered it, and ends when that account leaves the device (`lifecycle.ts`).
 */
export interface ActiveCall {
  /** Empty until the server has made the call. */
  callId: string;
  conversationId: string;
  /** Started as a video call. */
  video: boolean;
  startedByMe: boolean;
  phase: "starting" | "connecting" | "connected" | "reconnecting";
  /** Shrunk to a pill, so the app can be used while talking. */
  minimized: boolean;
  micOn: boolean;
  cameraOn: boolean;
  /** The camera in use faces the person. */
  frontCamera: boolean;
  /** Bumped whenever participants or tracks of the connection change. */
  revision: number;
}

export const useCallSession = create<{ active: ActiveCall | null }>(() => ({ active: null }));

let room: Room | null = null;
let owner: Account | null = null;

/** The LiveKit connection of the active call, once it exists. */
export function currentRoom(): Room | null {
  return room;
}

/**
 * What the camera captures: 720p at 30 fps, from the camera facing the person unless they flipped
 * it. The facing mode is always explicit: on Android the default device is usually the back one.
 */
export function cameraCapture(front: boolean): VideoCaptureOptions {
  return { facingMode: front ? "user" : "environment", resolution: VideoPresets.h720.resolution };
}

/** How the camera is sent: in three layers, so a weak connection on the other side gets a smaller one. */
export const CAMERA_PUBLISH: TrackPublishOptions = {
  simulcast: true,
  videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360],
  videoEncoding: VideoPresets.h720.encoding,
};

const cameraTrack = () =>
  room?.localParticipant.getTrackPublication(Track.Source.Camera)?.track as
    | LocalVideoTrack
    | undefined;

const t = (key: string) => i18n.t(key, { ns: "chat" });
const tm = (key: string) => i18n.t(key, { ns: "mobile" });
const callService = (account: Account) => account.api.service(chat.CallService);

function update(patch: Partial<ActiveCall>): void {
  const active = useCallSession.getState().active;
  if (active)
    useCallSession.setState({ active: { ...active, ...patch, revision: active.revision + 1 } });
}

const touch = () => update({});

function noteCall(queryClient: QueryClient, call: chat.Call): void {
  useLive.getState().setCall(call);
  patchConversation(queryClient, call.conversationId, (conversation) =>
    conversation.activeCallId === call.id
      ? conversation
      : { ...conversation, activeCallId: call.id },
  );
}

/** Lets go of the connection and the devices, and closes the call screen. */
async function close(): Promise<void> {
  const leaving = room;
  room = null;
  owner = null;
  useCallSession.setState({ active: null });
  if (leaving) await closeRoom(leaving);
}

async function connect(
  credentials: chat.CallCredentials | undefined,
  video: boolean,
): Promise<void> {
  if (!credentials) throw new Error("no call credentials");
  // An audio room the person is in ends first: one microphone, one audio session.
  const session = await openRoom({ name: "call", letGo: () => hangUp() });
  // The person hung up while the connection was opening.
  if (!useCallSession.getState().active) return void closeRoom(session);
  room = session;
  const mine = () => room === session;
  for (const event of [
    RoomEvent.ParticipantConnected,
    RoomEvent.ParticipantDisconnected,
    RoomEvent.TrackSubscribed,
    RoomEvent.TrackUnsubscribed,
    RoomEvent.TrackMuted,
    RoomEvent.TrackUnmuted,
    RoomEvent.LocalTrackPublished,
    RoomEvent.LocalTrackUnpublished,
    RoomEvent.ActiveSpeakersChanged,
  ] as const) {
    session.on(event, () => mine() && touch());
  }
  session.on(RoomEvent.Reconnecting, () => mine() && update({ phase: "reconnecting" }));
  session.on(RoomEvent.Reconnected, () => mine() && update({ phase: "connected" }));
  session.on(RoomEvent.Disconnected, () => {
    // The connection is gone for good (the call ended, or the network did).
    if (mine()) void close();
  });

  update({ phase: "connecting" });
  await session.connect(credentials.url, credentials.token);
  if (!mine()) return;
  update({ phase: "connected" });

  try {
    await session.localParticipant.setMicrophoneEnabled(true);
    update({ micOn: true });
  } catch {
    Alert.alert(tm("chat.call.noMicrophone"));
  }
  if (video && mine()) {
    try {
      await session.localParticipant.setCameraEnabled(true, cameraCapture(true), CAMERA_PUBLISH);
      update({ cameraOn: true, frontCamera: true });
    } catch {
      Alert.alert(tm("chat.call.noCamera"));
    }
  }
}

function begin(
  account: Account,
  conversationId: string,
  video: boolean,
  startedByMe: boolean,
  callId = "",
): boolean {
  if (useCallSession.getState().active) {
    Alert.alert(t("call.toast.busy"));
    return false;
  }
  owner = account;
  useCallSession.setState({
    active: {
      callId,
      conversationId,
      video,
      startedByMe,
      phase: "starting",
      minimized: false,
      micOn: false,
      cameraOn: false,
      frontCamera: true,
      revision: 0,
    },
  });
  return true;
}

/** Accepts a ringing call, or joins the call running in a group. */
export async function joinCall(
  queryClient: QueryClient,
  call: Pick<chat.Call, "id" | "conversationId" | "video">,
): Promise<void> {
  const account = currentAccount();
  if (!account || !begin(account, call.conversationId, call.video, false, call.id)) return;
  try {
    const response = await callService(account).joinCall({ callId: call.id });
    if (response.call) noteCall(queryClient, response.call);
    await connect(response.credentials, call.video);
  } catch (error) {
    await close();
    // Joined on the server but never connected: do not stay in the call as a ghost.
    void callService(account)
      .leaveCall({ callId: call.id })
      .catch(() => {});
    Alert.alert(errorMessage(error));
  }
}

/** Starts a voice or video call in a conversation and rings the others. */
export async function startCall(
  queryClient: QueryClient,
  conversationId: string,
  video: boolean,
): Promise<void> {
  const account = currentAccount();
  if (!account || !begin(account, conversationId, video, true)) return;
  try {
    const response = await callService(account).startCall({ conversationId, video });
    if (!useCallSession.getState().active) {
      // Hung up before the call existed: take it back.
      if (response.call)
        void callService(account)
          .leaveCall({ callId: response.call.id })
          .catch(() => {});
      return;
    }
    if (response.call) {
      update({ callId: response.call.id });
      noteCall(queryClient, response.call);
    }
    await connect(response.credentials, video);
  } catch (error) {
    const started = useCallSession.getState().active?.callId;
    await close();
    // The call exists but could not be connected to: end it rather than let it ring on.
    if (started)
      void callService(account)
        .leaveCall({ callId: started })
        .catch(() => {});
    // Somebody else started one in the meantime: join theirs instead.
    const running = readConversation(queryClient, conversationId)?.activeCallId;
    if (errorReason(error) === "CALL_IN_PROGRESS" && running)
      return joinCall(queryClient, { id: running, conversationId, video });
    Alert.alert(errorMessage(error));
  }
}

/** Says no to a ringing call. */
export async function declineCall(callId: string): Promise<void> {
  const account = currentAccount();
  if (!account) return;
  try {
    const { call } = await callService(account).declineCall({ callId });
    if (call) useLive.getState().setCall(call);
  } catch (error) {
    // Ended or answered elsewhere in the meantime: nothing left to decline.
    const reason = errorReason(error);
    if (reason !== "CALL_ENDED" && reason !== "ALREADY_JOINED") Alert.alert(errorMessage(error));
  }
}

/** Leaves the active call, as the account that is in it. */
export async function hangUp(): Promise<void> {
  const active = useCallSession.getState().active;
  const account = owner;
  if (!active) return;
  await close();
  if (active.callId && account)
    await callService(account)
      .leaveCall({ callId: active.callId })
      .catch(() => {});
}

/** `account` leaves the device: its call ends, and the server hears it with that account's API. */
export async function hangUpAs(account: Account): Promise<void> {
  if (owner?.api === account.api) await hangUp();
}

/** The call ended for everyone (an event said so): close the screen without leaving again. */
export function callEnded(callId: string): void {
  if (useCallSession.getState().active?.callId !== callId) return;
  void close();
}

export function setMinimized(minimized: boolean): void {
  update({ minimized });
}

export async function toggleMicrophone(): Promise<void> {
  const active = useCallSession.getState().active;
  if (!room || !active) return;
  try {
    await room.localParticipant.setMicrophoneEnabled(!active.micOn);
    update({ micOn: !active.micOn });
  } catch {
    Alert.alert(tm("chat.call.noMicrophone"));
  }
}

/** Turns the camera off, or on again: on the front camera, whichever one was in use before. */
export async function toggleCamera(): Promise<void> {
  const active = useCallSession.getState().active;
  if (!room || !active) return;
  try {
    if (active.cameraOn) {
      await room.localParticipant.setCameraEnabled(false);
      update({ cameraOn: false });
      return;
    }
    await room.localParticipant.setCameraEnabled(true, cameraCapture(true), CAMERA_PUBLISH);
    // Turned back on, the track keeps the device it had: after a flip, that is the back camera.
    if (!active.frontCamera) await cameraTrack()?.restartTrack(cameraCapture(true));
    update({ cameraOn: true, frontCamera: true });
  } catch {
    Alert.alert(tm("chat.call.noCamera"));
  }
}

/** The front camera or the back one. */
export async function flipCamera(): Promise<void> {
  const active = useCallSession.getState().active;
  const track = cameraTrack();
  if (!active || !track) return;
  const frontCamera = !active.frontCamera;
  try {
    await track.restartTrack(cameraCapture(frontCamera));
    update({ frontCamera });
  } catch {
    Alert.alert(tm("chat.call.noCamera"));
  }
}
