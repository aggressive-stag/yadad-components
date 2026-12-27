/**
 * Chart geometry shared by the series bar (17b) and line (17c) displays:
 * the axes, the "nice tick" walk, and label thinning. Kept out of Series.tsx
 * so both displays import the same rules and one fix lands in both.
 *
 * Logical units are CSS px: the viewBox is drawn at the measured container
 * width, so 1 unit = 1 px at rest (see the preserveAspectRatio Decision in
 * the 17b Report — a resize re-renders the viewBox instead of stretching).
 */
import type { Measure } from "@yadad/core";

export const CHART_HEIGHT = 260;
export const MARGIN = { top: 10, right: 8, bottom: 30, left: 36 };
/** Width assumed before the container has been measured (SSR/jsdom). */
export const CHART_FALLBACK_WIDTH = 640;
/** Clear space kept between two neighbouring x labels. */
export const LABEL_GAP_PX = 8;
/** One character of an x label where nothing can measure text (SSR, jsdom), a little generous. */
export const LABEL_CHAR_PX = 7.5;
/** Kept free at each side of the chart, so a label at the edge is not shaved. */
const LABEL_INSET_PX = 1;
/** Measured width below which the chart switches to the phone shape. */
export const CHART_PHONE_WIDTH = 420;
export const TARGET_TICKS = 5;
export const PHONE_TICKS = 3;

/** Nice axis ticks from 0 to a rounded ceiling: steps of 1, 2 or 5 × 10ⁿ. */
export function niceTicks(max: number, targetTicks: number): { ticks: number[]; top: number } {
  if (!(max > 0) || !(targetTicks > 0)) return { ticks: [0, 1], top: 1 };
  const rough = max / targetTicks;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(v);
  return { ticks, top };
}

/**
 * Nice ticks over a data range that need not include 0 (17c: a min/max/avg
 * line fits the data instead of collapsing to the ceiling). The step walks
 * 1/2/5×10ⁿ and the bounds round outward to it, so every data point lands
 * inside the axis.
 */
export function niceRange(
  min: number,
  max: number,
  targetTicks: number,
): { ticks: number[]; low: number; top: number } {
  if (!Number.isFinite(min) || !Number.isFinite(max) || !(targetTicks > 0)) {
    return { ticks: [0, 1], low: 0, top: 1 };
  }
  if (min === max) {
    // A flat run still gets a readable axis: pad one step either way.
    const pad = Math.abs(min) >= 1 ? Math.abs(min) * 0.1 : 1;
    return niceRange(min - pad, max + pad, targetTicks);
  }
  const rough = (max - min) / targetTicks;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const low = Math.floor(min / step) * step;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = low; v <= top + step / 2; v += step) ticks.push(v);
  return { ticks, low, top };
}

export interface XLabel {
  /** The group this label belongs to. */
  readonly index: number;
  /** Where its middle is drawn: the group's own centre, moved in if the text would leave the chart. */
  readonly x: number;
  /** The group label; cut with an ellipsis only when it is wider than the whole chart. */
  readonly text: string;
}

/**
 * Which x labels are drawn, from the width each one really needs. The step is
 * the smallest k for which the first label, every k-th one after it and the
 * last never come closer than `LABEL_GAP_PX`; a k-th label less than a step
 * before the last is left out, so the last one is always there. When not even
 * the first and the last fit side by side, only the last is drawn (the newest
 * bucket of a date series).
 */
export function placeXLabels(
  labels: readonly string[],
  widths: readonly number[],
  centres: readonly number[],
  chartWidth: number,
): XLabel[] {
  const n = labels.length;
  if (n === 0) return [];
  const room = chartWidth - 2 * LABEL_INSET_PX;
  const place = (index: number): XLabel & { half: number } => {
    let text = labels[index] ?? "";
    let width = widths[index] ?? 0;
    if (width > room) {
      const chars = Array.from(text);
      // Two characters short of the proportional cut: the ellipsis, and glyphs wider than average.
      text = `${chars.slice(0, Math.max(1, Math.floor((chars.length * room) / width) - 2)).join("").trimEnd()}…`;
      width = room;
    }
    const half = width / 2;
    const x = Math.min(Math.max(centres[index] ?? 0, LABEL_INSET_PX + half), chartWidth - LABEL_INSET_PX - half);
    return { index, x, text, half };
  };
  const strip = ({ index, x, text }: XLabel): XLabel => ({ index, x, text });
  for (let step = 1; step < n; step++) {
    const indexes: number[] = [];
    for (let i = 0; i === 0 || n - 1 - i >= step; i += step) indexes.push(i);
    indexes.push(n - 1);
    const placed = indexes.map(place);
    const clear = placed.every((l, j) => {
      const before = placed[j - 1];
      return before === undefined || l.x - l.half - (before.x + before.half) >= LABEL_GAP_PX;
    });
    if (clear) return placed.map(strip);
  }
  return [strip(place(n - 1))];
}

/** Tick text from the tick value and the step size (chart chrome, not data). */
export function tickText(v: number, step: number): string {
  const text = v.toFixed(step >= 1 ? 0 : Math.min(6, Math.max(0, -Math.floor(Math.log10(step)) + 1)));
  return Number(text) === 0 ? text.replace("-", "") : text; // a rounding error below zero is still zero
}

/** The label size the margins above are drawn for (`--yadad-font-size-sm` at 100% text). */
export const BASE_FONT_PX = 14;
/** Room for one character of a tick label at the default size, a little generous. */
const TICK_CHAR_PX = 9;

/**
 * The margins the tick and x labels need at their painted size. Up to the
 * default size they are `MARGIN`, so the chart keeps its shape. Larger text
 * gets more room for the top tick, between the zero tick and the x labels,
 * and for the tick digits; the chart grows taller by it, so the plot does not
 * shrink.
 */
export function chartMargins(
  fontPx: number,
  tickLabels: readonly string[],
): { top: number; bottom: number; left: number } {
  const extra = Math.max(0, fontPx - BASE_FONT_PX);
  const chars = Math.max(0, ...tickLabels.map((t) => t.length));
  return {
    // A glyph rises a little under its font size above the baseline.
    top: MARGIN.top + Math.ceil(extra * 0.93),
    // The x labels rise further and the zero tick hangs lower, by how much depends on the font: allow for a tall one.
    bottom: MARGIN.bottom + Math.ceil(extra * 1.5),
    left: Math.max(MARGIN.left, Math.ceil(chars * TICK_CHAR_PX * Math.max(1, fontPx / BASE_FONT_PX)) + 8),
  };
}

/**
 * `Decision:` the axis baseline (17c, updated by card 19). Core 0.14.0's
 * `SeriesWidgetProps` carries `aggregation: Measure["op"]` — the machine
 * answer to "what is this number" — and the axis trusts it: `min`, `max` and
 * `avg` fit their data; `sum`, `count` (and any other op) start at 0, the
 * honest default. The 17c label sniff (first word min/max/avg/average,
 * case-insensitive) survives ONLY as the fallback for an engine older than
 * core 0.14, which sends just the prose `measureLabel`; it is copy, not
 * protocol, so behaviour must never depend on it when `aggregation` is there.
 */
export function measureFitsData(aggregation: Measure["op"] | undefined, measureLabel: string): boolean {
  if (aggregation !== undefined) return aggregation === "min" || aggregation === "max" || aggregation === "avg";
  const first = measureLabel.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  return first === "min" || first === "max" || first === "avg" || first === "average";
}
