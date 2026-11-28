import { colors, overlay, popDepth, radius } from "@tokuly/core/tokens";

/** `#rrggbb` and an opacity → `rgb(r g b / a)`. */
function see(hex: string, opacity: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return `rgb(${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255} / ${opacity})`;
}

/**
 * Tokuly's design tokens (`@tokuly/core/tokens`) as CSS variables on the
 * root, both themes; `styles.css` gives them their Tailwind names. Put on
 * the page once, before the first render.
 */
export function themeCss(): string {
  const names = Object.keys(colors.light) as (keyof typeof colors.light)[];
  const variables = (theme: typeof colors.light) =>
    names.map((name) => `--${name}: ${theme[name]};`).join(" ");
  return [
    `:root { ${variables(colors.light)} --overlay: ${see(overlay.light.color, overlay.light.opacity)};`,
    `--radius-card: ${radius.card}px; --radius-control: ${radius.control}px;`,
    ...Object.entries(popDepth).map(([size, px]) => `--pop-${size}: ${px}px;`),
    "}",
    `:root[data-theme="dark"] { ${variables(colors.dark)} --overlay: ${see(overlay.dark.color, overlay.dark.opacity)}; }`,
  ].join("\n");
}

/** Follows the system's light or dark appearance. */
export function followSystemTheme(root: HTMLElement): void {
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  const apply = () => root.setAttribute("data-theme", dark.matches ? "dark" : "light");
  apply();
  dark.addEventListener("change", apply);
}
