import { type common, plans } from "@tokuly/api";
import type { TFunction } from "i18next";

/** The server's text in the language on show. */
export function localized(text: common.LocalizedText | undefined, language: string): string {
  if (!text) return "";
  return (language.startsWith("ja") ? text.ja : text.en) || text.ja || text.en;
}

/** "今日！", "あした", "あと3日" for a day that lies ahead. */
export function inDaysText(days: number, t: TFunction<"plans">): string {
  return days <= 0
    ? t("countdown.today")
    : days === 1
      ? t("plan.tomorrow")
      : t("plan.inDays", { count: days });
}

/** "ともだち記念日" / "カップル記念日", or the name the two gave it. */
export function anniversaryTitle(anniversary: plans.Anniversary, t: TFunction<"plans">): string {
  return (
    anniversary.title ||
    (anniversary.kind === plans.AnniversaryKind.COUPLE ? t("anniv.couple") : t("anniv.friendship"))
  );
}

export function anniversaryEmoji(anniversary: plans.Anniversary): string {
  return anniversary.emoji || (anniversary.kind === plans.AnniversaryKind.COUPLE ? "💞" : "🤝");
}
