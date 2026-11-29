import { type AccountColors, isDefaultColors } from "@tokuly/core/theme/account";
import { COLORS_KEY, COLORS_STYLE_ID } from "#/lib/appearance";
import { loadModule } from "#/lib/load-module";

/*
 * The account's colours as every signed-in page applies them. The shipped
 * look needs nothing: the account's stylesheet is taken away. Any other
 * accent or recolouring needs the colour maths (`./colors`, culori), which
 * loads only then, so the default look keeps it out of the chunk every page
 * loads.
 */

/** Takes the account's colours away: the shipped tokens of `tokens.css` show again. */
export function forgetColors(): void {
  document.getElementById(COLORS_STYLE_ID)?.remove();
  window.localStorage.removeItem(COLORS_KEY);
}

/** Counts the looks asked for: a slow load of the maths applies only the latest one. */
let asked = 0;

/** Applies the account's colours to the whole app and remembers them for the next visit. */
export function showColors(look: AccountColors): void {
  const turn = ++asked;
  if (isDefaultColors(look)) {
    forgetColors();
    return;
  }
  loadModule(
    () => import("./colors"),
    ({ applyColors }) => {
      if (turn === asked) applyColors(look);
    },
  );
}
