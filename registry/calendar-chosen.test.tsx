// @vitest-environment jsdom
// Card 58 (yadad-components), RFC 0013 item 19: the chosen day, pressable days
// and the phone month grid the engine (yadad card 110t) defines. Written first
// and proven to fail on the pre-change code (V1): the component did not read
// `chosenDay`, `phoneLayout` or `onDayChosen`, drew no phone grid, and painted
// a reference-coloured entry from its hashed slot instead of the reference's
// own colour.
import type { CalendarDayProps, CalendarEntry } from "@yadad/core";
import { cleanup, fireEvent, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CALENDAR_TODAY, calendarWeekdays, monthGridDates, monthTitle } from "../gallery/src/fixtures.js";
import { Calendar } from "../sets/base/calendar/v1/Calendar.js";

afterEach(cleanup);

/** 42 days (six weeks) of the month containing CALENDAR_TODAY, `n` entries on each date in `entryCounts`. */
function buildDays(entryCounts: Record<string, number> = {}, chosen?: string): CalendarDayProps<ReactNode>[] {
  return monthGridDates(CALENDAR_TODAY).map((date) => {
    const n = entryCounts[date] ?? 0;
    const entries: CalendarEntry<ReactNode>[] = Array.from({ length: n }, (_, i) => ({
      id: `${date}-${i}`,
      label: `Entry ${i} on ${date}`,
      content: <span>Entry {i}</span>,
      movable: false,
      pending: false,
    }));
    return {
      date,
      dayOfMonth: Number(date.slice(8, 10)),
      weekday: new Date(`${date}T00:00:00Z`).getUTCDay(),
      label: `Day ${date}`,
      inMonth: date.slice(0, 7) === "2026-10",
      isToday: date === CALENDAR_TODAY,
      ...(chosen === date ? { isChosen: true } : {}),
      entries,
    };
  });
}

function renderCalendar(
  props: {
    chosenDay?: string;
    phoneLayout?: "list" | "grid";
    onDayChosen?: (date: string) => void;
    onOpenEntry?: (id: string) => void;
    days?: CalendarDayProps<ReactNode>[];
    legend?: { slot: number; label: string; color?: string }[];
  } = {},
) {
  return render(
    <Calendar
      label="Training"
      title={monthTitle(CALENDAR_TODAY)}
      mode="month"
      modes={[{ mode: "month", label: "Month" }]}
      weekdays={calendarWeekdays}
      days={props.days ?? buildDays()}
      legend={props.legend ?? []}
      loading={false}
      onModeChange={() => {}}
      onPrevious={() => {}}
      onNext={() => {}}
      onToday={() => {}}
      {...(props.chosenDay !== undefined ? { chosenDay: props.chosenDay } : {})}
      {...(props.phoneLayout !== undefined ? { phoneLayout: props.phoneLayout } : {})}
      {...(props.onDayChosen ? { onDayChosen: props.onDayChosen } : {})}
      {...(props.onOpenEntry ? { onOpenEntry: props.onOpenEntry } : {})}
    />,
  );
}

const day = (view: ReturnType<typeof render>, date: string): HTMLElement | null =>
  view.container.querySelector(`[data-part="day"][data-date="${date}"]`);

describe("the chosen day (RFC 0013 item 19)", () => {
  it("marks the chosen day with data-chosen, aria-selected and a visible Chosen marker", () => {
    const view = renderCalendar({ chosenDay: "2026-10-20" });
    const chosen = day(view, "2026-10-20");
    expect(chosen?.getAttribute("data-chosen")).toBe("true");
    expect(chosen?.getAttribute("aria-selected")).toBe("true");
    expect(chosen?.querySelector('[data-part="chosen-badge"]')?.textContent).toBe("Chosen");
    // today keeps its own mark, distinct from the chosen one
    const today = day(view, CALENDAR_TODAY);
    expect(today?.getAttribute("aria-current")).toBe("date");
    expect(today?.getAttribute("data-chosen")).toBeNull();
  });

  it("marks a day chosen by its own isChosen flag even without chosenDay", () => {
    const view = renderCalendar({ days: buildDays({}, "2026-10-20") });
    expect(day(view, "2026-10-20")?.getAttribute("data-chosen")).toBe("true");
  });

  it("marks no day when the chosen day is outside the visible grid", () => {
    const view = renderCalendar({ chosenDay: "2027-01-08" });
    expect(view.container.querySelector('[data-chosen="true"]')).toBeNull();
  });

  it("names the day with its entries, today and chosen when the feature is on", () => {
    const view = renderCalendar({ chosenDay: CALENDAR_TODAY, days: buildDays({ [CALENDAR_TODAY]: 2 }) });
    expect(day(view, CALENDAR_TODAY)?.getAttribute("aria-label")).toBe(`Day ${CALENDAR_TODAY}, 2 entries, today, chosen`);
  });

  it("names a day with no entries and one entry", () => {
    const view = renderCalendar({ chosenDay: "2026-10-20", days: buildDays({ "2026-10-21": 1 }) });
    expect(day(view, "2026-10-22")?.getAttribute("aria-label")).toBe("Day 2026-10-22, no entries");
    expect(day(view, "2026-10-21")?.getAttribute("aria-label")).toBe("Day 2026-10-21, 1 entry");
  });

  it("names its days exactly as before when the feature is off", () => {
    const view = renderCalendar({});
    expect(day(view, CALENDAR_TODAY)?.getAttribute("aria-label")).toBe(`Day ${CALENDAR_TODAY}`);
    expect(day(view, CALENDAR_TODAY)?.getAttribute("data-chosen")).toBeNull();
    expect(day(view, CALENDAR_TODAY)?.getAttribute("aria-selected")).toBeNull();
  });
});

