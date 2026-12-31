// scripts/theming.ts — the D15 theming gate and the generated reference.
//
// Two jobs, one source of truth (plain Node, no dependencies):
//
//   node scripts/theming.ts check      (default; `pnpm theming:check`)
//     Read every sets/**/*.css and FAIL if any rule below is broken.
//
//   node scripts/theming.ts write      (`pnpm theming:docs`)
//     Regenerate THEMING.md from the component CSS + TSX. Run it after
//     touching a stylesheet. scripts/theming.test.ts re-runs this and fails
//     if the committed THEMING.md has drifted, so the reference cannot go out
//     of date with the CSS.
//
// ---------------------------------------------------------------------------
// RULES (the "decide the exact rule" of card 5). Every component stylesheet
// (sets/**/*.css) is checked on its comment-stripped text (comments are never
// checked — they explain the CSS, and the prose mentions px freely). A value
// that breaks a rule is a violation UNLESS the offending line, or the line
// directly above it, carries an inline `/* theming: <reason> */` exception
// comment. The gate records every exception so it stays visible.
//
//   1. LAYER.  All CSS lives inside ONE top-level `@layer yadad.*` block
//      (yadad.components today). Unlayered host CSS must always win (D15), so
//      nothing may sit outside the layer.
//
//   2. COLORS. No hard-coded color: no hex (#fff/#ffffff), no functional
//      color (rgb/rgba/hsl/hsla/oklch/oklab/lab/lch with parentheses), and no
//      CSS named color on a color property. The only allowed color keywords
//      are `transparent`, `currentColor` and `inherit`. Every real color
//      comes from a token (var(--yadad-*)).
//
//   3. LENGTHS. The only hard-coded length allowed is the `1px` hairline
//      (border/outline weights — the repo-wide convention, also guarded by
//      registry/styles.test.ts). Every other length (px/rem/em) must be a
//      token or a per-component variable default. `0` and percentages
//      (relative sizing, e.g. `inline-size: 100%`) are not lengths and are
//      not flagged.
//
//   4. UNITLESS. Unitless numbers are not lengths — font-weight (600/700),
//      opacity (0.6), line-height, z-index and calc multipliers (* 2, * 0.5)
//      are never flagged.
//
// The exception comment is the escape hatch for a genuine, documented need
// (a length with no token, a value the engine requires). It must state a
// reason; it is recorded by `check` and surfaced in the gate output.
// ---------------------------------------------------------------------------
import { globSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { TOKEN_NAMES } from "@yadad/theme";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SETS = path.join(root, "sets");
const THEMING_MD = path.join(root, "THEMING.md");

// The theme tokens, read from the source of truth: TOKEN_NAMES in @yadad/theme
// (packages/theme/src/tokens.ts), the same list the engine emits into
// tokens.css. Each is --yadad-<name>. Deriving it here (card 20) means a token
// added upstream is covered by the report the moment the theme is bumped —
// a hand-copied list silently drifts, which is the drift check-engine.ts
// exists to kill but cannot reach.
// A component "reads" a token when its CSS references var(--yadad-<name>).
const TOKENS: readonly string[] = TOKEN_NAMES;

const TOKEN_SET = new Set(TOKENS);

// "What each token is" for the reference.
export const TOKEN_DESCRIPTION: Record<string, string> = {
  "color-text": "main text color",
  "color-text-muted": "secondary / muted text (labels, captions, empty states)",
  "color-background": "page and control background",
  "color-surface": "raised surface (sections, panels, table headers)",
  "color-border": "borders and dividers",
  "color-accent": "brand / primary accent — links, focus ring, selected state",
  "color-danger": "error / danger text and borders",
  "space-1": "spacing scale, step 1 (tightest)",
  "space-2": "spacing scale, step 2",
  "space-3": "spacing scale, step 3",
  "space-4": "spacing scale, step 4 (loosest)",
  "radius-sm": "small corner radius (inputs, buttons, chips)",
  "radius-md": "medium corner radius (cards, panels, sections)",
  "font-family": "base font stack",
  "font-size-sm": "small text (labels, secondary, table cells)",
  "font-size-md": "base text (inputs, body, tab labels)",
  "focus-ring-width": "keyboard focus-ring width",
  "color-category-0": "category colour slot 0 (blue); an option's colour index picks the slot",
  "color-category-1": "category colour slot 1 (red); an option's colour index picks the slot",
  "color-category-2": "category colour slot 2 (orange); an option's colour index picks the slot",
  "color-category-3": "category colour slot 3 (yellow); an option's colour index picks the slot",
  "color-category-4": "category colour slot 4 (green); an option's colour index picks the slot",
  "color-category-5": "category colour slot 5 (teal); an option's colour index picks the slot",
  "color-category-6": "category colour slot 6 (purple); an option's colour index picks the slot",
  "color-category-7": "category colour slot 7 (pink); an option's colour index picks the slot",
  "shadow-sm": "small elevation shadow (sections); optional, no shadow when unset",
  "shadow-md": "medium elevation shadow (panels, cards); optional, no shadow when unset",
};

// The only color keywords D15 allows without a token.
const COLOR_KEYWORDS = new Set(["transparent", "currentcolor", "inherit"]);

// Property names that take a color in their value (for named-color detection,
// to avoid flagging layout keywords). Hex and functional colors are caught
// regardless of property.
const COLOR_PROPS = new Set([
  "color", "background", "background-color", "background-image",
  "border", "border-color", "border-top", "border-right", "border-bottom", "border-left",
  "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-inline", "border-inline-color", "border-inline-start", "border-inline-end",
  "border-block", "border-block-color", "border-block-start", "border-block-end",
  "outline", "outline-color", "fill", "stroke", "accent-color",
  "box-shadow", "text-shadow", "caret-color", "text-decoration-color", "column-rule-color",
]);

// The 148 CSS named colors (CSS Color Module Level 3) to reject on a color
// property. Hex + functional colors are caught by pattern; named colors need
// an explicit list. Excluded: transparent, currentColor, inherit (allowed).
const NAMED_COLORS = new Set([
  "aliceblue","antiquewhite","aqua","aquamarine","azure","beige","bisque","black",
  "blanchedalmond","blue","blueviolet","brown","burlywood","cadetblue","chartreuse",
  "chocolate","coral","cornflowerblue","cornsilk","crimson","cyan","darkblue",
  "darkcyan","darkgoldenrod","darkgray","darkgreen","darkkhaki","darkmagenta",
  "darkolivegreen","darkorange","darkorchid","darkred","darksalmon","darkseagreen",
  "darkslateblue","darkslategray","darkturquoise","darkviolet","deeppink",
  "deepskyblue","dimgray","dodgerblue","firebrick","floralwhite","forestgreen",
  "fuchsia","gainsboro","ghostwhite","gold","goldenrod","gray","green",
  "greenyellow","honeydew","hotpink","indianred","indigo","ivory","khaki",
  "lavender","lavenderblush","lawngreen","lemonchiffon","lightblue","lightcoral",
  "lightcyan","lightgoldenrodyellow","lightgray","lightgreen","lightpink",
  "lightsalmon","lightseagreen","lightskyblue","lightslategray","lightsteelblue",
  "lightyellow","lime","limegreen","linen","magenta","maroon","mediumaquamarine",
  "mediumblue","mediumorchid","mediumpurple","mediumseagreen","mediumslateblue",
  "mediumspringgreen","mediumturquoise","mediumvioletred","midnightblue","mintcream",
  "mistyrose","moccasin","navajowhite","navy","oldlace","olive","olivedrab",
  "orange","orangered","orchid","palegoldenrod","palegreen","paleturquoise",
  "palevioletred","papayawhip","peachpuff","peru","pink","plum","powderblue",
  "purple","rebeccapurple","red","rosybrown","royalblue","saddlebrown","salmon",
  "sandybrown","seagreen","seashell","sienna","silver","skyblue","slateblue",
  "slategray","snow","springgreen","steelblue","tan","teal","thistle","tomato",
  "turquoise","violet","wheat","white","whitesmoke","yellow","yellowgreen",
]);

// --- CSS comment stripping (line-preserving) --------------------------------
// Replace comment characters with spaces but keep newlines, so line numbers of
// the code stay stable. Returns { code, exemptLines } where exemptLines is the
// set of 1-based line numbers that carry (or directly precede) a
// `/* theming: */` exception comment.
function stripComments(css: string): { code: string; exempt: Set<number> } {
  const out = Array.from(css);
  const exempt = new Set<number>();
  let i = 0;
  while (i < out.length) {
    const open = out.join("").slice(i).indexOf("/*");
    if (open === -1) break;
    const start = i + open;
    const closeRel = out.join("").slice(start + 2).indexOf("*/");
    const end = closeRel === -1 ? out.length : start + closeRel + 4; // index just past the closing '/'
    const text = out.slice(start, end).join("");
    const isExempt = /theming:/.test(text);
    for (let k = start; k < end; k++) if (out[k] !== "\n") out[k] = " ";
    if (isExempt) {
      // Mark the line of the closing */ (covers both an inline comment and a
      // standalone comment sitting on the line above the offending rule), and
      // the line of the opening /* for a single-line comment.
      const lastLine = lineOf(out, end - 1);
      const firstLine = lineOf(out, start);
      exempt.add(lastLine);
      exempt.add(firstLine);
    }
    i = end;
  }
  return { code: out.join(""), exempt };
}
function lineOf(arr: string[], idx: number): number {
  let n = 1;
  for (let k = 0; k < idx; k++) if (arr[k] === "\n") n++;
  return n;
}
function lineOfCode(code: string, idx: number): number {
  let n = 1;
  for (let k = 0; k < idx; k++) if (code[k] === "\n") n++;
  return n;
}

// --- rule checks ------------------------------------------------------------
const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const FUNC_COLOR = /\b(rgba?|hsla?|oklch|oklab|lab|lch)\s*\(/g;
const LENGTH = /(\d*\.?\d+)(px|rem|em)\b/g;

function isExempt(exempt: Set<number>, line: number): boolean {
  return exempt.has(line) || exempt.has(line - 1);
}

export interface Finding {
  kind: string;
  msg: string;
  file: string;
  line: number;
}

export function checkFile(file: string, css: string): { file: string; violations: Finding[]; exceptions: Finding[] } {
  const { code, exempt } = stripComments(css);
  const violations: Finding[] = [];
  const exceptions: Finding[] = [];
  const record = (kind: string, msg: string, line: number): void => {
    const p: Finding = { kind, msg, file, line };
    if (isExempt(exempt, line)) { exceptions.push(p); }
    else { violations.push(p); }
  };

  // 1. layer: the whole file is one top-level `@layer yadad.* { ... }` block.
  // Brace-count from the layer's opening brace (comments are already blanked,
  // so every brace here is a real CSS brace).
  const t = code.trim();
  const lm = t.match(/^@layer\s+yadad\.[a-z0-9.-]+\s*\{/);
  if (!lm) {
    record("layer", "file is not wrapped in a single @layer yadad.* block", 1);
  } else {
    let depth = 0, closeIdx = -1;
    for (let i = (lm.index ?? 0) + lm[0].length - 1; i < t.length; i++) {
      if (t[i] === "{") depth++;
      else if (t[i] === "}") { depth--; if (depth === 0) { closeIdx = i; break; } }
    }
    if (closeIdx === -1) record("layer", "unbalanced braces: the @layer block never closes", 1);
    else if (t.slice(closeIdx + 1).trim() !== "") record("layer", "content found outside the @layer yadad.* block", 1);
  }

  // 2 + 3. per-line color and length checks on the code.
  const lines = code.split("\n");
  lines.forEach((raw, idx) => {
    const line = idx + 1;
    const declMatch = raw.match(/^\s*([a-z-]+)\s*:/);
    const prop = declMatch?.[1] ? declMatch[1].toLowerCase() : null;

    let h: RegExpExecArray | null;
    HEX.lastIndex = 0;
    while ((h = HEX.exec(raw)) !== null) record("color", `hard-coded hex color ${h[0]}`, line);

    let f: RegExpExecArray | null;
    FUNC_COLOR.lastIndex = 0;
    while ((f = FUNC_COLOR.exec(raw)) !== null) record("color", `hard-coded ${f[1]}(...) color`, line);

    if (prop && COLOR_PROPS.has(prop)) {
      for (const word of raw.slice(raw.indexOf(":") + 1).split(/[,\s();()]+/g)) {
        const w = word.toLowerCase();
        if (!w) continue;
        if (COLOR_KEYWORDS.has(w)) continue;
        if (NAMED_COLORS.has(w)) record("color", `named color "${w}" on ${prop}`, line);
      }
    }

    let l: RegExpExecArray | null;
    LENGTH.lastIndex = 0;
    while ((l = LENGTH.exec(raw)) !== null) {
      const num = l[1] ?? "", unit = l[2] ?? "";
      // allowed: zero (any unit) and the 1px hairline
      if (num === "0" || (num === "1" && unit === "px")) continue;
      record("length", `hard-coded length ${num}${unit} (use a token or a per-component variable)`, line);
    }
  });

  // 4. reduced motion (card 15c): any file that animates must say what
  // happens when the user asks not to. One machine-enforced rule so the
  // promise holds from card 15e onward: a file may not contain a
  // `transition:`/`animation:` declaration (other than `none`) unless the
  // same file carries a `@media (prefers-reduced-motion: reduce)` block.
  const MOTION_DECL = /(?:^|[{;])\s*(transition|animation)(-duration|-property|-name)?\s*:\s*([^;{}]+)/gm;
  let motion: RegExpExecArray | null;
  let animates: string | null = null;
  let motionAt = 0;
  MOTION_DECL.lastIndex = 0;
  while ((motion = MOTION_DECL.exec(code)) !== null) {
    const value = (motion[3] ?? "").trim();
    if (value === "none" || value === "") continue;
    animates = `${motion[1]}${motion[2] ?? ""}:`;
    motionAt = motion.index;
    break;
  }
  if (animates && !code.includes("prefers-reduced-motion")) {
    const line = code.slice(0, motionAt).split("\n").length;
    record("motion", `animates (${animates}) without a @media (prefers-reduced-motion: reduce) override in this file`, line);
  }

  return { file, violations, exceptions };
}

export function checkStyles(): { files: string[]; violations: Finding[]; exceptions: Finding[] } {
  const files = globSync(path.join(SETS, "**", "*.css")).sort();
  const allViolations: Finding[] = [];
  const allExceptions: Finding[] = [];
  for (const file of files) {
    const r = checkFile(path.relative(root, file), readFileSync(file, "utf8"));
    allViolations.push(...r.violations);
    allExceptions.push(...r.exceptions);
  }
  return { files: files.map((f) => path.relative(root, f)), violations: allViolations, exceptions: allExceptions };
}

// --- reference generation ---------------------------------------------------
// What each data-part is, per component. Curated prose; the generator FAILS
// if the TSX renders a part not described here (loud, not silent drift).
const PART_DESCRIPTION: Record<string, Record<string, string>> = {
  board: {
    root: "the `<section>` wrapper",
    header: "the title + group-by row",
    title: "the board title (`<h2>`)",
    swatch: "the RFC 0008 column-colour dot in a column heading (`data-slot=0..7`; `aria-hidden` — the label text beside it is the signal; no dot for a colour outside the documented vocabulary)",
    "group-by": "the group-by picker wrapper (shown with more than one grouping)",
    "group-by-label": "the group-by picker's `<label>`",
    input: "the group-by `<select>` (shares the select component's styling)",
    notice: "the notice above the columns (e.g. an over-cap message)",
    status: "the visible live region that announces changes",
    columns: "the horizontally scrolling row of columns",
    column: "one column (a labelled region)",
    "column-heading": "a column's heading (`<h3>`) with label and count",
    "column-label": "a column's label text",
    "column-count": "a column's card count",
    cards: "a column's card list; scrolls on its own",
    "column-empty": "the placeholder in a column with no cards",
    card: "one card (list item)",
    "card-open": "the button that opens a card (when the view has a row action)",
    "card-static": "a card's content when it cannot be opened (no `onOpenCard`, or `openable: false`)",
    "card-description": "hidden text holding the card's `label`, which describes `card-open` when `openLabel` names it",
    "card-content": "a card's title and small card fields",
    "move-trigger": "the \"Move to…\" button on a movable card",
    "move-panel": "the inline form with the column list and confirm/cancel buttons",
    "move-label": "the move list's `<label>`",
    "move-select": "the move list's `<select>` of columns (shares the select component's styling)",
    "move-confirm": "the move form's confirm button",
    "move-cancel": "the move form's cancel button",
    done: "the card's completion checkbox label (RFC 0008 item 3; only when the view declares `doneField`)",
    "done-input": "the native completion `<input type=checkbox>`",
    "done-label": "the visible \"Done\" text beside the checkbox",
    actions: "a card's record-actions cluster (next to the move path)",
    action: "one record-action button on a card",
    "actions-trigger": "the \"Actions…\" button that opens the card's action menu (two or more actions)",
    "actions-panel": "the open card action menu, in flow under the trigger",
    "actions-cancel": "the action menu's cancel button",
    "action-status": "the card's polite \"Working...\" live region",
    "skeleton-card": "a card-shaped placeholder shown while a column's cards load (card 15e)",
    "loading-text": "visually hidden \"Loading cards…\" text — the skeleton bars' alternative",
  },
  boolean: { input: "the checkbox `<input>`", display: "read-only value" },
  calendar: {
    root: "the `<section>` wrapper",
    header: "the title + nav + mode-switch row",
    title: "the current month/week title (`<h2>`)",
    nav: "the previous/today/next button group",
    "nav-previous": "the previous-period button",
    "nav-today": "the jump-to-today button",
    "nav-next": "the next-period button",
    "mode-switch": "the month/week toggle button group",
    "mode-button": "one mode-switch button",
    notice: "the notice shown above the grid (e.g. a result was truncated)",
    status: "the live region announcing the result of a move or a refusal",
    legend: "the colour-slot legend list",
    "legend-item": "one legend entry",
    "legend-swatch": "one legend entry's colour swatch",
    "legend-label": "one legend entry's label text",
    grid: "the `role=\"grid\"` wrapper",
    navigator: "the phone-only week/month map above the agenda (hidden at base; shown in the phone container, card 32a); a role=group with its own roving tabindex, separate from the list grid's",
    "navigator-weekday-row": "the navigator's weekday header row",
    "navigator-weekday": "one navigator column header — the single first grapheme of the weekday short name, named by its long form",
    "navigator-row": "one week's row of navigator day buttons",
    "navigator-day": "one navigator day <button>; selecting it scrolls the list to that day; today is a circle + weight, the selection an accent pill, out-of-month days muted but tappable",
    "navigator-day-number": "a navigator day's day-of-month number (the circle/pill paint lands here)",
    "navigator-dot": "the busy-day dot — one per day with entries, regardless of count (the count is in the button's accessible name)",
    "navigator-toggle": "the grabber that expands the pinned week strip to the month and back (aria-expanded + aria-controls on the rendered rows; week mode has none — one row is already a strip)",
    "earlier-toggle": "the \"Earlier (N)\" fold toggle (phone only; collapsed by default, aria-expanded; the laptop never shows it and renders every day)",
    "phone-grid": "the phone-only compact month grid (RFC 0013 item 19, card 58): shown in the phone container in place of the day list when the view declares phoneLayout grid (hidden at base); a role=group with its own roving tabindex, separate from the list grid's",
    "phone-grid-weekday-row": "the phone grid's weekday header row",
    "phone-grid-weekday": "one phone grid column header — the single first grapheme of the weekday short name, named by its long form",
    "phone-grid-row": "one week's row of phone grid days",
    "phone-grid-day": "one phone grid day — a <button> when the calendar is pressable (a press chooses it), a plain div otherwise; days that have entries and the chosen day are marked, out-of-month days muted",
    "phone-grid-day-number": "a phone grid day's day-of-month number (the circle/pill paint lands here)",
    "phone-grid-dot": "the busy-day dot — one per day with entries, regardless of count (the count is in the day's accessible name)",
    "weekday-row": "the weekday header row",
    weekday: "one weekday column header",
    "day-row": "one week's row of day cells",
    day: "one day's `role=\"gridcell\"`",
    "day-head": "a day cell's weekday + day-number + today-badge row",
    "day-number": "a day cell's day-of-month number (bold in the phone agenda, card 31d)",
    "day-weekday": "a day cell's short weekday (the set's own weekday names); hidden outside the phone agenda reflow, where it heads the day (card 31d)",
    "day-date": "a day cell's full-date heading, hidden by default and in the phone agenda reflow (card 31d); still carries day.label for assistive tech",
    "today-badge": "the visible \"Today\" word badge",
    "chosen-badge": "the visible \"Chosen\" word badge (RFC 0013 item 19), beside the today badge on the chosen day",
    entries: "a day cell's entry list",
    entry: "one entry (list item)",
    "entry-open": "an entry rendered as an open-entry button (when `onOpenEntry` is set)",
    "entry-static": "an entry rendered as plain content (when `onOpenEntry` is not set, or `openable: false`)",
    "entry-description": "hidden text holding the entry's `label`, which describes `entry-open` when `openLabel` names it",
    "entry-content": "an entry's title + detail fields",
    "entry-color": "an entry's colour-slot swatch",
    overflow: "the \"+N more\" button that reveals entries hidden past the per-day cap",
    "move-trigger": "the \"Move to day…\" button for a movable entry",
    "move-panel": "the inline panel with the date input and confirm/cancel buttons",
    "move-label": "the move panel's date-input `<label>`",
    "move-input": "the move panel's date `<input>`",
    "move-confirm": "the move panel's confirm button",
    "move-cancel": "the move panel's cancel button",
    done: "the entry's completion checkbox label (RFC 0008 item 3; only when the view declares `doneField`)",
    "done-input": "the native completion `<input type=checkbox>`",
    "done-label": "the visible \"Done\" text beside the checkbox",
    actions: "the entry's record-actions cluster (RFC 0007), next to the entry",
    action: "one record-action button (`data-tone` = neutral | danger)",
    "actions-trigger": "the \"Actions…\" menu trigger (two or more actions)",
    "actions-panel": "the opened actions menu panel",
    "actions-cancel": "the actions menu's Cancel button",
    "action-status": "the \"Working...\" live-region text while an action is in flight",
  },
  button: { root: "the `<button>`" },
  composer: { root: "the chip row’s `<nav>` (the renderer’s saved-filters hook)" },
  count: { root: "the widget wrapper", label: "the count label (an `<h2>`: the widget's heading)", value: "the counted value (wraps when long)" },
  series: { root: "the widget wrapper", label: "the widget label above the table (an `<h2>`: the widget's heading)", caption: "the table's `<caption>` (visually hidden; the visible label is the part above)", table: "the group/value `<table>` (named by the label; `aria-hidden` with skeleton rows while loading; visually hidden when `display=\"bar\"` or `display=\"line\"` draws — it is still the data screen readers use)", "group-header": "the group column's `<th>`", "measure-header": "the value column's `<th>` (shows `measureLabel`)", "skeleton-row": "a loading placeholder `<tr>` (one per row, bars inside)", "group-row": "one group's `<tr>` (`data-gap` when the group has no value)", "group-label": "the group's label cell", "group-value": "the group's preformatted text, right-aligned", empty: "the loaded-but-no-groups cell", error: "the failed-read note (`role=alert`)", skipped: "the \"N records without a group\" note", partial: "the \"Partial: read of total records read\" note", chart: "the chart wrapper (measured for width; holds the skeleton while loading)", "chart-skeleton": "the loading block where the plot will be", "chart-svg": "the `<svg>` (`role=\"img\"`, named by the label)", axis: "the value-axis group", tick: "one axis tick (gridline + label)", gridline: "one horizontal gridline", "tick-label": "one axis tick's number", baseline: "the chart's baseline", "bar-group": "one bar's `<g>` (the focusable unit: roving tabindex, arrows move)", bar: "one bar's `<rect>` (`data-active` on hover/focus)", "bar-label": "one group's label under the bars (thinned when they would collide)", "gap-group": "a no-value group's `<g>` (no bar and no dot, just the dash)", "gap-dash": "the \"–\" drawn where a no-value group's bar or point would be", tooltip: "the visual label+text echo of the focused/hovered mark (`aria-hidden`; the words live in the mark's name and the table)", line: "the line `<path>` — one segment per run of non-null values, so the line breaks at null", "point-group": "one point's `<g>` (the focusable unit: roving tabindex, arrows move)", dot: "one point's `<circle>` (`data-active` on hover/focus)", "x-label": "one group's label under the points (thinned when they would collide)", "x-labels": "the label layer for the line (paint-only; `aria-hidden` — the table and the point names carry the words)", "point-hit": "one point's transparent slot-wide hit rect (the pointer target; the dot alone is too small)" },
  date: { input: "the date `<input>`", display: "read-only value (`<time>`)" },
  datetime: { input: "the datetime `<input>`", display: "read-only value (`<time>`)" },
  dialog: { root: "the modal `<dialog>`", header: "the header row (title + close)", title: "the accessible name as a heading", close: "the close control", body: "the scrollable content the renderer builds" },
  "error-summary": { root: "the alert region", item: "one error line", message: "the error message", hint: "the error hint" },
  "field-frame": { root: "the field wrapper (label, control, error)", label: "the field `<label>`", required: "the required marker", errors: "the error list region", error: "one error message" },
  number: { root: "the field wrapper (input + unit)", input: "the number `<input>`", unit: "the unit suffix (e.g. kg)", decrement: "the − button (fields with a `step`, outside table cells)", increment: "the + button", value: "with steppers, the wrapper of the input and unit (its own line when the row is too narrow)", status: "visually hidden polite text announcing the value a button just set", display: "read-only value" },
  panel: { root: "the panel wrapper", title: "the panel title" },
  pager: { root: "the `<nav>` wrapper", info: "the count text between the buttons (polite live text; the registry pager marks the current page here with aria-current)" },
  skeleton: { skeleton: "a grey placeholder bar (`aria-hidden`; the loading announcement stays the host's text)" },
  check: { "check-input": "the native `<input type=\"checkbox\">` itself — with `appearance: none` it IS the painted box (border, fill, tick); it carries `data-yadad=\"check\"`, so style it with the check component's variables, not the owning component's" },
  section: { root: "the `<fieldset>` wrapper", title: "the `<legend>` title" },
  reference: { input: "the picker `<select>`; it carries `data-yadad=\"select\"`, so style it with the select component's variables and selector, not this component's", status: "the status line under the picker (loading, error, empty, cut short)", combobox: "wrapper of the type-to-filter input and its popup (8 or more records)", listbox: "the combobox popup `<ul role=\"listbox\">`", option: "one `<li role=\"option\">` in the popup (`data-active` = the keyboard-highlighted one, `data-state=\"empty\"` = the No matches row)", display: "read-only label of the referenced record", swatch: "the RFC 0008 `colorFrom` dot beside the label (`data-slot=0..7`; `aria-hidden`; no dot for a colour outside the documented vocabulary)" },
  select: { input: "the `<select>` picker", display: "read-only value (`inline-flex`, gap before the dot)", swatch: "the RFC 0008 option-colour dot (`data-slot=0..7` = the documented vocabulary index; `aria-hidden` — the label text beside it is the signal)" },
  table: { root: "the table wrapper (scroll container)", table: "the `<table>`", caption: "the `<caption>`", header: "a column `<th>` (carries `data-column-id`, the column's id, to style one column; the record-actions column is `_actions`)", sort: "a sortable-header button", "sort-indicator": "the sort direction arrow", "sort-status": "visually hidden sort direction text inside the sort button", empty: "the empty-state cell", row: "a data `<tr>`", cell: "a data `<td>` (carries `data-column-id` like its column's header; `data-label` stays the display label for the phone card layout)", "skeleton-row": "a placeholder `<tr>` shown while rows load (card 15e)", group: "one row group's `<tbody>` (RFC 0013 item 5; `data-group-id` is the group's id)", "group-row": "the `<tr>` holding a group's heading", "group-header": "the group's heading `<th scope=\"rowgroup\">` (spans every column; carries `data-group-id`)", continued: "the \"(continued)\" marker inside a carried-over group's heading", actions: "the actions cell wrapper (RFC 0007)", "actions-list": "the row's action buttons side by side (desktop)", action: "one record-action button (`data-tone` = neutral | danger)", "actions-trigger": "the phone \"Actions…\" menu trigger", "actions-panel": "the opened phone menu panel", "actions-cancel": "the menu's Cancel button", "action-status": "the \"Working...\" live-region text while an action is in flight" },
  tabs: { root: "the tab component wrapper", list: "the `<tablist>` (scrolls internally for long lists)", tab: "a tab button", panel: "the selected tab's panel" },
  tags: { input: "the chip-editor wrapper (chips + add row)", chips: "the `<ul>` of entered chips (wraps)", chip: "one entered chip (`<li>` in the editor, `<span>` in the display)", "chip-label": "the chip's text", remove: "the chip's remove button", editor: "the wrapper of the add row (text input + Add button)", "add-input": "the text `<input>` for the next tag", add: "the add button", display: "read-only chips (em-dash marker when empty)" },
  time: { input: "the time `<input>`", display: "read-only value (`<time>`; em-dash marker when empty)" },
  text: { input: "the text `<input>`, or the `<textarea>` (`data-multiline=\"true\"`) for a multiline field", display: "read-only value (`data-multiline=\"true\"` keeps its line breaks)", "diff-same": "a word-diff run present in both versions (compare column, RFC 0007)", "diff-added": "a `<ins>` run only in the new version", "diff-removed": "a `<del>` run only in the old version", "diff-label": "visually hidden \"added:\" / \"removed:\" text prefixing a diff run" },
};

const COMPONENT_INTRO: Record<string, string> = {
  boolean: "A single on/off field, rendered as a checkbox.",
  check: "Internal shared primitive (card 31b): the painted checkbox every completion control uses — the calendar's `done` box today, board and boolean in 31c. Apps never render it directly; they theme it through these variables.",
  board: "Cards in columns, one column per value of a field, with a group-by picker; columns scroll sideways and each column scrolls on its own.",
  calendar: "A month/week grid of entries with navigation, a colour-slot legend, and a keyboard/touch move control.",
  button: "A pressable control with primary/secondary variants.",
  count: "A big-number widget with a label (e.g. a total).",
  series: "One measure per group of a table view, drawn as a compact captioned table, a bar chart, or a line chart (the engine computes the groups; bar and line draw over this same table — the line breaks at null and shows every point as a dot, so a lone point is visible).",
  date: "A date field, rendered as a native date input.",
  datetime: "A date-and-time field, rendered as a native datetime-local input.",
  dialog: "A modal dialog: the renderer builds the content, the component owns the modal behaviour (focus trap, inert background, Escape).",
  "error-summary": "An alert that lists the document's errors up front.",
  "field-frame": "The label + control + error wrapper every field type uses.",
  number: "A numeric field with an optional unit suffix.",
  panel: "A titled or untitled content surface with a scrollable body.",
  section: "A titled or untitled grouping with a border.",
  reference: "A link to a record of another entity, rendered as a native picker with fewer than 8 records and as a type-to-filter combobox from 8 on, both styled by the select component (its `--yadad-select-*` variables apply).",
  select: "A single-choice field, rendered as a native picker; the display shows `label ?? value` and the documented 8-colour vocabulary as a token-derived dot beside the label (card 23b).",
  table: "A data table with sortable headers and an empty state.",
  tabs: "A tab list with a single selected tab and its panel.",
  tags: "A free-text tag list (RFC 0008 item 15): chips with remove buttons, an add row, and Backspace-on-empty removes the last chip.",
  time: "A time-of-day field (RFC 0008 item 14), rendered as a native time input.",
  text: "A text field: a single-line input, or a textarea when the field is `multiline`.",
};

// Per-component variable descriptions. Keys are the variable's suffix
// (without the --yadad-<component>- prefix). The generator FAILS if the CSS
// declares a variable whose suffix is not described here.
const VAR_DESCRIPTION: Record<string, string> = {
  // shared vocabulary
  padding: "inner padding", width: "inline size", radius: "corner radius",
  color: "foreground color", background: "background", border: "border color",
  "border-width": "border width", "border-invalid": "border color when invalid",
  "focus": "focus-ring color", "font-family": "font stack", "font-size": "font size",
  "font-weight": "font weight", gap: "gap between parts", spacing: "space after the component",
  size: "control size", accent: "accent color",
  // dialog
  "dialog-max-height": "maximum height before the body scrolls", "dialog-max-width": "maximum inline size on wide screens",
  "dialog-header-gap": "gap between the title and the close control", "dialog-header-padding": "header padding",
  "dialog-header-border": "header separator color", "dialog-header-border-width": "header separator width",
  "dialog-title-font-size": "title font size", "dialog-close-color": "close control colour",
  "dialog-close-focus": "close control focus-ring colour", "dialog-close-font-size": "close control glyph size",
  "dialog-close-radius": "close control corner radius", "dialog-body-padding": "body padding",
  "dialog-subject-margin": "margin around the confirm subject line", "dialog-subject-color": "confirm subject line text color",
  "dialog-subject-font-size": "confirm subject line font size", "dialog-subject-font-weight": "confirm subject line font weight",
  "dialog-backdrop": "backdrop colour (top layer only)", "dialog-backdrop-opacity": "backdrop opacity (top layer only)",
  "dialog-title-min-width": "the width the title keeps beside the close control; with less room it takes the line below", "dialog-actions-gap": "space above a button that follows another block in the body", "dialog-shadow": "drop shadow under the dialog box", "dialog-close-tap": "close control tap target (width and height)",
  // board
  "board-column-width": "inline size of a column",
  "board-column-max-height": "tallest a column's card list gets before it scrolls",
  "board-phone-column-max-height": "tallest a column's card list gets before it scrolls on a phone",
  "board-drop-target": "outline color of the column a dragged card can drop on",
  "board-hidden-column-width": "width of the slim drop target for the hidden no-value column shown while a card is dragged",
  "board-hidden-column-height": "minimum height of that drop target",
  "board-drop-background": "background of the column a dragged card is over",
  "board-column-background": "column background",
  "board-card-background": "card background",
  "board-card-hover": "background of an openable card under the pointer",
  "board-count-background": "column count badge background",
  "board-count-color": "column count and empty-column text color",
  "board-title-size": "board title font size",
  "board-notice-border": "notice border color",
  "board-notice-background": "notice background",
  "board-status-color": "live-region (status) text color",
  "board-status-accent": "live-region leading bar color",
  "board-status-background": "live-region background",
  "board-move-panel-max-height": "tallest the \"Move to…\" panel gets before it scrolls inside the column (keeps Cancel reachable)",
  "board-checkbox-size": "DEPRECATED (card 31c): alias of `--yadad-check-size` on the board's done box; set `--yadad-check-size` instead (removal no earlier than the next major)",
  "calendar-checkbox-size": "DEPRECATED (card 31b): alias of `--yadad-check-size` on the calendar's done box; set `--yadad-check-size` instead (removal no earlier than the next major)",
  "board-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "calendar-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "text-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "number-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "date-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "datetime-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "time-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "select-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "tags-touch-font-size": "input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus",
  "text-tap": "minimum input height under a coarse pointer (the tap target on a phone)",
  "number-tap": "minimum input height under a coarse pointer (the tap target on a phone); the − and + buttons use it as their minimum width and height too",
  "number-stepper-size": "minimum width and height of the − and + buttons with a fine pointer",
  "number-stepper-font-size": "font size of the − and + glyphs",
  "number-stepper-color": "color of the − and + glyphs",
  "number-stepper-background": "background of the − and + buttons",
  "number-stepper-border": "border color of the − and + buttons",
  "number-stepper-disabled-color": "glyph color of a stepper at its min or max (it stays focusable)",
  "number-stack-width": "a field with steppers narrower than this stacks −, value and + on a line each; in rem, so it grows with the text size",
  "date-tap": "minimum input height under a coarse pointer (the tap target on a phone)",
  "datetime-tap": "minimum input height under a coarse pointer (the tap target on a phone)",
  "time-tap": "minimum input height under a coarse pointer (the tap target on a phone)",
  "tags-tap": "minimum input height under a coarse pointer (the tap target on a phone)",
  "board-tap": "minimum height of the move buttons (the tap target on a phone)",
  "board-link": "move button text color",
  "board-done-color": "completion checkbox label text color",
  "board-done-accent": "DEPRECATED (card 31c): alias of `--yadad-check-on` on the board's done box; set `--yadad-check-on` instead (removal no earlier than the next major)",
  "board-actions-link": "record-action button text color",
  "board-actions-border": "record-action button border color (danger actions use the danger color for both)",
  "board-actions-focus": "record-action button keyboard focus-ring color",
  "board-actions-danger": "record-action button color for tone=danger (text and border)",
  "board-actions-disabled-opacity": "opacity of a record-action button while a record's action is in flight",
  "board-radius-full": "count badge corner radius",
  // calendar
  "calendar-selected-background": "selected mode-switch button background",
  "calendar-selected-color": "selected mode-switch button text color",
  "calendar-notice-border": "notice border color",
  "calendar-notice-background": "notice background",
  "calendar-status-color": "live-region (status) text color",
  "calendar-status-accent": "live-region leading bar color",
  "calendar-status-background": "live-region background",
  "calendar-columns": "the grid's column count, as the number `repeat()` consumes. month/week never set it and the CSS fallback is 7; a rolling \"<n>day\" period (card 33a) sets it inline from its row length — set it yourself only to force an odd mode's column count",
  "calendar-day-min": "minimum day-cell block size",
  "calendar-sticky-top": "phone agenda only: how far below the top of the agenda's own scroll container a day's pinned head sits. Leave it unset (0) when nothing is pinned above the list; set it to the height of your own pinned header/app bar so the head pins below it instead of under it. The day cells get the matching scroll-margin, so the renderer's scroll-today-into-view on load lands the day clear of the band",
  "calendar-row-min": "phone agenda only: the minimum height of an entry row (the tappable line; the <li> grows past it when a done/actions cluster sits under the row). Default 3rem — the middle of the 44–56px list band; the touch audit still enforces 44px targets whatever you set",
  "calendar-entry-gap": "phone agenda only: the vertical gap between entries inside a day. Default 0.5rem (space-2); the grid's own 0.25rem entry spacing is untouched",
  "calendar-header-size": "phone agenda only: the day head's font size — step 1 of the agenda's three-step ladder (header 1.125rem / entry 1rem / meta 0.875rem off font-size-md and font-size-sm). The pinned band and the day's scroll-today clearance both derive from this, so a larger header pins and clears at its own height",
  "calendar-entry-size": "phone agenda only: the entry line's font size — step 2 of the ladder. At or above the theme's font-size-md (1rem) by default; D6 bars a host from buying density with type size, so treat below 1rem as a bug in your theme, not a knob",
  "calendar-meta-size": "phone agenda only: the detail/meta line under an entry (the renderer's <small> detail fields, a gallery span) — step 3 of the ladder, default font-size-sm (0.875rem) muted. The smallest step: never set it below font-size-sm",
  "calendar-nav-tap": "phone navigator only: the minimum height of a navigator day button. Default 2.75rem (44px, the touch floor) at every width — width is the axis the seven columns constrain, height never is, so no narrow-width exception exists; set this only if you want a taller map",
  "calendar-tap": "phone navigator only: the minimum height of the grabber (navigator-toggle). Default var(--yadad-touch-tap) (2.75rem / 44px). The day buttons read calendar-nav-tap; this is the grabber's own floor, so a host that wants a taller map and a slimmer grabber (or the reverse) has two knobs, not one",
  "calendar-strip-size": "phone navigator only: the block size the collapsed week strip occupies when pinned. Card 32b (D8): the day heads' inset-block-start and the day cells' scroll-margin-block-start both add sticky-top + this while the strip is pinned, so a host that grows the strip grows the heads' clearance with it. Default is the composed height — grabber (calendar-tap) + weekday row (1.5 × font-size-md + 2 × space-1) + one week row (calendar-nav-tap) + hairline ≈ 113px at default tokens; set it to the strip's REAL measured height if you re-token the navigator's type or tap floors, and the audit's occlusion check will tell you when you didn't",
  "calendar-outside-color": "text color of a day outside the current month",
  "calendar-outside-background": "background of a day outside the current month",
  today: "today ring and badge color",
  "calendar-link": "move-trigger / overflow button text color",
  "calendar-radius-full": "legend/entry swatch corner radius (circular)",
  "calendar-drop-target": "drag drop-target outline color",
  "calendar-drop-target-background": "drag drop-target background",
  "calendar-done-color": "completion checkbox label text color",
  "calendar-done-accent": "DEPRECATED (card 31b): alias of `--yadad-check-on` on the calendar's done box; set `--yadad-check-on` instead (removal no earlier than the next major)",
  "calendar-actions-link": "record-action / actions-trigger / Cancel text color",
  "calendar-actions-border": "record-action button and actions-panel border color",
  "calendar-actions-focus": "record-action keyboard focus ring color",
  "calendar-actions-danger": "danger-tone record-action text and border color",
  "calendar-actions-disabled-opacity": "disabled (action in flight) record-action opacity",
  "slot-0": "colour slot 0 (categorical entry/legend color)",
  "swatch-radius-full": "colour dot corner radius on a reference display and a board column heading (circular)",
  "swatch-border": "colour dot border",
  "swatch-slot-0": "colour of vocabulary slot 0 on a reference display and a board column heading dot",
  "swatch-slot-1": "colour of vocabulary slot 1 on a reference display and a board column heading dot",
  "swatch-slot-2": "colour of vocabulary slot 2 on a reference display and a board column heading dot",
  "swatch-slot-3": "colour of vocabulary slot 3 on a reference display and a board column heading dot",
  "swatch-slot-4": "colour of vocabulary slot 4 on a reference display and a board column heading dot",
  "swatch-slot-5": "colour of vocabulary slot 5 on a reference display and a board column heading dot",
  "swatch-slot-6": "colour of vocabulary slot 6 on a reference display and a board column heading dot",
  "swatch-slot-7": "colour of vocabulary slot 7 on a reference display and a board column heading dot",
  "select-radius-full": "option-colour swatch corner radius (circular)",
  "slot-1": "colour slot 1 (categorical entry/legend color)",
  "slot-2": "colour slot 2 (categorical entry/legend color)",
  "slot-3": "colour slot 3 (categorical entry/legend color)",
  "slot-4": "colour slot 4 (categorical entry/legend color)",
  "slot-5": "colour slot 5 (categorical entry/legend color)",
  "slot-6": "colour slot 6 (categorical entry/legend color)",
  "slot-7": "colour slot 7 (categorical entry/legend color)",
  // boolean
  "boolean-tap": "side of the area around the box that takes a tap on a touch screen (the box itself keeps its size)",
  "boolean-size": "box size; when unset the box follows `--yadad-check-size`, and when neither is set it keeps this component's thumb-sized default (a checklist's box is the row's tap target)",
  "composer-chip-gap": "gap between saved-filter chips in the chip row",
  "composer-chip-radius": "corner radius of a saved-filter chip (pill by default)",
  "composer-chip-padding-inline": "chip's inline padding (snugger than a full button)",
  "composer-row-border": "hairline colour between batch repeat rows",
  "composer-row-border-width": "hairline width between batch repeat rows",
  "composer-row-gap": "vertical rhythm between batch rows, controls and the checklist add-step",
  "composer-controls-gap": "gap inside the batch controls and the checklist add-step",
  "composer-status-color": "colour of the checklist/batch status line (role=status)",
  "composer-completed-color": "text colour of a completed (ticked) checklist row, struck through",
  // button
  "button-padding": "inner padding", tap: "minimum tap-target height (phone)",
  "pressed-color": "pressed (toggled) button text colour — the saved-filter chip lit state (RFC 0009 item 5)",
  "pressed-background": "pressed (toggled) button background — the selected look is the filled accent",
  "pressed-border": "pressed (toggled) button border colour",
  "primary-color": "primary variant text", "primary-background": "primary variant background",
  "secondary-color": "secondary variant text", "secondary-background": "secondary variant background",
  "danger-background": "primary variant background for tone=danger (destructive confirm)",
  "danger-border": "primary variant border for tone=danger",
  "danger-focus": "primary variant focus-ring color for tone=danger",
  "disabled-opacity": "opacity when disabled",
  // count
  "count-gap": "gap between label and value",
  "note-size": "font size of the note lines",
  // series (17b chart)
  "series-bar": "bar fill", "series-bar-active": "bar fill while hovered or focused", "series-grid": "chart gridline color",
  // series (17c line)
  "series-line": "line stroke", "series-dot": "point dot fill", "series-dot-active": "dot fill while hovered or focused",
  "value-size": "value font size", "value-color": "value color",
  // date
  "date-padding": "inner padding",
  // error-summary
  "error-summary-spacing": "space after the summary", "error-summary-padding": "inner padding",
  "error-summary-bar-width": "leading bar width", "error-summary-bar": "leading bar color",
  "error-summary-radius": "corner radius", "error-summary-background": "background",
  "error-summary-color": "message color", "hint-color": "hint color",
  // field-frame
  "field-frame-gap": "gap between label, control and error",
  "field-frame-spacing": "space after the field", "label-size": "label font size",
  "label-color": "label color", "checkbox-tap": "minimum tap-target height of the checkbox label (phone)",
  "required-color": "required-marker color", "error-size": "error font size", "error-color": "error color",
  // number
  "number-gap": "gap between input and unit",
  "unit-size": "unit font size", "unit-color": "unit color",
  // panel
  "panel-padding": "inner padding",
  // pager (card 15e)
  "pager-gap": "gap between the paging buttons and the count text",
  "pager-info-color": "color of the count text between the buttons",
  "pager-current-font-weight": "weight of the current-page marker in the registry pager (typographic, never colour alone)",
  "pager-current-color": "color of the current-page marker in the registry pager",
  "pager-font-family": "font family of the whole control",
  // skeleton (card 15e)
  "skeleton-color": "fill of a placeholder bar",
  "skeleton-sheen-color": "colour of the shimmer sweep across a bar",
  "skeleton-radius": "corner radius of a placeholder bar",
  "skeleton-duration": "how long one shimmer sweep takes (removed under reduced motion)",
  // check (internal primitive, card 31b / plan M01) — every control that
  // shows a checked square (calendar done today; board + boolean in 31c)
  // paints through these; the look follows the owner's SPA reference.
  "check-size": "side of the drawn box (the label around it stays the 44px tap target)",
  "check-radius": "corner radius of the box (`50%` gives the SPA's circle)",
  "check-border": "box border colour at rest",
  "check-border-width": "box border width",
  "check-border-hover": "box border colour under the pointer",
  "check-off": "box fill when unchecked",
  "check-on": "box fill and border when checked (the accent fill of the SPA look)",
  "check-focus": "focus-ring colour of the box",
  "check-tick-color": "colour of the tick stroke (over the checked fill)",
  "check-tick-width": "thickness of the tick stroke",
  // section
  "section-spacing": "space after the section", "section-padding": "inner padding",
  "section-background": "background", "title-size": "title font size",
  "title-weight": "title font weight", "title-color": "title color",
  // reference
  "reference-font-family": "status line font family", "reference-status-gap": "space between the picker and the status line",
  "reference-status-font-size": "status line font size", "reference-status-color": "status line color",
  "reference-status-color-error": "status line color when options failed to load",
  "reference-missing-color": "label color when the record is missing or could not be looked up",
  "reference-listbox-z": "stacking order of the combobox popup", "reference-listbox-gap": "space between the input and the popup",
  "reference-listbox-max-height": "tallest the popup grows before it scrolls", "reference-listbox-background": "popup background",
  "reference-listbox-border": "popup border color", "reference-listbox-border-width": "popup border width", "reference-listbox-radius": "popup corner radius",
  "reference-option-tap": "minimum option height, the tap target on a phone", "reference-option-padding": "option padding",
  "reference-option-font-size": "option font size", "reference-option-color": "option text color",
  "reference-option-background-active": "background of the keyboard-highlighted option", "reference-option-outline-active": "outline color of the keyboard-highlighted option",
  "reference-option-weight-selected": "font weight of the currently selected option",
  // select
  "select-padding": "inner padding", "select-tap": "minimum tap-target height (phone)",
  // table
  "table-notice-spacing": "page notice outer spacing", "table-notice-padding": "page notice padding", "table-notice-bar-width": "page notice leading bar width", "table-notice-bar": "page notice leading bar color", "table-notice-radius": "page notice corner radius", "table-notice-background": "page notice background", "table-notice-color": "page notice text color", "table-notice-font-size": "page notice font size",
  "table-spacing": "space after the table", "table-font-size": "cell font size",
  "table-color": "text color", "table-caption-size": "caption font size",
  "cell-padding": "cell padding", "table-border": "row border color",
  "header-background": "header background", "table-card-radius": "corner radius of a stacked row card (phone)", "table-label-color": "stacked cell label color (phone)",
  "sort-tap": "minimum tap-target height of a sortable header (phone)",
  "group-background": "background band of a row-group heading (grouped tables)",
  "empty-color": "empty-state text color",
  // tabs
  "tabs-ring-clearance": "clearance around the focus ring (padding + indicator offset)",
  "tabs-gap": "gap between tabs", "tabs-spacing": "space after the tab list",
  "tabs-padding": "tab inner padding", "tabs-color": "unselected tab color",
  "indicator-width": "selected-tab indicator thickness",
  "selected-color": "selected tab color", "indicator": "selected-tab indicator color",
  "tabs-tap": "minimum tap-target height (phone)",
  // text
  "text-padding": "inner padding",
  "text-multiline-min-height": "minimum height of the multiline textarea (default about six lines of text)",
  "text-multiline-line-height": "line height of the multiline textarea",
  "text-diff-added-color": "underline colour of an added word-diff run (compare column; never the only signal)",
  "text-diff-added-background": "background of an added word-diff run",
  "text-diff-removed-color": "strike-through colour of a removed word-diff run",
  "text-diff-removed-background": "background of a removed word-diff run",
  // time (card 23a, RFC 0008 item 14)
  "time-display-color-empty": "colour of the empty marker (em-dash) in the read-only display",
  // tags (card 23a, RFC 0008 item 15)
  "tags-chips-gap": "gap between chips (both the editor list and the display)",
  "tags-chip-gap": "gap between a chip's label and its remove button",
  "tags-chip-padding": "chip inner padding",
  "tags-chip-font-size": "chip text size",
  "tags-chip-color": "chip text colour",
  "tags-chip-background": "chip background",
  "tags-chip-border-width": "chip border width",
  "tags-chip-border": "chip border colour",
  "tags-chip-radius": "chip corner radius",
  "tags-remove-color": "chip remove-button colour",
  "tags-remove-font-size": "chip remove-button glyph size",
  "tags-remove-padding": "chip remove-button padding (the glyph needs a little air to be tappable)",
  "tags-editor-gap": "gap between the add input and the add button",
  "tags-add-color": "add-button text colour",
  "tags-add-disabled-opacity": "opacity of the add button while the draft is empty",
  "tags-display-color-empty": "colour of the empty marker (em-dash) in the read-only display",
  // table record actions (RFC 0007)
  "table-actions-link": "record-action button text colour",
  "table-actions-border": "record-action button border colour",
  "table-actions-focus": "record-action button focus-ring colour",
  "table-actions-danger": "danger-tone action text and border colour",
  "table-disabled-opacity": "opacity of a disabled (pending) action button",
};

function tokensIn(value: string): string[] {
  const found = new Set<string>();
  const re = /--yadad-([a-z0-9-]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(value)) !== null) if (m[1] !== undefined && TOKEN_SET.has(m[1])) found.add(m[1]);
  return [...found].sort();
}

function describeDefault(def: string | undefined): string {
  if (def === undefined || def === "") return "no default — the host must set it";
  const d = def.trim();
  // exact single-token fallback
  const t = d.match(/^var\((--yadad-([a-z0-9-]+))\)$/);
  if (t && t[1] !== undefined && t[2] !== undefined && TOKEN_SET.has(t[2])) return `token \`${t[1]}\` (${TOKEN_DESCRIPTION[t[2]] ?? t[2]})`;
  const toks = tokensIn(d);
  if (toks.length) return `\`${d}\` (token-derived: ${toks.map((x) => `\`--yadad-${x}\``).join(", ")}${/\d+\s*(px|rem|em)/.test(d) ? "" : ""})`;
  return `\`${d}\``;
}

