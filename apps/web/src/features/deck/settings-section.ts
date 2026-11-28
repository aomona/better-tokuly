import { Columns3 } from "lucide-react";
import type { SettingsSection } from "#/seams/settings";
import { useWideEnough } from "./deck-store";

/** The row of `/settings` that turns the deck on: only where there is room for it. */
export default {
  id: "deck",
  order: 65,
  to: "/settings/deck",
  icon: Columns3,
  tint: "bg-sky text-[#17122b]",
  title: "deck:settingsRow.title",
  hint: "deck:settingsRow.hint",
  useHidden: () => !useWideEnough(),
} satisfies SettingsSection;
