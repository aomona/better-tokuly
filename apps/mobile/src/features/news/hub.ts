import { Newspaper } from "lucide-react-native";
import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** News: articles ranked for the reader, by tag and source. */
export default [
  {
    id: "news",
    section: "make",
    order: 80,
    href: "/news",
    label: () => i18n.t("news:title"),
    icon: Newspaper,
    tint: "coral",
  },
] satisfies HubEntry[];
