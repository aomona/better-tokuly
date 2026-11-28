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

const modules = import.meta.glob<{ default: DeckColumnKind[] }>("../features/*/deck-column.ts", {
  eager: true,
});

/** Every kind of column, in the order "add a column" lists them. */
export const DECK_COLUMN_KINDS: DeckColumnKind[] = Object.values(modules)
  .flatMap((module) => module.default)
  .sort((a, b) => a.order - b.order || a.kind.localeCompare(b.kind));

/** What `useTranslation` loads before the kinds' names show. */
export const DECK_NAMESPACES = namespacesOf(DECK_COLUMN_KINDS.map((kind) => kind.label));

export function deckColumnKind(kind: string): DeckColumnKind | undefined {
  return DECK_COLUMN_KINDS.find((each) => each.kind === kind);
}

/** The column around a body: lets it name what it shows. */
export const DeckColumnContext = createContext<{ retitle(title: string): void }>({
  retitle: () => {},
});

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
