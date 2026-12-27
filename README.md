# @yadad/components

The reference component set for [yadad](https://github.com/aggressive-stag/yadad), a schema-driven React engine for forms, tables, calendars, boards and dashboards. It is a styled, themeable, accessible implementation of the engine's `Registry` contract: install it, hand it to the renderer, and your entity and view documents render with real inputs, a sortable table, a calendar, a board, tabs and panels.

You do not have to use it. The engine only asks for something that satisfies its `Registry` type, so you can swap this set for your own, or replace individual entries.

![The set composed together: fields in a panel, a table with its pager and a board](docs/assets/screens/hero-overview-1280-light.png)

*The set composed together: fields in a panel, a table with its pager, a board — one page, one theme. The same page under the dark theme:*

![The same composed page in the dark theme](docs/assets/screens/hero-overview-1280-dark.png)

Every picture in this README and in [docs/components/](./docs/components/) is generated from the gallery by `pnpm docs:shots` (`gallery/shoot.ts`) over the fictional fixtures — see [docs/assets/screens/README.md](./docs/assets/screens/README.md).

## Install

Packages are published to the project's GitLab npm registry, not to npmjs.com. Point the `@yadad` scope at the registry's instance-level npm endpoint, where `<gitlab-host>` is the GitLab instance that hosts the project. One entry serves `@yadad/components` and every engine package; a project-scoped URL would serve only one repo's packages. Add an auth token for that host if the instance requires one.

```ini
# .npmrc
@yadad:registry=https://<gitlab-host>/api/v4/packages/npm/
```

```sh
pnpm add @yadad/components @yadad/core @yadad/renderer @yadad/theme
```

Peer dependencies: `react` `^19.3.0` and `@yadad/core` (see [Compatibility](#compatibility)).

## Usage

Import the registry and the stylesheet, then pass the registry to a renderer:

```tsx
import { FormRenderer } from "@yadad/renderer";
import { baseRegistry } from "@yadad/components";
import "@yadad/components/styles.css";

export function CustomerForm({ entity, view, dataSources }) {
  return (
    <FormRenderer
      entity={entity}
      view={view}
      registry={baseRegistry}
      dataSources={dataSources}
    />
  );
}
```

`baseRegistry` is a `Registry<ReactNode>`. The same registry works with `TableRenderer`, `CalendarRenderer`, `BoardRenderer` and `DashboardRenderer`. The stylesheet is optional: skip it and style the `data-part` hooks yourself.

## Replace one component

`baseRegistry` is a plain object, so spread it and replace the entries you want:

```tsx
const registry: Registry<ReactNode> = {
  ...baseRegistry,
  fields: { ...baseRegistry.fields, text: { type: "text", Input: MyTextInput, Display: baseRegistry.fields.text.Display } },
  layout: { ...baseRegistry.layout, Button: MyButton },
};
```

A replacement takes the props the engine's `Registry` type gives it (`FieldInputProps<"text">`, `ButtonProps`, ...) and must meet the contract: emit `undefined` when cleared, set `aria-invalid`, link `aria-describedby` and `aria-labelledby`, and so on. Keep the `data-yadad` and `data-part` hooks only if you want this set's stylesheet to apply to it. Check the result with `describeRegistryContract(registry)` from `@yadad/testing/contract-kit` (see "Contract kit" in the engine's testing README). The example above is compiled and run, contract kit included, in `registry/replace-one.test.tsx`.

## Import one component

The root import gives the whole registry. Every component also has its own path, `@yadad/components/<name>`, for wrapping or reusing one component, and its stylesheet at a matching `styles/<name>.css` path (`@yadad/components/styles/button.css`), for loading one stylesheet instead of `styles.css`:

```tsx
import { Button } from "@yadad/components/button";
import "@yadad/components/styles/button.css";
```

Names (the same list for both paths): `board`, `boolean`, `button`, `calendar`, `composer`, `count`, `date`, `datetime`, `dialog`, `error-summary`, `field-frame`, `number`, `pager`, `panel`, `reference`, `section`, `select`, `series`, `table`, `tabs`, `tags`, `text`, `time`. A component stylesheet carries the internal sheets its component imports (for example the check box under `boolean`, `board` and `calendar`, and the skeleton and swatch sheets), so it is complete on its own, with one exception: a component that composes another base component does not carry that component's sheet. `pager` renders `Button`, so also load `styles/button.css` with it. The internal pieces have no import path of their own.

## What is included

- **Field types** (each an `Input` and a read-only `Display`): `text`, `number`, `boolean`, `select`, `date`, `datetime`, `time`, `tags`, `reference`. The `text` Display also draws word-level compare marks (`<ins>` / `<del>` with screen-reader `added:` / `removed:` prefixes) when the renderer passes a `diff`; the root carries `data-raw-before` / `data-raw-after`, the unsplit old and new text. The `datetime` and `time` Displays are `<time>` elements carrying the stored instant / `HH:MM`. `tags` (RFC 0008 item 15) is a chip editor: type-and-Enter adds, each chip removes, Backspace on the empty field removes the last. Select options render their labels and colour dots when the document carries them (RFC 0008 item 10).
- **Layout:** `FieldFrame` (label, required marker and errors around any input), `Section`, `Panel`, `Tabs`, `Button` (also renders the engine's `tone` and — for saved-filter chips, RFC 0009 item 5 — `pressed`: the selected chip fills from the accent and announces `aria-pressed`), `ErrorSummary`, `Dialog` (modal: native `showModal` with an `open`-attribute fallback, focus trap, background inert, focus returned to the opener; fills the engine's `layout.Dialog` key), `Table`, `Pager` (fills the engine's `layout.Pager` key, RFC 0008 item 11: the paged table's Previous/Next with the current page marked typographically, never colour alone), `Calendar` (month and week grid of entries, with a phone agenda, drag and a "Move to day…" action) and `Board` (cards in columns, one column per value of a field, with a group-by picker, drag between columns, a "Move to…" action for keyboard and touch, a scrolling card list per column, and on a phone one column at a time with snap scrolling; the engine's `layout.Board` registry key). `Calendar` fills the engine's `layout.Calendar` key.
- **RFC 0009 chrome** (the renderer draws these; this set styles them): the saved-filter chip row wraps instead of side-scrolling at phone width; `repeat: "batch"` composer rows sit on a token hairline with the "+ another" controls under the last row; a sub-record checklist row that is ticked strikes through in muted ink — the tick itself stays the primary signal.
- **Table:** sortable column headers, and on a narrow container it switches to a stacked layout where each row becomes a card with a label on every cell.
- **Record actions (RFC 0007):** tables, board cards and calendar entries render their record's actions as buttons (`tone` neutral/danger, `disabled` with a "Working…" live region while the record has an action in flight); two or more collapse into an "Actions…" menu where the surface has no room for buttons (tables at phone width, boards and calendars always). The renderer owns the confirm/input dialog; it is this set's `Dialog`.
- **Widgets:** `count` and `series` (one measure per group of a table view — the engine computes the groups, the component draws them; `display: "table"`, `"bar"` and `"line"` — the charts are inline SVG over the same data, keyboard-operable, with the table kept as the accessible data).

| [text](./docs/components/text.md) | [number](./docs/components/number.md) | [boolean](./docs/components/boolean.md) | [select](./docs/components/select.md) |
| --- | --- | --- | --- |
| [<img src="docs/assets/screens/text-filled-1280-light.png" alt="text field" width="290">](./docs/components/text.md) | [<img src="docs/assets/screens/number-filled-1280-light.png" alt="number field" width="290">](./docs/components/number.md) | [<img src="docs/assets/screens/boolean-filled-1280-light.png" alt="boolean field" width="290">](./docs/components/boolean.md) | [<img src="docs/assets/screens/select-filled-1280-light.png" alt="select field" width="290">](./docs/components/select.md) |

| [date](./docs/components/date.md) | [datetime](./docs/components/datetime.md) | [time](./docs/components/time.md) | [tags](./docs/components/tags.md) |
| --- | --- | --- | --- |
| [<img src="docs/assets/screens/date-filled-1280-light.png" alt="date field" width="290">](./docs/components/date.md) | [<img src="docs/assets/screens/datetime-filled-1280-light.png" alt="datetime field" width="290">](./docs/components/datetime.md) | [<img src="docs/assets/screens/time-filled-1280-light.png" alt="time field" width="290">](./docs/components/time.md) | [<img src="docs/assets/screens/tags-filled-1280-light.png" alt="tags field" width="290">](./docs/components/tags.md) |

| [reference](./docs/components/reference.md) | [FieldFrame](./docs/components/field-frame.md) | [Section](./docs/components/section.md) | [Panel](./docs/components/panel.md) |
| --- | --- | --- | --- |
| [<img src="docs/assets/screens/reference-filled-1280-light.png" alt="reference field" width="290">](./docs/components/reference.md) | [<img src="docs/assets/screens/field-frame-clean-1280-light.png" alt="field frame" width="290">](./docs/components/field-frame.md) | [<img src="docs/assets/screens/section-titled-1280-light.png" alt="section" width="290">](./docs/components/section.md) | [<img src="docs/assets/screens/panel-titled-1280-light.png" alt="panel" width="290">](./docs/components/panel.md) |

| [Tabs](./docs/components/tabs.md) | [Button](./docs/components/button.md) | [ErrorSummary](./docs/components/error-summary.md) | [Dialog](./docs/components/dialog.md) |
| --- | --- | --- | --- |
| [<img src="docs/assets/screens/tabs-two-1280-light.png" alt="tabs" width="290">](./docs/components/tabs.md) | [<img src="docs/assets/screens/button-primary-enabled-1280-light.png" alt="button" width="290">](./docs/components/button.md) | [<img src="docs/assets/screens/error-summary-one-1280-light.png" alt="error summary" width="290">](./docs/components/error-summary.md) | [<img src="docs/assets/screens/dialog-static-1280-light.png" alt="dialog" width="290">](./docs/components/dialog.md) |

| [Table](./docs/components/table.md) | [Pager](./docs/components/pager.md) | [Calendar](./docs/components/calendar.md) | [Board](./docs/components/board.md) |
| --- | --- | --- | --- |
| [<img src="docs/assets/screens/table-few-rows-1280-light.png" alt="table" width="290">](./docs/components/table.md) | [<img src="docs/assets/screens/pager-middle-1280-light.png" alt="pager" width="290">](./docs/components/pager.md) | [<img src="docs/assets/screens/calendar-month-1280-light.png" alt="calendar" width="290">](./docs/components/calendar.md) | [<img src="docs/assets/screens/board-columns-1280-light.png" alt="board" width="290">](./docs/components/board.md) |

| [count](./docs/components/count.md) | [series](./docs/components/series.md) | [RFC 0009 chrome](./docs/components/composer.md) | [Check (internal)](./docs/components/check.md) |
| --- | --- | --- | --- |
| [<img src="docs/assets/screens/count-small-1280-light.png" alt="count widget" width="290">](./docs/components/count.md) | [<img src="docs/assets/screens/series-bar-1280-light.png" alt="series widget" width="290">](./docs/components/series.md) | [<img src="docs/assets/screens/composer-chips-row-1280-light.png" alt="composer chrome" width="290">](./docs/components/composer.md) | [<img src="docs/assets/screens/check-primitive-1280-light.png" alt="check primitive" width="290">](./docs/components/check.md) |

Each component lives under `sets/base/<name>/v1/`. Versions sit side by side, so a future breaking change arrives as a new `v2` rather than an in-place edit. `Check` is the internal completion box every checkbox in the set is built on; it lives under `sets/internal/check/v1/` and is not in the registry.

## Layout probe

`@yadad/components/layout-probe` looks at a rendered page in a real browser and reports what is broken about its layout: tiny, nested or stray scroll boxes, one-letter text, a page wider than the screen, clipped text, overlapping controls, small touch targets and input fonts, zero-size parts. It has no imports, so it needs neither React nor the stylesheet. The kinds (`V1` to `V12`) and every option are described at the top of [`probe/layout-probe.ts`](./probe/layout-probe.ts). It ships with the components, so the version you install is the one that matches them.

```ts
import { auditLayout, splitFindings, type AcceptEntry } from "@yadad/components/layout-probe";

const findings = [];
for (const name of pages) {
  await page.goto(urlOf(name));
  findings.push(...(await page.evaluate(auditLayout, { page: name })));
}
const accept: AcceptEntry[] = [
  { defect: "V2", component: "table", part: "root", why: "a wide table scrolls inside its own wrapper" },
  { defect: "V5", selector: 'th[data-part="header"]', maxWidth: 600, why: "headers kept as a hidden strip on phones" },
  { defect: "V2", selector: "#day-list", pagePattern: "^calendar", why: "the one scroller of this screen" },
];
const { failures } = splitFindings(findings, accept);
expect(failures).toEqual([]);
```

Nothing passes by being skipped. A page with no yadad parts, a `scope` or `require` selector that matches nothing, a seed whose part is gone and an accept entry that matches no finding any more are all `V0` failures. So collect the findings of the whole run first and call `splitFindings` once. A page that is meant to have no yadad parts takes `allowNoRoots: true`.

An entry needs a `defect`, a `why` and at least one of `selector` (a substring, or a list that must all appear), `selectorPattern`, `component`, `part`, `text` or `pagePattern`; `minWidth` and `maxWidth` narrow it by viewport. A misspelt field throws.

A driver that evaluates text rather than importing loads `dist/probe/layout-probe.script.js` from the installed package (also exported as `@yadad/components/layout-probe.script.js`), which defines the globals `auditLayout`, `splitFindings` and `PROBE_PARTS`.

## Theming

Everything is styled through a public surface, so you never fork a component to change its look:

1. **Tokens.** Set the `--yadad-*` custom properties from `@yadad/theme` (colors, spacing, radii, fonts, and the optional `--yadad-shadow-sm` / `--yadad-shadow-md`) on `:root` or any scope. `lightTheme`, `darkTheme` and `themeToCss()` are exported by `@yadad/theme`.
2. **Per-component variables.** Each component exposes variables such as `--yadad-text-border` that default to a token, so you can change one thing and inherit the rest.
3. **`data-part` hooks.** Every rendered element has a stable `data-part` (`input`, `label`, `error`, `header`, ...) and each component root a `data-yadad="<type>"` marker. Renaming a part is a breaking change.

All component CSS is in `@layer yadad.components`, so unlayered host CSS always wins without `!important`. Components contain no hard-coded colors, lengths, radii or fonts. The complete list of tokens, parts and variables is in [THEMING.md](./THEMING.md), which is generated from the CSS and kept in sync by the test suite.

## Accessibility and touch

- Every interactive element has a visible `:focus-visible` ring.
- Each registry entry is checked with axe and the engine's contract test kit (renders with fixture options, emits the correct JSON type on change, shows its error).
- Tabs are keyboard operable, and a long tab list scrolls inside its own container.
- On a phone, buttons, the checkbox label, sortable headers, tabs and pickers have a tap target of at least 44x44 CSS px, tied to your spacing tokens so it scales with text size. Each has a `--yadad-*-tap` variable you can override.
- On a touch device (`pointer: coarse`) every text-entry control (text, number, date, datetime, time, select, tags, the calendar and board inline inputs) renders at 16px or larger whatever your theme's `--yadad-font-size-md` is, so iOS Safari does not zoom on focus. A larger theme size is kept. To go smaller you must override the control's `--yadad-*-touch-font-size` variable on purpose, and iOS will then zoom on focus. The calendar's "Move to day..." and "+N more" links, its entries, and every other button measure at least 44px tall, and the done checkbox box draws at 20px with its label as the 44px target. Desktop (`pointer: fine`) sizes are unchanged.
- **Two shared touch variables move every control at once.** Each `--yadad-*-tap` defaults through `--yadad-touch-tap` and each `--yadad-*-touch-font-size` defaults through `--yadad-touch-font-size`, both before falling back to the token-derived size. Set the shared variable once (on `:root` or any ancestor) to retune every thumb target or every coarse-pointer input font in every component; the per-component variable still wins for its own component, because it is the outer `var()`. Apps that set the per-component variables today are unaffected.
- The page does not scroll sideways: tables scroll or stack inside their container and long text wraps. The one exception is a browser's native date control, whose minimum width CSS cannot shrink.

## Gallery

```sh
pnpm gallery
```

serves a page that renders every component in every state, with light, dark, stress and brand themes and 100% / 200% text toggles. It is the quickest way to see what you are getting and to try a theme.

## Compatibility

Works with every `@yadad/core` 0.x from 0.16.0 (the `peerDependencies` range is `>=0.16.0 <1.0.0`), because core minors are additive; a new core minor needs no components release unless a feature listed here needs it. Older engines do not work: the set reads the colour palette that core 0.16.0 added, so it cannot be imported beside an older one. That has been so since `@yadad/components` 0.30.0, although the range said `>=0.10.0` until it was corrected; on an older engine, stay on 0.29 or upgrade `@yadad/core` and `@yadad/renderer` to 0.16 or later. CI installs the packed set beside the oldest and the newest engine the range allows. Newer features ask for their engine: the confirm dialog's subject line comes with `@yadad/core` / `@yadad/renderer` 0.17 (RFC 0011). The board's hidden no-value column (a move target in "Move to…" and a drop target while dragging) comes with `@yadad/core` 0.17.1 / `@yadad/renderer` 0.18.1. A row button's short fixed text ("Log sets", named "Log sets — Squat"), and entries and cards without an open control where there is nothing to open, come with `@yadad/core` 0.23.0 / `@yadad/renderer` 0.26.0; on an older engine buttons, entries and cards are drawn as before. React 19 is required. Node 22.18 or newer is needed to build from source (the build scripts are TypeScript that Node runs directly).

## Development

```sh
pnpm install
pnpm gallery     # see every component
pnpm test        # contract kit, axe, theming guardrails
pnpm build       # type declarations and dist/yadad-components.css
```

How the set is put together is in [ARCHITECTURE.md](./ARCHITECTURE.md), the component pages with a picture of every state are in [docs/components/](./docs/components/), and its security notes in [docs/security.md](./docs/security.md). Contribution rules, releasing and the browser checks are in [AGENTS.md](./AGENTS.md); attribution for adapted code is in [UPSTREAM.md](./UPSTREAM.md); versions are listed in [CHANGELOG.md](./CHANGELOG.md).

## Links

- Engine: [yadad](https://github.com/aggressive-stag/yadad) and its [ARCHITECTURE.md](https://github.com/aggressive-stag/yadad/blob/main/ARCHITECTURE.md) (the Registry contract is section 9)
- Theme tokens: `@yadad/theme`

## Licence

MIT, see [LICENSE](LICENSE).
