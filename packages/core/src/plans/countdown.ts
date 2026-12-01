import type { i18n as I18n } from "i18next";

const t = (i18n: I18n, key: string, options?: Record<string, unknown>) =>
  i18n.t(key, { ns: "plans", ...options });

/** The parts of a countdown's big line: a lead-in, the number, and a unit ("あと" "33" "日"). */
export function countdownParts(
  i18n: I18n,
  daysLeft: number,
): { lead: string; number: string; unit: string } {
  if (daysLeft === 0) return { lead: "", number: t(i18n, "countdown.today"), unit: "" };
  if (daysLeft > 0)
    return {
      lead: t(i18n, "countdown.leftLead"),
      number: String(daysLeft),
      unit: daysLeft === 1 ? t(i18n, "countdown.leftUnitOne") : t(i18n, "countdown.leftUnit"),
    };
  return {
    lead: "",
    number: String(-daysLeft),
    unit: daysLeft === -1 ? t(i18n, "countdown.agoUnitOne") : t(i18n, "countdown.agoUnit"),
  };
}

/** Starting points for a new countdown: an emoji and a title to build on. */
export const COUNTDOWN_PRESETS = [
  { emoji: "📝", key: "exam" },
  { emoji: "🏮", key: "festival" },
  { emoji: "🎤", key: "concert" },
  { emoji: "🎂", key: "birthday" },
  { emoji: "✈️", key: "trip" },
  { emoji: "🎓", key: "graduation" },
] as const;

/** Card colours (theme classes both apps share) for countdowns and counters, picked from the ID so each keeps its own. */
const TINTS = [
  "bg-lime",
  "bg-sun",
  "bg-sky",
  "bg-pink text-white",
  "bg-mint",
  "bg-coral text-white",
] as const;

export function tintOf(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  const tint = TINTS[hash % TINTS.length] ?? TINTS[0];
  return tint.includes("text-") ? tint : `${tint} text-[#17122b]`;
}

/** Whether a tint is a light one, written on in dark ink. */
export function tintIsLight(tint: string): boolean {
  return !tint.includes("text-white");
}
