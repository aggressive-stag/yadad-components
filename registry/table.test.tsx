// @vitest-environment jsdom
import type { RecordActionItem, TableColumnHeader, TableRowGroup } from "@yadad/core";
import { cleanup, fireEvent, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Table } from "../sets/base/table/v1/Table.js";

afterEach(cleanup);

const columns: TableColumnHeader[] = [
  { id: "d", label: "Date", headerId: "h-d", sortable: true, sort: "asc" as const },
  { id: "n", label: "Name", headerId: "h-n", sortable: true },
];
const rows = [{ id: "r1", cells: ["2026-01-01", "Ann"] }];

const action = (over: Partial<RecordActionItem> = {}): RecordActionItem => ({
  id: "a1",
  label: "Open",
  tone: "neutral",
  pending: false,
  onPress: () => {},
  ...over,
});

describe("table markup", () => {
  it("names the sort direction on the button and labels every cell for the stacked layout", () => {
    const { container } = render(<Table caption="c" columns={columns} rows={rows} onSort={() => {}} empty="none" />);
    const [date, name] = [...container.querySelectorAll('[data-part="sort"]')];
    expect(date?.textContent).toContain("Date, sorted ascending");
    expect(name?.textContent).not.toContain("sorted");
    expect(container.querySelector('th[aria-sort="ascending"]')).not.toBeNull();
    const cells = [...container.querySelectorAll('[data-part="cell"]')].map((c) => c.getAttribute("data-label"));
    expect(cells).toEqual(["Date", "Name"]);
  });

  it("tags each body row with its stable id", () => {
    const { container } = render(<Table caption="c" columns={columns} rows={rows} onSort={() => {}} empty="none" />);
    expect(container.querySelector('tr[data-yadad-row="r1"]')).not.toBeNull();
  });

  it("marks the root with the rendered column count so a phone can draw a two-column table as one line a row (card 58)", () => {
    const { container } = render(<Table caption="c" columns={columns} rows={rows} onSort={() => {}} empty="none" />);
    expect(container.querySelector('[data-yadad="table"]')?.getAttribute("data-column-count")).toBe("2");
    cleanup();

    // The actions column counts: a two-column table whose rows carry actions
    // renders three columns and is not a short two-column table.
    const { container: withActions } = render(
      <Table caption="c" columns={columns} rows={[{ id: "r1", cells: ["2026-01-01", "Ann"], actions: [action()] }]} onSort={() => {}} empty="none" />,
    );
    expect(withActions.querySelector('[data-yadad="table"]')?.getAttribute("data-column-count")).toBe("3");
  });
});

