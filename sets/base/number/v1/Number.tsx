import type { DisplayProps, InputProps, NumberDisplayExtras, NumberField, NumberInputExtras } from "@yadad/core";
import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";

/** Words the steppers use; a host replaces them to translate. Each gets the field's label. */
export interface NumberStrings {
  readonly decrease?: (label: string) => string;
  readonly increase?: (label: string) => string;
}

const HOLD_DELAY_MS = 400;
const HOLD_INTERVAL_MS = 100;
const SWALLOW_MS = 50;

/** Decimal places a number needs ("2.5" is 1, "1e-7" is 7). */
function decimals(n: number): number {
  const m = /^-?\d*\.?(\d*)(?:e([+-]?\d+))?$/i.exec(String(n));
  return m === null ? 0 : Math.max(0, (m[1]?.length ?? 0) - Number(m[2] ?? 0));
}

/**
 * current moved one press, held inside min and max. Without an increment it
 * moves by `step`, rounded to the places either number has (so 0.1 + 0.2 is
 * 0.3). With one (RFC 0013 item 17) it moves by the increment, exact to the
 * decimals of the value, the increment and the step; a result off the step
 * (the typed value was) snaps back toward the value — up gives the last grid
 * value not above the result, down the first not below it — and the result is
 * held inside min and the last grid value not above max.
 */
export function stepValue(current: number | undefined, direction: 1 | -1, field: Pick<NumberField, "min" | "max" | "step">, increment?: number): number {
  const step = field.step ?? 1;
  const clamp = (n: number): number => Math.min(field.max ?? Infinity, Math.max(field.min ?? -Infinity, n));
  if (current === undefined || !Number.isFinite(current)) return clamp(0);
  if (increment === undefined) {
    const places = Math.min(20, Math.max(decimals(current), decimals(step)));
    return clamp(Number((current + direction * step).toFixed(places)));
  }
  const places = Math.min(20, Math.max(decimals(current), decimals(increment), decimals(step)));
  let next = Number((current + direction * increment).toFixed(places));
  if (field.step !== undefined) {
    const base = field.min ?? 0;
    const n = (next - base) / field.step;
    const rounded = Math.round(n);
    if (Math.abs(n - rounded) < 1e-6) {
      next = base + rounded * field.step; // on the step already, minus any dust
    } else {
      // Off the step: back toward the value the press came from.
      next = base + (direction === 1 ? Math.floor(n) : Math.ceil(n)) * field.step;
    }
    if (field.max !== undefined && next > field.max) {
      next = Math.min(next, base + Math.floor((field.max - base) / field.step + 1e-9) * field.step);
    }
  }
  return clamp(next);
}

/**
 * Number input with an optional visible unit, which screen readers also hear. Emits undefined when emptied.
 * A field that sets `step`, or a form item that sets `increment`, also gets - and + buttons, except in a table
 * cell or sub-record row (the renderer passes `labelledBy` only there) and when the field is read-only.
 * Given `onText` (RFC 0013 item 7) the box is a plain text box showing `text` and reporting every change
 * through `onText`; `onChange` comes only from the buttons, and refused text is never thrown away by a press.
 */
