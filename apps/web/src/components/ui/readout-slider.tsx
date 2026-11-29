import { Slider as BaseSlider } from "@base-ui/react/slider";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "#/lib/cn";

/**
 * A chart's keyboard readout: for the keyboard the plot is a WAI-ARIA slider
 * over its points (Base UI `Slider`), one tab stop whose arrow keys (and Home,
 * End, Page Up / Down) walk the points, each announced by `valueText`.
 * Pointing stays the chart's own — the mouse shows the point under it, a
 * finger picks the column it touched — so the slider's dragging is off.
 */
export function ReadoutSlider({
  count,
  index,
  onIndexChange,
  label,
  valueText,
  className,
  children,
  onPointerDown,
  ...plot
}: {
  /** How many points the chart has. */
  count: number;
  /** The point the readout shows. */
  index: number;
  onIndexChange(index: number): void;
  /** Accessible name of the readout. */
  label: string;
  /** What a screen reader announces for the point ("date: value"). */
  valueText?: string;
  /** The plot's box: the slider's control, laid out as the chart needs it. */
  className?: string;
  children: ReactNode;
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "className">) {
  return (
    <BaseSlider.Root
      value={index}
      onValueChange={(next) => onIndexChange(Array.isArray(next) ? (next[0] ?? 0) : next)}
      min={0}
      max={Math.max(0, count - 1)}
      step={1}
      disabled={count === 0}
      // No box of its own: the plot lays out in the chart as it always has.
      className="contents"
    >
      <BaseSlider.Control
        {...plot}
        onPointerDown={(event) => {
          event.preventBaseUIHandler();
          onPointerDown?.(event);
        }}
        className={cn(
          "rounded-lg outline-none has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-brand/40",
          className,
        )}
      >
        {children}
        <BaseSlider.Thumb
          aria-label={label}
          getAriaValueText={valueText === undefined ? undefined : () => valueText}
          className="sr-only"
        />
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