describe("record actions (RFC 0007)", () => {
  const withActions = [{ id: "r1", cells: ["2026-01-01", "Ann"], actions: [action(), action({ id: "a2", label: "Delete", tone: "danger" })] }];

  it("adds a last Actions column only when some row has actions, and names each button by its label", () => {
    const plain = render(<Table caption="c" columns={columns} rows={rows} onSort={() => {}} empty="none" />);
    expect(plain.container.querySelector('th[data-col="actions"]')).toBeNull();
    cleanup();

    const { container } = render(<Table caption="c" columns={columns} rows={withActions} onSort={() => {}} empty="none" />);
    const headers = [...container.querySelectorAll("th")];
    expect(headers[headers.length - 1]?.textContent).toBe("Actions");
    const buttons = [...container.querySelectorAll('[data-part="action"]')];
    expect(buttons.map((b) => b.textContent)).toEqual(["Open", "Delete"]);
    // exactly the buttons given, none invented
    expect(container.querySelectorAll("button").length).toBe(2 /* sorts */ + 2);
  });

  it("uses actionsLabel for the header and the stacked cell label", () => {
    const { container } = render(<Table caption="c" columns={columns} rows={withActions} onSort={() => {}} empty="none" actionsLabel="Do" />);
    expect(container.querySelector('th[data-col="actions"]')?.textContent).toBe("Do");
    expect(container.querySelector('td[data-col="actions"]')?.getAttribute("data-label")).toBe("Do");
  });

  it("marks the danger tone and presses call onPress", () => {
    const onPress = vi.fn();
    const { container } = render(
      <Table caption="c" columns={columns} rows={[{ id: "r1", cells: ["a", "b"], actions: [action({ id: "d", label: "Delete", tone: "danger", onPress })] }]} onSort={() => {}} empty="none" />,
    );
    const btn = container.querySelector('[data-part="action"]') as HTMLButtonElement;
    expect(btn.getAttribute("data-tone")).toBe("danger");
    fireEvent.click(btn);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("disables every button of a pending row and says Working... to screen readers", () => {
    const { container } = render(
      <Table caption="c" columns={columns} rows={[{ id: "r1", cells: ["a", "b"], actions: [action(), action({ id: "a2", label: "Delete", tone: "danger", pending: true })] }]} onSort={() => {}} empty="none" />,
    );
    const buttons = [...container.querySelectorAll<HTMLButtonElement>('[data-part="action"]')];
    expect(buttons.every((b) => b.disabled)).toBe(true);
    const status = container.querySelector('[data-part="action-status"]');
    expect(status?.getAttribute("role")).toBe("status");
    expect(status?.textContent).toBe("Working...");
  });

  it("hides actions behind a trigger on phone width, opening on Enter and closing on Escape to the trigger", () => {
    // jsdom's matchMedia stub reports no match; make this a phone viewport.
    const original = window.matchMedia;
    window.matchMedia = ((query: string) =>
      ({
        matches: query.includes("500px"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        onchange: null,
        dispatchEvent: () => false,
      })) as unknown as typeof window.matchMedia;
    try {
      const { container } = render(<Table caption="c" columns={columns} rows={withActions} onSort={() => {}} empty="none" />);
      const trigger = container.querySelector('[data-part="actions-trigger"]') as HTMLButtonElement;
      expect(trigger).not.toBeNull();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      // the collapsed cell shows only the trigger
      expect(container.querySelector('[data-part="actions-list"]')).toBeNull();

      trigger.focus();
      fireEvent.click(trigger); // Enter/Space on a focused <button> fires click
      expect(container.querySelector('[data-part="actions-panel"]')).not.toBeNull();
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      const panel = container.querySelector('[data-part="actions-panel"]') as HTMLElement;
      expect(document.activeElement).toBe(panel);
      // every action reachable in the panel, in order, plus Cancel
      const items = [...panel.querySelectorAll("button")].map((b) => b.textContent);
      expect(items).toEqual(["Open", "Delete", "Cancel"]);

      fireEvent.keyDown(panel, { key: "Escape" });
      expect(container.querySelector('[data-part="actions-panel"]')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    } finally {
      window.matchMedia = original;
    }
  });
});

describe("data-column-id (card 42)", () => {
  const cols: TableColumnHeader[] = [
    { id: "title", label: "Title", headerId: "h-t", sortable: false },
    { id: "actions", label: "Actions field", headerId: "h-a", sortable: false },
  ];
  const data = [
    { id: "r1", cells: ["a", "b"], actions: [action()] },
    { id: "r2", cells: ["c", "d"], actions: [action()] },
    { id: "r3", cells: ["e", "f"] },
  ];

  it("header and body cells of one column carry the same id, one body cell per row", () => {
    const { container } = render(<Table caption="c" columns={cols} rows={data} onSort={() => {}} empty="none" />);
    expect(container.querySelectorAll('th[data-column-id="title"]').length).toBe(1);
    expect(container.querySelectorAll('td[data-column-id="title"]').length).toBe(data.length);
    // data-label (phone card layout) is untouched
    expect(container.querySelector('td[data-column-id="title"]')?.getAttribute("data-label")).toBe("Title");
  });

  it("a field called actions and the record-actions column stay apart", () => {
    const { container } = render(<Table caption="c" columns={cols} rows={data} onSort={() => {}} empty="none" />);
    expect(container.querySelectorAll('td[data-column-id="actions"]').length).toBe(data.length);
    expect(container.querySelectorAll('td[data-col="actions"]').length).toBe(data.length);
    const recordActions = [...container.querySelectorAll('[data-col="actions"]')];
    expect(recordActions.every((e) => e.getAttribute("data-column-id") === "_actions")).toBe(true);
    // the field column is not matched by [data-col="actions"]
    expect(container.querySelector('td[data-column-id="actions"][data-col="actions"]')).toBeNull();
  });

  it("a cell with no column entry omits the attribute", () => {
    const { container } = render(<Table caption="c" columns={cols} rows={[{ id: "r1", cells: ["a", "b", "extra"] }]} onSort={() => {}} empty="none" />);
    const cells = [...container.querySelectorAll('td[data-part="cell"]')];
    expect(cells.length).toBe(3);
    expect(cells[2]?.hasAttribute("data-column-id")).toBe(false);
    expect(container.innerHTML).not.toContain("undefined");
  });

  it("skeleton rows carry it too", () => {
    const { container } = render(<Table caption="c" columns={cols} rows={[]} onSort={() => {}} empty="none" loading skeletonRows={2} />);
    expect(container.querySelectorAll('td[data-column-id="title"]').length).toBe(2);
  });
});

describe("groups (RFC 0013 item 5)", () => {
  const grouped = [
    { id: "r1", cells: ["2026-01-01", "Ann"] },
    { id: "r2", cells: ["2026-01-01", "Bob"] },
    { id: "r3", cells: ["2026-01-02", "Ann"] },
  ];
  const twoGroups: TableRowGroup<string>[] = [
    { id: "g1", heading: "2026-01-01", firstRow: 0, continued: false },
    { id: "g2", heading: "2026-01-02", firstRow: 2, continued: false },
  ];

  it("draws one tbody per group, each headed by a th scope=rowgroup as its first row", () => {
    const { container } = render(<Table caption="c" columns={columns} rows={grouped} onSort={() => {}} empty="none" groups={twoGroups} />);
    const bodies = [...container.querySelectorAll("tbody")];
    expect(bodies.length).toBe(2);
    // the header is the first row of its own tbody, and spans the whole table
    const headers = bodies.map((b) => b.querySelector('tr:first-child th[scope="rowgroup"]'));
    expect(headers[0]?.textContent).toContain("2026-01-01");
    expect(headers[1]?.textContent).toContain("2026-01-02");
    expect(headers[0]?.getAttribute("colspan")).toBe("2");
    // every row lands under its own group
    expect([...bodies[0]!.querySelectorAll("tr[data-yadad-row]")].map((r) => r.getAttribute("data-yadad-row"))).toEqual(["r1", "r2"]);
    expect([...bodies[1]!.querySelectorAll("tr[data-yadad-row]")].map((r) => r.getAttribute("data-yadad-row"))).toEqual(["r3"]);
  });

  it("marks a carried-over group (continued), and only that group", () => {
    const carried: TableRowGroup<string>[] = [
      { id: "g0", heading: "2026-01-01", firstRow: 0, continued: true },
      { id: "g1", heading: "2026-01-02", firstRow: 2, continued: false },
    ];
    const { container } = render(<Table caption="c" columns={columns} rows={grouped} onSort={() => {}} empty="none" groups={carried} />);
    const headers = [...container.querySelectorAll('th[scope="rowgroup"]')];
    expect(headers[0]?.textContent).toContain("(continued)");
    expect(headers[1]?.textContent).not.toContain("(continued)");
  });

  it("a page with one group: one tbody, one header, every row under it", () => {
    const one: TableRowGroup<string>[] = [{ id: "g0", heading: "All sets", firstRow: 0, continued: false }];
    const { container } = render(<Table caption="c" columns={columns} rows={grouped} onSort={() => {}} empty="none" groups={one} />);
    const bodies = [...container.querySelectorAll("tbody")];
    expect(bodies.length).toBe(1);
    expect(bodies[0]?.querySelector('tr:first-child th[scope="rowgroup"]')?.textContent).toContain("All sets");
    expect(bodies[0]?.querySelectorAll("tr[data-yadad-row]").length).toBe(3);
  });

  it("every row its own group: one tbody and header per row", () => {
    const each: TableRowGroup<string>[] = grouped.map((r, i) => ({ id: `g${i}`, heading: r.cells[1] as string, firstRow: i, continued: false }));
    const { container } = render(<Table caption="c" columns={columns} rows={grouped} onSort={() => {}} empty="none" groups={each} />);
    const bodies = [...container.querySelectorAll("tbody")];
    expect(bodies.length).toBe(3);
    expect(bodies.map((b) => b.querySelector('tr:first-child th[scope="rowgroup"]')?.textContent)).toEqual(["Ann", "Bob", "Ann"]);
    expect(bodies.every((b) => b.querySelectorAll("tr[data-yadad-row]").length === 1)).toBe(true);
  });

  it("draws the heading as given, not as a string", () => {
    const node: TableRowGroup<ReactNode>[] = [{ id: "g0", heading: <em>Bench press</em>, firstRow: 0, continued: false }];
    const { container } = render(<Table caption="c" columns={columns} rows={[{ id: "r1", cells: ["a", "b"] }]} onSort={() => {}} empty="none" groups={node} />);
    expect(container.querySelector('th[scope="rowgroup"] em')?.textContent).toBe("Bench press");
  });

  it("the header spans the actions column too when a row has actions", () => {
    const { container } = render(
      <Table caption="c" columns={columns} rows={[{ id: "r1", cells: ["a", "b"], actions: [action()] }]} onSort={() => {}} empty="none" groups={[{ id: "g0", heading: "g", firstRow: 0, continued: false }]} />,
    );
    expect(container.querySelector('th[scope="rowgroup"]')?.getAttribute("colspan")).toBe("3");
  });

  it("without groups the table stays flat: one tbody, no row-group header", () => {
    const { container } = render(<Table caption="c" columns={columns} rows={grouped} onSort={() => {}} empty="none" />);
    expect(container.querySelectorAll("tbody").length).toBe(1);
    expect(container.querySelector('th[scope="rowgroup"]')).toBeNull();
  });
});
