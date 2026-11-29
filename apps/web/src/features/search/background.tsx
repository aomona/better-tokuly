import { Suspense, useEffect, useState } from "react";
import { onDemand } from "#/components/on-demand";
import { isInputMethodKey } from "#/lib/input-method";
import { SEARCH_BOX_ATTRIBUTE, toggleQuickSearch, usePalette } from "./palette";

const QuickSearch = onDemand(
  () => import("./quick-search").then((module) => module.QuickSearch),
  "toast",
);

/** The palette was opened and its code is still on its way: what is typed meanwhile is its query. */
function paletteLoading(): boolean {
  return usePalette.getState().open && document.querySelector("[data-quick-search]") === null;
}

/** Puts the cursor in the page's own search field, or opens (or closes) the palette. */
function openSearch(event: KeyboardEvent): void {
  const ownField = document.querySelector<HTMLInputElement>(`[${SEARCH_BOX_ATTRIBUTE}]`);
  const paletteOpen = document.querySelector("[data-quick-search]") !== null;
  // Another dialog is on screen: the shortcuts stay out of its way.
  if (!paletteOpen && document.querySelector("[role='dialog'], [role='alertdialog']")) return;
  event.preventDefault();
  if (ownField && !paletteOpen) {
    ownField.focus();
    ownField.select();
  } else {
    toggleQuickSearch();
  }
}

/** Something is being typed into: "/" is a character there. */
function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.matches("input, textarea, select, [role='textbox'], [role='combobox']"))
  );
}

/**
 * The two keys every signed-in page listens for. They are the only shortcuts
 * in the chunk every page loads, so they are read here by hand: the screens
 * with more keys (the deck, the player, the feeds, the notes compose button) load react-hotkeys-hook
 * with their own code (`#/lib/hotkeys`).
 */
function onKeyDown(event: KeyboardEvent): void {
  if (event.defaultPrevented || isInputMethodKey(event) || event.repeat) return;
  const modifier = event.ctrlKey || event.metaKey || event.altKey;
  if (paletteLoading() && event.key.length === 1 && !modifier) {
    event.preventDefault();
    usePalette.setState((state) => ({ query: state.query + event.key }));
    return;
  }
  // Cmd/Ctrl+K anywhere, also in a text field; it closes the palette again too.
  if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey) && !event.altKey)
    openSearch(event);
  // "/" when nothing is being typed ("/" cannot come here while the palette is open: its field has the focus).
  else if (event.key === "/" && !modifier && !typing(event.target)) openSearch(event);
}

/**
 * Search from anywhere: Cmd/Ctrl+K, or "/" when nothing is being typed,
 * opens the quick search. On a page with a search field of its own (`/search`)
 * the shortcuts put the cursor there instead.
 */
export default function SearchBackground() {
  // The palette loads the first time it opens, and stays mounted so it can animate out.
  const open = usePalette((state) => state.open);
  const [opened, setOpened] = useState(false);
  if (open && !opened) setOpened(true);
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  return (
    opened && (
      <Suspense fallback={null}>
        <QuickSearch />
      </Suspense>
    )
  );
}