describe("pressable days (RFC 0013 item 19)", () => {
  it("makes every day a touch target and calls onDayChosen on a press, empty days too", () => {
    const onDayChosen = vi.fn();
    const view = renderCalendar({ onDayChosen, days: buildDays({ "2026-10-20": 1 }) });
    const empty = day(view, "2026-10-22");
    expect(empty?.getAttribute("tabindex")).toBe("0");
    fireEvent.click(empty as HTMLElement);
    expect(onDayChosen).toHaveBeenCalledWith("2026-10-22");
  });

  it("does not treat a press on an entry's control as a press on the day", () => {
    const onDayChosen = vi.fn();
    const onOpenEntry = vi.fn();
    const view = renderCalendar({ onDayChosen, onOpenEntry, days: buildDays({ "2026-10-20": 1 }) });
    const openBtn = view.container.querySelector('[data-part="day"][data-date="2026-10-20"] [data-part="entry-open"]');
    expect(openBtn).not.toBeNull();
    fireEvent.click(openBtn as HTMLElement);
    expect(onOpenEntry).toHaveBeenCalledWith("2026-10-20-0");
    expect(onDayChosen).not.toHaveBeenCalled();
  });

  it("chooses the focused day on Enter and on Space", () => {
    const onDayChosen = vi.fn();
    const view = renderCalendar({ onDayChosen });
    const today = day(view, CALENDAR_TODAY) as HTMLElement;
    fireEvent.keyDown(today, { key: "Enter" });
    fireEvent.keyDown(today, { key: " " });
    expect(onDayChosen).toHaveBeenCalledTimes(2);
    expect(onDayChosen).toHaveBeenCalledWith(CALENDAR_TODAY);
  });

  it("leaves the days unpressable and the roving tabindex intact without onDayChosen", () => {
    const view = renderCalendar({});
    const today = day(view, CALENDAR_TODAY) as HTMLElement;
    expect(today.getAttribute("tabindex")).toBe("0");
    const other = day(view, "2026-10-22") as HTMLElement;
    expect(other.getAttribute("tabindex")).toBe("-1");
  });
});