function componentOf(fileRel: string): string {
  // sets/base/<component>/vN/<component>.css
  const parts = fileRel.split(path.sep);
  return parts[2] ?? "";
}

export interface ComponentDoc {
  comp: string;
  intro: string | undefined;
  parts: string[];
  marked: Set<string>;
  vars: { order: string[]; map: Map<string, { def: string | undefined; fromDef: boolean }> };
  tokens: string[];
  /** variables the component declares on its own element: suffix -> selector of the declaring rule */
  declared: Map<string, string>;
}

// Custom properties a stylesheet declares inside a rule (`selector { --yadad-<comp>-x: v; }`),
// first declaration wins. Used for variables with no `var(--x, fallback)` default:
// the value is the default, and the selector is where a host has to set an override.
function ownDeclarations(code: string, comp: string): Map<string, { value: string; selector: string }> {
  const out = new Map<string, { value: string; selector: string }>();
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code)) !== null) {
    let selector = (m[1] ?? "").trim().replace(/\s+/g, " ");
    if (selector.startsWith("@")) continue;
    if (selector.startsWith(":where(")) {
      // unwrap only when that first paren group spans the whole selector
      let depth = 0, end = -1;
      for (let i = 6; i < selector.length; i++) {
        if (selector[i] === "(") depth++;
        else if (selector[i] === ")" && --depth === 0) { end = i; break; }
      }
      if (end === selector.length - 1) selector = selector.slice(7, -1);
    }
    const dre = new RegExp(`(?:^|;)\\s*--yadad-${comp}-([a-z0-9-]+)\\s*:\\s*([^;]*)`, "g");
    let d: RegExpExecArray | null;
    while ((d = dre.exec(m[2] ?? "")) !== null) {
      if (d[1] !== undefined && d[2] !== undefined && !out.has(d[1])) out.set(d[1], { value: d[2].trim().replace(/\s+/g, " "), selector });
    }
  }
  return out;
}

