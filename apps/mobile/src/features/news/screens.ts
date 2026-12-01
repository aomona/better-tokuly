import i18n from "#/lib/i18n";
import type { ScreenEntry } from "#/seams/screens";

export default [
  { name: "news/index", options: () => ({ title: i18n.t("news:title") }) },
  { name: "news/[id]", options: () => ({ title: i18n.t("news:article.title") }) },
  { name: "news/sources", options: () => ({ title: i18n.t("news:sources.title") }) },
  { name: "news/interests", options: () => ({ title: i18n.t("news:interests.title") }) },
] satisfies ScreenEntry[];
