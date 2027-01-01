# @yadad/components

## 0.56.0

### Minor Changes

- 40c93ee: The chosen day, the phone month grid, and reference colours (RFC 0013 item 19, card 58). `Calendar` takes `chosenDay` and `onDayChosen`: the chosen day is marked in the laptop month grid — a soft accent tint plus a "Chosen" word badge, a different treatment from today's ring, so today and chosen read together (and today+chosen reads as both) without colour alone — and in the day list, and a day is pressable: it reports through `onDayChosen` and carries `isChosen` through `CalendarDayProps`. `phoneLayout="grid"` draws the month as a phone month grid: 42 day buttons in a 7-column grid, each a touch target of at least 44px, with the entry dots and the chosen day (an accent pill on the number, a different shape from today's circle) marked; the grid owns its horizontal scroll at 320px — the same contract the week-map navigator uses — so the page never scrolls sideways. An entry whose colour comes from a reference now paints the reference's own palette slot rather than a slot hashed from the record id, so the entry swatch and the legend swatch of the same slot agree. On a phone a table's caption spans the table instead of breaking at every word; a short two-column table draws one line a row where it fits (the label hugs its value, no 40% column to squeeze it into a narrow half, and the row card carries no internal rule), and a column label stays whole rather than breaking inside a word at 320px.

## 0.55.0

### Minor Changes

- 737b6ca: Numbers written by hand, and buttons that move by an increment (RFC 0013 items 7 and 17). Given `onText`, the number input is a plain text box showing `text` and reporting every change through `onText` — a duration can hold `22:15`, which a number input cannot — and `onChange` comes only from the buttons; refused text is not a value, so a press never throws it away, and the error under the field is the sign. The keypad can type what the field needs: a duration keeps the default keypad (the decimal one has no colon), a decimals field with `min >= 0` asks for the decimal one (the iPhone keypad has no minus). `NumberDisplay` shows `text` when given, else the value. The buttons move by the `increment` when it is given — exact to the decimals of the value, the increment and the step; a result off the step snaps back toward the value the press came from (from 102.3 with 5 and a step of 0.5, up gives 107 and down 97.5); the result is held inside `min` and the last grid value not above `max`. A field with an `increment` and no `step` gets the buttons too. Without an `increment` the buttons move by the `step`, as before.

## 0.54.1

### Patch Changes

- c89bad3: The peer range now starts at `@yadad/core` 0.30.0: the table draws `TableProps.groups` (RFC 0013 item 5), whose `TableRowGroup` type the set's declarations reference, and 0.30.0 is the oldest core that has it. The floor proof (`pnpm check:engine --floor`) failed at 0.16.0 with `Property 'groups' does not exist on type 'TableProps'`; the set needs nothing newer.

## 0.54.0

### Minor Changes

- 20b68a9: Tables with grouped rows (RFC 0013 item 5): when the engine passes `groups`, the table draws one `tbody` per group, each headed by a `th scope="rowgroup"` that spans every column, and a group carried over from the page before is marked with a muted "(continued)" after its heading. The heading band takes `--yadad-table-group-background` (defaults to the column-header surface) and stays a band above the group's cards in the phone layout. A table without `groups` is unchanged.

## 0.53.1

### Patch Changes

- 4554c71: Looks found on real screens:
  
  - On a touch screen a boolean's checkbox takes a tap in a 44px area around the box (token-sized, `--yadad-boolean-tap`); the box keeps its size. In a table cell it gets 2px of margin so that two rows' areas do not overlap.
  - A table title no longer breaks at every word in the stacked phone layout.
  - A dialog's buttons have a gap between them (`--yadad-dialog-actions-gap`). With too little room beside the close control, such as a phone at 200% text, the dialog title takes the line below it instead of breaking words (`--yadad-dialog-title-min-width`).
  
  The declared engine range is corrected to `@yadad/core >=0.16.0 <1.0.0`. The set could not be imported beside an older core since 0.30.0; a host on one now gets a peer warning (or an error from npm) at install instead of a failure at run time.

## 0.53.0

### Minor Changes

- f7033f0: Open controls follow core 0.23.0 (a row can open any view).
  
  - `Button`: draws `text` when it is given and keeps `label` as the accessible name, so a row button reads "Log sets" and is still named for its record. A `text` that the name does not contain is ignored.
  - `Calendar` and `Board`: an open control takes `openLabel` as its name (the entry's or card's `label` becomes its description), and an entry or card with `openable: false` has none. A board column left with nothing focusable stays reachable by keyboard, so it can be scrolled.
  - `Table`: in the stacked phone layout a row's buttons wrap and long button text wraps inside its button, instead of being cut off.
  - `Calendar`: a long title or field wraps inside its day.
  
  New `data-part`s: `entry-description` and `card-description` (hidden). With an older engine, buttons, entries and cards are drawn as before.

## 0.52.1

### Patch Changes

- c163e02: Phones with large text:
  
  - A number field with steppers no longer pushes the page sideways or squeezes its value away: when the row is too narrow, −, the value and + each take a line. The input and unit are now wrapped in `data-part="value"` when the buttons show; `--yadad-number-stack-width` sets where it stacks.
  - A section with a long word in its title no longer widens the page: the fieldset may be narrower than its content and the title breaks.
  - The series chart makes room for larger labels: the top axis number is no longer clipped and x labels no longer touch the y axis. The chart is unchanged at normal text size.

## 0.52.0

### Minor Changes

- b2f519f: The layout probe is published: `@yadad/components/layout-probe` (`auditLayout`, `splitFindings`, `PROBE_PARTS` and their types) and the plain script `dist/probe/layout-probe.script.js`, for checking a rendered page in a real browser. It has no imports and adds nothing to the other entries.
  
  Against a hand-compiled copy of the earlier check:
  
  - A page the probe cannot judge is now a `V0` finding: no rendered `[data-yadad]` parts (pass `allowNoRoots: true` for a page meant to have none), a `scope` that matches nothing (it used to audit the whole body), a missing `require` selector, a seed whose part is gone.
  - `splitFindings` replaces a hand-written allow list. Entries need a reason, and one that matches nothing fails the run.
  - Findings carry the viewport `width`, and the `page` name you pass in.
  - A single short word on one line is no longer "squeezed text" (`V3`).
  - A control under an opaque pinned header is no longer an overlap (`V6`). Two pinned bars on each other still are.
  - The one-letter-text rule no longer lays the page out once per element.

## 0.51.2

### Patch Changes

