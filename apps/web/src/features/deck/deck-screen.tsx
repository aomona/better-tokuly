import { Link, useNavigate } from "@tanstack/react-router";
import { Columns3, Feather, Keyboard, Plus, Settings } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { Dialog } from "#/components/ui/dialog";
import { EmptyState, Page } from "#/components/ui/page";
import { Sortable } from "#/components/ui/sortable";
import { openCompose } from "#/features/notes";
import { SCREEN_KEYS, useHotkeys } from "#/lib/hotkeys";
import { useTranslation } from "#/lib/use-translation";
import { type DeckColumnKind, type DeckParams, deckColumnKind } from "#/seams/deck";
import { AddColumnDialog } from "./add-column-dialog";
import { ColumnFrame } from "./column-frame";
import { useDeck, useWideEnough } from "./deck-store";
import {
  type DeckColumn,
  type DeckLayout,
  newColumnId,
  withColumn,
  withColumnAt,
  withColumnMoved,
  withDeckOn,
  withOrder,
  withoutColumn,
  withTitle,
  withWidth,
} from "./layout";
import { ShortcutList } from "./shortcuts";

/**
 * The deck: several of the app's views side by side, for wide screens.
 * `add` (the `?add=` of a palette command) asks for a column of that kind.
 */
export function DeckScreen({ add, onAdded }: { add?: string; onAdded(): void }) {
  const { t } = useTranslation("deck");
  const wide = useWideEnough();
  const { layout, change } = useDeck();

  if (!wide)
    return (
      <Page title={t("title")}>
        <EmptyState
          emoji="🖥️"
          title={t("narrow.title")}
          body={t("narrow.body")}
          action={
            <Link
              to="/map"
              className="pressable sticker inline-flex h-11 items-center rounded-full bg-brand px-5 font-bold text-on-brand"
            >
              {t("narrow.back")}
            </Link>
          }
        />
      </Page>
    );
  if (!layout.enabled)
    return (
      <Page title={t("title")}>
        <EmptyState
          emoji="🗂️"
          title={t("off.title")}
          body={t("off.body")}
          action={
            <Button
              variant="lime"
              icon={<Columns3 className="size-5" />}
              onClick={() => change(withDeckOn)}
            >
              {t("off.turnOn")}
            </Button>
          }
        />
      </Page>
    );
  return <Deck layout={layout} change={change} add={add} onAdded={onAdded} />;
}

/** The column that has the focus, or holds it. */
function focusedColumnId(): string | undefined {
  const column = document.activeElement?.closest<HTMLElement>("[data-deck-column]");
  return column?.dataset.deckColumn;
}

