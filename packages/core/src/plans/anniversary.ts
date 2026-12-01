import { plans } from "@tokuly/api";
import type { i18n as I18n } from "i18next";

const t = (i18n: I18n, key: string, options?: Record<string, unknown>) =>
  i18n.t(key, { ns: "plans", ...options });

/** "今日！", "あした", "あと3日" for a day that lies ahead. */
export function inDaysText(i18n: I18n, days: number): string {
  return days <= 0
    ? t(i18n, "countdown.today")
    : days === 1
      ? t(i18n, "plan.tomorrow")
      : t(i18n, "plan.inDays", { count: days });
}

/** "ともだち記念日" / "カップル記念日", or the name the two gave it. */
export function anniversaryTitle(i18n: I18n, anniversary: plans.Anniversary): string {
  return (
    anniversary.title ||
    (anniversary.kind === plans.AnniversaryKind.COUPLE
      ? t(i18n, "anniv.couple")
      : t(i18n, "anniv.friendship"))
  );
}

export function anniversaryEmoji(anniversary: plans.Anniversary): string {
  return anniversary.emoji || (anniversary.kind === plans.AnniversaryKind.COUPLE ? "💞" : "🤝");
}

/** The picture of a milestone: 💯 for a round number of days, 🌗 half a year, 🎂 a year. */
export function milestoneEmoji(milestone: plans.Milestone): string {
  return milestone.kind === plans.MilestoneKind.DAYS
    ? "💯"
    : milestone.kind === plans.MilestoneKind.HALF_YEAR
      ? "🌗"
      : "🎂";
}