export function loadSources(): ComponentDoc[] {
  const cssFiles = globSync(path.join(SETS, "**", "*.css")).sort();
  const components = [...new Set(cssFiles.map((f) => componentOf(path.relative(root, f))))].sort();
  const data: ComponentDoc[] = [];
  for (const comp of components) {
    const cssFile = cssFiles.find((f) => path.basename(f) === `${comp}.css` && f.includes(`/${comp}/`));
    if (cssFile === undefined) throw new Error(`THEMING.md: no ${comp}.css found`);
    const css = readFileSync(cssFile, "utf8");
    const { code } = stripComments(css);
    const tsxFile = path.join(path.dirname(cssFile), `${toPascal(comp)}.tsx`);
    const tsx = existsSafe(tsxFile);

    // data-parts from the TSX (the rendered surface), in first-seen order.
    // Also record which parts carry the data-yadad marker on their own tag
    // (targetable in the compound form) and which are nested inside the
    // component root (descendant form only) — a host that styles a nested
    // part with the compound form silently matches nothing.
    const parts: string[] = [];
    const marked = new Set<string>();
    if (tsx) {
      scanParts(tsx).forEach((isMarked, part) => {
        parts.push(part);
        if (isMarked) marked.add(part);
      });
    }

    // Per-component variables: custom-property definitions inside the layer
    // (value wins as the documented default) and `var(--yadad-<comp>-x,
    // fallback)` references (fallback becomes the default when no definition
    // exists). Unique by suffix, first-seen order.
    const defs = parseLayerBody(code);
    const vars = new Map<string, { def: string | undefined; fromDef: boolean }>();
    const order: string[] = [];
    const note = (name: string, def: string | undefined, fromDef: boolean): void => {
      const prev = vars.get(name);
      if (prev === undefined) { order.push(name); vars.set(name, { def, fromDef }); }
      else if (fromDef) prev.def = def; // definition overrides inline default
    };
    for (const [name, def] of defs) if (name.startsWith(comp + "-")) note(name.slice(comp.length + 1), def, true);
    for (let i = code.indexOf("var("); i !== -1; ) {
      const ref = scanVarRef(code, i);
      if (ref.name.startsWith(`--yadad-${comp}-`)) note(ref.name.slice(`--yadad-${comp}-`.length), ref.fallback, false);
      i = code.indexOf("var(", ref.close + 1);
    }

    // A variable with no inline default may still be declared on the
    // component's own element; that value is its default, and a host has to
    // set an override on that same element (a value set on an ancestor is
    // replaced by the component's own declaration).
    const declared = new Map<string, string>();
    for (const [name, own] of ownDeclarations(code, comp)) {
      const v = vars.get(name);
      if (v === undefined || v.def !== undefined) continue;
      v.def = own.value;
      declared.set(name, own.selector);
    }

    // theme tokens read anywhere in the CSS.
    const tokens = new Set<string>();
    const reTok = /--yadad-([a-z0-9-]+)/g;
    let mk: RegExpExecArray | null;
    while ((mk = reTok.exec(code)) !== null) if (mk[1] !== undefined && TOKEN_SET.has(mk[1])) tokens.add(mk[1]);

    data.push({ comp, intro: COMPONENT_INTRO[comp], parts, marked, vars: { order, map: vars }, tokens: [...tokens].sort(), declared });
  }
  return data;
}
function toPascal(s: string): string { return s.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(""); }
function existsSafe(p: string): string | null { try { return readFileSync(p, "utf8"); } catch { return null; } }

