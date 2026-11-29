import { type ColorName, type Colors, colors } from "../tokens";

/**
 * The account's colours without any colour maths: what is stored, what is
 * valid, whether it is the shipped look. Every signed-in page reads this
 * (`@tokuly/core/theme/account`); the maths that turns an accent into brand
 * tokens (`./accent`, culori) is only needed when the look is not the
 * shipped one.
 */

/** The colour the design ships with; choosing it removes the override. */
export const DEFAULT_ACCENT = "#7c5cff";

/**
 * Custom themes: the colours an account recoloured with the theme editor,
 * over the design tokens (`@tokuly/core/tokens`). Only the tokens that differ
 * are kept, per theme; the account's settings store them
 * (`AppearanceSettings.custom_colors`) and a theme file carries them between
 * accounts.
 */
export type ThemeName = "light" | "dark";
export type ThemeColors = Record<ThemeName, Partial<Colors>>;

export const NO_CUSTOM_COLORS: ThemeColors = { light: {}, dark: {} };

/** The tokens the editor offers, in groups (names are `appearance.editor.groups.<group>`). */
export const TOKEN_GROUPS = [
  { group: "surfaces", tokens: ["bg", "surface", "surface-2", "surface-3", "line", "shadow"] },
  { group: "text", tokens: ["ink", "ink-soft", "ink-faint"] },
  { group: "brand", tokens: ["brand", "brand-strong", "brand-soft", "on-brand"] },
  { group: "fills", tokens: ["lime", "pink", "sky", "sun", "coral", "mint"] },
  { group: "states", tokens: ["danger", "success", "live"] },
] as const satisfies readonly { group: string; tokens: readonly ColorName[] }[];

/** The tokens an accent colour sets; choosing an accent hands them back to it. */
export const BRAND_TOKENS: readonly ColorName[] = [
  "brand",
  "brand-strong",
  "brand-soft",
  "on-brand",
];

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

/**
 * The known tokens with a valid colour (lower case), from anything (stored
 * settings, a file). With `base`, a colour equal to the base one is dropped:
 * it is not a change.
 */
export function cleanColors(value: unknown, base?: Colors): Partial<Colors> {
  if (!value || typeof value !== "object") return {};
  const clean: Partial<Colors> = {};
  // In the tokens' own order, whatever order they came in: equal colours make equal JSON.
  for (const name of Object.keys(colors.light) as ColorName[]) {
    const color: unknown = Object.hasOwn(value, name)
      ? (value as Record<string, unknown>)[name]
      : null;
    if (typeof color !== "string" || !isHexColor(color)) continue;
    const lower = color.toLowerCase();
    if (base?.[name] !== lower) clean[name] = lower;
  }
  return clean;
}

/** `custom` without the tokens an accent colour sets. */
export function withoutBrand(custom: ThemeColors): ThemeColors {
  const drop = (theme: Partial<Colors>) =>
    Object.fromEntries(
      Object.entries(theme).filter(([name]) => !BRAND_TOKENS.includes(name as ColorName)),
    ) as Partial<Colors>;
  return { light: drop(custom.light), dark: drop(custom.dark) };
}

export function hasCustomColors(custom: ThemeColors): boolean {
  return Object.keys(custom.light).length > 0 || Object.keys(custom.dark).length > 0;
}

// ── The account's colours ───────────────────────────────────────────

/**
 * What an account looks like, from its appearance settings: the brand
 * tokens of its accent colour, then what it recoloured in the theme editor.
 * Every app applies these, each in its own way.
 */
export interface AccountColors {
  accent: string;
  custom: ThemeColors;
}

export const DEFAULT_COLORS: AccountColors = { accent: DEFAULT_ACCENT, custom: NO_CUSTOM_COLORS };

/**
 * The colours of an account's appearance settings (`AppearanceSettings`),
 * kept only where valid: a `#rrggbb` accent, known tokens with `#rrggbb`
 * colours.
 */
export function accountColors(appearance: {
  accentColor: string;
  customColors?: unknown;
}): AccountColors {
  const accent = appearance.accentColor.toLowerCase();
  const themes = (
    appearance.customColors && typeof appearance.customColors === "object"
      ? appearance.customColors
      : {}
  ) as Partial<Record<ThemeName, unknown>>;
  return {
    accent: isHexColor(accent) ? accent : DEFAULT_ACCENT,
    custom: { light: cleanColors(themes.light), dark: cleanColors(themes.dark) },
  };
}

export function isDefaultColors({ accent, custom }: AccountColors): boolean {
  return accent === DEFAULT_ACCENT && !hasCustomColors(custom);
}
