import { UsersRound } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** Communities: the caller's own, finding more, and what waits in them. */
export default [
  {
    id: "community",
    section: "play",
    order: 35,
    href: "/communities",
    label: () => i18n.t("community:title"),
    icon: UsersRound,
    tint: "mint",
    badge: "community",
  },
] satisfies HubEntry[];
