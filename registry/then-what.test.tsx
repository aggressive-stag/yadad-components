// @vitest-environment jsdom
import type { CalendarDayProps, CalendarProps, RecordActionItem, SeriesGroupProps } from "@yadad/core";
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Calendar } from "../sets/base/calendar/v1/Calendar.js";
import { Dialog } from "../sets/base/dialog/v1/Dialog.js";
import { ErrorSummary } from "../sets/base/error-summary/v1/ErrorSummary.js";
import { TablePager } from "../sets/base/pager/v1/Pager.js";
import { ReferenceInput } from "../sets/base/reference/v1/Reference.js";
import { Series } from "../sets/base/series/v1/Series.js";
import { Table } from "../sets/base/table/v1/Table.js";
import { TagsInput } from "../sets/base/tags/v1/Tags.js";

// What happens next: press something, then ask where focus is, what a control is called, what is drawn.

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const pad = (n: number): string => String(n).padStart(2, "0");
const month = (m: number): CalendarDayProps<ReactNode>[] =>
  Array.from({ length: 28 }, (_, i) => ({
    date: `2026-${pad(m)}-${pad(i + 1)}`, dayOfMonth: i + 1, label: `Day ${i + 1} of month ${m}`, inMonth: true, isToday: false,
    entries: i < 2 ? [{ id: `${m}-${i}`, label: `Entry ${i + 1}`, content: `Entry ${i + 1}`, movable: true, pending: false }] : [],
  })) as unknown as CalendarDayProps<ReactNode>[];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((short) => ({ short, long: `${short}day` }));

function Months({ onMove }: { onMove?: (id: string, date: string) => void }): ReactNode {
  const [m, setM] = useState(5);
  const props = {
    label: "Plan", title: `Month ${m}`, mode: "month", modes: [], weekdays, days: month(m), legend: [], loading: false,
    onModeChange: () => undefined, onPrevious: () => setM((x) => x - 1), onNext: () => setM((x) => x + 1), onToday: () => setM(5),
    onMove: onMove ?? (() => undefined),
  } as unknown as CalendarProps<ReactNode>;
  return <Calendar {...props} />;
}

