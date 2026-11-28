import { Bell } from "lucide-react";
import { onDemand } from "#/components/on-demand";
import type { DeckColumnKind } from "#/seams/deck";

/** The inbox, as a deck column. */
export default [
  {
    kind: "notifications",
    order: 20,
    label: "deck:columns.notifications",
    icon: Bell,
    tint: "bg-pink",
    Body: onDemand(() => import("./deck-inbox").then((module) => module.InboxColumn), "notice"),
  },
] satisfies DeckColumnKind[];
