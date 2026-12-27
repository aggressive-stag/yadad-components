# number

A numeric input that keeps the document's number type; the field's optional `unit` paints beside it. A field that sets `step` also gets − and + buttons.

Registry entry `fields.number` in `registry/base.ts` pairs an `Input` with a read-only `Display`.

## Input

The renderer wraps each Input in [FieldFrame](./field-frame.md) (label, required marker, errors):

```tsx
<NumberInput
  inputId="g-x"
  field={{ id: "weight", type: "number", label: "Weight", min: 0, step: 2.5, unit: "kg" }}
  value={102.5}
  onChange={() => {}}
  invalid={false}
/>
```

![the number input with a value](../assets/screens/number-filled-1280-light.png)

*the number input with a value (1280px, light).*

```tsx
<NumberInput
  inputId="g-x"
  field={{ id: "weight", type: "number", label: "Weight", min: 0, step: 2.5, unit: "kg" }}
  value={undefined}
  onChange={() => {}}
  invalid={false}
/>
```

![the number input with no value](../assets/screens/number-empty-1280-light.png)

*the number input with no value (1280px, light).*

```tsx
<NumberInput
  inputId="g-x"
  field={{ id: "weight", type: "number", label: "Weight", min: 0, step: 2.5, unit: "kg" }}
  value={102.5}
  onChange={() => {}}
  invalid={true}
  describedBy="g-x-errors"  // only when invalid
/>
// and FieldFrame errors={[invalidError("/weight", "Weight must be a multiple of 2.5.")]}
```

![the number input with a validation error](../assets/screens/number-invalid-1280-light.png)

*the number input with a validation error (1280px, light).*

## Steppers

A number field shows − and + buttons around the input when **all** of these hold:

