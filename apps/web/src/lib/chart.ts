import { scaleLinear } from "d3-scale";
import { area, line } from "d3-shape";

/**
 * The charts' scales and paths, from d3: a value axis with a "nice" top
 * (`scaleLinear().nice()`) and plots drawn in percent of the plot's box
 * (a 100 × 100 `viewBox`, or CSS heights and offsets).
 */

/**
 * The value axis for values up to `peak`, mapped to 0-100 % of the plot's
 * height (clamped). Its top is round, so the three printed ticks (0, half,
 * top) are too; with `whole`, a half is never a fraction (counts, coins).
 */
export function valueScale(
  peak: number,
  { whole = false, top }: { whole?: boolean; top?: number } = {},
) {
  // A chart with a fixed top (a share out of 100 %) keeps it as it is.
  if (top !== undefined) return scaleLinear().domain([0, top]).range([0, 100]).clamp(true);
  const scale = scaleLinear()
    .domain([0, Math.max(peak, whole ? 2 : 0) || 1])
    .nice(2)
    .range([0, 100])
    .clamp(true);
  const niceTop = scale.domain()[1] ?? 1;
  // `nice(2)` may end on an odd number of whole steps (3): one more step keeps the half whole.
  return whole && !Number.isInteger(niceTop / 2) ? scale.domain([0, niceTop + 1]) : scale;
}

/** The top of a value axis (see `valueScale`). */
export const axisTop = (scale: ReturnType<typeof valueScale>): number => scale.domain()[1] ?? 1;

/** Where position `index` of `count` sits across the plot, in percent (one alone sits in the middle). */
export function positionScale(count: number) {
  return count <= 1
    ? () => 50
    : scaleLinear()
        .domain([0, count - 1])
        .range([0, 100]);
}

/** A line through the values and the area under it, as SVG paths in a 100 × 100 box (y grows down). */
export function trendPaths(values: number[], scale: ReturnType<typeof valueScale>) {
  const x = positionScale(values.length);
  const y = (value: number) => 100 - scale(value);
  return {
    line: line<number>((_, index) => x(index), y)(values) ?? "",
    area:
      area<number>()
        .x((_, index) => x(index))
        .y0(100)
        .y1(y)(values) ?? "",
  };
}
