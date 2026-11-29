import { LiveRegion, useAnnouncement } from "@dnd-kit/accessibility";
import {
  type Announcements,
  closestCenter,
  DndContext,
  type DragEndEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEventHandler,
  type ReactNode,
  type TouchEventHandler,
  useEffect,
  useId,
  useState,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";

/** Spread these on the element people grab to move an item (a grip button, or the item itself). */
export interface SortableGrip {
  ref(element: HTMLElement | null): void;
  /** Where a drag starts (dnd-kit's mouse and touch sensors). */
  onMouseDown?: MouseEventHandler<HTMLElement>;
  onTouchStart?: TouchEventHandler<HTMLElement>;
  /** Arrow keys move the item one place. */
  onKeyDown(event: KeyboardEvent<HTMLElement>): void;
  /** How to reorder, for screen readers. */
  "aria-describedby": string;
  style: CSSProperties;
}

export interface SortableItemState {
  grip: SortableGrip;
  /** This item is the one being dragged. */
  dragging: boolean;
}

export interface SortableProps<T> {
  items: T[];
  getKey(item: T): string;
  /** The new order, once an item was dropped somewhere else (or moved with the keyboard). */
  onReorder(items: T[]): void;
  /** Renders one item; put `state.grip` on what should be grabbed. */
  children(item: T, state: SortableItemState): ReactNode;
  /**
   * How a drag starts. `"handle"` (default): at once, for a dedicated grip —
   * the grip does not scroll the page under a finger. `"press"`: the whole
   * item is the grip; a finger has to rest on it for a moment first, so
   * swiping still scrolls and tapping still clicks.
   */
  grab?: "handle" | "press";
  disabled?: boolean;
  /** Layout of the container: a flex column, a grid… Items are its direct children. */
  className?: string;
  itemClassName?: string;
}

/** Pointer travel before a press becomes a drag (or, on touch, a scroll). */
const SLOP = 5;
const LONG_PRESS_MS = 260;

/** The arrow keys that move an item one place back or forward. */
const STEPS: Record<string, -1 | 1> = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };

/**
 * A list or grid whose items can be dragged into a new order, with the
 * mouse, a finger or the arrow keys (dnd-kit). The dragged item follows the
 * pointer and the others make room as it passes over them.
 *
 * An arrow key moves the focused item one place at once, rather than
 * dnd-kit's keyboard sensor (pick up with Space or Enter, move, drop): items
 * that are buttons themselves (`grab="press"`) keep Space and Enter.
 */
export function Sortable<T>({
  items,
  getKey,
  onReorder,
  children,
  grab = "handle",
  disabled,
  className,
  itemClassName,
}: SortableProps<T>) {
  const { t } = useTranslation("common");
  const keys = items.map(getKey);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: SLOP } }),
    useSensor(TouchSensor, {
      activationConstraint:
        grab === "press" ? { delay: LONG_PRESS_MS, tolerance: SLOP } : { distance: SLOP },
    }),
  );

  // dnd-kit announces drags only; an arrow-key move is announced here, the same way.
  const { announce, announcement } = useAnnouncement();
  const announcer = useId();
  const move = (from: number, to: number) => {
    if (from < 0 || to < 0 || to >= items.length || from === to) return false;
    onReorder(arrayMove(items, from, to));
    return true;
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over) move(keys.indexOf(String(active.id)), keys.indexOf(String(over.id)));
  };
  const position = (id: string | number) => keys.indexOf(String(id)) + 1;
  const announcements: Announcements = {
    onDragStart: ({ active }) => t("reorder.picked", { position: position(active.id) }),
    onDragOver: ({ over }) =>
      over ? t("reorder.moved", { position: position(over.id) }) : undefined,
    onDragEnd: ({ over }) =>
      over ? t("reorder.dropped", { position: position(over.id) }) : undefined,
    onDragCancel: () => t("reorder.cancelled"),
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={() => navigator.vibrate?.(8)}
      onDragEnd={onDragEnd}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t("reorder.hint") } }}
    >
      <SortableContext items={keys} strategy={rectSortingStrategy} disabled={disabled}>
        <div className={className}>
          {items.map((item, index) => (
            <SortableItem
              key={keys[index]}
              id={keys[index]!}
              grab={grab}
              disabled={disabled}
              className={itemClassName}
              onStep={(step) => {
                if (move(index, index + step))
                  announce(t("reorder.moved", { position: index + step + 1 }));
              }}
            >
              {(state) => children(item, state)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
      <KeyboardAnnouncer id={announcer} announcement={announcement} />
    </DndContext>
  );
}

/**
 * dnd-kit's live region for the arrow-key moves, in the body as dnd-kit puts
 * its own: never a child of the list's parent, whose layout it would change.
 */
function KeyboardAnnouncer({ id, announcement }: { id: string; announcement: string }) {
  const [body, setBody] = useState<HTMLElement | null>(null);
  useEffect(() => setBody(document.body), []);
  return body && createPortal(<LiveRegion id={id} announcement={announcement} />, body);
}

function SortableItem({
  id,
  grab,
  disabled,
  className,
  onStep,
  children,
}: {
  id: string;
  grab: "handle" | "press";
  disabled?: boolean;
  className?: string;
  onStep(step: -1 | 1): void;
  children(state: SortableItemState): ReactNode;
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    attributes,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = STEPS[event.key];
    if (!step || disabled) return;
    event.preventDefault();
    // The item moves in the page now, and its grip keeps the focus there, so the keys can be
    // pressed again: moving a focused element in the page drops its focus. Done at once, not on
    // the next frame, which could take the focus back from where it has gone since.
    const grip = event.currentTarget;
    flushSync(() => onStep(step));
    if (grip.isConnected && document.activeElement !== grip) grip.focus();
  };

  return (
    <div
      ref={setNodeRef}
      data-dragging={isDragging || undefined}
      className={cn(
        "relative",
        isDragging && "z-10 drop-shadow-[0_10px_14px_rgb(23_18_43/0.3)]",
        className,
      )}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        scale: isDragging ? "1.04" : undefined,
      }}
      // On touch, a press that turns into a drag must not also open the browser's context menu.
      onContextMenu={grab === "press" ? (event) => isDragging && event.preventDefault() : undefined}
    >
      {children({
        dragging: isDragging,
        grip: {
          // dnd-kit types its listeners as bare functions; these two are its sensors' React handlers.
          onMouseDown: listeners?.onMouseDown as MouseEventHandler<HTMLElement> | undefined,
          onTouchStart: listeners?.onTouchStart as TouchEventHandler<HTMLElement> | undefined,
          ref: setActivatorNodeRef,
          onKeyDown,
          "aria-describedby": attributes["aria-describedby"],
          style: {
            touchAction: grab === "handle" ? "none" : "manipulation",
            cursor: disabled ? undefined : isDragging ? "grabbing" : "grab",
            WebkitTouchCallout: "none",
            userSelect: "none",
          },
        },
      })}
    </div>
  );
}