/**
 * data-parts in first-seen order, with whether the part's own tag carries the
 * data-yadad marker (true = compound selector, false = descendant form).
 *
 * A tag ends at `>` OUTSIDE braces and quotes: `{...}` attribute expressions
 * legitimately contain `>` (arrow functions: `aria-label={(x) => ...}`), and
 * a naive `[^>]*` scan truncates the tag there, silently dropping any
 * data-part written after an arrow in the same opening tag.
 */
export function scanParts(tsx: string): Map<string, boolean> {
  const found = new Map<string, boolean>();
  const tagStart = /<([a-zA-Z][a-zA-Z0-9.]*)\b/g;
  let mt: RegExpExecArray | null;
  while ((mt = tagStart.exec(tsx)) !== null) {
    const end = findTagEnd(tsx, mt.index + 1);
    if (end === -1) break;
    const tag = tsx.slice(mt.index, end + 1);
    tagStart.lastIndex = end + 1;
    const partM = tag.match(/data-part="([a-z0-9-]+)"/);
    if (!partM || partM[1] === undefined) continue;
    const part = partM[1];
    const isMarked = /data-yadad="[^"]+"/.test(tag);
    if (!found.has(part)) found.set(part, isMarked);
    else if (isMarked) found.set(part, true);
  }
  return found;
}