- 4191196: Series charts thin their x labels by the width each one really needs, instead of a fixed 48px per label, so long labels such as "Week of 8/17/26" no longer overlap or get clipped. The first and last group keep their labels (only the last where two cannot fit), and a gap bucket in a bar chart is now labelled like any other group. The table, mark names and tooltips keep every full label.

## 0.51.1

### Patch Changes

- c554050: number: a touch scroll that starts on a − or + button no longer changes the value, and a stale press no longer swallows a later click.
  
  - Touch and pen: a tap steps once on release; holding starts stepping only after the hold delay; a scroll (pointercancel) changes nothing. Mouse still steps on press.
  - A press that ends without a click (cancelled, released off the button, blurred) no longer makes the next bare click (screen reader, voice control) a no-op.

## 0.51.0

### Minor Changes

- 9906f9e: number: a field that sets `step` now shows − and + buttons around its input (visible change for every form, dialog and composer field with a `step`).
  
  - Shown only when the field has a `step`, is not `readOnly`, and the input is not in a table cell or sub-record row (the renderer passes `labelledBy` only there, so inline edit and narrow columns look exactly as before). Fields without a `step` are unchanged.
  - Each press moves by `step`, with no floating-point dust (0.1 + 0.2 is 0.3), and stops at `min` and `max`. An empty field starts from `min`, or 0. Holding a button repeats and stops on release, cancel, blur, unmount or a bound.
  - Buttons are named "Decrease <label>" and "Increase <label>" (override with the Input's `strings`), keep focus when pressed and at a bound (`aria-disabled`, not `disabled`), are 44 px under a coarse pointer, and a polite status announces the new value.
  - A whole-number `step` with `min` of 0 or more asks phones for the numeric keypad.
  - New variables `--yadad-number-stepper-size`, `-font-size`, `-color`, `-background`, `-border`, `-disabled-color`; new parts `decrement`, `increment`, `status`.
  - The engine's `InputProps` carries no read-only, disabled or compact flag, so the cell rule above uses `labelledBy` as a proxy.

## 0.50.0

### Minor Changes

- 87dbd37: Charts draw negative values below the zero line and leave room for long axis numbers (10,000 and up was cut off).
  
  Focus stays where the user expects it: on Previous, Today and Next in the calendar, on the next tag after one is removed, and in the first field of a dialog that has one. Entering a long reference picker selects its text, so typing replaces the choice.
  
  Names tell controls apart: "Move to day… <entry>" on the calendar (`moveAriaLabel`), and each row's phone menu after its first cell. A test that looked for the exact name "Move to day…" or "Actions (<caption>)" has to change.
  
  Also: calendar days accept only dragged entries and keep their highlight while the pointer crosses them; "Move" is disabled without a date; Enter that confirms a composed word no longer adds a tag or picks a choice; a closing dialog leaves `inert` it did not set; board column headings are `h3` under the board's `h2`; `TablePager` takes `strings`; two problems of the same kind are both listed.

## 0.49.0

### Minor Changes

- b752f0d: Table: every header and body cell now carries `data-column-id`, the id of its column, so a host can style one column (`td[data-column-id="day"] { white-space: nowrap; }`). The record-actions column is `_actions`. New hook only: `data-label`, `data-col` and every `data-part` are unchanged.

## 0.48.5

### Patch Changes

- f98eaad: Table: a button or tag chip in a table cell no longer breaks to one letter per line in a narrow column ("Edit" rendering as "Ed/it"). Their `overflow-wrap: anywhere` (added so a 40-character word cannot widen a dialog) lowered the column's minimum width to one character; inside a table cell they now use `break-word`, so the whole word is the minimum. Hosts that added a rule such as `td[data-part="cell"] button[data-yadad="button"] { overflow-wrap: normal; white-space: nowrap; }` to undo this can remove it. Outside tables nothing changes.

## 0.48.4

### Patch Changes

- 1584ad5: THEMING.md: describe the eight category colour tokens, show the real default for variables a component declares on its own element (calendar and select slots, tabs ring clearance), and say those must be set on that element.

## 0.48.3

### Patch Changes

- b39ec12: Add the MIT licence: a `LICENSE` file and `"license": "MIT"` in package.json.

## 0.48.2

### Patch Changes

- 5b678a4: Publish the regenerated THEMING.md with its before/after theme pictures (the two-token-set board pair embedded by `scripts/theming.ts`). Docs-only: the published files list ships THEMING.md, so it carries a version bump; no component behaviour, CSS or API changed.

## 0.48.1

### Patch Changes

- 4beddee: Phone week-map keeps the 44px tap floor at 320px: the navigator day tracks are now `minmax(44px, 1fr)` instead of `1fr`, so seven days can no longer squeeze under the documented touch target inside a 320px card. The map scrolls itself when the tracks overflow (the page never does), matching the calendar's own scroll contract. Found by the new layout audit probe (card 34a).

## 0.48.0

### Minor Changes

- 50f02fb: feat(calendar): listStart:"today" folds past days behind an "Earlier (N)" toggle
  
  With listStart:"today" and today inside the period, days strictly before
  today carry data-earlier="true"; the phone agenda hides them behind a
  collapsed Earlier (N) button (N counts the past days with entries) and
  hides past days without entries outright. Expanding shows them in place,
  in date order. The laptop ignores the fold entirely (no toggle, grid
  unchanged); with "period" or no listStart the output is byte-identical.
  The roving tabindex skips the hidden days while the fold is collapsed,
  and a past-day tap in the 32a navigator opens the fold before scrolling.

## 0.47.0

### Minor Changes

- 59447d1: The calendar set renders ROLLING N-DAY PERIODS (card 33a, RFC 0004
  amendment). A mode like "3day" or "5day" is one row of N day cells: the
  row splitter, the keyboard stride (ArrowUp/Down step by the row length,
  Home/End clamp to the row's ends), and the grid's column tracks all follow
  the row length instead of the hard-coded 7. The column count travels as
  `--yadad-calendar-columns` on `[data-part="grid"]` — month and week never
  set it, so their DOM and computed layout are byte-identical to before and
  the CSS keeps `repeat(var(--yadad-calendar-columns, 7), 1fr)`.
  
  The nav buttons name the period ("Previous 3 days"), and two new
  `CalendarStrings` hooks localise it: `modeLabel(mode)` (fallback when the
  host's own `modes[].label` is empty) and `periodNoun(mode)`. A mode an
  older core never validated renders like `week` — whole form, navigator
  included — so a set on this version never dead-ends on an unknown mode.
  Rolling periods render no phone navigator (D4: the agenda list already
  pages them); the 31a audit learned the rule and now fails a rolling root
  that GAINS one. The peer floor stays `@yadad/core >=0.10.0 <1.0.0` — the
  new types are additive and the runtime is tolerant, so no raise was forced.
  
  Gallery: 3-day and 5-day states at desktop and in the 390 phone frame,
  including a Thursday-anchored 3-day period whose weekday headers follow
  the columns.

## 0.46.0

### Minor Changes

- 381d157: The phone month navigator now FOLLOWS THE READING instead of sitting on
  whatever week it was left on. In the collapsed strip, an IntersectionObserver
  watches the list's day cells through a slit at the day-head reading line and
  anchors the strip on the week being read — one day, not a row average, because
  a month row is 390px wide and a half-scrolled row still has three days worth
  of reading time. Tapping a navigator day wins: its `scrollIntoView` owns the
  strip until scrolling settles, including the clamp the collapse itself causes
  when rows above the list disappear (the measured bug: tapping the 28th, then
  collapsing, yanked the pill to the 29th; now the strip keeps the 28th).
  Arrow-key movement inside the strip is NOT follow — a selection may sit on a
  week above the reading line, and the pill must not teleport off it. A tap in
  an empty cell selects nothing and moves nothing. The observer exists only
  while the strip is collapsed — expanded, there is nothing to follow — and one
  follows per calendar, the scroll host being a prop, not an ancestor.

## 0.45.0

### Minor Changes

- 3c38cc7: Collapse the phone navigator to a pinned week strip with a grabber (card 32b, D8/D9).
  
  The phone navigator now boots collapsed: a weekday row over the selected day's
  one week, `position: sticky` under the host header, opaque so the list scrolls
  beneath it. A grabber button (`Show full month` / `Show week only`,
  `aria-expanded` + `aria-controls`, on the 44px `calendar-tap` floor) toggles
  the full month map, which is `position: static` — it scrolls away with the
  list instead of walling the agenda off, and collapsing returns to the
  selected day's week. Week mode renders its single row through the same
  collapsed contract.
  
  D8 is wired, not decorative: `--yadad-calendar-strip-size` (default = the
  strip's composed height, measured at 113px — a first draft that guessed 33px
  pinned the day heads *behind* the strip and the audit's new occlusion check
  catches that class of drift) drives both the day heads' `inset-block-start`
  and the day cells' `scroll-margin-block-start`, and only while the strip is
  actually pinned — expanded month returns the heads to the 31e rule. New
  `calendar-tap` token for the grabber's floor. Roving-tabindex set rebuilds
  when the rows rebuild, so Tab can never land on a hidden day.

## 0.44.0

### Minor Changes

- 0effb7a: Calendar: phone month navigator (card 32a).
  
  On a coarse pointer the agenda grows a compact month map above the list: seven
  columns under single-letter weekday headers, one dot on every day that has
  entries (the count is in the button's accessible name, not in dots), today as an
  accent ring plus weight, the selected day as an accent pill — ring and pill are
  structurally distinct, so the two states read without colour, and they share one
  border-box footprint so a day does not change size when it becomes today or
  selected. Out-of-month days are muted but tappable. It is a `role="group"` with
  its own roving tabindex, separate from the list grid's arrow-key model; arrows
  move days, PageUp/PageDown move periods, Home/End jump to the period edges, and
  none of them are swallowed at the boundaries. Selecting a day scrolls the list
  to that day under the pinned chrome. The map is phone-only (`display: none` at
  base), laid out with subgrid so columns cannot wobble apart when the host raises
  the text size, and it scrolls inside its own box rather than pushing the page
  sideways. New token: `--yadad-calendar-nav-tap` (day-button height floor,
  default 44px — width is the axis the seven columns constrain, height never is).
  Navigator days are hidden from the base/desktop tree; the week form and the
  collapsing/pinning control are cards 32b/32c.

## 0.43.0

### Minor Changes

- 08efb63: The phone agenda gets a designed rhythm instead of an accident. Entry rows
  have a height band — `--yadad-calendar-row-min`, default 3rem, the middle of
  the 44–56px list band (they were 42px, under it) — and a real gap between
  entries, `--yadad-calendar-entry-gap` (0.5rem; the grid keeps its 0.25rem).
  Type climbs a three-step ladder, all host-facing tokens: the day head is the
  section header (`--yadad-calendar-header-size`, 1.125rem — the pinned band and
  the day's scroll-today clearance both derive from it, so a taller head pins
  and clears at its own height), the entry line is `--yadad-calendar-entry-size`
  (1rem), and the detail line under an entry — the renderer's `<small>` fields,
  which rendered at the UA's 0.8em and nothing else — is now
  `--yadad-calendar-meta-size` (font-size-sm) in the muted colour. Per D6 the
  ladder only steps UP from what those parts rendered before; density comes
  from the agenda reflow collapsing context, never from shrinking type. Today's
  day number joins its "Today" badge with the accent colour (the grid's 2px
  outline reads as a cell border on a list; the non-colour cue stays). Laptop
  grid: byte-identical — every rule lives inside the phone container query.

## 0.42.0

### Minor Changes

- 334cc4c: The phone agenda pins the day you are reading. Each day's head
  (`data-part="day-head"`) becomes a sticky band inside the agenda reflow —
  weekday + day number on an opaque surface with the list's hairline under it —
  so "Thu 29" stays at the top of the scroll while the entries move under it.
  The per-day box borders are gone; rows are separated by the head's own rule,
  which is also the band's rule when pinned, so nothing doubles up. Hosts with
  their own pinned header set `--yadad-calendar-sticky-top` to its height and
  the band parks below it; day cells carry the matching scroll-margin so the
  renderer's scroll-today-into-view on load never lands today behind the band.
  The agenda's grid clip goes to `overflow: visible` (sticky inside a
  non-scroll `overflow: hidden` ancestor silently never sticks); at laptop
  width nothing changes — the grid keeps its clipped rounded corners and the
  base sheet's pixels are byte-identical.

## 0.41.0

### Minor Changes

- 20ef132: feat(calendar): the phone agenda heads each day "Thu 29", not "Thursday 29 October 2026"
  
  The phone agenda printed the full date on every day, so the month and year
  repeated 31 times down the list. The day head now carries a short weekday —
  `<span data-part="day-weekday">` with the set's own `weekdays[column].short`,
  the same names the grid's weekday column headers use, so no new localisation
  surface — hidden everywhere except the agenda reflow, where the column headers
  are gone and something has to carry the weekday.
  
  In the phone container the head is now the short weekday plus the bold day
  number, and the verbose `day-date` is hidden. Nothing is lost: the full form
  still reaches assistive tech verbatim through the gridcell's `aria-label`
  (`day.label`, unchanged) and the entries list. On laptop the pixels are
  unchanged — the DOM differs only by the hidden span, and the short weekday
  never doubles up with the weekday row.
  
  The agenda's day head is a heading, not a toolbar, so weekday + number hug the
  start and the "Today" badge is pushed to the trailing edge; previously the
  `space-between` head centred the number on the today row only, the one row
  that has a badge.
  
  `gallery/check/lib/calendar-phone-audit.ts`'s visibility table now pins the new
  contract (agenda: `day-weekday` + `day-number` shown, `day-date` hidden; grid:
  the reverse) and its `swap-date-parts` seed restores the pre-31d agenda, so the
  check fails if the swap is ever reverted.

## 0.40.0

### Minor Changes

- b08fb9d: feat(board,boolean): the board's done box and the boolean field adopt the shared Check primitive
  
  `Board`'s completion checkbox and `Boolean`'s tick box are now the internal
  `Check` primitive (card 31b), so one `--yadad-check-*` surface paints every
  completion box in the set. Markup, names and hit targets are unchanged: both
  stay native `<input type="checkbox">` elements, the board box keeps
  `data-part="done-input"` and its 44px label, and the boolean keeps the
  documented `[data-yadad="boolean"][data-part="input"]` contract markers
  (field-frame's `:has([data-yadad="boolean"])` label floor still matches).
  
  Theming:
  
  - `--yadad-board-checkbox-size` and `--yadad-board-done-accent` are DEPRECATED
    — aliases of `--yadad-check-size` / `--yadad-check-on` on the board box
    (removal no earlier than the next major). Set the `--yadad-check-*`
    variables instead.
  - `--yadad-boolean-size` now falls back to `--yadad-check-size` before its own
    thumb-sized default (a checklist's box is the row's tap target, so the
    default stays 24px).
  - The primitive's `:checked` / `:hover` / `:focus-visible` rules now read
    through the same private aliases as its base rule, so a consumer set's
    deprecated aliases reach the checked fill and focus ring too.

## 0.39.0

### Minor Changes

- 079a517: Add the internal `Check` primitive (`sets/internal/check/v1`) — one native `<input type="checkbox">` painted by CSS from `--yadad-check-*` variables: a 22px box (default), a visible border at rest, and a checked state that fills with the accent and draws a tick, square or `--yadad-check-radius: 50%` for the circle look, with a forced-colours fallback. The calendar's `done` box is the first consumer, so all three completion controls will share one themeable look once board and boolean adopt it (next release). `--yadad-calendar-checkbox-size` and `--yadad-calendar-done-accent` keep working as aliases of `--yadad-check-size` and `--yadad-check-on`; they are deprecated and will be removed no earlier than the next major.

## 0.38.0

### Minor Changes

- 22c3e80: Add the shared touch variables `--yadad-touch-font-size` and `--yadad-touch-tap`. Every per-component `--yadad-*-touch-font-size` and `--yadad-*-tap` now defaults through the matching shared variable before falling back to the old token-derived size, so one `:root` declaration retunes every thumb target and every coarse-pointer input font at once. The per-component variables keep their names and keep winning for their own component, so nothing that sets them today changes.

## 0.37.1

### Patch Changes

- d982cf2: Board: after a card is moved, focus returns to its "Move to…" trigger inside the board that moved it. The lookup used to search the whole page, so with two boards showing the same card a move in the second board focused the first board's copy.

## 0.37.0

### Minor Changes

- 56871f3: Record panels name their way back and the move panel takes focus on open. The board's and calendar's "Move to…" / "Move to day…" panels now focus their select / date input as they open (the trigger unmounts, so focus used to fall to the page). The Actions and Move triggers and their panels carry `data-yadad-focus-return` ("actions" or "move"; the table's Actions menu "actions") so the renderer (0.18.4 and newer) returns focus to the right trigger after a panel action or a move.

## 0.36.0

### Minor Changes

- 7954612: Touch sizes hold whatever the theme says. Under a coarse pointer every text-entry control now has a font size of at least 16px (the `--yadad-*-touch-font-size` default is the larger of `--yadad-space-4` and `--yadad-font-size-md`), so a theme with a 15px `--yadad-font-size-md` no longer triggers the iOS focus zoom. The calendar's "Move to day..." and "+N more" links and its entry buttons are 44px tall, the calendar and board done checkboxes draw at 20px (`--yadad-calendar-checkbox-size`, `--yadad-board-checkbox-size`), and a text input marked `data-part="search"` gets the same font floor and 44px height. Desktop sizes are unchanged.

## 0.35.0

### Minor Changes

- 207525a: The board honours `BoardProps.hiddenColumns`: the hidden empty no-value column is listed in "Move to…" and shows as a slim drop target (mouse and touch drag) only while a card is dragged, so a card can be moved to "no value" before any card is there. Needs `@yadad/core` 0.17.1 / `@yadad/renderer` 0.18.1; an older engine never passes the prop and nothing changes.

## 0.34.0

### Minor Changes

- 53cc325: Phone fixes. The board's "Move to…" panel now wraps long unbroken titles, stays inside its column and scrolls inside itself so Cancel is always reachable. Under `pointer: coarse`, text, number, date, datetime, time, select, tags and the board and calendar move inputs render at a font size of at least `--yadad-font-size-md` (no iOS focus zoom) and at least 44px tall, and the tags remove glyph gets a 44px hit area. New variables: `--yadad-<component>-touch-font-size`, `--yadad-<component>-tap` and `--yadad-board-move-panel-max-height` (see THEMING.md).

## 0.33.1

### Patch Changes

- 79d9989: Peer `@yadad/core` on the whole 0.x line (`>=0.10.0 <1.0.0`), so a new core minor no longer needs a components release.

## 0.33.0

### Minor Changes

- 1cc5bd9: Style the confirm dialog's subject line (`[data-yadad-confirm-subject]`, with `--yadad-dialog-subject-*` variables), and widen the `@yadad/core` peer range to 0.17.

## 0.32.1

### Patch Changes

- 057fab8: Text diff cells carry `data-raw-before` and `data-raw-after` on the display root: the unsplit old and new text, so tests can compare against the source strings.

## 0.32.0

### Minor Changes

- a9a85bf: The tags input commits a non-empty draft on blur through `onChange` (a quick filter and a form both take it), the calendar legend paints each entry's palette `color`, and the datetime input takes its native `min`/`max` from `minLocal`/`maxLocal`.

## 0.31.0

### Minor Changes

- 4879a9f: The text input renders a quick filter's `placeholder`, and the table stylesheet styles the page notice (`[data-yadad-page-notice]`, `data-tone` info and warning) with theme tokens. Unsortable headers stay plain text.

## 0.30.0

### Minor Changes

- 57e6133: Read the option and column colour palette from `@yadad/core`'s `COLOR_PALETTE` and paint the dots with the theme's `--yadad-color-category-0..7` tokens. The `@yadad/core` peer range now includes `^0.16.0`.

## 0.29.1

### Patch Changes

- 9850bc9: Fixes two visible bugs. The tags field and the sub-record add-step no longer push the page sideways on a 320px phone at 200% text (their inputs now shrink instead of keeping their intrinsic width). The option-colour dot on select, reference and board now draws the eight vocabulary hues (blue, red, orange, yellow, green, teal, purple, pink) in light and dark themes; slot 4 (`#107c10`) drew a navy or pale blue because it was a blend of the accent and text colours.

## 0.29.0

### Minor Changes

- d2b3105: A text field with `multiline: true` now renders a native `<textarea>` (four rows, vertical resize) with the same label wiring, ARIA, `maxLength` and `data-part="input"` as the single-line input, and its display keeps line breaks (`white-space: pre-line`, `data-multiline`). New variables: `--yadad-text-multiline-min-height`, `--yadad-text-multiline-line-height`.

### Patch Changes

- 7009ed6: A board column heading now paints the column's `color` hint (RFC 0008 item 5, an option's `#RRGGBB`) as a token-derived dot beside the label, `aria-hidden`, for a colour in the documented 8-hex vocabulary; a colour outside it paints no dot, as on the select.
- 4109390: The calendar now reads each day's `overflow` from the renderer (the view's `maxEntriesPerDay`, RFC 0008 item 7) instead of a fixed three: a day shows `overflow.shown` entries and a "+N more" button for the rest. A day with no `overflow` shows every entry, so an engine that predates the prop no longer caps busy days at three.
- 7ed34d8: The reference display now paints the `color` the renderer passes for a reference field with `colorFrom` (RFC 0008 item 8): a token-derived dot beside the label, `aria-hidden`, drawn only for a found record and only for a colour in the documented 8-hex vocabulary, as the select does. The vocabulary lookup moves to a shared internal helper. New host variables `--yadad-swatch-slot-0` to `-7`, `--yadad-swatch-border`, `--yadad-swatch-radius-full`.
- add9f5d: The count and series widget labels are now `<h2>` headings (RFC 0008 item 12). The dashboard renderer gives a widget no panel title, so these labels are the widget titles and the page had no headings; the visual style is unchanged (UA heading margins and weight are reset in the stylesheets).

## 0.28.1

### Patch Changes

- 4350665: The base text input sets the native `maxlength` attribute from the field's `maxLength`, so the browser stops typing at the limit (RFC 0008 item 13c).

## 0.28.0

### Minor Changes

- 055dbf1: The pre-built stylesheet (`styles.css` and every `styles/<name>.css`) now ships the default light token values as a zero-specificity fallback (`:where(:root)` in `@layer yadad.tokens`), generated from `@yadad/theme` at build time. A host that forgets to write the theme's tokens before mount no longer renders a bare, unstyled page; any host-written token still wins.

## 0.27.0

### Minor Changes

- 2edde03: Board cards and calendar entries now render the completion checkbox the
  renderer asks for (RFC 0008 item 3, `doneField`). When a card or entry carries
  `done`, a native `<input type="checkbox">` named "Done: <label>" sits next to
  the "Move to…" control, honours `checked` and `disabled`, and calls `toggle()`
  once per change. It is a sibling of the open button, so it never opens the
  record, and its pointer-down does not start a touch drag. The label is a 44px
  tap target. New data-parts `done`, `done-input` and `done-label` and
  `--yadad-board-done-*` / `--yadad-calendar-done-*` variables; new strings
  `doneLabel` and `doneAriaLabel`. Without `done` nothing changes.

## 0.26.0

### Minor Changes

- 8705841: The `layout.Pager` registry component (RFC 0008 item 11, engine 47e): the base
  set now supplies a styled pager, so hosts get it without writing markup. The
  `TablePager` component matches the renderer's built-in shape — a labelled
  `<nav>` carrying `data-yadad-pager`, the same secondary Previous/Next pair,
  the same "Page N [of M]" text (cursor mode: "Page N") — and adds the base
  styling: the current page is marked typographically (bold via
  `--yadad-pager-current-font-weight`, `aria-current` for assistive tech, never
  colour alone), disabled ends and focus rings come from the Button. The
  existing cursor `Pager` is unchanged and still not a registry key; its props
  type is now `PagerCursorProps` so the core `PagerProps` name stays free for
  the registry contract.
- 386f11d: The RFC 0009 surfaces (build items 3–5): the saved-filter chip row, the batch
  composer's repeat-row chrome, and the checklist. `Button` now honours the
  engine's `pressed` prop (the saved-filter chip toggle, engine 47f) — a pressed
  button draws the filled accent and announces `aria-pressed`; a plain push
  button carries neither attribute. The new `composer` set styles what the
  renderer draws: chips are the Button read as pills (half-tap-height radius,
  wrapping so a full row folds at 320px instead of side-scrolling), batch rows
  separate on a token hairline with the "+ another" controls under the last row,
  and a ticked checklist row strikes through in muted ink — `:has()` on the set's
  own checkbox, scoped to sub-record tables, and never the only signal (the tick
  itself stays). The checklist tick box grows to a thumb-sized default
  (`--yadad-boolean-size`, 24px at defaults): in a checklist the box IS the row's
  tap target. `Chip`/`ChipRow` components draw the renderer's exact saved-filters
  markup for tests and galleries; hosts keep rendering the renderer's chips.
- a32a52b: Add the `time` and `tags` components for the RFC 0008 field types: `TimeInput`/`TimeDisplay` (native time control, minute-step scaling, `<time>` display with the em-dash marker) and `TagsInput`/`TagsDisplay` (chip add via Enter or the add button, per-chip and Backspace removal, case-insensitive dedupe, trimmed and space-collapsed tags). Both register in the base registry and ship `@yadad/components/time`, `@yadad/components/tags` plus `styles/time.css` / `styles/tags.css` fragments.
- 0e8c631: RFC 0008 items 5–6 and 12 on the base select and layout: options may be
  `{ value, label?, color? }` and every surface shows `label ?? value` (the
  stored value never changes); a colour inside the documented 8-hex todo-app
  vocabulary paints a token-derived dot beside the read-only label — `aria-hidden`,
  never the only signal — and anything outside the vocabulary paints no dot.
  Panel titles and board column headings render `h2` (item 12). The form-item
  label override rides the renderer's `item.label ?? field.label` through the
  frame as display text; no set change was needed and nothing writes it back.

## 0.25.0

### Minor Changes

- 30318d6: The Button now renders the `tone` prop the engine already sends (RFC 0007): `tone="danger"` — an action confirm's destructive button — paints its primary fill, border and focus ring from the danger token instead of rendering identical to "Save". New host variables `--yadad-button-danger-background`, `--yadad-button-danger-border`, `--yadad-button-danger-focus` default to `--yadad-color-danger`.
- eb5e0d2: The series widget's axis now reads `SeriesWidgetProps.aggregation` (the op, new in `@yadad/core` 0.14) to decide whether a line may start above its data, instead of reading the first word of the engine's `measureLabel` prose — a copy edit or translation can no longer silently flip chart behaviour. The label sniff survives only as the fallback for an engine older than 0.14 (RFC 0008 §3, card 19). `peerDependencies` accepts `@yadad/core` ^0.14.0.

### Patch Changes

- 67e7cdf: Removed dead menu state from the table's `RowActions`: an outer `open`/`setOpen`, its `triggerRef`/`panelRef` and the focus effect reading them were shadowed in full by the `Menu` render prop and never fired. Focus movement was always `Menu`'s own contract — pinned non-vacuously by `registry/table.test.tsx` (card 21's repro and mutation check carry the evidence). No behaviour change.

## 0.24.0

### Minor Changes

- 8d8d9d3: Series widgets draw `display: "line"`: an inline-SVG line chart sharing the bar chart's axes, nice ticks and label thinning. The line breaks at `null` (one segment per run of values), every point carries a dot so a lone point is visible, and the value axis anchors at 0 for sum/count measures and fits the data for min/max/avg. Points are keyboard-focusable as one roving tab stop with the label and text on focus or hover; the visually hidden data table keeps every group's numbers readable. New parts and variables: `line`, `dot`, `point-group`, `x-labels`, `--yadad-series-line`, `--yadad-series-dot`, `--yadad-series-dot-active`.

## 0.23.0

### Minor Changes

- db02932: Series bar chart (card 17b). `display: "bar"` now draws an inline-SVG column chart: nice (1/2/5×10ⁿ) value-axis ticks from zero, group labels under the bars that thin out before they collide, and a chart skeleton while loading. A group with no value draws no bar — a dash at the baseline, never a zero-height bar. Bars are focusable as one roving-tabindex group (arrows/Home/End) and announce `label: text` through their accessible name; the visible tooltip repeats those words and is `aria-hidden` so nothing is announced twice. The data table stays in the tree, visually hidden, and carries every group's label and text verbatim: the chart is never the only way to read the numbers. New parts (`chart`, `bar`, `bar-group`, `gap-group`, `axis`, `tick`, `tooltip`, …) follow the token rules and survive forced colors; `prefers-reduced-motion` kills any future bar transition.

## 0.22.0

### Minor Changes

- cc7b7aa: Series widget (RFC 0001 slice 2): `baseRegistry.widgets.series` draws the engine's grouped values as a compact, captioned two-column table — group label and preformatted text per row, `measureLabel` as the value header, skeleton rows while loading, "Nothing to show yet" when loaded empty, and notes for skipped records and a partial read. Every word is a `strings` prop. `display: "bar"` and `"line"` draw the same table until the chart cards land. `@yadad/core` `^0.13.0` joins the peer range. Import from `@yadad/components/series`; styles from `@yadad/components/styles/series.css`.

## 0.21.0

### Minor Changes

- 151e9f1: Calendar: drag entries by touch. A long-press (350 ms, under 8 px of movement) lifts a movable entry, a copy follows the finger, the day cell under it takes the drop-target outline, the page scrolls near the top and bottom edges so days off-screen (the phone agenda layout) can be reached, and releasing over another day calls the same `onMove` as a mouse drop. The click the browser sends after a lifted drag no longer opens the entry. "Move to day…" is unchanged.

## 0.20.0

### Minor Changes

- ad13ec7: Board: drag cards by touch. A long-press (350 ms, under 8 px of movement) lifts a movable card, a copy follows the finger, the column under it takes the drop-target outline, the column rail auto-scrolls near its edges, and releasing over a droppable column calls the same `onMove` as a mouse drop. Swiping still scrolls and snaps columns; "Move to…" is unchanged.
- 8d39d08: The reference picker is now a type-to-filter combobox once 8 or more records are loaded: type to narrow the list (case- and accent-insensitive), ArrowUp/ArrowDown and Enter to pick, Escape to restore. Fewer records keep the native select. Filtering is client-side over the loaded records only. New strings `noMatchLabel` and `moreFilterLabel`.

## 0.19.2

### Patch Changes

- 5af3437: Accept `@yadad/core` 0.12 in the peer range (`^0.10.0 || ^0.11.0 || ^0.12.0`). Every engine package depends on core 0.12, so the latest set could not be installed together without npm `overrides`. The full gate passes against the published core 0.12.1, testing 0.8.1 and renderer 0.10.1 (`pnpm check:engine --install`).

## 0.19.1

### Patch Changes

- d3fa8e7: Per-component style fragments now carry the internal sheets they depend on:
  `styles/table.css` and `styles/board.css` include the skeleton bars (and the
  menu rules for menu-bearing views), so importing one component's fragment no
  longer yields skeleton-card geometry with invisible bars.

## 0.19.0

### Minor Changes

- e0c5587: Loading states hold the shape (card 15e): `Table` takes `loading` + `skeletonRows`
  and renders placeholder rows inside the real table (real column geometry, no
  layout jump); empty loading columns take card-shaped bars with a visually hidden
  announcement. A new cursor `Pager` set (`@yadad/components/pager` +
  `@yadad/components/styles/pager.css`) — First/Previous/Next per the engine's
  35e cursor model, label props as always, no registry key until the engine asks.

## 0.18.2

### Patch Changes

- afd9df0: Extract the duplicated trigger/panel/Escape/focus-return popup contract into one internal primitive (`sets/internal/menu/v1`), used by the table row actions, the board card actions and move controls, and the calendar entry actions and move-to-day controls. Same markup, same `data-part` names, same keyboard behavior — no public API change.

## 0.18.1

### Patch Changes

- 69656fd: Forced-colors (Windows High Contrast) blocks for the dialog scrim and frame, table/board/calendar menu panels, panel frame and the diff marks; a build check now fails any stylesheet that animates without a `@media (prefers-reduced-motion: reduce)` override.

## 0.18.0

### Minor Changes

- 014f15e: Subpath exports: `@yadad/components/dialog`, `/table`, `/board`… one entry per set (JS + types, `@yadad/source` for the workspace), plus `@yadad/components/styles/dialog.css` and friends — per-component stylesheets, each wrapped in the same `@layer yadad.tokens, yadad.components` preamble, so a host can take one component's rules without the mega sheet. The root export and `./styles.css` are untouched; the mega stylesheet is byte-identical. The six files that call hooks now open with `"use client"`, so the first Next.js App Router consumer gets a Client Component instead of an afternoon burned on "useState only works in Client Components". Tripwire test `scripts/exports.test.ts` fails if any `exports` entry points at a file `dist/` does not contain.

## 0.17.0

### Minor Changes

- 22ab6ee: Every word the components speak is now a prop; English is the default. `Table`, `Board` and `Calendar` take a `strings` object (`TableStrings`, `BoardStrings`, `CalendarStrings` — exported); `Dialog` takes `closeLabel`, `SelectInput` `chooseLabel`, `ReferenceInput` a `strings` object (`ReferenceStrings`). Each default is the literal that was hardcoded before, so existing renders are byte-identical. The gallery board gains a `board-strings-german` state proving the set is not English-locked — which also forced a layout fix: `board [data-part="group-by"]` now wraps its select under the label, because translated labels are longer than English and must not overflow a narrow viewport. Also fixes the theming doc generator dropping `data-part`s written after an arrow function in the same tag (`scanParts` is brace-aware now; THEMING.md regains calendar `day` and `mode-button`).

### Patch Changes

- 8a19c2c: Docs: the README's "What is included" now lists the review-lane components — the `datetime` field, the `text` Display's diff marks, `layout.Dialog`, and record actions on table, board and calendar — and the Compatibility section states the actual peer range (`^0.10.0 || ^0.11.0`).

## 0.16.1

### Patch Changes

- bd31401: Dialog: set `aria-modal="true"` on the modal element. The RFC 0007 contract kit requires the explicit attribute — `role="dialog"` does not imply modality for assistive tech, native top-layer blocking notwithstanding. The static (`modal={false}`) demo mode stays unmarked.

## 0.16.0

### Minor Changes

- c35287b: Record actions on calendar entries (RFC 0007): each entry renders its `RecordActionItem`s next to the entry — the calendar has no entry menu, so the buttons sit where the entry does, under the "Move to day…" control. One action is a plain button, two or more collapse into an "Actions…" menu with the move control's keyboard contract (Enter/Space opens, Tab reaches every action and Cancel, Escape closes to the trigger), `tone: "danger"` gets the danger styling, and an entry with an action in flight (its own or its move) has all its buttons disabled with a "Working..." live region.

## 0.15.0

### Minor Changes

- 0cbd5ec: Record actions on board cards (RFC 0007): each card renders its `RecordActionItem`s next to the "Move to…" path — one action is a plain button, two or more collapse into a menu with the same keyboard contract as "Move to…" (Enter/Space opens, Tab reaches every action and Cancel, Escape closes to the trigger), `tone: "danger"` gets the danger styling, and a record with an action in flight (its own or its move) has all its buttons disabled with a "Working..." live region.

## 0.14.0

### Minor Changes

- c3d0c12: Record actions in table rows (RFC 0007): each row renders its `RecordActionItem`s as labelled buttons in a trailing `actionsLabel` column, danger tone styled, pending rows disabled with a "Working..." live region, and on phone two or more actions collapse into a keyboard-reachable menu like the board's "Move to…".

## 0.13.0

### Minor Changes

- ac082bf: The text Display renders the RFC 0007 word diff: removed runs in <del>, added runs in <ins>, each with visually hidden "removed:"/"added:" text, marks that never rely on colour alone.

## 0.12.0

### Minor Changes

- b190e53: Add layout.Dialog (RFC 0007): a native <dialog> modal the renderer composes
  content into. showModal where the browser has it, the open-attribute fallback
  where it does not; focus moves in on open and back to the opener on close, an
  explicit Tab trap, the background made inert, and Escape, the close control and
  a press outside the content all route through onClose. The dialog body owns
  overflow so it scrolls at phone width and 200% text.

## 0.11.0

### Minor Changes

- af45438: add the datetime field: a native datetime-local Input that shows and returns the local value the renderer gives it, and a `<time>` Display that shows the renderer's formatted text while keeping the stored UTC instant in `dateTime` (RFC 0007)

## 0.10.4

### Patch Changes

- 892577f: accepts @yadad/core 0.11.0

## 0.10.3

### Patch Changes

- 83a4fd9: Update the README for the calendar and board layouts, the `reference` field, the registry scope setup and the current peer range.

## 0.10.2

### Patch Changes

- a34557a: The board's columns are now named "<label>, <count> cards" ("1 card" for one) so a screen reader no longer runs the label and the count together. The board and its columns no longer carry `data-testid` attributes.

## 0.10.1

### Patch Changes

- b822af2: THEMING.md now names `scripts/theming.ts` as its generator (the build scripts moved to TypeScript). No change to components, styles or the registry.

## 0.10.0

### Minor Changes

- 72075a9: Board: drag a movable card onto another column (calls `onMove`; the engine reverts refusals), and one column at a time with scroll snap on phone widths. The calendar's live region no longer shows its accent bar while empty.

## 0.9.0

### Minor Changes

- 184a020: Board: the `layout.Board` component (RFC 0005 slice 1). Columns with a label and count scroll sideways, each column scrolls on its own, cards open on click or Enter, a group-by picker switches the grouping, and a "Move to…" action moves a card by keyboard or touch. The `@yadad/core` peer range is now `^0.10.0` (the version that has the board key).

## 0.8.0

### Minor Changes

- 4de24d1: Calendar: drag-and-drop move (native HTML5 DnD onto any day cell, with a
  drop-target highlight) alongside the existing keyboard MoveControl panel,
  and a live region that re-announces repeated refusal text (keyed on
  `announcement.seq`). Addresses card-11's open question about announcing
  a refused move.

## 0.7.0

### Minor Changes

- fe95f32: Calendar: phone agenda reflow (below a 50ch container width, grid reflows
  to a vertical day-by-day agenda with a visible date heading) and grid
  keyboard navigation (roving tabindex, arrow keys, Home/End, PageUp/
  PageDown, `aria-live` title) — addresses card-11 showcase issue 4
  (no mobile reflow).

## 0.6.0

### Minor Changes

- bfbf16a: Add the `Calendar` layout entry: a themed month/week grid against the
  engine's calendar contract (core registry.ts `CalendarProps`). Addresses
  several card-11 showcase findings (detail-field spacing, legend colour
  swatches, a "+N more" busy-day affordance, a more visible Today marker,
  and a visible — not sr-only — move/refusal live region).

## 0.5.0

### Minor Changes

- 2c0dea2: Count shows the engine's preformatted `text` when a `stat` widget passes one (a grouped, rounded number or a dash), instead of the raw value.
- ac74b2e: Require `@yadad/core` ^0.6.0: the set now implements the `reference`
  field key and shows the `stat` widget's preformatted `text`, which older
  cores don't have. Proved with `pnpm check:engine --install` against the
  published core 0.6.0 and testing 0.2.0 (187 tests).
- 747dc8d: Add the `reference` field (a link to a record of another entity): an accessible native picker that reuses the select styling and tap target, with loading, error, empty and "more records" states, and a display component for the referenced record's label. Needs an engine whose `@yadad/core` has the `reference` field type.

## 0.4.0

### Minor Changes

- ae398fa: Table stacks its rows as cards under a narrow container (cells labelled by column), sort buttons name their direction, and section/panel read optional `--yadad-shadow-sm` / `--yadad-shadow-md` tokens (no shadow when unset).

### Patch Changes

- 9480af4: Accept `@yadad/core` 0.5.x in `peerDependencies`. Proved with
  `pnpm check:engine --install`: a temp copy of the repo with the
  published `@yadad/core@0.5.0` and `@yadad/testing@0.1.5` passes the
  full gate (5 files, 168 tests).
- b5ffb71: Table: the sort button no longer overflows its header cell in the stacked phone layout.

## 0.3.1

### Patch Changes

- 39617ab: Accept `@yadad/core` 0.4.x in `peerDependencies`. Proved with
  `pnpm check:engine --install`: a temp copy of the repo with the
  `link:../yadad` dev dependencies replaced by the published
  `@yadad/core@0.4.0` and `@yadad/testing@0.1.4` passes the full gate
  (4 files, 153 tests). The CI `engine-range` job (`continue-on-error`)
  now reports the range as current.

## 0.3.0

### Minor Changes

- 5aeec13: Add the theming reference. `THEMING.md` now lists, for every component, its
  `data-part` names (with which form to target each one in), its per-component
  CSS variables and the token each defaults to, and the theme tokens it reads.
  It is generated from the component source by `scripts/theming.mjs`, so the
  freshness test in the suite fails if it drifts, and it ships in the package.
  
  The same script adds the token gate (`theming:check`, run from the test
  suite): component stylesheets must live in `@layer yadad.components`, may not
  hard-code colors, spacing, radii or fonts, and may use literals only for
  `0`, `0.5`, `1`, `2` or powers of two, with exceptions only via an inline
  `theming-exception:` comment. The gallery's third "brand" theme is the proof:
  a clearly different look built only from names the reference documents.

## 0.2.0

### Minor Changes

- Add documented `--yadad-<component>-tap` variables so the thumb targets meet the 44px phone minimum: the button, the label of a checkbox field, a sortable table header, a tab and the select picker each get a `min-block-size` that defaults to two `space-4` plus `space-3` (44px at the default tokens, doubling at 200% text and tracking any host token override). The sortable header also fills its column cell so the whole header is the target. Long count values wrap instead of running the page sideways, and the date input can now shrink below its intrinsic width so a narrow screen truncates the control's own fields instead of forcing a horizontal page scroll. Guarded in `registry/styles.test.ts` and by a rerunnable real-browser check, `gallery/check/phone-touch.mjs` (documented in the README, along with the new variables).

## 0.1.4

### Patch Changes

- Fix the tabs list overflowing the host page horizontally at large text sizes: the tablist now scrolls internally, and its ring-clearance padding (focus-ring-width plus spacing) keeps the keyboard focus ring fully visible instead of clipped by the scroll container.

## 0.1.3

### Patch Changes

- befe671: Add the changesets flow: `pnpm changeset` records a change, `pnpm changeset version` bumps the version and writes `CHANGELOG.md`. The changelog now covers every published version (backfilled from the git history), ships in the package, and the GitLab publish job skips while changesets are pending so a half-released state can never publish.

## 0.1.2

### Patch Changes

- Widen the `@yadad/core` peer range to `^0.1.0 || ^0.2.0 || ^0.3.0`. Core 0.3.0 renamed a table's quick filters and added validation warnings; neither touches the component contract, and the kit passes against it, so hosts on the current engine install cleanly without an `overrides` entry.

## 0.1.1

### Patch Changes

- Widen the `@yadad/core` peer range to `^0.1.0 || ^0.2.0`. The `^0.1.0` range excludes core 0.2.0 on 0.x semver, so hosts on the current engine had to force it with an `overrides` entry. The kit already runs against core 0.2 and passes, so the range is widened.

## 0.1.0

### Minor Changes

- First release of the reference base component set for the yadad engine: every base field type (`text`, `number`, `boolean`, `select`, `date`) and layout (`field-frame`, `section`, `button`, `table`, `error-summary`, `tabs`, `panel`) plus the `count` widget, each as `v1` under `sets/base/`, all registered in `registry/base.ts` and passing the `@yadad/testing` contract kit (fixture render, JSON output, error display, axe).
- Inputs can be labelled by an external element when the host asks, and field errors are linked to their inputs with `aria-describedby`.
- Styling follows the engine's host-configurable contract (DECISIONS D15): `--yadad-*` theme tokens only, per-component variables that default to tokens, stable `data-part` names, all CSS in `@layer yadad.components`, shipped pre-built as `./styles.css`.
- Publishes from the GitLab mirror's npm registry with the full gate (typecheck, contract kit, build) run before the upload.
