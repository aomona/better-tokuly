import { Smile } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** スタンプ: the store, and the packs in the picker. */
export default [
  {
    id: "stamps",
    section: "make",
    order: 10,
    href: "/stamps",
    label: () => i18n.t("stamps:title"),
    icon: Smile,
    tint: "sun",
  },
] satisfies HubEntry[];
