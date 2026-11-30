import { school } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  collides,
  ERASER,
  entryFor,
  type GridEntry,
  isPending,
  paint,
  pendingEntry,
  slotKey,
  slots,
} from "./grid";

const { EVERY, A, B } = school.WeekPattern;
const MON = school.Weekday.MONDAY;

function entry(
  id: string,
  weekday: school.Weekday,
  period: number,
  weekPattern: school.WeekPattern,
): GridEntry {
  return {
    id,
    weekday,
    period,
    weekPattern,
    subject: undefined,
    room: "",
    teacher: "",
    color: "",
    memo: "",
  };
}

describe("slots", () => {
  it("groups a week's classes by slot, keeping A and B weeks apart", () => {
    const map = slots([entry("e", MON, 1, EVERY), entry("a", MON, 2, A), entry("b", MON, 2, B)]);
    expect(map.get(slotKey(MON, 1))?.every?.id).toBe("e");
    expect(map.get(slotKey(MON, 2))).toMatchObject({ a: { id: "a" }, b: { id: "b" } });
    expect(map.get(slotKey(MON, 3))).toBeUndefined();
  });

  it("finds the class of a slot in a given week", () => {
    const slot = { a: entry("a", MON, 2, A), every: undefined, b: undefined };
    expect(entryFor(slot, A)?.id).toBe("a");
    expect(entryFor(slot, B)).toBeUndefined();
    expect(entryFor({ every: entry("e", MON, 1, EVERY) }, B)?.id).toBe("e");
  });
});

describe("collides", () => {
  it("lets an every-week class replace everything in its slot", () => {
    expect(collides(entry("a", MON, 1, A), MON, 1, EVERY)).toBe(true);
    expect(collides(entry("e", MON, 1, EVERY), MON, 1, EVERY)).toBe(true);
  });

  it("lets a week-A class replace the every-week and the week-A class, not week B's", () => {
    expect(collides(entry("e", MON, 1, EVERY), MON, 1, A)).toBe(true);
    expect(collides(entry("a", MON, 1, A), MON, 1, A)).toBe(true);
    expect(collides(entry("b", MON, 1, B), MON, 1, A)).toBe(false);
  });

  it("never touches another slot", () => {
    expect(collides(entry("e", MON, 2, EVERY), MON, 1, EVERY)).toBe(false);
    expect(collides(entry("e", school.Weekday.TUESDAY, 1, EVERY), MON, 1, EVERY)).toBe(false);
  });
});

describe("paint", () => {
  const math = { id: "math", name: "数学" } as school.Subject;
  const english = { id: "english", name: "英語" } as school.Subject;
  const subjects = [math, english];
  const filled = (subject: school.Subject, id = "e1") =>
    slots([{ ...entry(id, MON, 1, EVERY), subject }]).get(slotKey(MON, 1));

  it("puts the brush's subject into a slot, over whatever was there", () => {
    expect(paint(undefined, MON, 1, EVERY, "math", subjects)).toEqual({
      kind: "put",
      subject: math,
    });
    expect(paint(filled(math), MON, 1, EVERY, "english", subjects).kind).toBe("put");
  });

  it("empties a slot with the eraser, or by tapping the same class again", () => {
    expect(paint(filled(math), MON, 1, EVERY, ERASER, subjects)).toEqual({
      kind: "erase",
      entryIds: ["e1"],
    });
    expect(paint(filled(math), MON, 1, EVERY, "math", subjects)).toEqual({
      kind: "erase",
      entryIds: ["e1"],
    });
    // A class drawn ahead of the server's answer is not the server's to delete yet.
    expect(paint(filled(math, "pending-1-1-1"), MON, 1, EVERY, ERASER, subjects).kind).toBe(
      "nothing",
    );
    expect(paint(undefined, MON, 1, EVERY, ERASER, subjects).kind).toBe("nothing");
  });

  it("asks for a subject when there is none to paint with", () => {
    expect(paint(undefined, MON, 1, EVERY, undefined, [])).toEqual({ kind: "needSubject" });
  });

  it("draws a pending class that is told apart from the server's", () => {
    const pending = pendingEntry("t1", MON, 2, A, math);
    expect(isPending(pending)).toBe(true);
    expect(entryFor(slots([pending]).get(slotKey(MON, 2)), A)?.subject).toBe(math);
    expect(isPending({ id: "0193" })).toBe(false);
  });
});
