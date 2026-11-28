import { MapPinned } from "lucide-react";
import { onDemand } from "#/components/on-demand";
import type { DeckColumnKind } from "#/seams/deck";

/** Friends on a small live map, as a deck column. */
export default [
  {
    kind: "map-friends",
    order: 60,
    label: "deck:columns.map-friends",
    icon: MapPinned,
    tint: "bg-mint",
    // One live map is plenty: its pins come from the one store of friends' positions.
    single: true,
    Body: onDemand(() => import("./deck-map").then((module) => module.FriendsMapColumn), "notice"),
  },
] satisfies DeckColumnKind[];