export function NumberInput({ inputId, field, value, onChange, invalid, describedBy, labelledBy, strings, text, onText, increment }: InputProps<NumberField, number> & NumberInputExtras & { strings?: NumberStrings }): ReactNode {
  const unitId = `${inputId}-unit`;
  const described = [describedBy, field.unit !== undefined ? unitId : undefined].filter(Boolean).join(" ") || undefined;
  const textMode = onText !== undefined;
  const steppers = (field.step !== undefined || increment !== undefined) && field.readOnly !== true && labelledBy === undefined;
  const [announce, setAnnounce] = useState("");
  const latest = useRef({ value, field, onChange, text, onText, increment });
  latest.current = { value, field, onChange, text, onText, increment };
  const timers = useRef<{
    delay?: ReturnType<typeof setTimeout> | undefined;
    every?: ReturnType<typeof setInterval> | undefined;
    clear?: ReturnType<typeof setTimeout> | undefined;
    /** A press already stepped, so the click that follows it must not step again. */
    swallowClick: boolean;
  }>({ swallowClick: false });

  const stop = useCallback((): void => {
    clearTimeout(timers.current.delay);
    clearInterval(timers.current.every);
    timers.current.delay = undefined;
    timers.current.every = undefined;
  }, []);
  /** Forget a pending swallow: the press ended without a click (cancelled, blurred), or the click came. */
  const forgetSwallow = useCallback((): void => {
    clearTimeout(timers.current.clear);
    timers.current.clear = undefined;
    timers.current.swallowClick = false;
  }, []);
  useEffect(
    () => () => {
      stop();
      forgetSwallow();
    },
    [stop, forgetSwallow],
  );

  const move = useCallback((direction: 1 | -1): boolean => {
    const { value: v, field: f, onChange: change, text: t, onText: viaText, increment: by } = latest.current;
    // Refused text is not a value: a press must not throw it away. The error
    // under the field is the sign that says so (RFC 0013 item 7).
    if (viaText !== undefined && v === undefined && (t ?? "") !== "") return false;
    const next = stepValue(v, direction, f, by);
    const atBound = v !== undefined && next === v;
    if (!atBound) {
      latest.current = { ...latest.current, value: next };
      change(next);
      setAnnounce(f.unit !== undefined ? `${next} ${f.unit}` : String(next));
    }
    return !atBound;
  }, []);

  const repeat = (direction: 1 | -1): void => {
    timers.current.delay = setTimeout(() => {
      timers.current.every = setInterval(() => {
        if (!move(direction)) stop();
      }, HOLD_INTERVAL_MS);
    }, HOLD_DELAY_MS);
  };

  const press = (direction: 1 | -1) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>): void => {
      if (e.button !== 0) return;
      stop();
      forgetSwallow();
      // Safari does not focus a button on click; focus stays on the button either way.
      e.currentTarget.focus({ preventScroll: true });
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* not every environment can capture */
      }
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        // A finger may be starting a scroll: change nothing until it is clearly a tap (the click
        // steps on release) or a hold (the first step comes after the hold delay).
        timers.current.delay = setTimeout(() => {
          timers.current.swallowClick = true;
          if (!move(direction)) return;
          timers.current.every = setInterval(() => {
            if (!move(direction)) stop();
          }, HOLD_INTERVAL_MS);
        }, HOLD_DELAY_MS);
        return;
      }
      // Mouse: step on press, repeat while held.
      timers.current.swallowClick = true;
      if (move(direction)) repeat(direction);
    },
    onPointerUp: (): void => {
      stop();
      // The click, if there is one, follows at once; if none comes, do not keep swallowing.
      if (timers.current.swallowClick) {
        clearTimeout(timers.current.clear);
        timers.current.clear = setTimeout(forgetSwallow, SWALLOW_MS);
      }
    },
    onPointerCancel: (): void => {
      stop();
      forgetSwallow();
    },
    onLostPointerCapture: stop,
    onBlur: (): void => {
      stop();
      forgetSwallow();
    },
    onContextMenu: (e: { preventDefault: () => void }): void => e.preventDefault(),
    onClick: (): void => {
      // A mouse press or a touch hold already stepped; this click is its tail.
      if (timers.current.swallowClick) {
        forgetSwallow();
        return;
      }
      move(direction);
    },
    onKeyDown: forgetSwallow,
  });

  const decrease = (strings?.decrease ?? ((l: string) => `Decrease ${l}`))(field.label);
  const increase = (strings?.increase ?? ((l: string) => `Increase ${l}`))(field.label);
  // aria-disabled, not disabled: a disabled button drops focus to the page, and a held press ends on a bound.
  const atMin = steppers && value !== undefined && field.min !== undefined && value <= field.min;
  const atMax = steppers && value !== undefined && field.max !== undefined && value >= field.max;
  const wholeSteps = steppers && Number.isInteger(field.step) && (field.min ?? -1) >= 0;
  // The keypad must be able to type what the field needs (RFC 0013 item 7): a
  // duration needs the colon, so the default keypad; a decimals field whose
  // min is 0 or more asks for the decimal one — the iPhone keypad has no minus.
  const textInputMode = field.format?.duration !== undefined
    ? undefined
    : (field.min ?? -Infinity) >= 0 ? "decimal" : undefined;

  const control = (
    <>
      {textMode ? (
        <input
          id={inputId}
          name={field.id}
          type="text"
          inputMode={textInputMode}
          data-part="input"
          value={text ?? ""}
          onChange={(e) => onText?.(e.target.value)}
          aria-invalid={invalid}
          aria-required={field.required === true}
          aria-describedby={described}
          aria-labelledby={labelledBy}
        />
      ) : (
        <input
          id={inputId}
          name={field.id}
          type="number"
          inputMode={wholeSteps ? "numeric" : "decimal"}
          data-part="input"
          min={field.min}
          max={field.max}
          step={field.step ?? "any"}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
          aria-invalid={invalid}
          aria-required={field.required === true}
          aria-describedby={described}
          aria-labelledby={labelledBy}
        />
      )}
      {field.unit !== undefined && (
        <span id={unitId} data-part="unit">
          {field.unit}
        </span>
      )}
    </>
  );

  return (
    <div data-yadad="number" data-part="root" data-steppers={steppers ? "" : undefined}>
      {steppers && (
        <button type="button" data-part="decrement" aria-label={decrease} aria-disabled={atMin || undefined} {...press(-1)}>
          <span aria-hidden="true">{"\u2212"}</span>
        </button>
      )}
      {/* With steppers the input and unit travel together, so a narrow row can give them a line of their own. */}
      {steppers ? <span data-part="value">{control}</span> : control}
      {steppers && (
        <button type="button" data-part="increment" aria-label={increase} aria-disabled={atMax || undefined} {...press(1)}>
          <span aria-hidden="true">+</span>
        </button>
      )}
      {steppers && (
        <span data-part="status" role="status" aria-live="polite">
          {announce}
        </span>
      )}
    </div>
  );
}

/** The read-only display: `text` (the formatted number, RFC 0013 item 7) when given, else the value. */
export function NumberDisplay({ field, value, text }: DisplayProps<NumberField, number> & NumberDisplayExtras): ReactNode {
  const shown = text !== undefined ? text : value === undefined ? "" : String(value);
  return (
    <span data-yadad="number" data-part="display">
      {shown === "" ? "" : `${shown}${field.unit !== undefined ? ` ${field.unit}` : ""}`}
    </span>
  );
}
