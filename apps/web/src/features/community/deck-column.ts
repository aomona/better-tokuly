import { UsersRound } from "lucide-react";
import { onDemand } from "#/components/on-demand";
import type { DeckColumnKind } from "#/seams/deck";

/** A community's newest threads, as a deck column. */
export default [
  {
    kind: "community-threads",
    order: 55,
    label: "deck:columns.community-threads",
    icon: UsersRound,
    tint: "bg-sun",
    Body: onDemand(() => import("./deck-threads").then((module) => module.ThreadsColumn), "notice"),
    Picker: onDemand(
      () => import("./deck-threads").then((module) => module.CommunityPicker),
      "notice",
    ),
  },
] satisfies DeckColumnKind[];
