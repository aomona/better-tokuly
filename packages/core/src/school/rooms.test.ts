import { create, school } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  createRoomRequest,
  hostControls,
  memberSeconds,
  newRoomForm,
  otherRooms,
  roomFormOf,
  roomFormValid,
  updateRoomRequest,
} from "./rooms";
import type { TimerView } from "./timer";

const view = (init: Partial<TimerView>): TimerView => ({
  mode: school.StudyMode.POMODORO,
  state: school.TimerState.RUNNING,
  phase: school.TimerPhase.WORK,
  round: 1,
  rounds: 4,
  elapsedMs: 0,
  remainingMs: 0,
  phaseMs: 0,
  workSinceMs: 0,
  ...init,
});

const room = create(school.StudyRoomSchema, {
  id: "r1",
  title: "テスト前",
  audience: school.RoomAudience.PUBLIC,
  memberCap: 10,
  timer: { mode: school.StudyMode.STOPWATCH },
});

describe("memberSeconds", () => {
  const member = create(school.RoomMemberSchema, { studiedSeconds: 600 });
  it("adds the work phase running since the server counted", () => {
    expect(memberSeconds(member, view({ workSinceMs: 90_500 }))).toBe(690);
  });
  it("adds nothing in a break or while paused", () => {
    expect(memberSeconds(member, view({ phase: school.TimerPhase.BREAK, workSinceMs: 9e5 }))).toBe(
      600,
    );
    expect(memberSeconds(member, view({ state: school.TimerState.PAUSED, workSinceMs: 9e5 }))).toBe(
      600,
    );
  });
});

describe("hostControls", () => {
  it("offers what the timer's state allows", () => {
    expect(hostControls(view({ state: school.TimerState.IDLE }))).toEqual({
      start: true,
      pause: false,
      resume: false,
      skip: false,
      reset: false,
    });
    expect(hostControls(view({}))).toMatchObject({ pause: true, skip: true, reset: true });
    expect(hostControls(view({ mode: school.StudyMode.STOPWATCH })).skip).toBe(false);
  });
});

describe("the room form", () => {
  it("wants a title and a size of 2 to 50, or none", () => {
    const form = { ...newRoomForm(), title: "もくもく" };
    expect(roomFormValid(form)).toBe(true);
    expect(roomFormValid({ ...form, title: "  " })).toBe(false);
    expect(roomFormValid({ ...form, memberCap: "1" })).toBe(false);
    expect(roomFormValid({ ...form, memberCap: "50" })).toBe(true);
    expect(roomFormValid({ ...form, memberCap: "2.5" })).toBe(false);
  });

  it("asks for the server's size when none is typed", () => {
    expect(createRoomRequest({ ...newRoomForm(), title: " 数学 " }, "s1", ["u2"])).toMatchObject({
      title: "数学",
      memberCap: 0,
      subjectId: "s1",
      inviteUserIds: ["u2"],
    });
  });

  it("sends a change of timer only when it changed", () => {
    const form = roomFormOf(room);
    expect(updateRoomRequest(room, form).mode).toBe(school.StudyMode.UNSPECIFIED);
    expect(updateRoomRequest(room, { ...form, mode: school.StudyMode.POMODORO }).mode).toBe(
      school.StudyMode.POMODORO,
    );
  });
});

it("leaves the caller's own rooms out of a list", () => {
  const other = create(school.StudyRoomSchema, { id: "r2" });
  expect(otherRooms([room, other], [room]).map((each) => each.id)).toEqual(["r2"]);
});
