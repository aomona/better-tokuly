/**
 * The deck's layout: which columns stand side by side, in what order and how
 * wide. Plain values and pure changes; `./deck-store.ts` keeps one per account.
 */

export interface DeckColumn {
  /** Unique within the layout; the column keeps it when it moves. */
  id: string;
  /** A `DeckColumnKind.kind` (`#/seams/deck`). */
  kind: string;
  /** What it shows within its kind (a list's ID, a hashtag). */
  params: Record<string, string>;
  /** The name of what it shows, as it was last seen ("#tokuly", a list's name); empty: the kind's name. */
  title: string;
  /** In CSS pixels, between `MIN_WIDTH` and `MAX_WIDTH`. */
  width: number;
}

export interface DeckLayout {
  /** The deck is off until the person turns it on. */
  enabled: boolean;
  columns: DeckColumn[];
}

export const MIN_WIDTH = 280;
export const MAX_WIDTH = 640;
export const DEFAULT_WIDTH = 360;
/** One step of the keyboard and of the menu's "wider" / "narrower". */
export const WIDTH_STEP = 40;
/** Columns beyond this would only scroll sideways. */
export const MAX_COLUMNS = 12;

export const EMPTY_LAYOUT: DeckLayout = { enabled: false, columns: [] };

/** The columns a deck starts with when it is first turned on. */
export const FIRST_COLUMNS = ["notes-home", "notifications", "notes-mentions"] as const;

export const clampWidth = (width: number) =>
  Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width)));

export function newColumnId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

/** A column added at the right end (nothing, once the deck is full). */
export function withColumn(
  layout: DeckLayout,
  column: { kind: string; params?: Record<string, string>; title?: string },
  id = newColumnId(),
): DeckLayout {
  return withColumnAt(
    layout,
    {
      id,
      kind: column.kind,
      params: column.params ?? {},
      title: column.title ?? "",
      width: DEFAULT_WIDTH,
    },
    layout.columns.length,
  );
}

/** A column put back where it was (undoing a removal). */
export function withColumnAt(layout: DeckLayout, column: DeckColumn, index: number): DeckLayout {
  if (layout.columns.length >= MAX_COLUMNS || layout.columns.some((each) => each.id === column.id))
    return layout;
  const columns = [...layout.columns];
  columns.splice(Math.min(Math.max(0, index), columns.length), 0, column);
  return { ...layout, columns };
}

/** Turned on; a deck turned on for the first time starts with `FIRST_COLUMNS`. */
export function withDeckOn(layout: DeckLayout): DeckLayout {
  const started =
    layout.columns.length > 0
      ? layout
      : FIRST_COLUMNS.reduce((next, kind) => withColumn(next, { kind }), layout);
  return { ...started, enabled: true };
}

/** Turned off; the columns stay for the next time. */
export function withDeckOff(layout: DeckLayout): DeckLayout {
  return layout.enabled ? { ...layout, enabled: false } : layout;
}

export function withoutColumn(layout: DeckLayout, id: string): DeckLayout {
  return { ...layout, columns: layout.columns.filter((column) => column.id !== id) };
}

/** Moves a column `by` places (negative: to the left), stopping at either end. */
export function withColumnMoved(layout: DeckLayout, id: string, by: number): DeckLayout {
  const from = layout.columns.findIndex((column) => column.id === id);
  const to = Math.min(layout.columns.length - 1, Math.max(0, from + by));
  if (from < 0 || from === to) return layout;
  const columns = [...layout.columns];
  const [column] = columns.splice(from, 1);
  columns.splice(to, 0, column as DeckColumn);
  return { ...layout, columns };
}

/** The columns in a new order (a drag), given by their IDs; IDs it does not know are ignored. */
export function withOrder(layout: DeckLayout, ids: readonly string[]): DeckLayout {
  const byId = new Map(layout.columns.map((column) => [column.id, column]));
  const ordered = ids.flatMap((id) => byId.get(id) ?? []);
  const rest = layout.columns.filter((column) => !ids.includes(column.id));
  return { ...layout, columns: [...ordered, ...rest] };
}

function withColumnChanged(
  layout: DeckLayout,
  id: string,
  change: (column: DeckColumn) => DeckColumn,
): DeckLayout {
  let changed = false;
  const columns = layout.columns.map((column) => {
    if (column.id !== id) return column;
    const next = change(column);
    if (next.width !== column.width || next.title !== column.title) changed = true;
    return next;
  });
  return changed ? { ...layout, columns } : layout;
}

export function withWidth(layout: DeckLayout, id: string, width: number): DeckLayout {
  return withColumnChanged(layout, id, (column) => ({ ...column, width: clampWidth(width) }));
}

export function withTitle(layout: DeckLayout, id: string, title: string): DeckLayout {
  return withColumnChanged(layout, id, (column) => ({ ...column, title }));
}

const isText = (value: unknown): value is string => typeof value === "string";

/**
 * A layout read back from storage: whatever is not a valid column is left
 * out, so a hand-edited or older entry never breaks the deck.
 */
export function parseLayout(stored: string | null): DeckLayout {
  if (!stored) return EMPTY_LAYOUT;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return EMPTY_LAYOUT;
  }
  if (!value || typeof value !== "object") return EMPTY_LAYOUT;
  const { enabled, columns } = value as { enabled?: unknown; columns?: unknown };
  const seen = new Set<string>();
  const valid = (Array.isArray(columns) ? columns : []).flatMap((entry): DeckColumn[] => {
    if (!entry || typeof entry !== "object") return [];
    const { id, kind, params, title, width } = entry as Record<string, unknown>;
    if (!isText(id) || !isText(kind) || seen.has(id)) return [];
    seen.add(id);
    const cleanParams =
      params && typeof params === "object"
        ? Object.fromEntries(Object.entries(params).filter(([, each]) => isText(each)))
        : {};
    return [
      {
        id,
        kind,
        params: cleanParams as Record<string, string>,
        title: isText(title) ? title : "",
        width:
          typeof width === "number" && Number.isFinite(width) ? clampWidth(width) : DEFAULT_WIDTH,
      },
    ];
  });
  return { enabled: enabled === true, columns: valid.slice(0, MAX_COLUMNS) };
}