/** Index of the `>` that closes the tag starting at the `<` before `from`, or -1. */
function findTagEnd(tsx: string, from: number): number {
  let brace = 0;
  let quote: string | undefined;
  for (let i = from; i < tsx.length; i++) {
    const c = tsx[i];
    if (quote !== undefined) {
      if (c === quote) quote = undefined;
    } else if (c === '"' || c === "'" || c === "`") {
      quote = c;
    } else if (c === "{") {
      brace++;
    } else if (c === "}") {
      if (brace > 0) brace--;
    } else if (c === ">" && brace === 0) {
      return i;
    }
  }
  return -1;
}

// Balanced scanner for a `var(...)` reference starting at the "v" of `var`.
// Returns { name, fallback, close } — fallback is the full default expression
// (itself possibly a var() or calc(...)), or undefined when there is none.
// Balanced because defaults nest: var(--a, var(--b)) or var(--x, calc(...)).
function scanVarRef(code: string, start: number): { name: string; fallback: string | undefined; close: number } {
  const open = code.indexOf("(", start);
  let depth = 0, idx = -1;
  for (let i = open; i < code.length; i++) {
    const c = code[i];
    if (c === "(") depth++;
    else if (c === ")") { depth--; if (depth === 0) { idx = i; break; } }
  }
  const inner = code.slice(open + 1, idx);
  const comma = inner.indexOf(",");
  const name = (comma === -1 ? inner : inner.slice(0, comma)).trim();
  const fallback = comma === -1 ? undefined : inner.slice(comma + 1).trim();
  return { name, fallback, close: idx };
}

