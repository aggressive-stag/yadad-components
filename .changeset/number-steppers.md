---
"@yadad/components": minor
---

number: a field that sets `step` now shows − and + buttons around its input (visible change for every form, dialog and composer field with a `step`).

- Shown only when the field has a `step`, is not `readOnly`, and the input is not in a table cell or sub-record row (the renderer passes `labelledBy` only there, so inline edit and narrow columns look exactly as before). Fields without a `step` are unchanged.
- Each press moves by `step`, with no floating-point dust (0.1 + 0.2 is 0.3), and stops at `min` and `max`. An empty field starts from `min`, or 0. Holding a button repeats and stops on release, cancel, blur, unmount or a bound.
- Buttons are named "Decrease <label>" and "Increase <label>" (override with the Input's `strings`), keep focus when pressed and at a bound (`aria-disabled`, not `disabled`), are 44 px under a coarse pointer, and a polite status announces the new value.
- A whole-number `step` with `min` of 0 or more asks phones for the numeric keypad.
- New variables `--yadad-number-stepper-size`, `-font-size`, `-color`, `-background`, `-border`, `-disabled-color`; new parts `decrement`, `increment`, `status`.
- The engine's `InputProps` carries no read-only, disabled or compact flag, so the cell rule above uses `labelledBy` as a proxy.
