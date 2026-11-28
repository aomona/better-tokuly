import { create, identity } from "@tokuly/api";
import {
  type AccountColors,
  isDefaultColors,
  type ThemeColors,
  type ThemeName,
  themeColors,
} from "@tokuly/core/theme";
import type { Colors } from "@tokuly/core/tokens";
import { COLORS_KEY, COLORS_STYLE_ID } from "#/lib/appearance";

/**
 * The account's colours (`@tokuly/core/theme`), applied on top of the theme.
 * They redefine the tokens of `tokens.css` in one small stylesheet of our
 * own, so every `bg-brand` / `text-ink` in the app follows. The stylesheet
 * is kept for the next visit, whose boot script applies it before the first
 * paint.
 */

/** The theme editor's colours as the settings store them. */
export function customColorsMessage(custom: ThemeColors): identity.ThemeColors {
  return create(identity.ThemeColorsSchema, custom as Record<ThemeName, Record<string, string>>);
}

/** `--bg:#…;--ink:#…;…` for every token of a theme. */
export function cssVariables(theme: Colors): string {
  return Object.entries(theme)
    .map(([name, color]) => `--${name}:${color};`)
    .join("");
}

/** The stylesheet of the account's colours: every token in both rules, so a colour changed for the light theme only does not reach the dark one. */
export function colorsCss(look: AccountColors): string {
  return (
    `:root:root{${cssVariables(themeColors(look, "light"))}}` +
    `:root:root[data-theme="dark"]{${cssVariables(themeColors(look, "dark"))}}`
  );
}

/** Applies the account's colours to the whole app and remembers them for the next visit. */
export function applyColors(look: AccountColors): void {
  const existing = document.getElementById(COLORS_STYLE_ID);
  if (isDefaultColors(look)) {
    existing?.remove();
    window.localStorage.removeItem(COLORS_KEY);
    return;
  }
  const css = colorsCss(look);
  const style =
    existing ??
    document.head.appendChild(
      Object.assign(document.createElement("style"), { id: COLORS_STYLE_ID }),
    );
  style.textContent = css;
  window.localStorage.setItem(COLORS_KEY, css);
}
