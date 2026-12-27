/**
 * Run by `check:engine` inside a scratch project that holds the packed set and
 * the OLDEST engine the peer range allows: import every entry of the package,
 * then draw a form, a table, a calendar and a board through that engine's own
 * renderers. It must need nothing but what such a host has, so it is plain
 * JavaScript and writes documents the floor engine can read — raise the floor
 * past a specVersion and these may use it.
 */
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { pretendToBeVisual: true, url: "http://localhost/" });
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (!(key in globalThis)) Object.defineProperty(globalThis, key, { configurable: true, get: () => dom.window[key] });
}
for (const key of ["window", "document", "navigator", "Event", "CustomEvent"]) {
  Object.defineProperty(globalThis, key, { configurable: true, value: key === "window" ? dom.window : dom.window[key] });
}

const manifest = JSON.parse(readFileSync(new URL("./node_modules/@yadad/components/package.json", import.meta.url), "utf8"));
const entries = Object.keys(manifest.exports).filter((e) => !e.endsWith(".css") && !e.endsWith(".js"));
for (const entry of entries) await import(`@yadad/components${entry.slice(1)}`);
console.log(`imported ${entries.length} entries`);

const { createElement } = await import("react");
const { createRoot } = await import("react-dom/client");
const { validateDocuments } = await import("@yadad/core");
const { createMemoryAdapter } = await import("@yadad/runtime");
const { BoardRenderer, CalendarRenderer, FormRenderer, TableRenderer } = await import("@yadad/renderer");
const { baseRegistry } = await import("@yadad/components");

const fail = (message) => {
  console.error(`smoke: ${message}`);
  process.exit(1);
};

const specVersion = 8;
const entity = {
  specVersion,
  kind: "entity",
  id: "task",
  revision: 1,
  fields: [
    { id: "title", type: "text", label: "Title", required: true },
    { id: "count", type: "number", label: "Count", step: 1 },
    { id: "state", type: "select", label: "State", options: { source: "static", values: [{ value: "todo", label: "To do", color: "#2a78d6" }, "done"] } },
    { id: "pinned", type: "boolean", label: "Pinned" },
    { id: "day", type: "date", label: "Day" },
  ],
};
const view = (type, rest) => ({ specVersion, kind: type, id: `task_${type}`, entity: "task", revision: 1, dataSource: "default", ...rest });
const columns = entity.fields.map((f) => ({ field: f.id }));
const views = [
  view("form", { sections: [{ id: "main", items: columns }] }),
  view("table", { title: "Tasks", columns }),
  view("calendar", { title: "Calendar", dateField: "day", titleField: "title", colorField: "state" }),
  view("board", { title: "Board", groupBy: [{ field: "state" }], titleField: "title" }),
];
const valid = validateDocuments([entity, ...views]);
if (!valid.ok) fail(`the floor engine rejects the documents: ${JSON.stringify(valid.errors)}`);

const adapter = createMemoryAdapter();
const today = new Date().toISOString().slice(0, 10);
await adapter.create("task", { title: "Water the plants", count: 2, state: "todo", pinned: true, day: today }, { entityRevision: entity.revision });

const Renderers = { form: FormRenderer, table: TableRenderer, calendar: CalendarRenderer, board: BoardRenderer };
for (const view of views) {
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  root.render(createElement(Renderers[view.kind], { entity, view, registry: baseRegistry, dataSources: new Map([["default", adapter]]) }));
  const wanted = view.kind === "form" ? () => host.querySelectorAll('[data-yadad="field-frame"]').length === entity.fields.length : () => host.textContent.includes("Water the plants");
  const until = Date.now() + 10_000;
  while (!wanted()) {
    if (Date.now() > until) fail(`the ${view.kind} did not draw: ${host.textContent.slice(0, 300)}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  if (host.querySelector('[data-yadad="error-summary"]')) fail(`the ${view.kind} drew an error: ${host.textContent.slice(0, 300)}`);
  root.unmount();
  host.remove();
  console.log(`drew the ${view.kind}`);
}
process.exit(0);
