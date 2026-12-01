import { AndroidAudioTypePresets, AudioSession, registerGlobals } from "@livekit/react-native";
import { Room } from "livekit-client";
import { askForBluetooth } from "#/platform/bluetooth";

/**
 * The phone's side of LiveKit, for rooms and calls alike: WebRTC's globals,
 * registered the first time a connection opens (not at start-up), and the
 * system's audio session around each connection — voice chat with the
 * loudspeaker as the default output, a Bluetooth headset first where the
 * person lets the app reach it.
 *
 * The phone has one microphone and one audio session: whoever opens a
 * connection takes them, and the one that held them is told to let go first
 * (a call puts the person out of an audio room, and the other way round).
 */

/** What holds the voice: a feature's connection, and how it leaves when another takes over. */
export interface VoiceHolder {
  name: string;
  letGo(): Promise<void> | void;
}

let holder: VoiceHolder | null = null;
let registered = false;

/**
 * The voice for `owner`: whoever held it lets go first, and WebRTC's globals
 * (`RTCPeerConnection`, `mediaDevices`) are in place. Without a LiveKit room,
 * for what captures the microphone itself (going live).
 */
export async function takeVoice(owner: VoiceHolder): Promise<void> {
  if (holder && holder.name !== owner.name) {
    const previous = holder;
    holder = null;
    await previous.letGo();
  }
  holder = owner;
  await askForBluetooth();
  if (!registered) {
    registerGlobals();
    registered = true;
  }
}

/** `owner` is done with the voice; nobody else's claim is touched. */
export function giveBackVoice(owner: VoiceHolder): void {
  if (holder?.name === owner.name) holder = null;
}

/** A new connection for `owner`, its audio session started; whoever held the voice lets go first. */
export async function openRoom(owner: VoiceHolder): Promise<Room> {
  await takeVoice(owner);
  await AudioSession.configureAudio({
    android: {
      preferredOutputList: ["bluetooth", "headset", "speaker"],
      audioTypeOptions: AndroidAudioTypePresets.communication,
    },
    ios: { defaultOutput: "speaker" },
  });
  await AudioSession.startAudioSession();
  return new Room({ adaptiveStream: false, dynacast: false });
}

/** Lets go of a connection and, with it, the audio session. */
export async function closeRoom(room: Room): Promise<void> {
  await room.disconnect().catch(() => {});
  await AudioSession.stopAudioSession().catch(() => {});
}