- the field sets `step` (the app has said what one nudge is);
- the field is not `readOnly`;
- the input is in a labelled form, dialog or composer, not a table cell or sub-record row. The renderer hands `labelledBy` (a column header's id) to inputs in those compact rows, and the component shows no buttons when it is set: a cell is too narrow for three controls, and inline edit is "type and press Enter".

Without a `step` nothing changes: the bare input, as before. Behavior:

- Each press moves the value by `step`, rounded to the places `step` and the value have (0.1 + 0.2 is 0.3, never 0.30000000000000004) and held inside `min` and `max`.
- An empty field plus either button starts from `min`, or 0.
- A mouse press steps on press; a touch or pen press steps on release (a tap), so a finger that starts a scroll on a button changes nothing. Holding a button repeats (after 400 ms, every 100 ms), and on touch the first step also waits for that delay. It stops on release, pointer cancel, blur, unmount, or when it reaches a bound.
- At a bound the button is dimmed and `aria-disabled`, not `disabled`, so focus stays on it instead of dropping to the page.
- Focus stays on the pressed button. Each button's name carries the label: "Decrease Weight", "Increase Weight".
- A polite status (`data-part="status"`, visually hidden) announces the new value with its unit ("7.5 kg") after each press; typing is not announced.
- Under a coarse pointer each button is at least 44 px square (`--yadad-number-tap`, `--yadad-touch-tap`).
- A whole-number `step` with `min` of 0 or more asks the phone for the numeric keypad (`inputMode="numeric"`); otherwise `decimal`.
- The native spin arrows are hidden when the buttons show, so there is one set.
- A field narrower than `--yadad-number-stack-width` (10rem: 160px at normal text, 320px at 200%) stacks −, the value with its unit, and + on a line each, so large text never pushes a button off a phone or squeezes the value away. The input and unit sit in a `data-part="value"` wrapper for this.

Pass `strings` (`{ decrease(label), increase(label) }`) to the Input to translate the button names.

![the number input at its minimum, the − button dimmed](../assets/screens/number-steppers-at-min-1280-light.png)

*at min (1280px, light).*

![the steppers at phone width](../assets/screens/number-steppers-live-390-dark.png)

*phone width, 44 px buttons (390px, dark).*

![the same field in a table cell, without steppers](../assets/screens/number-steppers-cell-1280-light.png)

*in a table cell: no steppers (1280px, light).*

## Keyboard

- Tab goes − → input → +. Enter or Space on a button steps once; focus stays on it.
- In the input, ArrowUp and ArrowDown step by `step` (the browser's own behavior), and typing works as before.
- Holding Enter on a focused button uses the key's own repeat.

## Display

```tsx
<NumberDisplay field={{ id: "weight", type: "number", label: "Weight", min: 0, step: 2.5, unit: "kg" }}
  value={102.5}
/>
```

![the number Display with a value](../assets/screens/number-display-value-1280-light.png)

*the number Display with a value (1280px, light).*


## Theming

- `--yadad-number-gap` — gap between input and unit; default: token `--yadad-space-2` (spacing scale, step 2)
- `--yadad-number-width` — inline size; default: `100%`
- `--yadad-number-padding` — inner padding; default: `var(--yadad-space-2) var(--yadad-space-3)` (token-derived: `--yadad-space-2`, `--yadad-space-3`)
- `--yadad-number-font-family` — font stack; default: token `--yadad-font-family` (base font stack)
- `--yadad-number-font-size` — font size; default: token `--yadad-font-size-md` (base text (inputs, body, tab labels))
- `--yadad-number-color` — foreground color; default: token `--yadad-color-text` (main text color)
- `--yadad-number-background` — background; default: token `--yadad-color-background` (page and control background)
- `--yadad-number-border-width` — border width; default: `1px`
- `--yadad-number-border` — border color; default: token `--yadad-color-border` (borders and dividers)
- `--yadad-number-radius` — corner radius; default: token `--yadad-radius-sm` (small corner radius (inputs, buttons, chips))
- `--yadad-number-focus` — focus-ring color; default: token `--yadad-color-accent` (brand / primary accent — links, focus ring, selected state)
- `--yadad-number-border-invalid` — border color when invalid; default: token `--yadad-color-danger` (error / danger text and borders)
- `--yadad-number-unit-size` — unit font size; default: token `--yadad-font-size-sm` (small text (labels, secondary, table cells))
- `--yadad-number-unit-color` — unit color; default: token `--yadad-color-text-muted` (secondary / muted text (labels, captions, empty states))
- `--yadad-number-touch-font-size` — input font size under a coarse pointer; defaults to the larger of 1rem and the theme's font-size-md, so it never drops below 16px. Set it smaller only on purpose: iOS then zooms on focus; default: `var(--yadad-touch-font-size, max(var(--yadad-space-4), var(--yadad-font-size-md)))` (token-derived: `--yadad-font-size-md`, `--yadad-space-4`)
- `--yadad-number-tap` — minimum input height under a coarse pointer (the tap target on a phone); the − and + buttons use it as their minimum width and height too; default: `var(--yadad-touch-tap, calc(var(--yadad-space-4) * 2 + var(--yadad-space-3)))` (token-derived: `--yadad-space-3`, `--yadad-space-4`)
- `--yadad-number-stepper-size` — minimum width and height of the − and + buttons with a fine pointer; default: `calc(var(--yadad-space-4) * 2 + var(--yadad-space-1))`
- `--yadad-number-stepper-font-size` — font size of the glyphs; default: token `--yadad-font-size-md`
- `--yadad-number-stepper-color` — glyph color; default: token `--yadad-color-accent`
- `--yadad-number-stepper-background` — button background; default: token `--yadad-color-background`
- `--yadad-number-stepper-border` — button border color; default: token `--yadad-color-border`
- `--yadad-number-stepper-disabled-color` — glyph color at a bound; default: token `--yadad-color-text-muted`

Before (the picture above) and after one host override. Host CSS is unlayered, so it wins over the component layer without `!important`:

```css
[data-yadad=number] { --yadad-number-unit-size: 1.25rem; --yadad-number-unit-color: #b3541e; }
```

![the number input after a host override of its unit variables](../assets/screens/number-filled-1280-light-after-unit.png)

*the number input after a host override of its unit variables (1280px, light).*
