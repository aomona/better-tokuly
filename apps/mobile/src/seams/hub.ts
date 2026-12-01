import { HUB_SECTIONS, type HubSectionId } from "@tokuly/core/hub";
import type { ColorName } from "@tokuly/core/tokens";
import type { Href } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import hub from "#/generated/seams/hub";

/**
 * Hub entries: the way into every area that has no tab, from the last tab
 * (the own profile, `app/(app)/(tabs)/me.tsx`).
 *
 * A feature default-exports its entries from `src/features/<area>/hub.ts`:
 *
 *   export default [
 *     {
 *       id: "settings",
 *       section: "me",
 *       order: 30,
 *       href: "/settings",
 *       label: () => i18n.t("mobile:settings.title"),
 *       icon: Settings,
 *       tint: "mint",
 *     },
 *   ] satisfies HubEntry[];
 *
 * Sections, and an area's place and tint in them, follow the web's hub
 * (`apps/web/src/features/<area>/hub.tsx`).
 *
 * An area without a tab loses nothing that waits for the person: an entry
 * names its count (`badge`), and the hub's tab shows the sum (`HUB_BADGE`).
 */
export interface HubEntry {
  /** Unique across the app: the area's name, or `<area>-<what>`. The button's test ID is `me-<id>`. */
  id: string;
  /** The named group of the hub the entry belongs to. */
  section: HubSectionId;
  /** Position inside the section, ascending. Leave gaps (10, 20, …). */
  order: number;
  href: Href;
  /** The entry's name in the current language. */
  label(): string;
  icon: LucideIcon;
  /** Fill of the icon's bubble: one of the bright colours, ink on it. */
  tint: Extract<ColorName, "lime" | "sky" | "sun" | "mint" | "pink" | "coral">;
  /** Key of the count to show on the entry (`#/seams/badges`): what waits behind it. */
  badge?: string;
}

/** Every entry, by section and order. */
export const HUB_ENTRIES: HubEntry[] = hub
  .flat()
  .sort(
    (a, b) =>
      HUB_SECTIONS.indexOf(a.section) - HUB_SECTIONS.indexOf(b.section) ||
      a.order - b.order ||
      a.id.localeCompare(b.id),
  );

/** The entries grouped by section, empty sections left out. */
export const HUB_SECTION_ENTRIES: { id: HubSectionId; entries: HubEntry[] }[] = HUB_SECTIONS.map(
  (id) => ({ id, entries: HUB_ENTRIES.filter((entry) => entry.section === id) }),
).filter((section) => section.entries.length > 0);

/** The badge key of the hub's tab: everything that waits behind the entries, added up. */
export const HUB_BADGE = "hub";

export function waitingInHub(counts: Record<string, number>): number {
  return HUB_ENTRIES.reduce(
    (sum, entry) => sum + (entry.badge ? (counts[entry.badge] ?? 0) : 0),
    0,
  );
}
