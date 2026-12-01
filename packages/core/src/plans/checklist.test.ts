import { create, plans } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  checklistActions,
  checklistItems,
  openItemCount,
  otherChecklistKind,
  withMyChange,
} from "./checklist";

const item = (init: Parameters<typeof create<typeof plans.ChecklistItemSchema>>[1]) =>
  create(plans.ChecklistItemSchema, init);

const PLAN = create(plans.PlanSchema, {
  id: "p1",
  status: plans.PlanStatus.ACTIVE,
  myRole: plans.PlanRole.GUEST,
  myRsvp: plans.Rsvp.GOING,
  checklist: [
    item({ id: "a", kind: plans.ChecklistKind.BRING, text: "レジャーシート" }),
    item({ id: "b", kind: plans.ChecklistKind.TODO, text: "お店の予約" }),
    item({ id: "c", kind: plans.ChecklistKind.BRING, text: "お菓子", done: true }),
  ],
});

describe("the checklist", () => {
  it("splits the items into the two lists and counts what is left", () => {
    expect(checklistItems(PLAN, "bring").map((each) => each.id)).toEqual(["a", "c"]);
    expect(checklistItems(PLAN, "todo").map((each) => each.id)).toEqual(["b"]);
    expect(openItemCount(PLAN, "bring")).toBe(1);
    expect(openItemCount(PLAN, "todo")).toBe(1);
  });

  it("lets whoever wrote an item or a host change it, and whoever took it on let it go", () => {
    const mine = item({ createdByUserId: "me", claimedByUserId: "me" });
    expect(checklistActions(PLAN, mine, "me")).toEqual(["release", "edit", "move", "delete"]);
    const theirs = item({ createdByUserId: "yui", claimedByUserId: "yui" });
    expect(checklistActions(PLAN, theirs, "me")).toEqual([]);
    const host = { ...PLAN, myRole: plans.PlanRole.HOST };
    expect(checklistActions(host, theirs, "me")).toEqual(["release", "edit", "move", "delete"]);
  });

  it("offers nothing to someone who is not going", () => {
    const maybe = { ...PLAN, myRsvp: plans.Rsvp.MAYBE };
    expect(checklistActions(maybe, item({ createdByUserId: "me" }), "me")).toEqual([]);
  });

  it("moves an item to the other list", () => {
    expect(otherChecklistKind(plans.ChecklistKind.BRING)).toBe(plans.ChecklistKind.TODO);
    expect(otherChecklistKind(plans.ChecklistKind.TODO)).toBe(plans.ChecklistKind.BRING);
  });

  it("draws a tick or a claim before the server answers", () => {
    const open = item({ id: "a" });
    expect(withMyChange(open, { done: true }, "me")).toMatchObject({
      done: true,
      doneByUserId: "me",
    });
    expect(withMyChange(open, { claimed: true }, "me").claimedByUserId).toBe("me");
    expect(
      withMyChange({ ...open, claimedByUserId: "me" }, { claimed: false }, "me"),
    ).toMatchObject({ claimedByUserId: "" });
  });
});
