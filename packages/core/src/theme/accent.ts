/**
 * The accent colour of an account: the brand tokens it gives each theme
 * (`baseColors` puts them in).
 */
import { DEFAULT_ACCENT } from "./account";
import { hex, luminance, mix, rgb } from "./color";

/** Colours offered in the settings; all are readable as text on a light surface. Names are `appearance.accent.colors.<id>`. */
export const ACCENTS = [
  { id: "violet", color: DEFAULT_ACCENT },
  { id: "pink", color: "#ec3f8c" },
  { id: "coral", color: "#f0553a" },
  { id: "orange", color: "#e07a00" },
  { id: "green", color: "#12a36b" },
  { id: "teal", color: "#0e9aa7" },
  { id: "blue", color: "#2f7df6" },
  { id: "ink", color: "#4a4266" },
] as const;

const WHITE = rgb("#ffffff");
const BLACK = rgb("#000000");
/** A colour at most this light has a 4.5:1 contrast with white: white text on it, and it as text on white. */
const LIGHT_THEME_MAX_LUMINANCE = 1.05 / 4.5 - 0.05;
/** The dark theme's page background. */
const NIGHT = rgb("#0d0b14");
/** A colour at least this light has a 4.5:1 contrast against the dark theme's surfaces. */
const DARK_THEME_MIN_LUMINANCE = 0.24;

export interface AccentTokens {
  brand: string;
  brandStrong: string;
  brandSoft: string;
  onBrand: string;
}

/**
 * The brand tokens for an accent colour, per theme. Light: the colour,
 * deepened only as far as small text needs (4.5:1 for white text on it and
 * for it as text on white), with white text on it. Dark: a lighter tint (as
 * the shipped palette does) with dark text on it.
 */
export function accentTokens(color: string): { light: AccentTokens; dark: AccentTokens } {
  const accent = rgb(color);
  // Lightened until it reads as text on the dark surfaces, however deep the colour is.
  let lightening = 0.25;
  while (luminance(mix(accent, WHITE, lightening)) < DARK_THEME_MIN_LUMINANCE && lightening < 1)
    lightening += 0.05;
  const tint = mix(accent, WHITE, lightening);
  // In steps of 1%, on the colour as it is written (#rrggbb), so the default comes out as shipped.
  let deepening = 0;
  const deepened = () => rgb(hex(mix(accent, BLACK, deepening)));
  while (luminance(deepened()) > LIGHT_THEME_MAX_LUMINANCE && deepening < 1) deepening += 0.01;
  const brand = deepened();
  return {
    light: {
      brand: hex(brand),
      brandStrong: hex(mix(brand, BLACK, 0.22)),
      brandSoft: hex(mix(accent, WHITE, 0.84)),
      onBrand: "#ffffff",
    },
    dark: {
      brand: hex(tint),
      brandStrong: hex(mix(tint, WHITE, 0.3)),
      brandSoft: hex(mix(accent, NIGHT, 0.72)),
      onBrand: luminance(tint) > 0.2 ? "#120c2b" : "#ffffff",
    },
  };
}
