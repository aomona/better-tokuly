import {
  convertLrgbToRgb,
  convertRgbToLrgb,
  formatHex,
  interpolate,
  interpolatorLinear,
  parseHex,
  type Rgb,
  useMode,
  wcagContrast,
  wcagLuminance,
} from "culori/fn";

/*
 * The colour maths of themes, from culori: sRGB, and the linear sRGB the
 * WCAG luminance is computed in. Themes are #rrggbb only, so the two modes
 * are registered without culori's CSS parsers (`modeRgb` brings every
 * syntax and the named colours): this runs in the chunk every signed-in
 * page loads.
 */
const channels = ["r", "g", "b", "alpha"];
const linear = {
  r: interpolatorLinear,
  g: interpolatorLinear,
  b: interpolatorLinear,
  alpha: interpolatorLinear,
};
// `@types/culori` types `useMode` for culori's own definitions only.
useMode({ mode: "rgb", channels, interpolate: linear, parse: [] } as never);
useMode({
  mode: "lrgb",
  channels,
  interpolate: linear,
  parse: [],
  toMode: { rgb: convertLrgbToRgb },
  fromMode: { rgb: convertRgbToLrgb },
} as never);

export type { Rgb };

/** A #rrggbb colour as sRGB channels. */
export const rgb = (hex: string): Rgb => parseHex(hex) ?? { mode: "rgb", r: 0, g: 0, b: 0 };

/** sRGB channels as #rrggbb, each rounded to the nearest of 256 steps. */
export const hex = (color: Rgb): string => formatHex(color);

/** `amount` of `b` mixed into `a` in sRGB (0 = all `a`, 1 = all `b`). */
export const mix = (a: Rgb, b: Rgb, amount: number): Rgb =>
  interpolate([a, b], "rgb")(amount) as Rgb;

/** WCAG relative luminance, 0 (black) … 1 (white). */
export const luminance = (color: Rgb | string): number =>
  wcagLuminance(typeof color === "string" ? rgb(color) : color);

/** WCAG contrast ratio, 1 … 21. */
export const contrastRatio = (a: Rgb | string, b: Rgb | string): number =>
  wcagContrast(typeof a === "string" ? rgb(a) : a, typeof b === "string" ? rgb(b) : b);
