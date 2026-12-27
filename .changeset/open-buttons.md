---
"@yadad/components": minor
---

Open controls follow core 0.23.0 (a row can open any view).

- `Button`: draws `text` when it is given and keeps `label` as the accessible name, so a row button reads "Log sets" and is still named for its record. A `text` that the name does not contain is ignored.
- `Calendar` and `Board`: an open control takes `openLabel` as its name (the entry's or card's `label` becomes its description), and an entry or card with `openable: false` has none. A board column left with nothing focusable stays reachable by keyboard, so it can be scrolled.
- `Table`: in the stacked phone layout a row's buttons wrap and long button text wraps inside its button, instead of being cut off.
- `Calendar`: a long title or field wraps inside its day.

New `data-part`s: `entry-description` and `card-description` (hidden). With an older engine, buttons, entries and cards are drawn as before.
