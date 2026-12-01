import { Search } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** さがす: people, notes, tags, shorts and videos, with the person's own recent searches. */
export default [
  {
    id: "search",
    section: "out",
    order: 5,
    href: "/search",
    label: () => i18n.t("search:title"),
    icon: Search,
    tint: "sky",
  },
] satisfies HubEntry[];
