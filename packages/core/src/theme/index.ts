import { type ColorName, type Colors, colors } from "../tokens";
import { accentTokens } from "./accent";
import { type AccountColors, DEFAULT_ACCENT, type ThemeName } from "./account";
import { contrastRatio as colorContrast, luminance as colorLuminance } from "./color";

export { ACCENTS, type AccentTokens, accentTokens } from "./accent";
export * from "./account";

/** A theme as the app shows it before the theme editor: the shipped colours with the accent's brand. */
export function baseColors(accent: string, theme: ThemeName): Colors {
  if (accent === DEFAULT_ACCENT) return colors[theme];
  const brand = accentTokens(accent)[theme];
  return {
    ...colors[theme],
    brand: brand.brand,
    "brand-strong": brand.brandStrong,
    "brand-soft": brand.brandSoft,
    "on-brand": brand.onBrand,
  };
}

/** Every token of a theme as the account sees it. */
export function themeColors({ accent, custom }: AccountColors, theme: ThemeName): Colors {
  return { ...baseColors(accent, theme), ...custom[theme] };
}

// ── Contrast ────────────────────────────────────────────────────────

/** WCAG relative luminance of a #rrggbb colour, 0 (black) … 1 (white). */
export const luminance = (hex: string): number => colorLuminance(hex);

/** WCAG contrast ratio of two #rrggbb colours, 1 … 21. */
export const contrastRatio = (a: string, b: string): number => colorContrast(a, b);

/** WCAG AA (SC 1.4.3) for text below 18.66px bold / 24px regular. */
export const AA_TEXT = 4.5;

/**
 * Text on the backgrounds it is set on, each at the WCAG AA ratio it needs.
 * Every pair carries small text somewhere, so every pair needs 4.5:1:
 * `ink` and `ink-soft` everywhere; `ink-faint` (times, counts, hints,
 * placeholders) on the page, cards and fields, while on `surface-3` it is
 * only icons; `on-brand` on `brand` in buttons, badges and the selected
 * navigation label; `brand` on `surface` in links, chips and 10–14px
 * labels. AA's 3:1 is for text at 18.66px bold / 24px and for icons only,
 * and no pair here is used only that way.
 */
export const CONTRAST_CHECKS = [
  ...(["ink", "ink-soft"] as const).flatMap((text) =>
    (["bg", "surface", "surface-2", "surface-3"] as const).map((on) => ({
      text,
      on,
      min: AA_TEXT,
    })),
  ),
  ...(["bg", "surface", "surface-2"] as const).map((on) => ({
    text: "ink-faint" as const,
    on,
    min: AA_TEXT,
  })),
  { text: "on-brand", on: "brand", min: AA_TEXT },
  { text: "brand", on: "surface", min: AA_TEXT },
] as const satisfies readonly { text: ColorName; on: ColorName; min: number }[];

export interface ContrastProblem {
  text: ColorName;
  on: ColorName;
  ratio: number;
  min: number;
}

/** The pairs of `CONTRAST_CHECKS` that `theme` (every token) leaves below AA. */
export function contrastProblems(theme: Colors): ContrastProblem[] {
  return CONTRAST_CHECKS.flatMap(({ text, on, min }) => {
    const ratio = contrastRatio(theme[text], theme[on]);
    return ratio < min ? [{ text, on, ratio, min }] : [];
  });
}
