# Gallery checks

Deterministic browser checks against the gallery (`gallery/check/*.ts`). They
run a real Chromium from `playwright-core` — pin the executable with
`PLAYWRIGHT_EXECUTABLE_PATH` if the managed download is not present.

From the **repo root**, run every check (starts the gallery on port 5199 if
nothing is serving there, stops it afterwards, prints PASS/FAIL per check and
exits non-zero if any failed):

```bash
pnpm check:gallery
pnpm check:gallery --list           # the check names
```

One check by name (it also starts and stops the gallery), or by hand against a
running `pnpm gallery`:

```bash
pnpm check:gallery tabs-keyboard
GALLERY_URL=http://localhost:5199/ node gallery/check/<name>.ts
```

| check | what it proves |
| --- | --- |
| `phone-touch.ts` | 44px targets, no sideways scroll at 390/320, both themes, 200% text (card 4) |
| `shared-touch-vars.ts` | one shared `--yadad-touch-font-size`/`--yadad-touch-tap` moves every text-entry control at 390 touch; per-component override still wins; desktop unchanged (card 30a) |
| `calendar-phone.ts` | calendar 390/320 touch audit in both themes: no rendered part at zero size, the per-mode visibility table, entries fill the root, 44px hit targets (navigator days: column-bound width, unconditional 44px height), the agenda's pinned day-head contract (sticky, opaque band + hairline, unclipped grid, day scroll-margin), the list rhythm (row band, entry gap, header/entry/meta ladder, today's accent number) and the phone navigator (visibility, single-letter derived weekday headers, one tab stop in its own group, one dot iff busy and the dot paints, entry count in the accessible name, today bold, one selected day, out-of-month muted but tappable); seeded regressions must be caught (cards 31a/31d/31e/31f/32a, audit in `lib/calendar-phone-audit.ts`) |
| `check-phone.ts` | the shared `Check` primitive at 390 touch: the calendar's done box draws ≥22px inside its ≥44px label, the tick paints only when checked, and the `--yadad-check-*` / deprecated `--yadad-calendar-checkbox-size` theming contract holds (card 31b) |
| `check-consumers.ts` | board and boolean adopt the shared `Check`: at 390 touch the calendar and board done boxes measure identical under one `--yadad-check-*` surface, all three keep their markers (`[data-yadad="boolean"][data-part="input"]` survives), Space toggles each, one `--yadad-check-size` reaches all three, and the deprecated `--yadad-board-*` aliases still work on the board box only (card 31c) |
| `tabs-keyboard.ts` | tab keyboard nav + focus-ring clipping at 200% text (card 3) |
| `contrast.ts` | forced-colors paint + reduced-motion guard (card 15c) |
| `open-controls.ts` | what opens a view (RFC 0013 item 2) at 1280 and 390, light and dark, 100% and 200% text: a button with a fixed text is named for its record, long button and entry text is never clipped, and an entry or card with nothing to open has no control, pointer, hover look or tab stop while its checkbox and move control work by pointer, touch and keyboard (card 56) |
| `real-screens.ts` | three looks found on real screens (card 57) at 1280, 390 and 320, light and dark, 100% and 200% text: a boolean takes a finger in a tap-sized area around an unchanged box (real taps; table rows' areas never overlap), a table title is one line where it fits and never widens the table, and a dialog's buttons never touch while its title keeps its words whole |
| `layout-audit.ts` | the shared layout probe (V1-V12 classes) over every gallery demo at 1280/390/320 in both themes, closed and opened: no stray page scrollbars, one scroller per region, no clipped focus rings or cut text, 44px touch floors, no zero-box/overlap/collision defects; every accept entry states its contract and fails once it matches nothing and seeded regressions (injected CSS) must be caught (card 34a, audit in `probe/layout-probe.ts`) |
| `layout-probe.ts` | the published layout probe against one planted fault per kind of finding, and the pages that must come back clean; needs no dev server |
| `probe-package.ts` | the probe from the packed tarball in an empty project: types, ESM import with no React, the plain script injected into a page; needs `pnpm build`, no dev server |

The table lists the original checks; every `gallery/check/*.ts` file states what
it proves in its header comment. `token-fallback.ts` needs `pnpm build` and no
dev server. `gallery/shoot.ts` (not a check — `pnpm docs:shots`, same harness)
captures every picture in [docs/assets/screens/](../docs/assets/screens/README.md)
from the running gallery: the manifest in the script is the contract, and
rerunning it regenerates all of them. The gallery and its checks are drawn in
[ARCHITECTURE.md](../ARCHITECTURE.md#5-gallery-and-browser-checks); the
gallery is dev tooling and is never published.

## Forced-colors (High Contrast) procedure

`contrast.ts` does both paths and prints which verified what:

1. **Emulation (preferred):** CDP `Emulation.setEmulatedMedia` with
   `forced-colors: active` on a live page, then measured computed styles —
   the dialog frame keeps `border`+`outline`, the `::backdrop` stays painted
   (`background: Canvas` at α 0.85 + outline), menus keep a CanvasText frame.
2. **Static (always run):** the authored CSS must carry
   `@media (forced-colors: active)` blocks with system colors — this is the
   contract the browser enforces on real WC users; the emulation only proves
   Chromium honors it.

Manually, in Windows: Settings → Accessibility → Contrast themes, or Edge
DevTools → Rendering → "Emulate CSS media feature forced-colors". Nothing in
`sets/` should rely on token *colors* for meaning there — only borders,
outlines and text decoration survive the palette.
