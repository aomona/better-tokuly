import { create, plans } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { calendarKindOf, entriesByDay, entryTitle } from "./calendar";

const entry = (init: Parameters<typeof create<typeof plans.CalendarEntrySchema>>[1]) =>
  create(plans.CalendarEntrySchema, init);

describe("the calendar", () => {
  it("names an entry by its title, else by the server's description", () => {
    expect(entryTitle(entry({ title: "文化祭" }), "ja")).toBe("文化祭");
    const birthday = entry({ label: { ja: "あおいの誕生日", en: "Aoi's birthday" } });
    expect([entryTitle(birthday, "ja"), entryTitle(birthday, "en")]).toEqual([
      "あおいの誕生日",
      "Aoi's birthday",
    ]);
  });

  it("draws each kind in its own way, and anything unknown as a plan", () => {
    expect(calendarKindOf(entry({ kind: plans.CalendarEntryKind.BIRTHDAY }))).toMatchObject({
      key: "birthday",
      emoji: "🎂",
    });
    expect(calendarKindOf(entry({ kind: 99 as plans.CalendarEntryKind })).key).toBe("plan");
  });

  it("groups a month by day, keeping each day's order", () => {
    const byDay = entriesByDay([
      entry({ date: "2026-12-05", title: "a" }),
      entry({ date: "2026-12-24", title: "b" }),
      entry({ date: "2026-12-05", title: "c" }),
    ]);
    expect(byDay.get("2026-12-05")?.map((item) => item.title)).toEqual(["a", "c"]);
    expect(byDay.get("2026-12-06")).toBeUndefined();
  });
});