function columnElement(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-deck-column="${CSS.escape(id)}"]`);
}

/**
 * Puts the focus on a column once it is on the page and no dialog is left
 * (one still closing would take the focus back), and brings it into view.
 */
function focusColumn(id: string, frames = 90): void {
  const element = columnElement(id);
  const dialog = document.querySelector("[role='dialog'], [role='alertdialog']");
  if ((!element || dialog) && frames > 0) {
    requestAnimationFrame(() => focusColumn(id, frames - 1));
    return;
  }
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
}

function Deck({
  layout,
  change,
  add,
  onAdded,
}: {
  layout: DeckLayout;
  change(change: (layout: DeckLayout) => DeckLayout): void;
  add?: string;
  onAdded(): void;
}) {
  const { t } = useTranslation("deck");
  const navigate = useNavigate();
  /** The "add a column" dialog: closed, or the step it shows (`""`: the kinds). */
  const [adding, setAdding] = useState<string | null>(null);
  const [helping, setHelping] = useState(false);
  const columns = layout.columns;

  /** A column was just added from the dialog: the focus goes there, not back where it was. */
  const added = useRef(false);
  const addColumn = (kind: DeckColumnKind, params: DeckParams, title: string) => {
    setAdding(null);
    const existing = kind.single && columns.find((column) => column.kind === kind.kind);
    const id = existing ? existing.id : newColumnId();
    if (!existing)
      change((current) =>
        withColumn(current, { kind: kind.kind, params: { ...params }, title }, id),
      );
    added.current = adding !== null;
    focusColumn(id);
  };

  const removeColumn = (column: DeckColumn) => {
    const index = columns.indexOf(column);
    change((current) => withoutColumn(current, column.id));
    const neighbour = columns[index + 1] ?? columns[index - 1];
    if (neighbour) focusColumn(neighbour.id);
    toast(t("removed"), {
      action: {
        label: t("undo"),
        onClick: () => {
          change((current) => withColumnAt(current, column, index));
          focusColumn(column.id);
        },
      },
    });
  };

  const moveColumn = (id: string, by: number) => {
    change((current) => withColumnMoved(current, id, by));
    focusColumn(id);
  };

  // A palette command asked for a column: add it, or ask which one. Once per request (an
  // effect may run twice), and the address forgets it, so going back does not ask again.
  const asked = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!add) {
      asked.current = undefined;
      return;
    }
    if (asked.current === add) return;
    asked.current = add;
    onAdded();
    const kind = deckColumnKind(add);
    if (kind?.Picker) setAdding(kind.kind);
    else if (kind) addColumn(kind, {}, "");
    // Only a new request starts this again.
  }, [add]);

  // The deck's keys (`./shortcuts.tsx`), read against the columns as they are on the page right
  // now (a change may not have reached this render yet).
  const columnIds = () =>
    [...document.querySelectorAll<HTMLElement>("[data-deck-column]")].flatMap(
      (element) => element.dataset.deckColumn ?? [],
    );
  const focusAt = (at: number) => {
    const ids = columnIds();
    const id = ids[Math.min(ids.length - 1, Math.max(0, at))];
    if (id) focusColumn(id);
  };
  const focusedIndex = () => {
    const current = focusedColumnId();
    return current ? columnIds().indexOf(current) : -1;
  };
  useHotkeys("1,2,3,4,5,6,7,8,9", (event) => focusAt(Number(event.key) - 1), SCREEN_KEYS);
  useHotkeys(
    "[",
    () => {
      const index = focusedIndex();
      focusAt(index < 0 ? columnIds().length - 1 : index - 1);
    },
    SCREEN_KEYS,
  );
  useHotkeys("]", () => focusAt(focusedIndex() + 1), SCREEN_KEYS);
  useHotkeys(
    "{,}",
    (event) => {
      const current = focusedColumnId();
      if (current) moveColumn(current, event.key === "{" ? -1 : 1);
    },
    SCREEN_KEYS,
  );
  useHotkeys(
    "m",
    () => {
      const current = focusedColumnId();
      if (current) columnElement(current)?.querySelector<HTMLElement>("[data-deck-menu]")?.click();
    },
    SCREEN_KEYS,
  );
  useHotkeys("a", () => setAdding(""), SCREEN_KEYS);
  useHotkeys("n", () => openCompose(), SCREEN_KEYS);
  useHotkeys("?", () => setHelping(true), SCREEN_KEYS);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b-2 border-line bg-surface px-4">
        <Columns3 className="size-5 text-brand" aria-hidden />
        <h1 className="min-w-0 flex-1 truncate text-lg font-black">{t("title")}</h1>
        <Button
          variant="lime"
          size="sm"
          icon={<Feather className="size-4" />}
          aria-keyshortcuts="N"
          onClick={() => openCompose()}
        >
          {t("compose")}
        </Button>
        <Button
          size="sm"
          icon={<Plus className="size-4" />}
          aria-keyshortcuts="A"
          onClick={() => setAdding("")}
        >
          {t("add.button")}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("shortcuts.title")}
          aria-keyshortcuts="?"
          title={t("shortcuts.title")}
          onClick={() => setHelping(true)}
        >
          <Keyboard className="size-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("settings")}
          title={t("settings")}
          onClick={() => void navigate({ to: "/settings/deck" })}
        >
          <Settings className="size-5" />
        </Button>
      </header>

      {columns.length === 0 ? (
        <div className="grid min-h-0 flex-1 place-items-center">
          <EmptyState
            emoji="🗂️"
            title={t("empty.title")}
            body={t("empty.body")}
            action={
              <Button icon={<Plus className="size-5" />} onClick={() => setAdding("")}>
                {t("add.button")}
              </Button>
            }
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
          <Sortable
            items={columns}
            getKey={(column) => column.id}
            onReorder={(next) =>
              change((current) =>
                withOrder(
                  current,
                  next.map((column) => column.id),
                ),
              )
            }
            className="flex h-full w-max gap-1 p-3 pr-6"
            itemClassName="h-full shrink-0"
          >
            {(column, state) => (
              <ColumnFrame
                column={column}
                position={columns.indexOf(column)}
                count={columns.length}
                grip={state.grip}
                dragging={state.dragging}
                onMove={(by) => moveColumn(column.id, by)}
                onRemove={() => removeColumn(column)}
                onWidth={(width) => change((current) => withWidth(current, column.id, width))}
                onRetitle={(title) => change((current) => withTitle(current, column.id, title))}
              />
            )}
          </Sortable>
        </div>
      )}

      <AddColumnDialog
        open={adding !== null}
        kind={adding ?? ""}
        layout={layout}
        onKindChange={setAdding}
        onOpenChange={(open) => !open && setAdding(null)}
        onAdd={addColumn}
        returnFocus={() => {
          const back = !added.current;
          added.current = false;
          return back;
        }}
      />
      <Dialog open={helping} onOpenChange={setHelping} title={t("shortcuts.title")}>
        <ShortcutList />
      </Dialog>
    </div>
  );
}
