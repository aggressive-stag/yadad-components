/**
 * The published layout probe (probe/layout-probe.ts) against one planted fault
 * per kind of finding, in real Chromium at 390px with touch, plus the pages
 * that must come back clean. Every case is a small static page: each fault has
 * to be reported as its own kind, on the planted element, and nothing else.
 * Needs no dev server:
 *
 *   node gallery/check/layout-probe.ts
 *
 * Exits non-zero on failure. Set PLAYWRIGHT_EXECUTABLE_PATH to use another
 * Chromium.
 */
import { chromium } from "playwright-core";
import { auditLayout, type LayoutAuditOptions } from "../../probe/layout-probe.ts";

const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH
  ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH }
  : {};

const style = `<style>
  body { margin: 8px; font: 16px sans-serif; }
  button, input { font: 16px sans-serif; min-height: 44px; min-width: 44px; margin: 0; }
  .pin { position: sticky; top: 0; z-index: 2; background: white; }
  .over { position: absolute; left: 8px; top: 8px; width: 100px; }
</style>`;
const root = (inner: string, attrs = ""): string => `<div data-yadad="panel" data-part="root" ${attrs}>${inner}</div>`;
const lines = "<p>one</p><p>two</p><p>three</p><p>four</p>";

type Case = {
  name: string;
  body: string;
  /** Expected findings as "defect selector-substring"; [] means a clean page. */
  want: string[];
  opts?: LayoutAuditOptions;
};

const cases: Case[] = [
  // --- the clean page and the pages the probe cannot judge ---
  { name: "a clean page", body: root('<p>Nothing wrong here</p><button>Save</button> <input aria-label="name">'), want: [] },
  { name: "V0: a page with no yadad parts", body: "<p>hand-written</p>", want: ["V0 html"] },
  { name: "V0: no yadad parts, auditing everything", body: "<p>hand-written</p>", opts: { all: true }, want: ["V0 html"] },
  { name: "V0: yadad parts that are all hidden", body: root("<p>x</p>", 'style="display:none"'), want: ["V0 html"] },
  { name: "no yadad parts, allowed", body: "<p>hand-written</p>", opts: { allowNoRoots: true }, want: [] },
  { name: "a scope inside a root", body: root('<div id="in"><p>fine</p></div>'), opts: { scope: "#in" }, want: [] },
  { name: "V0: a scope that matches nothing", body: root("<p>x</p>"), opts: { scope: "#gone" }, want: ["V0 #gone"] },
  { name: "a required part that is there", body: root('<div data-part="title">T</div>'), opts: { require: ['[data-yadad="panel"] [data-part="title"]'] }, want: [] },
  { name: "V0: a required part that is gone", body: root("<p>x</p>"), opts: { require: ['[data-part="title"]'] }, want: ['V0 [data-part="title"]'] },
  { name: "V0: a seed whose part is gone", body: root("<p>x</p>"), opts: { seeds: ["tiny-scroll"] }, want: ['V0 [data-yadad="board"] [data-part="cards"]'] },
  { name: "V0: an unknown seed", body: root("<p>x</p>"), opts: { seeds: ["tiny-scrol"] }, want: ["V0 tiny-scrol"] },

  // --- one fault per kind ---
  { name: "V1: a tiny scroll box", body: root(`<div id="f" style="height:100px;overflow:auto">${lines}</div>`), want: ["V1 #f"] },
  {
    name: "V1: a scroll box inside a scroll box",
    body: root(`<div id="o" style="height:300px;overflow:auto"><div id="f" style="height:260px;overflow:auto">${lines.repeat(3)}</div>${lines}</div>`),
    want: ["V1 #f", "V2 #o"],
  },
  { name: "V2: a scroll box", body: root(`<div id="f" style="height:300px;overflow:auto">${lines.repeat(3)}</div>`), want: ["V2 #f"] },
  { name: "V3: words squeezed under 3ch", body: root('<div id="f" style="width:12px">to go on</div>'), want: ["V3 #f"] },
  { name: "V3: a word broken letter by letter", body: root('<div id="f" style="width:14px;overflow-wrap:anywhere">Warnings</div>'), want: ["V3 #f"] },
  { name: "V3: one token over two lines under 3ch", body: root('<div id="f" style="width:24px;overflow-wrap:anywhere">Planned</div>'), want: ["V3 #f"] },
  { name: "one narrow word on one line is not squeezed", body: root('<table><tr><td data-part="cell"><del data-part="diff-removed" style="display:inline-block">ill.</del></td></tr></table>'), want: [] },
  { name: "a narrow word inside a scaled box is not squeezed", body: root('<div style="transform:scale(.5)"><div>Warnings</div></div>'), want: [] },
  { name: "V4: a page wider than the screen", body: root('<div style="width:600px;height:10px"></div>'), want: ["V4 html"] },
  { name: "V5: text clipped sideways", body: root('<div id="f" style="width:60px;overflow:hidden;white-space:nowrap">a long label here</div>'), want: ["V5 #f"] },
  { name: "V5: text clipped below", body: root('<div id="f" style="height:20px;overflow:hidden">one<br>two<br>three</div>'), want: ["V5 #f"] },
  { name: "clipped text with a title is readable", body: root('<div title="a long label here" style="width:60px;overflow:hidden;white-space:nowrap">a long label here</div>'), want: [] },
  { name: "V6: overlapping controls", body: root('<button id="a" class="over">One</button><button id="f" class="over">Two</button>', 'style="height:100px"'), want: ["V6 #f"] },
  {
    name: "V6: a transparent pinned band",
    body: root('<div id="f" style="position:fixed;left:0;top:0;width:200px;height:44px">bar</div><button>under it</button>'),
    want: ["V6 #f"],
  },
  { name: "content under an opaque pinned header is fine", body: root('<div class="pin" style="height:44px"><button>Back</button></div><button style="position:relative;top:-44px">Row</button>'), want: [] },
  {
    name: "V6: two pinned bars on each other",
    body: root('<div class="pin"><button id="a">One</button></div><div class="pin" style="margin-top:-44px"><button id="f">Two</button></div>'),
    want: ["V6 #a"],
  },
  { name: "V7: a small touch target", body: root('<button id="f" style="min-height:0;height:20px">x</button>'), want: ["V7 #f"] },
  { name: "V7: a small input font", body: root('<input id="f" aria-label="n" style="font-size:12px">'), want: ["V7 #f"] },
  { name: "V12: a box of no width", body: root('<div id="f" style="width:0">gone</div>'), want: ["V12 #f"] },
];

let failed = 0;
const browser = await chromium.launch(launch);
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
for (const c of cases) {
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">${style}<body>${c.body}</body>`);
  const before = await page.content();
  const got = await page.evaluate(auditLayout, { page: "case", ...c.opts });
  const seen = got.map((f) => `${f.defect} ${f.selector}`);
  const problems: string[] = [];
  if (got.length !== c.want.length || !c.want.every((w) => seen.some((s) => s === w || s.includes(w)))) {
    problems.push(`want [${c.want.join(" | ")}], got [${seen.join(" | ")}]`);
  }
  if (got.some((f) => f.page !== "case" || f.width !== 390)) problems.push("a finding lacks page or width");
  if ((await page.content()) !== before) problems.push("the probe left the page changed");
  if (problems.length) failed++;
  console.log(`${problems.length ? "FAIL" : "ok  "} ${c.name}${problems.length ? `\n     ${problems.join("\n     ")}` : ""}`);
}
await browser.close();
console.log(`${cases.length - failed}/${cases.length} cases passed`);
process.exit(failed === 0 ? 0 : 1);
