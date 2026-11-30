import { school } from "@tokuly/api";
import { isBreak, type TimerView } from "./timer";

/**
 * Study rooms (もくもく部屋) as every app draws them: who may enter, the
 * fixed reactions, a room's timer in a word, each member's time, and the
 * form a room is opened and changed with.
 */

export function audienceKey(audience: school.RoomAudience): "public" | "friends" | "invited" {
  if (audience === school.RoomAudience.PUBLIC) return "public";
  return audience === school.RoomAudience.INVITED ? "invited" : "friends";
}

/** The reactions a room has, in the order they are offered; their names are `rooms.reactions.<key>`. */
export const ROOM_REACTIONS = [
  { reaction: school.RoomReaction.CHEER, emoji: "📣", key: "cheer" },
  { reaction: school.RoomReaction.CLAP, emoji: "👏", key: "clap" },
  { reaction: school.RoomReaction.FIRE, emoji: "🔥", key: "fire" },
  { reaction: school.RoomReaction.COFFEE, emoji: "☕", key: "coffee" },
  { reaction: school.RoomReaction.WAVE, emoji: "👋", key: "wave" },
] as const;

export function roomReaction(reaction: school.RoomReaction) {
  return ROOM_REACTIONS.find((item) => item.reaction === reaction);
}

/** The seconds a room's timer shows: what is left of a pomodoro phase, or how long a stopwatch has run. */
export function roomTimerSeconds(view: TimerView): number {
  return view.mode === school.StudyMode.POMODORO
    ? Math.ceil(view.remainingMs / 1000)
    : view.elapsedMs / 1000;
}

/**
 * A member's study time in the room now: what the server counted, and the
 * work phase running since (`view` is the room's timer).
 */
export function memberSeconds(member: school.RoomMember, view: TimerView): number {
  const working = view.state === school.TimerState.RUNNING && !isBreak(view.phase);
  return member.studiedSeconds + (working ? Math.floor(view.workSinceMs / 1000) : 0);
}

/** The open rooms of a list, without those already among the caller's own. */
export function otherRooms(
  rooms: readonly school.StudyRoom[] | undefined,
  mine: readonly school.StudyRoom[] | undefined,
): school.StudyRoom[] {
  const ids = new Set((mine ?? []).map((room) => room.id));
  return (rooms ?? []).filter((room) => !ids.has(room.id));
}

/** The timer controls the host has at a state of the room's timer. */
export function hostControls(view: TimerView) {
  const { IDLE, RUNNING, PAUSED } = school.TimerState;
  return {
    start: view.state === IDLE,
    pause: view.state === RUNNING,
    resume: view.state === PAUSED,
    skip: view.mode === school.StudyMode.POMODORO && view.state === RUNNING,
    reset: view.state !== IDLE,
  };
}

/** The shape of a room: its title, who may enter, the kind of timer, how many fit (empty: the server's). */
export interface RoomForm {
  title: string;
  audience: school.RoomAudience;
  mode: school.StudyMode;
  memberCap: string;
}

export function newRoomForm(): RoomForm {
  return {
    title: "",
    audience: school.RoomAudience.FRIENDS,
    mode: school.StudyMode.POMODORO,
    memberCap: "",
  };
}

export function roomFormOf(room: school.StudyRoom): RoomForm {
  return {
    title: room.title,
    audience: room.audience,
    mode: room.timer?.mode || school.StudyMode.POMODORO,
    memberCap: String(room.memberCap),
  };
}

/** A room's size as typed: 2 to 50, or empty for the server's default. */
export function roomFormValid(form: RoomForm): boolean {
  if (!form.title.trim()) return false;
  if (!form.memberCap.trim()) return true;
  const cap = Number(form.memberCap);
  return Number.isInteger(cap) && cap >= 2 && cap <= 50;
}

export function createRoomRequest(form: RoomForm, subjectId: string, inviteUserIds: string[]) {
  return {
    title: form.title.trim(),
    audience: form.audience,
    mode: form.mode,
    memberCap: Number(form.memberCap) || 0,
    subjectId,
    inviteUserIds,
  };
}

/** Changing the kind of timer restarts its cycle, so it is only sent when it changed. */
export function updateRoomRequest(room: school.StudyRoom, form: RoomForm) {
  const mode = roomFormOf(room).mode;
  return {
    roomId: room.id,
    title: form.title.trim(),
    audience: form.audience,
    memberCap: Number(form.memberCap) || room.memberCap,
    mode: form.mode === mode ? school.StudyMode.UNSPECIFIED : form.mode,
  };
}
