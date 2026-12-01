import { Trophy } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** Quests: the level, today's missions and the badges, with the rewards waiting to be collected. */
export default [
  {
    id: "quest",
    section: "play",
    order: 15,
    href: "/quest",
    label: () => i18n.t("quest:title"),
    icon: Trophy,
    tint: "sun",
    badge: "quest",
  },
] satisfies HubEntry[];