describe("the calendar", () => {
  const next = () => screen.getByRole("button", { name: "Next month" });
  const cell = (name: string) => screen.getByRole("gridcell", { name });

  it("keeps focus on Next, so it can be pressed again", () => {
    render(<Months />);
    next().focus();
    fireEvent.click(next());
    expect(document.activeElement).toBe(next());
    fireEvent.click(next());
    expect(screen.getByText("Month 7")).toBeTruthy();
    expect(document.activeElement).toBe(next());
  });

  it("moves focus into the new month when it was in the old one", () => {
    render(<Months />);
    cell("Day 1 of month 5").focus();
    fireEvent.keyDown(cell("Day 1 of month 5"), { key: "PageDown" });
    expect(document.activeElement).toBe(cell("Day 1 of month 6"));
  });

  it("names each move button after its entry, and does not move to an empty date", () => {
    const onMove = vi.fn();
    render(<Months onMove={onMove} />);
    fireEvent.click(screen.getByRole("button", { name: "Move to day… Entry 1" }));
    fireEvent.change(screen.getByLabelText("New day for Entry 1"), { target: { value: "" } });
    expect((screen.getByRole("button", { name: "Move" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("takes a dragged entry, not dragged text, and stays lit while crossing the day's content", () => {
    const onMove = vi.fn();
    render(<Months onMove={onMove} />);
    const day = cell("Day 9 of month 5");
    const drag = (types: Record<string, string>) => ({ dataTransfer: { types: Object.keys(types), getData: (t: string) => types[t] ?? "" } });
    fireEvent.drop(day, drag({ "text/plain": "some words" }));
    expect(onMove).not.toHaveBeenCalled();
    const entry = drag({ "application/x-yadad-calendar-entry": "5-0", "text/plain": "5-0" });
    fireEvent.dragEnter(day, entry);
    const inside = day.querySelector('[data-part="day-number"]')!;
    const leave = createEvent.dragLeave(day, entry);
    Object.defineProperty(leave, "relatedTarget", { value: inside });
    fireEvent(day, leave);
    expect(day.getAttribute("data-drag-over")).toBe("true");
    fireEvent.drop(day, entry);
    expect(onMove).toHaveBeenCalledWith("5-0", "2026-05-09");
  });
});

describe("charts", () => {
  const draw = (display: "bar" | "line", values: number[]) => {
    const groups: SeriesGroupProps[] = values.map((value, i) => ({ key: String(i), label: `G${i}`, value, text: String(value) }));
    return render(<Series label="Volume" display={display} groups={groups} skipped={0} loading={false} measureLabel="Sum" aggregation="sum" />).container;
  };
  const num = (el: Element, attr: string): number => Number(el.getAttribute(attr));

  it("leaves room for long axis numbers", () => {
    const labels = [...draw("bar", [1_400_000]).querySelectorAll('[data-part="tick-label"]')];
    const longest = Math.max(...labels.map((l) => l.textContent!.length));
    expect(longest).toBe(7);
    expect(num(labels[0]!, "x")).toBeGreaterThanOrEqual(longest * 8);
  });

  it("hangs a negative bar under the zero line", () => {
    const c = draw("bar", [10, -10, 0]);
    const zero = num(c.querySelector('[data-part="baseline"]')!, "y1");
    const [up, down, none] = [...c.querySelectorAll('[data-part="bar"]')];
    expect(num(up!, "y") + num(up!, "height")).toBeCloseTo(zero);
    expect(num(down!, "y")).toBeCloseTo(zero);
    expect(num(down!, "height")).toBeCloseTo(num(up!, "height"));
    expect(num(none!, "height")).toBe(1);
  });

  it("keeps a negative point inside the picture", () => {
    for (const dot of draw("line", [10, -10, 0]).querySelectorAll('[data-part="dot"]')) {
      expect(num(dot, "cy")).toBeGreaterThanOrEqual(0);
      expect(num(dot, "cy")).toBeLessThanOrEqual(230);
    }
  });
});

describe("inputs", () => {
  const field = { id: "f", type: "tags", label: "Tags" } as never;
  function Tags({ start }: { start: string[] }): ReactNode {
    const [value, setValue] = useState<readonly string[] | undefined>(start);
    return <TagsInput inputId="t" field={field} value={value as never} onChange={(v) => setValue(v as readonly string[] | undefined)} invalid={false} />;
  }

  it("removing a tag moves focus to the next one, and to the field after the last", () => {
    render(<Tags start={["a", "b", "c"]} />);
    const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    press("Remove b");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove c" }));
    press("Remove c");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove a" }));
    press("Remove a");
    expect(document.activeElement).toBe(screen.getByRole("textbox"));
  });

  it("the Enter that confirms a composed word does not add a tag", () => {
    render(<Tags start={[]} />);
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "\u6771" } });
    fireEvent.keyDown(box, { key: "Enter", isComposing: true });
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
    fireEvent.keyDown(box, { key: "Enter" });
    expect(screen.getByRole("button", { name: "Remove \u6771" })).toBeTruthy();
  });

  it("entering a long picker selects its text, so typing replaces the choice", () => {
    const options = Array.from({ length: 9 }, (_, i) => ({ id: String(i), label: `Person ${i}` }));
    render(<ReferenceInput inputId="r" field={{ id: "who", type: "reference", label: "Who", entity: "person" } as never} value="3" onChange={() => undefined} invalid={false} options={{ status: "ready", options, more: false }} />);
    const box = screen.getByRole("combobox") as HTMLInputElement;
    box.focus();
    expect(box.value.slice(box.selectionStart!, box.selectionEnd!)).toBe("Person 3");
  });
});

describe("a dialog", () => {
  it("starts in its field, and gives back only the inert it set", () => {
    const outside = document.createElement("div");
    outside.setAttribute("inert", "");
    document.body.append(outside);
    const { unmount } = render(<Dialog label="Snooze" onClose={() => undefined}><button type="button">Help</button><input aria-label="Until" /></Dialog>);
    expect(document.activeElement).toBe(screen.getByLabelText("Until"));
    unmount();
    expect(outside.hasAttribute("inert")).toBe(true);
    outside.remove();
  });
});

describe("names and words", () => {
  it("each row's phone menu is named after its row", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }));
    const actions = ["Done", "Skip"].map((label) => ({ id: label, label, tone: "neutral", pending: false, onPress: () => undefined })) as RecordActionItem[];
    render(<Table caption="Tasks" columns={[{ id: "t", headerId: "h", label: "Title", sortable: false }]} rows={["Milk", "Bread"].map((t) => ({ id: t, cells: [t], actions }))} onSort={() => undefined} empty="" />);
    expect(screen.getByRole("button", { name: "Actions… Milk" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Actions… Bread" })).toBeTruthy();
  });

  it("two problems of the same kind are both listed, without a key warning", () => {
    const warned = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ErrorSummary errors={[1, 2].map((n) => ({ path: "", code: "invalid-value" as const, message: `Problem ${n}`, hint: "" }))} />);
    expect(screen.getAllByText(/^Problem/)).toHaveLength(2);
    expect(warned).not.toHaveBeenCalled();
    warned.mockRestore();
  });

  it("the table pager speaks the host's language", () => {
    render(<TablePager label="Seiten" hasPrevious hasNext page={2} pageCount={3} onPrevious={() => undefined} onNext={() => undefined} strings={{ previousLabel: "Zurück", nextLabel: "Weiter", pageLabel: (p, n) => `Seite ${p} von ${n}` }} />);
    expect(screen.getByRole("button", { name: "Weiter" })).toBeTruthy();
    expect(screen.getByText("Seite 2 von 3")).toBeTruthy();
  });
});
