import { onDemand } from "#/components/on-demand";
import type { DeckColumnKind, DeckDetailKind } from "#/seams/deck";

/** Profiles are no column of their own. */
export default [] satisfies DeckColumnKind[];

/** A profile opened from a column opens inside it. */
export const details = [
  {
    route: "/_app/u/$handle",
    Body: onDemand(() => import("./deck-details").then((module) => module.ProfileDetail), "notice"),
  },
] satisfies DeckDetailKind[];
