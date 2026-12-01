import { plans } from "@tokuly/api";
import { canWork, isHostLike } from "./plan";

/** The two lists of a plan's checklist: 持ち物 and やること. */
export type ChecklistKindKey = "bring" | "todo";

export const CHECKLIST_KINDS: Record<ChecklistKindKey, plans.ChecklistKind> = {
  bring: plans.ChecklistKind.BRING,
  todo: plans.ChecklistKind.TODO,
};

export const checklistKindKey = (kind: plans.ChecklistKind): ChecklistKindKey =>
  kind === plans.ChecklistKind.TODO ? "todo" : "bring";

/** The items of one list, in the plan's order. */
export const checklistItems = (plan: plans.Plan, kind: ChecklistKindKey): plans.ChecklistItem[] =>
  plan.checklist.filter((item) => checklistKindKey(item.kind) === kind);

/** How many items of one list are not done yet. */
export const openItemCount = (plan: plans.Plan, kind: ChecklistKindKey): number =>
  checklistItems(plan, kind).filter((item) => !item.done).length;

/** What the caller may do with an item beyond ticking it and taking it on. */
export type ChecklistAction = "release" | "edit" | "move" | "delete";

/**
 * Whoever took an item on, or a host, can let it go; whoever wrote it, or a
 * host, can rewrite, move and delete it. Nothing while the caller cannot work
 * on the plan (`canWork`).
 */
export function checklistActions(
  plan: plans.Plan,
  item: plans.ChecklistItem,
  myId: string,
): ChecklistAction[] {
  if (!canWork(plan)) return [];
  const host = isHostLike(plan);
  const actions: ChecklistAction[] = [];
  if (item.claimedByUserId && (item.claimedByUserId === myId || host)) actions.push("release");
  if (item.createdByUserId === myId || host) actions.push("edit", "move", "delete");
  return actions;
}

/** The other list, where "move" puts an item. */
export const otherChecklistKind = (kind: plans.ChecklistKind): plans.ChecklistKind =>
  kind === plans.ChecklistKind.TODO ? plans.ChecklistKind.BRING : plans.ChecklistKind.TODO;

/** An item as it looks once the caller ticked it or took it on, before the server answers. */
export function withMyChange(
  item: plans.ChecklistItem,
  change: { done?: boolean; claimed?: boolean },
  myId: string,
): plans.ChecklistItem {
  if (change.done !== undefined)
    return { ...item, done: change.done, doneByUserId: change.done ? myId : "" };
  if (change.claimed !== undefined) return { ...item, claimedByUserId: change.claimed ? myId : "" };
  return item;
}
