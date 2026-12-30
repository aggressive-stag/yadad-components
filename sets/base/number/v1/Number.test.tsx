import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { NumberField } from "@yadad/core";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NumberDisplay, NumberInput, stepValue } from "./Number.js";

afterEach(cleanup);

const weight: NumberField = { id: "weight", type: "number", label: "Weight", min: 0, step: 2.5, unit: "kg" };

/** A controlled host: the value lives in state, as the renderer keeps it. */
function Host({ field = weight, initial, labelledBy, seen }: { field?: NumberField; initial?: number; labelledBy?: string; seen?: (v: number | undefined) => void }) {
  const [v, setV] = useState<number | undefined>(initial);
  return (
    <NumberInput
      inputId="n"
      field={field}
      value={v}
      invalid={false}
      {...(labelledBy === undefined ? {} : { labelledBy })}
      onChange={(next) => {
        seen?.(next);
        setV(next);
      }}
    />
  );
}

const q = (part: string): HTMLButtonElement => document.querySelector<HTMLButtonElement>(`[data-part="${part}"]`)!;
const input = (): HTMLInputElement => document.querySelector<HTMLInputElement>('[data-part="input"]')!;
const press = (part: string): void => {
  fireEvent.pointerDown(q(part), { button: 0, pointerId: 1 });
  fireEvent.pointerUp(q(part), { pointerId: 1 });
  fireEvent.click(q(part));
};

describe("stepValue", () => {
  it("adds without floating-point dust", () => {
    expect(stepValue(0.1, 1, { step: 0.2 })).toBe(0.3);
    expect(stepValue(0.2, 1, { step: 0.1 })).toBe(0.3);
    expect(stepValue(7.5, -1, { step: 2.5 })).toBe(5);
    expect(stepValue(0.3, -1, { step: 0.1 })).toBe(0.2);
  });
  it("clamps to min and max", () => {
    expect(stepValue(1, -1, { min: 0, step: 2.5 })).toBe(0);
    expect(stepValue(99, 1, { max: 100, step: 2.5 })).toBe(100);
  });
  it("starts an empty value from min, or 0", () => {
    expect(stepValue(undefined, 1, { min: 5, step: 1 })).toBe(5);
    expect(stepValue(undefined, 1, { step: 1 })).toBe(0);
  });
});

describe("number steppers", () => {
  it("goes 0 -> 2.5 -> 5 with +, never below 0 with -, and shows 7.5 not 7.499999", () => {
    render(<Host initial={0} />);
    press("increment");
    expect(input().value).toBe("2.5");
    press("increment");
    expect(input().value).toBe("5");
    press("increment");
    expect(input().value).toBe("7.5");
    press("decrement");
    press("decrement");
    press("decrement");
    press("decrement");
    expect(input().value).toBe("0");
  });

  it("an empty field plus + starts from min", () => {
    render(<Host field={{ ...weight, min: 20 }} />);
    press("increment");
    expect(input().value).toBe("20");
  });

  it("names each button with the field's label", () => {
    render(<Host initial={1} />);
    expect(q("increment").getAttribute("aria-label")).toBe("Increase Weight");
    expect(q("decrement").getAttribute("aria-label")).toBe("Decrease Weight");
  });

  it("announces the new value, with its unit, in a polite status", () => {
    render(<Host initial={0} />);
    press("increment");
    const status = document.querySelector('[data-part="status"]')!;
    expect(status.getAttribute("role")).toBe("status");
    expect(status.textContent).toBe("2.5 kg");
  });

  it("then what? focus stays on the pressed button, also at a bound (aria-disabled, not disabled)", () => {
    render(<Host initial={2.5} />);
    q("decrement").focus();
    fireEvent.pointerDown(q("decrement"), { button: 0, pointerId: 1 });
    fireEvent.pointerUp(q("decrement"), { pointerId: 1 });
    expect(input().value).toBe("0");
    expect(document.activeElement).toBe(q("decrement"));
    expect(q("decrement").getAttribute("aria-disabled")).toBe("true");
    expect(q("decrement").disabled).toBe(false);
    press("decrement");
    expect(input().value).toBe("0");
    expect(document.activeElement).toBe(q("decrement"));
  });

  it("keyboard: Enter and Space (a click with no pointerdown) step once", () => {
    render(<Host initial={0} />);
    q("increment").focus();
    fireEvent.keyDown(q("increment"), { key: "Enter" });
    fireEvent.click(q("increment"));
    expect(input().value).toBe("2.5");
    fireEvent.keyDown(q("increment"), { key: " " });
    fireEvent.click(q("increment"));
    expect(input().value).toBe("5");
  });

  it("a mouse press steps once, not twice (pointerdown then click)", () => {
    render(<Host initial={0} />);
    press("increment");
    expect(input().value).toBe("2.5");
  });

  it("typing still works", () => {
    const seen = vi.fn();
    render(<Host initial={0} seen={seen} />);
    fireEvent.change(input(), { target: { value: "12" } });
    expect(seen).toHaveBeenLastCalledWith(12);
    fireEvent.change(input(), { target: { value: "" } });
    expect(seen).toHaveBeenLastCalledWith(undefined);
  });

  it("shows no steppers without a step, when read-only, or in a table cell (labelledBy)", () => {
    const { rerender } = render(<Host field={{ id: "weight", type: "number", label: "Weight" }} initial={1} />);
    expect(q("increment")).toBeNull();
    rerender(<Host field={{ ...weight, readOnly: true }} initial={1} />);
    expect(q("increment")).toBeNull();
    cleanup();
    render(<Host initial={1} labelledBy="col" />);
    expect(q("increment")).toBeNull();
    expect(input().getAttribute("aria-labelledby")).toBe("col");
    expect(input().getAttribute("inputmode")).toBe("decimal");
  });

  it("a whole-number step with min >= 0 asks for the numeric keypad", () => {
    render(<Host field={{ ...weight, step: 1 }} initial={1} />);
    expect(input().getAttribute("inputmode")).toBe("numeric");
  });
});

