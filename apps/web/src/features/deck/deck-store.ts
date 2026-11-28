import { useSyncExternalStore } from "react";
import { useMe, useSessionStore } from "#/stores/session";
import { type DeckLayout, EMPTY_LAYOUT, parseLayout } from "./layout";

/**
 * The deck layout of each account, kept in this browser under
 * `tokuly.deck.<user id>`: the account's settings have no field for it. Like
 * every account entry it goes when the session ends (`#/seams/sign-out`);
 * switching accounts keeps each one's deck. Tabs of the same browser follow
 * each other's changes.
 */
const KEY_PREFIX = "tokuly.deck.";

const layouts = new Map<string, DeckLayout>();
const listeners = new Set<() => void>();

const notify = () => {
  for (const listener of listeners) listener();
};

function read(userId: string): DeckLayout {
  try {
    return parseLayout(window.localStorage.getItem(KEY_PREFIX + userId));
  } catch {
    return EMPTY_LAYOUT;
  }
}

function layoutOf(userId: string): DeckLayout {
  let layout = layouts.get(userId);
  if (!layout) {
    layout = read(userId);
    layouts.set(userId, layout);
  }
  return layout;
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Another tab changed a deck: read it again. */
function onStorage(event: StorageEvent): void {
  if (event.key === null) layouts.clear();
  else if (event.key.startsWith(KEY_PREFIX)) layouts.delete(event.key.slice(KEY_PREFIX.length));
  else return;
  notify();
}

/** Applies `change` to the account's layout and keeps the result. */
export function changeDeck(userId: string, change: (layout: DeckLayout) => DeckLayout): void {
  const current = layoutOf(userId);
  const next = change(current);
  if (next === current) return;
  layouts.set(userId, next);
  try {
    window.localStorage.setItem(KEY_PREFIX + userId, JSON.stringify(next));
  } catch {
    // Storage that is full or blocked: the deck lasts until the page is closed.
  }
  notify();
}

/** Forgets every layout held in memory (the account signed out; storage goes by itself). */
export function forgetDecks(): void {
  layouts.clear();
  notify();
}

/** The deck needs this much room: on narrower screens (phones) the app stays as it is. */
export const WIDE_ENOUGH = "(min-width: 1024px)";

function subscribeToWidth(notify: () => void): () => void {
  const media = window.matchMedia(WIDE_ENOUGH);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

/** Whether the screen is wide enough for the deck right now. */
export function useWideEnough(): boolean {
  return useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(WIDE_ENOUGH).matches,
    () => false,
  );
}

/** Whether the deck is on for the signed-in account and the screen has room for it: outside React. */
export function deckOffered(): boolean {
  const session = useSessionStore.getState().state;
  const userId = session.status === "signedIn" ? session.me.user?.id : undefined;
  return Boolean(userId && layoutOf(userId).enabled && window.matchMedia(WIDE_ENOUGH).matches);
}

/** Whether the deck is on for the signed-in account and the screen has room for it. */
export function useDeckOffered(): boolean {
  const { layout } = useDeck();
  return useWideEnough() && layout.enabled;
}

/** The signed-in account's layout (empty while nobody is), and how to change it. */
export function useDeck(): {
  layout: DeckLayout;
  change(change: (layout: DeckLayout) => DeckLayout): void;
} {
  const userId = useMe()?.user?.id;
  const layout = useSyncExternalStore(
    subscribe,
    () => (userId ? layoutOf(userId) : EMPTY_LAYOUT),
    () => EMPTY_LAYOUT,
  );
  return {
    layout,
    change: (change) => {
      if (userId) changeDeck(userId, change);
    },
  };
}
