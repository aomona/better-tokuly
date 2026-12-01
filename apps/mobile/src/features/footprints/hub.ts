import { Footprints } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** Footprints: how much of the map the account has uncovered, its levels and the ranking. */
export default [
  {
    id: "footprints",
    section: "out",
    order: 10,
    href: "/footprints",
    label: () => i18n.t("footprints:title"),
    icon: Footprints,
    tint: "lime",
  },
] satisfies HubEntry[];