describe("hold to repeat", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("repeats while held and stops on release", () => {
    render(<Host field={{ ...weight, step: 1 }} initial={0} />);
    fireEvent.pointerDown(q("increment"), { button: 0, pointerId: 1 });
    expect(input().value).toBe("1");
    act(() => void vi.advanceTimersByTime(400 + 300));
    expect(input().value).toBe("4");
    fireEvent.pointerUp(q("increment"), { pointerId: 1 });
    act(() => void vi.advanceTimersByTime(1000));
    expect(input().value).toBe("4");
  });

  it.each([
    ["blur", (el: HTMLElement) => fireEvent.blur(el)],
    ["pointer cancel", (el: HTMLElement) => fireEvent.pointerCancel(el, { pointerId: 1 })],
  ])("stops on %s", (_name, stop) => {
    render(<Host field={{ ...weight, step: 1 }} initial={0} />);
    fireEvent.pointerDown(q("increment"), { button: 0, pointerId: 1 });
    act(() => void vi.advanceTimersByTime(600));
    stop(q("increment"));
    const frozen = input().value;
    act(() => void vi.advanceTimersByTime(1000));
    expect(input().value).toBe(frozen);
  });

  it("stops on unmount (no onChange after)", () => {
    const seen = vi.fn();
    const { unmount } = render(<Host field={{ ...weight, step: 1 }} initial={0} seen={seen} />);
    fireEvent.pointerDown(q("increment"), { button: 0, pointerId: 1 });
    act(() => void vi.advanceTimersByTime(600));
    unmount();
    const calls = seen.mock.calls.length;
    act(() => void vi.advanceTimersByTime(1000));
    expect(seen.mock.calls.length).toBe(calls);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops by itself at the bound, focus still on the button", () => {
    render(<Host field={{ ...weight, step: 1, max: 3 }} initial={0} />);
    fireEvent.pointerDown(q("increment"), { button: 0, pointerId: 1 });
    act(() => void vi.advanceTimersByTime(2000));
    expect(input().value).toBe("3");
    expect(vi.getTimerCount()).toBe(0);
    expect(document.activeElement).toBe(q("increment"));
  });
});

