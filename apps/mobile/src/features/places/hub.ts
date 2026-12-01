import { MapPinned } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** Places: the own ones, the saved ones, finding more. */
export default [
  {
    id: "places",
    section: "out",
    order: 30,
    href: "/places",
    label: () => i18n.t("places:title"),
    icon: MapPinned,
    tint: "mint",
  },
] satisfies HubEntry[];
