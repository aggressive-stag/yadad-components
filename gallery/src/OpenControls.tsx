/**
 * RFC 0013 item 2 (card 56): the three kinds that open a view, as the renderer
 * drives them — buttons with a fixed `text`, long button text, and entries and
 * cards with nothing to open (`openable: false`) beside openable ones.
 * `gallery/check/open-controls.ts` reads these states.
 */
import type { BoardCard, BoardColumn, CalendarEntry, RecordActionItem } from "@yadad/core";
import { useState } from "react";
import type { ReactNode } from "react";
import { Board } from "../../sets/base/board/v1/index.js";
import { Button } from "../../sets/base/button/v1/index.js";
import { Calendar } from "../../sets/base/calendar/v1/index.js";
import { Table } from "../../sets/base/table/v1/index.js";
import { CALENDAR_TODAY, calendarWeekdays, weekGridDates } from "./fixtures.js";

/** The longest fixed text a row action may have is 40 characters; a generated name has no limit. */
const LONG_NAME = "Heavy triple day with paused squats and a very long warm-up";
const LONG_WORD = "Supercalifragilisticexpialidocious";

const ROWS = [
  { id: "squat", name: "Squat", opens: true },
  { id: "heavy", name: LONG_NAME, opens: true },
  { id: "word", name: LONG_WORD, opens: true },
  { id: "rest", name: "Rest note", opens: false },
];

function TableOpen(): ReactNode {
  const [opened, setOpened] = useState("");
  const button = (label: string, text?: string): ReactNode => (
    <Button label={label} {...(text === undefined ? {} : { text })} type="button" variant="secondary" disabled={false} onPress={() => setOpened(label)} />
  );
  const rows = ROWS.map((row) => ({
    id: row.id,
    cells: [
      row.name,
      <>
        <span>{button("Edit")}</span>
        {row.opens ? <span>{button(`Log sets — ${row.name}`, "Log sets")}</span> : null}
        {/* An unlabelled action, or an older engine: the whole generated name is the text. */}
        {row.opens ? <span>{button(`History — ${row.name}`)}</span> : null}
        {row.id === "word" ? <span>{button(`Open every previous session — ${row.name}`, "Open every previous session")}</span> : null}
      </>,
    ],
    ...(row.id === "heavy"
      ? { actions: [{ id: "a", label: `Repeat this whole session next week — ${row.name}`, tone: "neutral" as const, pending: false, onPress: () => setOpened(`action ${row.name}`) }] }
      : {}),
  }));
  return (
    <>
      <Table
        caption="Exercises"
        columns={[
          { id: "name", headerId: "g-open-name", label: "Name", sortable: false },
          { id: "open", headerId: "g-open-open", label: "Open", sortable: false },
        ]}
        rows={rows}
        onSort={() => undefined}
        empty="No records yet."
      />
      <p className="note" data-opened="">{opened}</p>
    </>
  );
}

const ITEMS = [
  { id: "squat", title: "Squat", detail: "5 x 5", opens: true },
  { id: "heavy", title: LONG_NAME, detail: LONG_WORD, opens: true },
  { id: "rest", title: "Rest note", detail: "Nothing to open", opens: false },
];

/** What the harness keeps for one entry or card, as a renderer would. */
function useItems(places: readonly string[]) {
  const [opened, setOpened] = useState("");
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const [placed, setPlaced] = useState<Readonly<Record<string, string>>>({});
  const actions = (title: string): readonly RecordActionItem[] => [
    { id: "a", label: `Repeat this whole session next week — ${title}`, tone: "neutral", pending: false, onPress: () => setOpened(`action ${title}`) },
  ];
  const items = ITEMS.map((item) => ({
    ...item,
    place: placed[item.id] ?? places[0]!,
    record: {
      id: item.id,
      label: `${item.title}, ${item.detail}`,
      content: (
        <>
          <span>{item.title}</span>
          <span className="calendar-entry-detail">{item.detail}</span>
        </>
      ),
      movable: true,
      pending: false,
      ...(item.opens ? { openLabel: `Log sets — ${item.title}` } : { openable: false as const }),
      done: { checked: done.has(item.id), disabled: false, toggle: () => setDone((prev) => new Set(prev.has(item.id) ? [...prev].filter((x) => x !== item.id) : [...prev, item.id])) },
      ...(item.id === "heavy" ? { actions: actions(item.title) } : {}),
    },
  }));
  return { items, opened, setOpened, move: (id: string, place: string) => setPlaced((prev) => ({ ...prev, [id]: place })) };
}

function CalendarOpen(): ReactNode {
  const dates = weekGridDates(CALENDAR_TODAY);
  const { items, opened, setOpened, move } = useItems([CALENDAR_TODAY]);
  const days = dates.map((date, weekday) => ({
    date,
    dayOfMonth: Number(date.slice(8)),
    weekday,
    label: `${calendarWeekdays[weekday]!.long} ${Number(date.slice(8))} October 2026`,
    inMonth: true,
    isToday: date === CALENDAR_TODAY,
    entries: items.filter((i) => i.place === date).map((i): CalendarEntry<ReactNode> => i.record),
  }));
  return (
    <>
      <Calendar
        label="Sessions"
        title="11 – 17 October 2026"
        mode="week"
        modes={[{ mode: "week", label: "Week" }]}
        weekdays={calendarWeekdays}
        days={days}
        legend={[]}
        loading={false}
        onModeChange={() => undefined}
        onPrevious={() => undefined}
        onNext={() => undefined}
        onToday={() => undefined}
        onOpenEntry={setOpened}
        onMove={move}
      />
      <p className="note" data-opened="">{opened}</p>
    </>
  );
}

function BoardOpen(): ReactNode {
  const { items, opened, setOpened, move } = useItems(["v:todo"]);
  const column = (id: string, label: string): BoardColumn<ReactNode> => {
    const cards: BoardCard<ReactNode>[] = items.filter((i) => i.place === id).map((i) => i.record);
    return { id, label, count: cards.length, droppable: true, cards };
  };
  return (
    <>
      <Board
        label="Sessions by state"
        groupChoices={[{ field: "state", label: "State" }]}
        groupField="state"
        columns={[column("v:todo", "To do"), column("v:done", "Done")]}
        loading={false}
        onGroupBy={() => undefined}
        onOpenCard={setOpened}
        onMove={move}
      />
      <p className="note" data-opened="">{opened}</p>
    </>
  );
}

export function OpenControlsStates(): ReactNode {
  return (
    <section id="group-open">
      <h2>open controls</h2>
      <div className="state" id="open-table">
        <h3>row buttons: fixed text, the whole name where there is none, no button for the last row</h3>
        <TableOpen />
      </div>
      <div className="state" id="open-calendar">
        <h3>entries: openLabel as the name; the rest note has nothing to open</h3>
        <CalendarOpen />
      </div>
      <div className="state" id="open-board">
        <h3>cards: openLabel as the name; the rest note has nothing to open</h3>
        <BoardOpen />
      </div>
    </section>
  );
}
