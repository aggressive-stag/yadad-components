// @vitest-environment jsdom
// RFC 0013 item 2 through our registry and the real renderers: a labelled row action shows its fixed text
// and is named for its record; an entry or card with nothing to pass has no control, and keeps its others.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { BoardView, CalendarView, DataAdapter, DataRecord, EntityDocument, FormView, TableView } from "@yadad/core";
import { BoardRenderer, CalendarRenderer, TableRenderer, type DocumentSet } from "@yadad/renderer";
import { createStateAdapter } from "@yadad/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { baseRegistry } from "./base.js";

afterEach(cleanup);

const NOW = new Date("2026-10-15T12:00:00.000Z");
const base = { specVersion: 10, revision: 1, dataSource: "default" } as const;
const exercise: EntityDocument = { kind: "entity", specVersion: 10, id: "exercise", revision: 1, fields: [{ id: "name", type: "text", label: "Name" }] };
const set: EntityDocument = {
  kind: "entity",
  specVersion: 10,
  id: "set",
  revision: 1,
  fields: [
    { id: "exercise", type: "reference", label: "Exercise", entity: "exercise", display: "name" },
    { id: "date", type: "date", label: "Date" },
    { id: "state", type: "select", label: "State", options: { source: "static", values: ["Todo", "Done"] } },
    { id: "done", type: "boolean", label: "Done" },
    { id: "note", type: "text", label: "Note" },
  ],
};
const exerciseParam = { id: "exercise", label: "Exercise", type: "reference", entity: "exercise" } as const;
const track: FormView = { ...base, kind: "form", id: "track", entity: "set", params: [exerciseParam], sections: [{ id: "main", items: [{ field: "note" }] }] };
const rowAction = { open: "track", label: "Log sets", bind: [{ field: "exercise", param: "exercise" }] };
const table: TableView = { ...base, kind: "table", id: "table", entity: "set", columns: [{ field: "note" }], sort: [{ field: "note", dir: "asc" }], rowAction };
const calendar: CalendarView = { ...base, kind: "calendar", id: "calendar", entity: "set", dateField: "date", titleField: "note", editable: true, doneField: "done", rowAction };
const board: BoardView = { ...base, kind: "board", id: "board", entity: "set", groupBy: [{ field: "state" }], titleField: "note", editable: true, doneField: "done", rowAction };
const documents: DocumentSet = { entities: new Map([[exercise.id, exercise], [set.id, set]]), views: new Map(([track, table, calendar, board] as const).map((v) => [v.id, v] as const)) };

/** One record the action can open ("first") and one it cannot, having no exercise ("orphan"). */
function seed() {
  const record = (entityId: string, id: string, values: Record<string, unknown>) => ({ id, entityId, entityRevision: 1, version: "1", values }) as DataRecord;
  const db = createStateAdapter([
    record("exercise", "squat", { name: "Squat" }),
    record("set", "first", { exercise: "squat", date: "2026-10-15", state: "Todo", note: "first" }),
    record("set", "orphan", { date: "2026-10-15", state: "Todo", note: "orphan" }),
  ]);
  const sources = new Map<string, DataAdapter>([["default", db]]);
  const read = async (id: string) => (await db.findOne("set", id))!.values;
  return { sources, read };
}

const common = { registry: baseRegistry, documents, now: NOW, entity: set };
const press = async (element: Element) => act(async () => void fireEvent.click(element));

describe("table rows", () => {
  it("shows the fixed text, names the record, and gives a row with nothing to pass no button", async () => {
    const s = seed();
    const onOpen = vi.fn();
    render(<TableRenderer {...common} view={table} dataSources={s.sources} onOpen={onOpen} />);
    const button = await screen.findByRole("button", { name: "Log sets — first" });
    expect(button.textContent).toBe("Log sets");
    expect(screen.queryByRole("button", { name: /Log sets — orphan/ })).toBeNull();
    await press(button);
    expect(onOpen).toHaveBeenCalledWith({ view: "track", params: { exercise: "squat" } });
  });
});

describe.each([
  ["calendar", "entry", CalendarRenderer, calendar],
  ["board", "card", BoardRenderer, board],
] as const)("%s", (_kind, part, Renderer, view) => {
  const draw = async () => {
    const s = seed();
    const onOpen = vi.fn();
    const Draw = Renderer as typeof CalendarRenderer;
    const { container } = render(<Draw {...common} view={view as CalendarView} dataSources={s.sources} onOpen={onOpen} />);
    await waitFor(() => expect(container.querySelectorAll(`[data-part="${part}"]`)).toHaveLength(2));
    const item = (title: string) => [...container.querySelectorAll<HTMLElement>(`[data-part="${part}"]`)].find((e) => e.textContent?.includes(title))!;
    return { ...s, container, onOpen, item };
  };

  it("names the open control with the action's label and the record", async () => {
    const s = await draw();
    const open = s.item("first").querySelector(`[data-part="${part}-open"]`)!;
    expect(open.getAttribute("aria-label")).toBe("Log sets — first");
    await press(open);
    expect(s.onOpen).toHaveBeenCalledWith({ view: "track", params: { exercise: "squat" } });
  });

  it("draws no open control, and no tab stop, for a record with nothing to open", async () => {
    const s = await draw();
    const orphan = s.item("orphan");
    expect(orphan.querySelector(`[data-part="${part}-open"]`)).toBeNull();
    const still = orphan.querySelector(`[data-part="${part}-static"]`)!;
    expect(still.textContent).toContain("orphan");
    expect(still.hasAttribute("tabindex")).toBe(false);
    expect(orphan.hasAttribute("tabindex")).toBe(false);
    await press(still);
    expect(s.onOpen).not.toHaveBeenCalled();
  });

  it("keeps the checkbox and the move control of that record working", async () => {
    const s = await draw();
    await press(s.item("orphan").querySelector('[data-part="done-input"]')!);
    await waitFor(async () => expect((await s.read("orphan"))["done"]).toBe(true));
    await waitFor(() => expect(s.item("orphan").querySelector<HTMLButtonElement>('[data-part="move-trigger"]')?.disabled).toBeFalsy());
    await press(s.item("orphan").querySelector('[data-part="move-trigger"]')!);
    if (part === "card") {
      fireEvent.change(s.item("orphan").querySelector('[data-part="move-select"]')!, { target: { value: "v:Done" } });
    } else {
      fireEvent.change(s.item("orphan").querySelector('[data-part="move-input"]')!, { target: { value: "2026-10-16" } });
    }
    await press(s.item("orphan").querySelector('[data-part="move-confirm"]')!);
    await waitFor(async () => {
      const stored = await s.read("orphan");
      expect(part === "card" ? stored["state"] : stored["date"]).toBe(part === "card" ? "Done" : "2026-10-16");
    });
    expect(s.onOpen).not.toHaveBeenCalled();
  });
});
