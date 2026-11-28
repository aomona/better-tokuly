import { ChevronLeft } from "lucide-react";
import { Suspense } from "react";
import { Dialog } from "#/components/ui/dialog";
import { PaneSpinner } from "#/components/ui/spinner";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";
import {
  DECK_COLUMN_KINDS,
  DECK_NAMESPACES,
  type DeckColumnKind,
  type DeckParams,
  deckColumnKind,
} from "#/seams/deck";
import { type DeckLayout, MAX_COLUMNS } from "./layout";

/**
 * "Add a column": the kinds of column, then — for a kind that shows one of
 * several things (a list, a conversation) — which one. `kind` is the step
 * shown: `""` for the list of kinds.
 */
export function AddColumnDialog({
  open,
  kind,
  layout,
  onKindChange,
  onOpenChange,
  onAdd,
  returnFocus,
}: {
  open: boolean;
  kind: string;
  layout: DeckLayout;
  onKindChange(kind: string): void;
  onOpenChange(open: boolean): void;
  onAdd(kind: DeckColumnKind, params: DeckParams, title: string): void;
  /** Whether the focus goes back where it was once it closes (not when a column takes it). */
  returnFocus(): boolean;
}) {
  const { t } = useTranslation("deck");
  const { t: name } = useTranslation(DECK_NAMESPACES, { useSuspense: false });
  const picking = deckColumnKind(kind);
  const Picker = picking?.Picker;
  const full = layout.columns.length >= MAX_COLUMNS;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      finalFocus={() => returnFocus()}
      title={
        Picker && picking ? (
          <span className="flex items-center gap-1">
            <button
              type="button"
              aria-label={t("add.back")}
              onClick={() => onKindChange("")}
              className="-ml-2 grid size-8 place-items-center rounded-full hover:bg-surface-2"
            >
              <ChevronLeft className="size-5" />
            </button>
            {name(picking.label)}
          </span>
        ) : (
          t("add.title")
        )
      }
      description={
        Picker ? t("add.pickHint") : full ? t("add.full", { count: MAX_COLUMNS }) : t("add.hint")
      }
    >
      {Picker && picking ? (
        <Suspense fallback={<PaneSpinner />}>
          <Picker onPick={(params, title) => onAdd(picking, params, title)} />
        </Suspense>
      ) : (
        <ul className="grid grid-cols-2 gap-2">
          {DECK_COLUMN_KINDS.map((each) => {
            const there = each.single && layout.columns.some((column) => column.kind === each.kind);
            const Icon = each.icon;
            return (
              <li key={each.kind}>
                <button
                  type="button"
                  disabled={full || there}
                  data-deck-kind={each.kind}
                  onClick={() => (each.Picker ? onKindChange(each.kind) : onAdd(each, {}, ""))}
                  className={cn(
                    "pressable flex w-full items-center gap-2.5 rounded-2xl border-2 border-line bg-surface p-2.5 text-left font-bold",
                    "hover:border-ink disabled:opacity-50 disabled:hover:border-line",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink text-[#17122b]",
                      each.tint,
                    )}
                  >
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{name(each.label)}</span>
                    {there && (
                      <span className="block text-xs text-ink-soft">{t("add.already")}</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
