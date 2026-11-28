import { Columns3 } from "lucide-react";
import type { PaletteCommand } from "#/seams/commands";
import { DECK_COLUMN_KINDS } from "#/seams/deck";
import { deckOffered, WIDE_ENOUGH } from "./deck-store";

const KEYWORDS = ["deck", "デッキ", "column", "カラム", "列"];

/** The deck from the quick search: open it anywhere it fits, add any column once it is on. */
export default [
  {
    id: "deck-open",
    label: "deck:command.open",
    icon: Columns3,
    tint: "bg-sky",
    keywords: KEYWORDS,
    available: () => window.matchMedia(WIDE_ENOUGH).matches,
    href: "/deck",
  },
  ...DECK_COLUMN_KINDS.map(
    (kind): PaletteCommand => ({
      id: `deck-add-${kind.kind}`,
      label: kind.label,
      hint: "deck:command.add",
      icon: kind.icon,
      tint: kind.tint,
      keywords: KEYWORDS,
      available: deckOffered,
      href: `/deck?add=${encodeURIComponent(kind.kind)}`,
    }),
  ),
] satisfies PaletteCommand[];
