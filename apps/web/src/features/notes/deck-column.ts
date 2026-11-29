import { AtSign, Globe, Hash, House, ListChecks, Radio, Users } from "lucide-react";
import { onDemand } from "#/components/on-demand";
import type { DeckColumnKind, DeckDetailKind } from "#/seams/deck";

/** The timelines of notes, as deck columns. */
export default [
  {
    kind: "notes-home",
    order: 10,
    label: "deck:columns.notes-home",
    icon: House,
    tint: "bg-lime",
    Body: onDemand(() => import("./deck-columns").then((module) => module.HomeColumn), "notice"),
  },
  {
    kind: "notes-following",
    order: 12,
    label: "deck:columns.notes-following",
    icon: Users,
    tint: "bg-mint",
    Body: onDemand(
      () => import("./deck-columns").then((module) => module.FollowingColumn),
      "notice",
    ),
  },
  {
    kind: "notes-global",
    order: 14,
    label: "deck:columns.notes-global",
    icon: Globe,
    tint: "bg-sky",
    Body: onDemand(() => import("./deck-columns").then((module) => module.GlobalColumn), "notice"),
  },
  {
    kind: "notes-mentions",
    order: 30,
    label: "deck:columns.notes-mentions",
    icon: AtSign,
    tint: "bg-pink",
    Body: onDemand(
      () => import("./deck-columns").then((module) => module.MentionsColumn),
      "notice",
    ),
  },
  {
    kind: "notes-hashtag",
    order: 40,
    label: "deck:columns.notes-hashtag",
    icon: Hash,
    tint: "bg-sun",
    Body: onDemand(() => import("./deck-columns").then((module) => module.HashtagColumn), "notice"),
    Picker: onDemand(
      () => import("./deck-columns").then((module) => module.HashtagPicker),
      "notice",
    ),
  },
  {
    kind: "notes-list",
    order: 42,
    label: "deck:columns.notes-list",
    icon: ListChecks,
    tint: "bg-sky",
    Body: onDemand(() => import("./deck-columns").then((module) => module.ListColumn), "notice"),
    Picker: onDemand(() => import("./deck-columns").then((module) => module.ListPicker), "notice"),
  },
  {
    kind: "notes-antenna",
    order: 44,
    label: "deck:columns.notes-antenna",
    icon: Radio,
    tint: "bg-lime",
    Body: onDemand(() => import("./deck-columns").then((module) => module.AntennaColumn), "notice"),
    Picker: onDemand(
      () => import("./deck-columns").then((module) => module.AntennaPicker),
      "notice",
    ),
  },
] satisfies DeckColumnKind[];

/** A note opened from a column opens inside it. */
export const details = [
  {
    route: "/_app/notes/$noteId",
    Body: onDemand(() => import("./deck-details").then((module) => module.NoteDetail), "notice"),
  },
] satisfies DeckDetailKind[];
