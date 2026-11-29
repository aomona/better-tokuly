import * as v from "valibot";
import { parseJson } from "../stored";
import { cleanColors, type ThemeColors } from "./index";

/**
 * Theme files: an account's custom colours as JSON, to carry them to
 * another account or share them. Apart from the rest of the themes so that
 * reading one (and its schema library) loads only with the theme editor.
 */

const FORMAT = "tokuly-theme";
const VERSION = 1;

/** A theme file: the custom colours as JSON, readable and editable by hand. */
export function themeFile(custom: ThemeColors): string {
  return `${JSON.stringify({ format: FORMAT, version: VERSION, ...custom }, null, 2)}\n`;
}

export type ThemeFileError = "notJson" | "notTheme" | "newerVersion";

/**
 * The colours of a theme file. Unknown tokens and invalid colours are left
 * out (a file from a newer app may name more tokens); `skipped` counts them.
 */
export function parseThemeFile(
  text: string,
): { colors: ThemeColors; skipped: number } | { error: ThemeFileError } {
  const value = parseJson(v.unknown(), text);
  if (value === undefined) return { error: "notJson" };
  const read = v.safeParse(ThemeFileSchema, value);
  if (!read.success) return { error: "notTheme" };
  const file = read.output;
  if (file.version !== undefined && file.version > VERSION) return { error: "newerVersion" };
  const parsed = { light: cleanColors(file.light), dark: cleanColors(file.dark) };
  const given = [file.light, file.dark].reduce<number>(
    (count, theme) => count + (theme && typeof theme === "object" ? Object.keys(theme).length : 0),
    0,
  );
  const kept = Object.keys(parsed.light).length + Object.keys(parsed.dark).length;
  return { colors: parsed, skipped: given - kept };
}

/** A theme file: its format, the version that wrote it (a number, when given) and the two themes. */
const ThemeFileSchema = v.object({
  format: v.literal(FORMAT),
  version: v.fallback(v.optional(v.number()), undefined),
  light: v.optional(v.unknown()),
  dark: v.optional(v.unknown()),
});
