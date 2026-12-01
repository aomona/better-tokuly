import i18n from "#/lib/i18n";
import type { ScreenEntry } from "#/seams/screens";

export default [
  { name: "wallet/index", options: () => ({ title: i18n.t("wallet:title") }) },
  { name: "wallet/history", options: () => ({ title: i18n.t("wallet:history.title") }) },
  { name: "wallet/buy", options: () => ({ title: i18n.t("wallet:shop.title") }) },
  { name: "wallet/purchases/index", options: () => ({ title: i18n.t("wallet:purchases.title") }) },
  {
    name: "wallet/purchases/[purchaseId]",
    options: () => ({ title: i18n.t("wallet:purchases.detailTitle") }),
  },
  { name: "wallet/limit", options: () => ({ title: i18n.t("wallet:limit.title") }) },
] satisfies ScreenEntry[];
