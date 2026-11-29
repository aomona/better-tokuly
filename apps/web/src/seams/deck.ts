import {
  type AnyRouter,
  type NavigateOptions,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { type ComponentType, createContext, useContext, useEffect } from "react";
import type { OnDemand } from "#/components/on-demand";
import { namespacesOf } from "#/lib/i18n";

/**
 * Deck columns: the views an area offers to the deck (`/deck`, wide screens),
 * where several of them stand side by side like Misskey's deck or TweetDeck.
 *
 * A feature default-exports its kinds from `src/features/<area>/deck-column.ts`:
 *
 *   export default [
 *     {
 *       kind: "notes-list",
 *       order: 50,
 *       label: "deck:columns.notes-list",
 *       icon: ListChecks,
 *       tint: "bg-sky",
 *       Body: onDemand(() => import("./deck-columns").then((module) => module.ListColumn), "notice"),
 *       Picker: onDemand(() => import("./deck-columns").then((module) => module.ListPicker), "notice"),
 *     },
 *   ] satisfies DeckColumnKind[];
 *
 * A column is a view the area already has, built from its own queries, so it
 * stays current the way that view does. The file itself loads with the quick
 * search and the deck: keep the body and the picker in a module of their own.
 */
export interface DeckColumnKind {
  /** Unique across the app: `<area>` or `<area>-<what>`. Saved layouts name it, so it is never renamed. */
  kind: string;
  /** Position in the "add a column" list, ascending. Leave gaps (10, 20, …). */
  order: number;
  /** The key of its name, with its namespace: `"deck:columns.notes-home"`. */
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** Background of the icon bubble: one of the ink-on-colour tokens (`bg-sky`, `bg-lime`, …). */
  tint: string;
  /** At most one column of this kind on the deck (the map). */
  single?: boolean;
  /**
   * What the column shows. It fills the column and scrolls by itself; the
   * element that scrolls carries `data-deck-scroll`, so the keyboard reaches it.
   * `columnId` is stable for as long as the column is on the deck (a name to
   * remember its scroll position under).
   */
  Body: OnDemand<{ params: DeckParams; columnId: string }>;
  /**
   * Asks which one (which list, which conversation) when the column is added;
   * a kind without it is added at once.
   */
  Picker?: OnDemand<{ onPick(params: DeckParams, title: string): void }>;
}

/** What a column shows within its kind (a list's ID, a hashtag), saved with the layout. */
export type DeckParams = Readonly<Record<string, string>>;

/**
 * A page that opens inside the column it was opened from, TweetDeck-style,
 * instead of in place of the deck: a note, a profile. The column shows it over
 * its own view, with a way back. An area lists its own next to its column
 * kinds, in the same `deck-column.ts`:
 *
 *   export const details = [
 *     {
 *       route: "/_app/notes/$noteId",
 *       Body: onDemand(() => import("./deck-details").then((module) => module.NoteDetail), "notice"),
 *     },
 *   ] satisfies DeckDetailKind[];
 *
 * Links to the page inside a column open there by themselves; code that moves
 * to it by hand uses `useColumnNavigate()` instead of `useNavigate()`.
 */
export interface DeckDetailKind {
  /** The page's route ID, as the router names it (`"/_app/u/$handle"`). */
  route: string;
  /** The page, filling the column and scrolling by itself (with `data-deck-scroll`). */
  Body: OnDemand<{ params: DeckParams }>;
}

const modules = import.meta.glob<{ default: DeckColumnKind[]; details?: DeckDetailKind[] }>(
  "../features/*/deck-column.ts",
  { eager: true },
);

/** Every kind of column, in the order "add a column" lists them. */
export const DECK_COLUMN_KINDS: DeckColumnKind[] = Object.values(modules)
  .flatMap((module) => module.default)
  .sort((a, b) => a.order - b.order || a.kind.localeCompare(b.kind));

/** What `useTranslation` loads before the kinds' names show. */
export const DECK_NAMESPACES = namespacesOf(DECK_COLUMN_KINDS.map((kind) => kind.label));

export function deckColumnKind(kind: string): DeckColumnKind | undefined {
  return DECK_COLUMN_KINDS.find((each) => each.kind === kind);
}

const DECK_DETAILS = Object.values(modules).flatMap((module) => module.details ?? []);

/** A page a column opens inside itself. */
export interface DeckDetail {
  kind: DeckDetailKind;
  params: DeckParams;
  /** Its address, as a link would have it. */
  href: string;
}

/** The page at `href` if a column can show it inside itself (an address of this app). */
export function deckDetailAt(router: AnyRouter, href: string): DeckDetail | undefined {
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin) return undefined;
  const [, rawParams, foundRoute] = router.getMatchedRoutes(url.pathname);
  const kind = foundRoute && DECK_DETAILS.find((each) => each.route === foundRoute.id);
  return kind && { kind, params: rawParams, href: url.pathname + url.search + url.hash };
}

/** The column around a body: lets it name what it shows, and open pages inside itself. */
export const DeckColumnContext = createContext<{
  retitle(title: string): void;
  /** Opens `href` inside the column if it can show it there; `false` if not. */
  open?(href: string): boolean;
  /** Set while the body is a page opened inside the column: back to what was there before. */
  back?(): void;
  /**
   * `false` while the column is not being looked at: scrolled sideways out
   * of the deck's view, or under a page opened over it.
   */
  onScreen?: boolean;
}>({
  retitle: () => {},
});

/**
 * `useNavigate()` for code that opens a page by hand (a card that opens on a
 * tap): inside a deck column, a page the column can show opens there.
 */
export function useColumnNavigate(): (options: NavigateOptions) => void {
  const router = useRouter();
  const navigate = useNavigate();
  const { open } = useContext(DeckColumnContext);
  return (options) => {
    if (open?.(router.buildLocation(options).href)) return;
    void navigate(options);
  };
}

/**
 * Whether what is shown here can be looked at as far as the deck goes: `false`
 * in a deck column scrolled out of view, `true` anywhere else.
 */
export function useOnScreenInDeck(): boolean {
  return useContext(DeckColumnContext).onScreen !== false;
}

/** Whether this is a page opened inside a deck column, whose header has the way back. */
export function useInDeckColumnDetail(): boolean {
  return useContext(DeckColumnContext).back !== undefined;
}

/**
 * Names the column after what its body shows, once that is known and
 * whenever it changes (a list renamed, a group given a new name):
 *
 *   useDeckColumnTitle(list.data?.name);
 */
export function useDeckColumnTitle(title: string | undefined): void {
  const { retitle } = useContext(DeckColumnContext);
  useEffect(() => {
    if (title) retitle(title);
  }, [retitle, title]);
}
