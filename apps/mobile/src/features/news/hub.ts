import i18n from "#/lib/i18n";
import type { HubEntry } from "#/seams/hub";

/** News: articles ranked for the reader, by tag and source. */
export default [
  { id: "news", order: 26, href: "/news", label: () => i18n.t("news:title") },
] satisfies HubEntry[];