// Parse custom-property declarations in the file's single `@layer` body.
// Comments are already blanked, so the braces scanned here are real CSS
// braces. Returns a Map of `--yadad-<name>` -> raw value at any nesting depth.
function parseLayerBody(code: string): Map<string, string> {
  const lm = code.match(/^@layer\s+yadad\.[a-z0-9.-]+\s*\{/);
  if (!lm) return new Map();
  const openBrace = (lm.index ?? 0) + lm[0].length - 1;
  let depth = 0, bodyEnd = -1;
  for (let i = openBrace; i < code.length; i++) {
    if (code[i] === "{") depth++;
    else if (code[i] === "}") { depth--; if (depth === 0) { bodyEnd = i; break; } }
  }
  if (bodyEnd === -1) return new Map();
  const body = code.slice(openBrace + 1, bodyEnd);
  const props = new Map<string, string>();
  // Declarations split on top-level semicolons (depth 0 relative to the body).
  const decls: string[] = [];
  let buf = "", d = 0;
  for (const c of body) {
    if (c === "{") d++;
    else if (c === "}") d--;
    if (c === ";" && d === 0) { decls.push(buf); buf = ""; } else buf += c;
  }
  if (buf.trim()) decls.push(buf);
  for (const decl of decls) {
    const m = decl.match(/--yadad-([a-z0-9-]+)\s*:\s*([\s\S]*)$/);
    if (m && m[1] !== undefined && m[2] !== undefined) props.set(m[1], m[2].trim());
  }
  return props;
}

export function generateThemingDoc(): string {
  const src = loadSources();
  const L: string[] = [];
  const push = (s = ""): void => { L.push(s); };
  // Silent-drift guard: the description tables are hand-curated; if the CSS or
  // TSX declares a part or variable suffix that is not described here, fail
  // loudly instead of emitting a "component variable" placeholder.
  for (const c of src) {
    for (const p of c.parts) if (!PART_DESCRIPTION[c.comp]?.[p]) throw new Error(`THEMING.md: ${c.comp} data-part "${p}" has no description in PART_DESCRIPTION`);
    for (const name of c.vars.order) {
      const key = `${c.comp}-${name}`;
      if (!VAR_DESCRIPTION[key] && !VAR_DESCRIPTION[name]) throw new Error(`THEMING.md: --yadad-${key} has no description in VAR_DESCRIPTION`);
    }
  }
  for (const name of TOKENS) if (!TOKEN_DESCRIPTION[name]) throw new Error(`THEMING.md: token --yadad-${name} has no description in TOKEN_DESCRIPTION`);
  push("# Theming reference");
  push();
  push("> Generated by `scripts/theming.ts` from the component CSS and TSX. Do not");
  push("> edit by hand — run `pnpm theming:docs` to regenerate. The gate fails if this");
  push("> file drifts from the CSS (`scripts/theming.test.ts`).");
  push();
  push("## How to theme yadad");
  push();
  push("Every component styles itself through a public, host-configurable surface (engine DECISIONS D15). You theme yadad three ways, in order of preference:");
  push();
  push("1. **Theme tokens** — set the `--yadad-*` tokens on `:root` (or any scope). This restyles the *whole* set at once and is the right tool for a new color scheme, a different spacing scale, a new font, or a different radius. Components read tokens only; they never hard-code a color, length, radius or font, so a token override reaches every component.");
  push("2. **Per-component variables** — set a `--yadad-<component>-<name>` on a component (or any ancestor) to override just that part; the exception is a variable the component declares on its own element (its entry says so), which has to be set on that element.  Each defaults to a token, so you inherit the theme and override one value. Use these to nudge a single component without touching the rest (a different button radius, a custom table header background).");
  push("3. **`data-part` selectors** — target a part directly with the `data-part` attribute for anything the variables don't expose. Parts that carry the `data-yadad=\"<component>\"` marker on their own tag take the compound form `[data-yadad=\"text\"][data-part=\"input\"]`; parts nested inside the component root take the descendant form `[data-yadad=\"table\"] [data-part=\"header\"]`. Stable names; renaming one is a breaking change.");
  push();
  push("**Why host CSS wins.** All component CSS lives in `@layer yadad.components` (tokens in `@layer yadad.tokens`, ordered before it). Unlayered host CSS always beats layered CSS, and an earlier layer beats a later one — so your unlayered rules win, and you can also override the tokens by writing your own `@layer yadad.tokens` *before* importing the component styles, or by unlayered `:root` custom properties.");
  push();
  push("**Fallback tokens.** The pre-built stylesheet also declares the default light values of every token under `:where(:root)` in `@layer yadad.tokens` (generated from `@yadad/theme` at build time, zero specificity), so a page that never wrote the theme still renders styled. Any token you write, on `:root` or any scope, wins over it. Write your theme anyway if you want a look other than the default light one.");
  push();
  push("### Restyling one component");
  push();
  push("Give every input a pill shape and a thicker focus ring, in just your host CSS — no component edits:");
  push();
  push("```css");
  push("/* unlayered, so it wins over @layer yadad.components */");
  push(":root {");
  push("  --yadad-radius-sm: 999px;              /* token: rounds every small-radius surface */");
  push("}");
  push("/* 'input' is nested inside the field root, so this is the descendant form */");
  push("[data-yadad=\"text\"] [data-part=\"input\"] {");
  push("  --yadad-text-border: var(--yadad-color-accent);  /* per-component variable */");
  push("  padding-inline-start: var(--yadad-space-4);     /* data-part selector */");
  push("}");
  push("```");
  push();
  push("A full, clearly-different look (rounded, high-contrast, a brand color) is exactly what the gallery's third theme demonstrates — it is built only from the tokens and variables documented below.");
  push();
  push("The same board, twice — the same markup, the same fixtures, only the token values changed (the gallery's brand theme is host CSS that re-sets the tokens in `:root`):");
  push();
  push("![the board under the default light theme tokens](docs/assets/screens/theming-board-columns-1280-light.png)");
  push();
  push("*The board under the default light theme tokens (1280px, light).*");
  push();
  push("![the same board under the gallery's brand token set](docs/assets/screens/theming-board-columns-1280-brand.png)");
  push();
  push("*The same board with the tokens re-set — accent, radius and background all come from the theme, nothing per-component.*");
  push();
  push("### Shared touch variables");
  push();
  push("Every per-component touch variable — each `--yadad-<component>-touch-font-size` (the coarse-pointer input font floor, 16px at the default tokens) and each `--yadad-<component>-tap` (the 44px thumb target) — defaults through one of two shared variables before falling back to the token-derived size: `--yadad-touch-font-size` and `--yadad-touch-tap`. Set them once on `:root` to move every touch control in every component at once; a per-component variable still overrides just its component, because it is the outer `var()`. Both default to the same values the per-component variables had before they were shared: `max(var(--yadad-space-4), var(--yadad-font-size-md))` for the font and `calc(var(--yadad-space-4) * 2 + var(--yadad-space-3))` (44px at the default tokens) for the tap target.");
  push();
  push("## Theme tokens");
  push();
  push("Set these on `:root` (or any scope). Each is `--yadad-<name>`.");
  push();
  push("| Token | Purpose |");
  push("| --- | --- |");
  for (const name of TOKENS) push(`| \`--yadad-${name}\` | ${TOKEN_DESCRIPTION[name]} |`);
  push();
  push("## Components");
  for (const c of src) {
    push();
    push(`### ${c.comp}`);
    push();
    push(c.intro);
    push();
    push(`**\`data-part\` names** (marked parts carry the component marker and take \`[data-yadad="<component>"][data-part="<name>"]\`; nested parts are inside the component root and take the descendant form \`[data-yadad="<component>"] [data-part="<name>"]\` — the compound form on a nested part matches nothing):`);
    push();
    for (const p of c.parts) {
      const d = PART_DESCRIPTION[c.comp]?.[p];
      if (!d) throw new Error(`THEMING.md: ${c.comp} data-part "${p}" has no description`);
      const form = c.marked.has(p)
        ? `[data-yadad="${c.comp}"][data-part="${p}"]`
        : `[data-yadad="${c.comp}"] [data-part="${p}"]`;
      push(`- \`${p}\` — ${d} (target with \`${form}\`)`);
    }
    push();
    push("**Per-component variables** (set on the component or an ancestor; the default is shown):");
    push();
    for (const name of c.vars.order) {
      const def = c.vars.map.get(name)?.def;
      push(`- \`--yadad-${c.comp}-${name}\` — ${VAR_DESCRIPTION[`${c.comp}-${name}`] ?? VAR_DESCRIPTION[name] ?? "component variable"}; default: ${describeDefault(def)}${c.declared.has(name) ? `. Declared on the component's own element, so set it on \`${c.declared.get(name)}\`: a value on an ancestor is replaced by that declaration` : ""}`);
    }
    push();
    push(`**Theme tokens it reads:** ${c.tokens.length ? c.tokens.map((t) => `\`--yadad-${t}\``).join(", ") : "none"}`);
  }
  push();
  return L.join("\n");
}

// --- CLI --------------------------------------------------------------------
const cmd = process.argv[2] ?? "check";
if (cmd === "write") {
  const doc = generateThemingDoc();
  writeFileSync(THEMING_MD, doc + "\n");
  console.log(`THEMING.md written (${doc.split("\n").length} lines)`);
} else if (cmd === "check") {
  const { files, violations, exceptions } = checkStyles();
  for (const e of exceptions) console.log(`EXCEPT ${e.file}:${e.line}  [${e.kind}] ${e.msg}  (theming: exception)`);
  for (const v of violations) console.log(`FAIL   ${v.file}:${v.line}  [${v.kind}] ${v.msg}`);
  console.log(`\n${files.length} files checked, ${violations.length} violations, ${exceptions.length} exceptions`);
  if (violations.length) process.exit(1);
} else {
  console.error(`unknown command: ${cmd} (use check or write)`);
  process.exit(2);
}
