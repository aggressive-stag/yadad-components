# series

One measure per group of a table view (the engine computes the groups, the component draws them): `display` `table`, `bar` or `line`. The charts are inline SVG over the same data, keyboard-operable, with the table kept as the accessible data. A gap bucket (no value) draws a dash, never a zero.

## Table

```tsx
const groups: SeriesGroupProps[] = Array.from({ length: 12 }, (_, i) => {
  const key = weekKey(i);                    // Mondays: 2026-07-06, 2026-07-13, ...
  const label = `Week of ${key}`;
  if (i % 4 === 3) return { key, label, value: undefined, text: "\u2014" };  // gap bucket
  const value = 8 + ((i * 17) % 23);
  return { key, label, value, text: String(value) };
});

<Series label="Sets per week" display="table" groups={groups}
  skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum"
/>
```

![the series widget as its accessible table: twelve weekly groups, gap rows read a dash](../assets/screens/series-table-1280-light.png)

*the series widget as its accessible table: twelve weekly groups, gap rows read a dash (1280px, light).*

## Bar

```tsx
<Series label="Sets per week" display="bar" groups={groups}
  skipped={0} loading={false} measureLabel="Sum of sets" aggregation="sum"
/>
```

![the series widget as a bar chart: twelve weeks, gap buckets drawn as dashes under the axis](../assets/screens/series-bar-1280-light.png)

*the series widget as a bar chart: twelve weeks, gap buckets drawn as dashes under the axis (1280px, light).*

## Line

```tsx
const groups: SeriesGroupProps[] = Array.from({ length: 26 }, (_, i) => {
  const key = weekKey(i);                    // Mondays: 2026-07-06, 2026-07-13, ...
  const label = `Week of ${key}`;
  if (i % 4 === 3) return { key, label, value: undefined, text: "\u2014" };  // gap bucket
  const value = 8 + ((i * 17) % 23);
  return { key, label, value, text: String(value) };
});

<Series label="Weight per week" display="line" groups={groups}
  skipped={0} loading={false} measureLabel="Avg of weight" aggregation="avg"
/>
```

![the series widget as a line chart over 26 weeks: the axis fits the data and the line breaks at each gap](../assets/screens/series-line-1280-light.png)

*the series widget as a line chart over 26 weeks: the axis fits the data and the line breaks at each gap (1280px, light).*

## In a phone frame

The bar chart inside a 390px phone container: coarser ticks, the same data.

![the series bar chart inside a phone-width frame](../assets/screens/series-bar-phone-1280-light.png)

*the series bar chart inside a phone-width frame (1280px, light).*


## What the axis does

- Bars, and lines of a `sum` or a `count`, start at zero. A `min`, `max` or `avg` line fits its data instead.
- Values below zero are drawn below it: the axis goes down as far as they do, and a negative bar hangs from the zero line.
- The space left of the axis grows with the longest number on it, so large values are not cut off.
- The engine sends at most 200 groups. A date series longer than that keeps the newest.

## The x labels

Only as many labels are drawn as fit at the width they really have: the chart measures each one as the browser paints it, host CSS included, and keeps at least 8px between neighbours. Where nothing can measure text (server rendering, jsdom) it estimates from the character count.

- The first and last group always keep their label. Between them every k-th group is labelled, with k as small as fits; a k-th label closer than k groups to the last is left out.
- A label near an edge is moved inwards rather than clipped, so it may sit off-centre from its bar or point.
- When the first and last label cannot fit side by side, only the last is drawn: the newest bucket of a date series.
- A label wider than the whole chart is cut with an ellipsis.
- Resizing the chart, or changing the label font or size, thins them again.
- Labels larger than the theme's default 14px (200% text, or a host's `--yadad-series-note-size`) get wider margins, so no axis number is clipped and no x label touches one. The chart grows taller by the same amount; the plot keeps its height.

This is visual only: the table and each mark's name and tooltip keep every group's full label.

## Theming

- `--yadad-series-label-size` — label font size; default: token `--yadad-font-size-sm` (small text (labels, secondary, table cells))
- `--yadad-series-label-color` — label color; default: token `--yadad-color-text-muted` (secondary / muted text (labels, captions, empty states))
- `--yadad-series-gap` — gap between parts; default: token `--yadad-space-1` (spacing scale, step 1 (tightest))
- `--yadad-series-font-size` — font size; default: token `--yadad-font-size-md` (base text (inputs, body, tab labels))
- `--yadad-series-border` — border color; default: token `--yadad-color-border` (borders and dividers)
- `--yadad-series-grid` — chart gridline color; default: token `--yadad-color-border` (borders and dividers)
- `--yadad-series-note-size` — font size of the note lines; default: token `--yadad-font-size-sm` (small text (labels, secondary, table cells))
- `--yadad-series-bar` — bar fill; default: token `--yadad-color-accent` (brand / primary accent — links, focus ring, selected state)
- `--yadad-series-line` — line stroke; default: token `--yadad-color-accent` (brand / primary accent — links, focus ring, selected state)
- `--yadad-series-dot` — point dot fill; default: token `--yadad-color-accent` (brand / primary accent — links, focus ring, selected state)
- `--yadad-series-dot-active` — dot fill while hovered or focused; default: token `--yadad-color-text` (main text color)
- `--yadad-series-bar-active` — bar fill while hovered or focused; default: token `--yadad-color-text` (main text color)

Before (the picture above) and after one host override:

```css
[data-yadad=series] { --yadad-series-bar: #b3541e; }
```

![the series bar chart after a host override recolouring --yadad-series-bar](../assets/screens/series-bar-1280-light-after-bar.png)

*the series bar chart after a host override recolouring --yadad-series-bar (1280px, light).*