describe("the phone month grid (RFC 0013 item 19)", () => {
  it("reflects phoneLayout on the root as data-phone-layout", () => {
    const view = renderCalendar({ phoneLayout: "grid" });
    expect(view.container.querySelector('[data-yadad="calendar"]')?.getAttribute("data-phone-layout")).toBe("grid");
  });

  it("draws a phone grid marking the days that have entries and the chosen day", () => {
    const view = renderCalendar({ phoneLayout: "grid", chosenDay: "2026-10-20", days: buildDays({ "2026-10-20": 2 }) });
    const grid = view.container.querySelector('[data-part="phone-grid"]');
    expect(grid).not.toBeNull();
    const chosen = grid?.querySelector('[data-part="phone-grid-day"][data-date="2026-10-20"]');
    expect(chosen?.getAttribute("data-chosen")).toBe("true");
    expect(chosen?.getAttribute("data-has-entries")).toBe("true");
    expect(chosen?.getAttribute("aria-label")).toBe("Day 2026-10-20, 2 entries, chosen");
    const empty = grid?.querySelector('[data-part="phone-grid-day"][data-date="2026-10-22"]');
    expect(empty?.getAttribute("data-has-entries")).toBeNull();
    expect(empty?.getAttribute("data-chosen")).toBeNull();
  });

  it("marks today in the phone grid", () => {
    const view = renderCalendar({ phoneLayout: "grid" });
    const today = view.container.querySelector(`[data-part="phone-grid-day"][data-date="${CALENDAR_TODAY}"]`);
    expect(today?.getAttribute("data-today")).toBe("true");
    expect(today?.getAttribute("aria-current")).toBe("date");
  });

  it("makes the phone grid days pressable and names them", () => {
    const onDayChosen = vi.fn();
    const view = renderCalendar({ phoneLayout: "grid", onDayChosen, days: buildDays({ "2026-10-20": 1 }) });
    // Roving tabindex: one Tab stop (today, the mark); arrows reach the rest.
    const today = view.container.querySelector(`[data-part="phone-grid-day"][data-date="${CALENDAR_TODAY}"]`);
    expect(today?.getAttribute("tabindex")).toBe("0");
    // Every day is a real button, so a press on any of them chooses it.
    const busy = view.container.querySelector('[data-part="phone-grid-day"][data-date="2026-10-20"]');
    expect(busy?.tagName).toBe("BUTTON");
    fireEvent.click(busy as HTMLElement);
    expect(onDayChosen).toHaveBeenCalledWith("2026-10-20");
  });

  it("draws no phone grid and no data-phone-layout without the key", () => {
    const view = renderCalendar({});
    expect(view.container.querySelector('[data-part="phone-grid"]')).toBeNull();
    expect(view.container.querySelector('[data-yadad="calendar"]')?.getAttribute("data-phone-layout")).toBeNull();
  });
});

describe("reference colours agree (card 58 step 2)", () => {
  it("paints an entry swatch from its resolved colour's palette slot, matching the legend", async () => {
    const { COLOR_PALETTE } = await import("@yadad/core");
    const hex = COLOR_PALETTE[1]!.hex; // #d13438 -> slot 1
    const days: CalendarDayProps<ReactNode>[] = [
      {
        date: CALENDAR_TODAY,
        dayOfMonth: 16,
        weekday: 5,
        label: "Friday 16 October 2026",
        inMonth: true,
        isToday: true,
        entries: [
          {
            id: "e1",
            label: "Bench",
            content: <span>Bench</span>,
            movable: false,
            pending: false,
            // a reference colour: the slot is a hash of the record id, the colour
            // is the reference's own (#d13438 = palette slot 1)
            color: { slot: 5, label: "Red", color: hex },
          },
        ],
      },
    ];
    const view = render(
      <Calendar
        label="Training"
        title="October 2026"
        mode="week"
        modes={[{ mode: "week", label: "Week" }]}
        weekdays={calendarWeekdays}
        days={days}
        legend={[{ slot: 5, label: "Red", color: hex }]}
        loading={false}
        onModeChange={() => {}}
        onPrevious={() => {}}
        onNext={() => {}}
        onToday={() => {}}
      />,
    );
    const entrySwatch = view.container.querySelector('[data-part="entry-color"]');
    const legendSwatch = view.container.querySelector('[data-part="legend-swatch"]');
    // the entry paints the reference's own colour (slot 1), not its hashed slot 5
    expect(entrySwatch?.getAttribute("data-slot")).toBe("1");
    // and agrees with the legend, which already paints the reference's own colour
    expect(entrySwatch?.getAttribute("data-slot")).toBe(legendSwatch?.getAttribute("data-slot"));
  });

  it("falls back to the hashed slot when the resolved colour is outside the palette", async () => {
    const days: CalendarDayProps<ReactNode>[] = [
      {
        date: CALENDAR_TODAY,
        dayOfMonth: 16,
        weekday: 5,
        label: "Friday 16 October 2026",
        inMonth: true,
        isToday: true,
        entries: [
          {
            id: "e1",
            label: "Bench",
            content: <span>Bench</span>,
            movable: false,
            pending: false,
            color: { slot: 5, label: "Cerulean", color: "#2a7b9b" },
          },
        ],
      },
    ];
    const view = render(
      <Calendar
        label="Training"
        title="October 2026"
        mode="week"
        modes={[{ mode: "week", label: "Week" }]}
        weekdays={calendarWeekdays}
        days={days}
        legend={[]}
        loading={false}
        onModeChange={() => {}}
        onPrevious={() => {}}
        onNext={() => {}}
        onToday={() => {}}
      />,
    );
    expect(view.container.querySelector('[data-part="entry-color"]')?.getAttribute("data-slot")).toBe("5");
  });
});