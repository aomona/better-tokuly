import { Zap } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

export default [
  {
    id: "moments",
    section: "play",
    order: 5,
    href: "/moments",
    label: () => i18n.t("moments:title"),
    icon: Zap,
    tint: "sun",
  },
] satisfies HubEntry[];
