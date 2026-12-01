import { Settings } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

export default [
  {
    id: "settings",
    section: "me",
    order: 30,
    href: "/settings",
    label: () => i18n.t("mobile:settings.title"),
    icon: Settings,
    tint: "mint",
  },
] satisfies HubEntry[];