describe("touch and pen: a scroll must change nothing", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const touch = { button: 0, pointerId: 7, pointerType: "touch" } as const;

  it("pointerdown then pointercancel (a scroll began) leaves the value alone", () => {
    render(<Host field={{ ...weight, step: 1 }} initial={5} />);
    fireEvent.pointerDown(q("increment"), touch);
    act(() => void vi.advanceTimersByTime(100));
    fireEvent.pointerCancel(q("increment"), { pointerId: 7, pointerType: "touch" });
    act(() => void vi.advanceTimersByTime(2000));
    expect(input().value).toBe("5");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("a tap steps exactly once", () => {
    render(<Host field={{ ...weight, step: 1 }} initial={5} />);
    fireEvent.pointerDown(q("increment"), touch);
    fireEvent.pointerUp(q("increment"), { pointerId: 7, pointerType: "touch" });
    fireEvent.click(q("increment"));
    act(() => void vi.advanceTimersByTime(2000));
    expect(input().value).toBe("6");
  });

  it("a hold repeats after the delay, and its release adds no extra step", () => {
    render(<Host field={{ ...weight, step: 1 }} initial={0} />);
    fireEvent.pointerDown(q("increment"), touch);
    act(() => void vi.advanceTimersByTime(399));
    expect(input().value).toBe("0");
    act(() => void vi.advanceTimersByTime(1 + 300));
    expect(input().value).toBe("4");
    fireEvent.pointerUp(q("increment"), { pointerId: 7, pointerType: "touch" });
    fireEvent.click(q("increment"));
    act(() => void vi.advanceTimersByTime(1000));
    expect(input().value).toBe("4");
  });
});

describe("a press that ends without a click", () => {
  const mouse = { button: 0, pointerId: 1, pointerType: "mouse" } as const;

  it("cancelled, then a bare click (screen reader, voice control) steps once", () => {
    render(<Host field={{ ...weight, step: 1 }} initial={0} />);
    fireEvent.pointerDown(q("increment"), mouse);
    expect(input().value).toBe("1");
    fireEvent.pointerCancel(q("increment"), { pointerId: 1, pointerType: "mouse" });
    fireEvent.click(q("increment"));
    expect(input().value).toBe("2");
  });

  it("released off the button (no click), a later bare click steps once", () => {
    vi.useFakeTimers();
    try {
      render(<Host field={{ ...weight, step: 1 }} initial={0} />);
      fireEvent.pointerDown(q("increment"), mouse);
      fireEvent.pointerUp(q("increment"), { pointerId: 1, pointerType: "mouse" });
      act(() => void vi.advanceTimersByTime(200));
      fireEvent.click(q("increment"));
      expect(input().value).toBe("2");
    } finally {
      vi.useRealTimers();
    }
  });
});

// RFC 0013 item 7 (card 53): a number with a `format` is written by hand. The
// renderer passes `text` and `onText`; the Input is then a plain text box.
const duration: NumberField = { id: "duration_s", type: "number", label: "Time", min: 0, step: 1, format: { duration: "seconds" } };
const decimal1: NumberField = { id: "weight", type: "number", label: "Weight", min: 0, step: 0.5, format: { decimals: 1 } };

/** A controlled host in text mode: the box holds `text`, the value the steppers move. */
function TextHost({ field, text, value, increment, onText, onChange }: {
  field?: NumberField;
  text?: string | undefined;
  value?: number | undefined;
  increment?: number | undefined;
  onText?: ((t: string) => void) | undefined;
  onChange?: ((v: number | undefined) => void) | undefined;
}) {
  return (
    <NumberInput
      inputId="n"
      field={field ?? duration}
      value={value}
      invalid={false}
      {...(text === undefined ? {} : { text })}
      {...(increment === undefined ? {} : { increment })}
      onText={(t) => { onText?.(t); }}
      onChange={(v) => { onChange?.(v); }}
    />
  );
}

describe("text mode (RFC 0013 item 7)", () => {
  it("given onText, the box is a plain text box showing text, not a number input", () => {
    render(<TextHost text="22:15" value={1335} />);
    expect(input().type).toBe("text");
    expect(input().value).toBe("22:15");
  });

  it("every change of the box goes through onText, emptying too; onChange comes only from the buttons", () => {
    const seenText: string[] = [];
    const seenValue: (number | undefined)[] = [];
    const { rerender } = render(
      <TextHost
        text=""
        value={undefined}
        onText={(t) => {
          seenText.push(t);
          rerender(<TextHost text={t} value={undefined} onText={(n) => { seenText.push(n); }} onChange={(v) => seenValue.push(v)} />);
        }}
        onChange={(v) => seenValue.push(v)}
      />,
    );
    fireEvent.change(input(), { target: { value: "2" } });
    fireEvent.change(input(), { target: { value: "22:" } });
    fireEvent.change(input(), { target: { value: "22:15" } });
    fireEvent.change(input(), { target: { value: "" } });
    expect(seenText).toEqual(["2", "22:", "22:15", ""]);
    expect(seenValue).toEqual([]); // no number came from the box
  });

  it("a duration can be typed: the box holds the colon a number input cannot", () => {
    render(<TextHost text="1:02:05" value={3725} />);
    expect(input().value).toBe("1:02:05");
  });

  it("the keypad can type what the field needs: a duration keeps the default keypad, a decimals field with min >= 0 asks for the decimal one, one that can go below 0 keeps the default", () => {
    const { rerender } = render(<TextHost field={duration} text="0" value={0} />);
    expect(input().getAttribute("inputmode")).not.toBe("decimal"); // the decimal keypad has no colon
    rerender(<TextHost field={decimal1} text="1.5" value={1.5} />);
    expect(input().getAttribute("inputmode")).toBe("decimal");
    rerender(<TextHost field={{ ...decimal1, min: -5 }} text="-1.5" value={-1.5} />);
    expect(input().getAttribute("inputmode")).not.toBe("decimal"); // the decimal keypad has no minus
  });

  it("Display shows text when given, else the value", () => {
    render(<NumberDisplay field={duration} value={1335} text="22:15" />);
    expect(document.querySelector('[data-part="display"]')!.textContent).toContain("22:15");
    cleanup();
    render(<NumberDisplay field={duration} value={1335} />);
    expect(document.querySelector('[data-part="display"]')!.textContent).toContain("1335");
  });
});

describe("increment (RFC 0013 item 17)", () => {
  /** A host that keeps its value, with an increment on the form item. */
  function IncHost({ field, initial, increment }: { field: NumberField; initial?: number; increment?: number }) {
    const [v, setV] = useState<number | undefined>(initial);
    return (
      <NumberInput
        inputId="n"
        field={field}
        value={v}
        invalid={false}
        {...(increment === undefined ? {} : { increment })}
        onChange={(next) => setV(next)}
      />
    );
  }

  it("the buttons move by the increment when it is given, not by the step", () => {
    render(<IncHost field={{ ...weight, step: 0.5 }} initial={100} increment={5} />);
    press("increment");
    expect(input().value).toBe("105");
    press("decrement");
    press("decrement");
    expect(input().value).toBe("95");
  });

  it("a field with an increment and no step gets the buttons too", () => {
    render(<IncHost field={{ id: "weight", type: "number", label: "Weight", min: 0 }} initial={10} increment={2} />);
    expect(q("increment")).not.toBeNull();
    press("increment");
    expect(input().value).toBe("12");
  });

  it("the first press on an empty box gives 0 held inside min and max, adding nothing", () => {
    expect(stepValue(undefined, 1, { ...weight, step: 0.5, min: 20 }, 5)).toBe(20);
    render(<IncHost field={{ ...weight, step: 0.5, min: 20 }} increment={5} />);
    press("increment");
    expect(input().value).toBe("20");
  });

  it("an off-step value snaps back toward itself: from 102.3 with 5 and a step of 0.5, up gives 107 and down 97.5", () => {
    expect(stepValue(102.3, 1, { ...weight, step: 0.5 }, 5)).toBe(107);
    expect(stepValue(102.3, -1, { ...weight, step: 0.5 }, 5)).toBe(97.5);
  });

  it("the result is held inside min and the last value on the step that is not above max", () => {
    expect(stepValue(98, 1, { ...weight, step: 0.5, max: 100 }, 5)).toBe(100);
    expect(stepValue(2, -1, { ...weight, step: 0.5, min: 0 }, 5)).toBe(0);
  });

  it("without an increment the buttons move by the step, as before (V4)", () => {
    expect(stepValue(100, 1, { ...weight, step: 0.5 })).toBe(100.5);
  });

  it("refused text stays on screen with its error, and + or − does not throw it away", () => {
    const seenValue: (number | undefined)[] = [];
    render(<TextHost field={duration} text="90" value={undefined} onChange={(v) => seenValue.push(v)} />);
    press("increment");
    press("decrement");
    expect(input().value).toBe("90"); // the refused text is still there
    expect(seenValue).toEqual([]); // and no number was invented from it
  });
});
