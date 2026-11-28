import {
  ArrowLeftToLine,
  ArrowRightToLine,
  ChevronsLeftRight,
  ChevronsRightLeft,
  CircleHelp,
  GripVertical,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  Suspense,
  useRef,
  useState,
} from "react";
import { Button } from "#/components/ui/button";
import { Menu } from "#/components/ui/menu";
import { EmptyState } from "#/components/ui/page";
import type { SortableGrip } from "#/components/ui/sortable";
import { PaneSpinner } from "#/components/ui/spinner";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";
import { DECK_NAMESPACES, DeckColumnContext, deckColumnKind } from "#/seams/deck";
import { clampWidth, type DeckColumn, MAX_WIDTH, MIN_WIDTH, WIDTH_STEP } from "./layout";

export interface ColumnFrameProps {
  column: DeckColumn;
  /** 0 for the leftmost. */
  position: number;
  count: number;
  grip: SortableGrip;
  dragging: boolean;
  onMove(by: number): void;
  onRemove(): void;
  onWidth(width: number): void;
  onRetitle(title: string): void;
}

/** The name a column goes by: what it shows, or its kind. */
export function useColumnTitle(column: DeckColumn): string {
  const { t } = useTranslation("deck");
  const { t: name } = useTranslation(DECK_NAMESPACES, { useSuspense: false });
  const kind = deckColumnKind(column.kind);
  return column.title || (kind ? name(kind.label) : t("unknown.title"));
}

/**
 * One column of the deck: a header to grab it by (the arrow keys move it
 * too) with its menu, the area's view inside, and an edge to drag (or arrow)
 * to make it wider or narrower.
 */
export function ColumnFrame({
  column,
  position,
  count,
  grip,
  dragging,
  onMove,
  onRemove,
  onWidth,
  onRetitle,
}: ColumnFrameProps) {
  const { t } = useTranslation("deck");
  const kind = deckColumnKind(column.kind);
  const title = useColumnTitle(column);
  const [resizing, setResizing] = useState<number | null>(null);
  const width = resizing ?? column.width;
  const Icon = kind?.icon ?? CircleHelp;

  return (
    <div className="flex h-full">
      <section
        data-deck-column={column.id}
        aria-label={title}
        tabIndex={-1}
        onKeyDown={scrollWithKeys}
        style={{ width }}
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-card border-2 border-line bg-bg outline-none",
          "focus-visible:border-brand focus-visible:ring-[3px] focus-visible:ring-brand/40",
          dragging && "border-brand",
        )}
      >
        <header className="flex h-12 shrink-0 items-center gap-1.5 border-b-2 border-line bg-surface pr-1.5 pl-1">
          <button
            type="button"
            {...grip}
            aria-label={t("column.grip", { title })}
            title={t("column.gripHint")}
            className="grid size-8 shrink-0 place-items-center rounded-xl text-ink-faint hover:bg-surface-2 hover:text-ink"
          >
            <GripVertical className="size-4" />
          </button>
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-lg border-2 border-ink text-[#17122b]",
              kind?.tint ?? "bg-surface-2",
            )}
          >
            <Icon className="size-4" />
          </span>
          <h2 className="min-w-0 flex-1 truncate font-black">{title}</h2>
          <Menu
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                data-deck-menu=""
                aria-label={t("column.menu", { title })}
                aria-keyshortcuts="M"
              >
                <MoreHorizontal className="size-5" />
              </Button>
            }
            actions={[
              {
                label: t("column.moveLeft"),
                icon: <ArrowLeftToLine />,
                disabled: position === 0,
                onSelect: () => onMove(-1),
              },
              {
                label: t("column.moveRight"),
                icon: <ArrowRightToLine />,
                disabled: position === count - 1,
                onSelect: () => onMove(1),
              },
              {
                label: t("column.wider"),
                icon: <ChevronsLeftRight />,
                disabled: column.width >= MAX_WIDTH,
                onSelect: () => onWidth(column.width + WIDTH_STEP * 2),
              },
              {
                label: t("column.narrower"),
                icon: <ChevronsRightLeft />,
                disabled: column.width <= MIN_WIDTH,
                onSelect: () => onWidth(column.width - WIDTH_STEP * 2),
              },
              { label: t("column.remove"), icon: <Trash2 />, danger: true, onSelect: onRemove },
            ]}
          />
        </header>
        <div className="relative min-h-0 flex-1">
          <DeckColumnContext.Provider value={{ retitle: onRetitle }}>
            <Suspense fallback={<PaneSpinner />}>
              {kind ? (
                <kind.Body params={column.params} columnId={column.id} />
              ) : (
                <EmptyState emoji="🧩" title={t("unknown.title")} body={t("unknown.body")} />
              )}
            </Suspense>
          </DeckColumnContext.Provider>
        </div>
      </section>
      <ResizeEdge
        title={title}
        width={width}
        onResizing={setResizing}
        onResized={(next) => {
          setResizing(null);
          onWidth(next);
        }}
      />
    </div>
  );
}

/**
 * The column itself has the focus (it was jumped to): the keys that scroll
 * move its view, as they would with the view focused.
 */
function scrollWithKeys(event: KeyboardEvent<HTMLElement>): void {
  if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey)
    return;
  const view = event.currentTarget.querySelector<HTMLElement>("[data-deck-scroll]");
  if (!view) return;
  const page = view.clientHeight * 0.85;
  const by: Record<string, number> = {
    ArrowDown: 64,
    ArrowUp: -64,
    PageDown: page,
    PageUp: -page,
    " ": event.shiftKey ? -page : page,
    Home: -view.scrollHeight,
    End: view.scrollHeight,
  };
  const top = by[event.key];
  if (top === undefined) return;
  event.preventDefault();
  view.scrollBy({ top });
}

/** The edge between a column and the next: drag it, or focus it and press the arrow keys. */
function ResizeEdge({
  title,
  width,
  onResizing,
  onResized,
}: {
  title: string;
  width: number;
  onResizing(width: number): void;
  onResized(width: number): void;
}) {
  const { t } = useTranslation("deck");
  const start = useRef<{ x: number; width: number } | null>(null);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, width };
  };
  const widthAt = (x: number) =>
    start.current ? clampWidth(start.current.width + x - start.current.x) : width;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next: Record<string, number> = {
      ArrowLeft: width - WIDTH_STEP,
      ArrowRight: width + WIDTH_STEP,
      Home: MIN_WIDTH,
      End: MAX_WIDTH,
    };
    const target = next[event.key];
    if (target === undefined) return;
    event.preventDefault();
    onResized(clampWidth(target));
  };

  return (
    // A focusable separator is a control (WAI-ARIA "window splitter"): the arrow keys resize.
    // biome-ignore lint/a11y/useSemanticElements: <hr> cannot be focused and dragged.
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t("column.resize", { title })}
      aria-valuenow={width}
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={MAX_WIDTH}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={(event) => start.current && onResizing(widthAt(event.clientX))}
      onPointerUp={(event) => {
        if (!start.current) return;
        const next = widthAt(event.clientX);
        start.current = null;
        onResized(next);
      }}
      onPointerCancel={() => {
        const from = start.current?.width;
        start.current = null;
        if (from !== undefined) onResized(from);
      }}
      className="group grid w-3 shrink-0 cursor-col-resize touch-none place-items-center outline-none"
    >
      <span className="h-12 w-1 rounded-full bg-line transition-colors group-hover:bg-ink-faint group-focus-visible:bg-brand" />
    </div>
  );
}
