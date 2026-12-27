// The pure half of the probe (splitFindings) and the names it depends on. The
// rules themselves need layout, which jsdom has not: gallery/check/layout-probe.ts
// plants each fault in Chromium.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { auditLayout, PROBE_PARTS, splitFindings, type AcceptEntry, type LayoutFinding } from "./layout-probe.js";

const finding = (over: Partial<LayoutFinding>): LayoutFinding => ({
  defect: "V2",
  component: "table",
  part: "root",
  selector: 'main > div[data-yadad="table"][data-part="root"]',
  text: "Name Due",
  expected: "",
  actual: "",
  detail: "",
  width: 390,
  ...over,
});

/** `match` is accepted by `entry`; `other` is not. */
const kinds: Array<[string, AcceptEntry, LayoutFinding, LayoutFinding]> = [
  [
    "a selector substring",
    { defect: "V2", selector: 'data-yadad="table"', why: "a wide table scrolls in its wrapper" },
    finding({}),
    finding({ selector: 'div[data-yadad="panel"]' }),
  ],
  [
    "several substrings that must all appear",
    { defect: "V2", selector: ["#sheet-", "> li"], why: "the open sheet scrolls; its id varies" },
    finding({ selector: "#sheet-a1f3 > li" }),
    finding({ selector: "#sheet-a1f3 > ul" }),
  ],
  [
    "an anchored pattern",
    { defect: "V2", selectorPattern: "^#item-list$", why: "the one scroller of the main pane" },
    finding({ selector: "#item-list" }),
    finding({ selector: "#item-list > li" }),
  ],
  [
    "one of two selectors",
    { defect: "V2", selectorPattern: "#(months|day-panel)", why: "two deliberate scrollers in one sheet" },
    finding({ selector: "#day-panel" }),
    finding({ selector: "#week" }),
  ],
  [
    "phone widths only",
    { defect: "V5", selector: 'th[data-part="header"]', maxWidth: 600, why: "headers hidden as a 1px strip" },
    finding({ defect: "V5", selector: 'tr > th[data-part="header"]', width: 390 }),
    finding({ defect: "V5", selector: 'tr > th[data-part="header"]', width: 1280 }),
  ],
  [
    "wide screens only",
    { defect: "V2", selector: "table", minWidth: 601, why: "a wide-screen grid" },
    finding({ width: 601 }),
    finding({ width: 600 }),
  ],
  [
    "one page of the app",
    { defect: "V12", pagePattern: "^calendar", selector: "#calendar", why: "a fixed sheet leaves its wrapper empty" },
    finding({ defect: "V12", selector: "#calendar", page: "calendar-day" }),
    finding({ defect: "V12", selector: "#calendar", page: "home" }),
  ],
  [
    "every finding of a kind on one page",
    { defect: "V2", pagePattern: "^add-", why: "the add sheet's list scrolls inside the sheet" },
    finding({ page: "add-item" }),
    finding({ page: "settings" }),
  ],
  [
    "a component and part",
    { defect: "V7", component: "boolean", part: "input", why: "the documented 24px box" },
    finding({ defect: "V7", component: "boolean", part: "input" }),
    finding({ defect: "V7", component: "button", part: "input" }),
  ],
  [
    "the text",
    { defect: "V3", text: "kg", why: "a unit label" },
    finding({ defect: "V3", text: "kg" }),
    finding({ defect: "V3", text: "lb" }),
  ],
  [
    "a kind of the app's own",
    { defect: "V9", selector: "#muted", why: "decorative text" },
    finding({ defect: "V9", selector: "#muted" }),
    finding({ defect: "V8", selector: "#muted" }),
  ],
];

describe("splitFindings", () => {
  it.each(kinds)("accepts by %s", (_name, entry, match, other) => {
    const result = splitFindings([match, other], [entry]);
    expect(result.accepted).toEqual([match]);
    expect(result.failures).toEqual([other]);
    expect(result.unused).toEqual([]);
  });

  it("is a plain failure list with nothing accepted", () => {
    const f = finding({});
    expect(splitFindings([f], [])).toEqual({ failures: [f], accepted: [], unused: [] });
  });

  it("reports an entry that matches nothing, in unused and as a failure", () => {
    const entry: AcceptEntry = { defect: "V6", selector: "#gone", why: "was fixed" };
    const result = splitFindings([], [entry]);
    expect(result.unused).toEqual([entry]);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toMatchObject({ defect: "V0", selector: "accept[0]", text: "was fixed" });
  });

  it("counts every entry that matches a finding as used", () => {
    const result = splitFindings(
      [finding({})],
      [
        { defect: "V2", selector: "table", why: "a" },
        { defect: "V2", component: "table", why: "b" },
      ],
    );
    expect(result.failures).toEqual([]);
    expect(result.accepted).toHaveLength(1);
  });

  it.each([
    ["no reason", { defect: "V2", selector: "x" }],
    ["a blank reason", { defect: "V2", selector: "x", why: "  " }],
    ["no defect", { selector: "x", why: "y" }],
    ["nothing that narrows it", { defect: "V2", why: "y" }],
    ["only a width", { defect: "V2", maxWidth: 600, why: "y" }],
    ["an empty selector", { defect: "V2", selector: "", why: "y" }],
    ["an empty selector list", { defect: "V2", selector: [], why: "y" }],
    ["a misspelt field", { defect: "V2", selecter: "x", text: "a", why: "y" }],
    ["a probe mismatch", { defect: "V0", selector: "x", why: "y" }],
    ["a broken pattern", { defect: "V2", selectorPattern: "(", why: "y" }],
  ])("throws on an entry with %s", (_name, entry) => {
    expect(() => splitFindings([], [entry as unknown as AcceptEntry])).toThrow(/accept\[0\]/);
  });
});

const sets = resolve(__dirname, "../sets/base");
const sourceOf = (component: string): string =>
  readdirSync(resolve(sets, component, "v1"))
    .filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
    .map((f) => readFileSync(resolve(sets, component, "v1", f), "utf8"))
    .join("\n");

describe("the parts the probe names", () => {
  it.each([...PROBE_PARTS])("$component / $part exists in the component set", ({ component, part }) => {
    const source = sourceOf(component);
    expect(source).toContain(`data-yadad="${component}"`);
    expect(source).toContain(`data-part="${part}"`);
  });

  it("lists every component the probe's selectors name", () => {
    const named = new Set([...auditLayout.toString().matchAll(/data-yadad=\\?"([a-z-]+)\\?"/g)].map((m) => m[1]));
    expect([...new Set(PROBE_PARTS.map((p) => p.component))].sort()).toEqual([...named].sort());
  });
});
