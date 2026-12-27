import type { DisplayProps, InputProps, NumberField } from "@yadad/core";
import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";

/** Words the steppers use; a host replaces them to translate. Each gets the field's label. */
export interface NumberStrings {
  readonly decrease?: (label: string) => string;
  readonly increase?: (label: string) => string;
}

const HOLD_DELAY_MS = 400;
const HOLD_INTERVAL_MS = 100;

/** Decimal places a number needs ("2.5" is 1, "1e-7" is 7). */
function decimals(n: number): number {
  const m = /^-?\d*\.?(\d*)(?:e([+-]?\d+))?$/i.exec(String(n));
  return m === null ? 0 : Math.max(0, (m[1]?.length ?? 0) - Number(m[2] ?? 0));
}

/** current moved one step, rounded to the places either number has (so 0.1 + 0.2 is 0.3) and held inside min and max. */
export function stepValue(current: number | undefined, direction: 1 | -1, field: Pick<NumberField, "min" | "max" | "step">): number {
  const step = field.step ?? 1;
  const clamp = (n: number): number => Math.min(field.max ?? Infinity, Math.max(field.min ?? -Infinity, n));
  if (current === undefined || !Number.isFinite(current)) return clamp(0);
  const places = Math.min(20, Math.max(decimals(current), decimals(step)));
  return clamp(Number((current + direction * step).toFixed(places)));
}

/**
 * Number input with an optional visible unit, which screen readers also hear. Emits undefined when emptied.
 * A field that sets `step` also gets - and + buttons, except in a table cell or sub-record row (the renderer
 * passes `labelledBy` only there) and when the field is read-only.
 */
export function NumberInput({ inputId, field, value, onChange, invalid, describedBy, labelledBy, strings }: InputProps<NumberField, number> & { strings?: NumberStrings }): ReactNode {
  const unitId = `${inputId}-unit`;
  const described = [describedBy, field.unit !== undefined ? unitId : undefined].filter(Boolean).join(" ") || undefined;
  const steppers = field.step !== undefined && field.readOnly !== true && labelledBy === undefined;
  const [announce, setAnnounce] = useState("");
  const latest = useRef({ value, field, onChange });
  latest.current = { value, field, onChange };
  const timers = useRef<{ delay?: ReturnType<typeof setTimeout> | undefined; every?: ReturnType<typeof setInterval> | undefined; swallowClick: boolean }>({ swallowClick: false });

  const stop = useCallback((): void => {
    clearTimeout(timers.current.delay);
    clearInterval(timers.current.every);
    timers.current.delay = undefined;
    timers.current.every = undefined;
  }, []);
  useEffect(() => stop, [stop]);

  const move = useCallback(
    (direction: 1 | -1): boolean => {
      const { value: v, field: f, onChange: change } = latest.current;
      const next = stepValue(v, direction, f);
      const atBound = v !== undefined && next === v;
      if (!atBound) {
        latest.current = { ...latest.current, value: next };
        change(next);
        setAnnounce(f.unit !== undefined ? `${next} ${f.unit}` : String(next));
      }
      return !atBound;
    },
    [],
  );

  const press = (direction: 1 | -1) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>): void => {
      if (e.button !== 0) return;
      stop();
      timers.current.swallowClick = true;
      // Safari does not focus a button on click; focus stays on the button either way.
      e.currentTarget.focus();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* not every environment can capture */
      }
      if (!move(direction)) return;
      timers.current.delay = setTimeout(() => {
        timers.current.every = setInterval(() => {
          if (!move(direction)) stop();
        }, HOLD_INTERVAL_MS);
      }, HOLD_DELAY_MS);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onLostPointerCapture: stop,
    onBlur: stop,
    onContextMenu: (e: { preventDefault: () => void }): void => e.preventDefault(),
    onClick: (): void => {
      // A mouse or touch press already moved on pointerdown; this click is the keyboard's.
      if (timers.current.swallowClick) {
        timers.current.swallowClick = false;
        return;
      }
      move(direction);
    },
    onKeyDown: (): void => {
      timers.current.swallowClick = false;
    },
  });

  const decrease = (strings?.decrease ?? ((l: string) => `Decrease ${l}`))(field.label);
  const increase = (strings?.increase ?? ((l: string) => `Increase ${l}`))(field.label);
  // aria-disabled, not disabled: a disabled button drops focus to the page, and a held press ends on a bound.
  const atMin = steppers && value !== undefined && field.min !== undefined && value <= field.min;
  const atMax = steppers && value !== undefined && field.max !== undefined && value >= field.max;
  const wholeSteps = steppers && Number.isInteger(field.step) && (field.min ?? -1) >= 0;

  return (
    <div data-yadad="number" data-part="root" data-steppers={steppers ? "" : undefined}>
      {steppers && (
        <button type="button" data-part="decrement" aria-label={decrease} aria-disabled={atMin || undefined} {...press(-1)}>
          <span aria-hidden="true">{"\u2212"}</span>
        </button>
      )}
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
      {field.unit !== undefined && (
        <span id={unitId} data-part="unit">
          {field.unit}
        </span>
      )}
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

export function NumberDisplay({ field, value }: DisplayProps<NumberField, number>): ReactNode {
  return (
    <span data-yadad="number" data-part="display">
      {value === undefined ? "" : `${value}${field.unit !== undefined ? ` ${field.unit}` : ""}`}
    </span>
  );
}
