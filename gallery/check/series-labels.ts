/**
 * Real-browser check for the series chart's x labels. jsdom has no text
 * layout, so only a browser can say whether two labels overlap. For every
 * chart in the gallery, at 1280 and at 390x844 with touch, light and dark:
 * no two label boxes overlap, none leaves the chart, the first and last group
 * keep their labels (the last alone where two cannot fit), and the table
 * keeps every full label. No y tick is cut off by the chart, no x label
 * touches a y tick, and the plot keeps its height. Then: narrowing the window re-thins, and so does a
 * larger label size (a host's CSS, then 200% text), with no chart resized.
 *
 * Run from the repo root (gallery running on 5199):
 *   GALLERY_URL=http://localhost:5199/ node gallery/check/series-labels.ts
 * With SHOT_DIR set it also saves a picture of each weekly state.
 */
import { chromium, type Page } from "playwright-core";

const url = process.env.GALLERY_URL ?? "http://localhost:5199/";
const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {};
const results: string[] = [];
const check = (name: string, ok: boolean, extra = ""): void => {
  results.push(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
};

interface Chart {
  id: string;
  drawn: string[];
  all: string[];
  problems: string[];
  /** From the lowest gridline to the highest. */
  plotHeight: number;
  /** One label alone, too wide for a second of its size beside it. */
  noRoomForTwo: boolean;
}

/** Measure the painted label boxes of every chart against each other and the chart. */
async function charts(page: Page): Promise<Chart[]> {
  return page.locator('[id^="series-"]:has([data-part="chart-svg"])').evaluateAll((roots) =>
    roots.map((root) => {
      const svg = root.querySelector('[data-part="chart-svg"]')!.getBoundingClientRect();
      const boxes = [...root.querySelectorAll('[data-part="bar-label"], [data-part="x-label"]')]
        .map((e) => ({ text: e.textContent ?? "", box: e.getBoundingClientRect() }))
        .sort((a, b) => a.box.left - b.box.left);
      const problems: string[] = [];
      boxes.forEach(({ text, box }, i) => {
        if (box.left < svg.left - 0.5 || box.right > svg.right + 0.5) problems.push(`"${text}" leaves the chart`);
        if (box.bottom > svg.bottom + 0.5) problems.push(`"${text}" is cut below`);
        const before = boxes[i - 1];
        if (before && box.left < before.box.right) problems.push(`"${before.text}" overlaps "${text}" by ${(before.box.right - box.left).toFixed(0)}px`);
      });
      // The y ticks: whole inside the chart, and clear of the x labels below them.
      for (const e of root.querySelectorAll('[data-part="tick-label"]')) {
        const tick = e.getBoundingClientRect();
        const text = e.textContent ?? "";
        if (tick.top < svg.top - 0.5 || tick.left < svg.left - 0.5) problems.push(`tick "${text}" is clipped (top ${(tick.top - svg.top).toFixed(1)}px, left ${(tick.left - svg.left).toFixed(1)}px)`);
        for (const x of boxes) {
          if (tick.right > x.box.left - 2 && tick.left < x.box.right + 2 && tick.bottom > x.box.top + 1 && tick.top < x.box.bottom - 1) problems.push(`"${x.text}" touches tick "${text}"`);
        }
      }
      const grid = [...root.querySelectorAll('[data-part="gridline"]')].map((e) => e.getBoundingClientRect().top);
      return {
        plotHeight: Math.round(Math.max(...grid) - Math.min(...grid)),
        id: root.id,
        drawn: boxes.map((b) => b.text),
        all: [...root.querySelectorAll('[data-part="group-label"]')].map((c) => c.textContent ?? ""),
        problems,
        noRoomForTwo: boxes.length === 1 && boxes[0]!.box.width * 2 + 8 > svg.width - 2,
      };
    }),
  );
}

/** A frame for the resize observers to run and React to redraw. */
const settle = (page: Page): Promise<void> => page.waitForTimeout(400);

function judge(label: string, list: Chart[]): void {
  check(`${label}: charts found`, list.length >= 10, `${list.length}`);
  // 260px of chart less its 10px top and 30px bottom margins; larger text makes the chart taller instead.
  check(`${label}: plot keeps its height`, list.every((c) => c.plotHeight >= 219), [...new Set(list.map((c) => c.plotHeight))].join(","));
  for (const c of list) {
    // A label wider than the whole chart is cut with an ellipsis.
    const last = c.drawn.at(-1) ?? "";
    const isLast = last === c.all.at(-1) || (c.noRoomForTwo && last.endsWith("…") && (c.all.at(-1) ?? "").startsWith(last.slice(0, -1)));
    const ends = isLast && (c.drawn[0] === c.all[0] || c.noRoomForTwo);
    check(`${label} ${c.id}`, c.problems.length === 0 && ends, `${c.drawn.length}/${c.all.length} drawn${ends ? "" : ", an end label is missing"}${c.problems.length ? ": " + c.problems.slice(0, 3).join("; ") : ""}`);
  }
}

const count = (list: Chart[], id: string): number => list.find((c) => c.id === id)?.drawn.length ?? 0;

const browser = await chromium.launch(launch);
try {
  for (const [size, opts] of [
    ["1280", { viewport: { width: 1280, height: 900 } }],
    ["390", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ] as const) {
    for (const theme of ["light", "dark"] as const) {
      const context = await browser.newContext(opts);
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await page.locator("#series-bar-weekly").waitFor();
      await page.getByRole("button", { name: theme, exact: true }).first().click();
      await page.evaluate(() => document.fonts.ready);
      await settle(page);
      judge(`${size} ${theme}`, await charts(page));
      if (process.env.SHOT_DIR) {
        for (const id of (await charts(page)).map((c) => c.id).filter((id) => /weekly|numbered|single/.test(id))) {
          await page.locator(`#${id}`).screenshot({ path: `${process.env.SHOT_DIR}/${id}-${size}-${theme}.png` });
        }
      }
      await context.close();
    }
  }

  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.locator("#series-bar-weekly").waitFor();
  await settle(page);
  const wide = await charts(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await settle(page);
  const narrow = await charts(page);
  judge("resized to 390", narrow);
  check("narrowing the window draws fewer labels", count(narrow, "series-bar-weekly") < count(wide, "series-bar-weekly"), `${count(wide, "series-bar-weekly")} -> ${count(narrow, "series-bar-weekly")}`);
  await page.setViewportSize({ width: 1280, height: 900 });
  await settle(page);
  const back = await charts(page);
  check("widening brings them back", count(back, "series-bar-weekly") === count(wide, "series-bar-weekly"), `${count(back, "series-bar-weekly")}`);
  // A host's own label size, which changes no chart width: only the labels grow.
  const chartWidth = (): Promise<number> => page.locator('#series-bar-weekly [data-part="chart-svg"]').evaluate((e) => e.getBoundingClientRect().width);
  const before = await chartWidth();
  const style = await page.addStyleTag({ content: '[data-yadad="series"] [data-part="bar-label"], [data-yadad="series"] [data-part="x-label"] { font-size: 28px; }' });
  await settle(page);
  const hosted = await charts(page);
  judge("28px host labels", hosted);
  check("a label size alone re-thins", (await chartWidth()) === before && count(hosted, "series-bar-weekly") < count(wide, "series-bar-weekly"), `${count(wide, "series-bar-weekly")} -> ${count(hosted, "series-bar-weekly")}`);
  await style.evaluate((e) => (e as Element).remove());
  await settle(page);
  await page.getByRole("button", { name: "200%", exact: true }).click();
  await settle(page);
  const large = await charts(page);
  judge("200% text", large);
  check("larger text draws fewer labels", count(large, "series-bar-weekly") < count(wide, "series-bar-weekly"), `${count(wide, "series-bar-weekly")} -> ${count(large, "series-bar-weekly")}`);
  await page.setViewportSize({ width: 390, height: 844 });
  await settle(page);
  // The narrowest case, where a chart can be too small for both end labels: only that nothing collides.
  const small = await charts(page);
  check("200% text at 390: nothing clipped, overlapping or touching", small.length >= 10 && small.every((c) => c.problems.length === 0), small.flatMap((c) => c.problems.map((p) => `${c.id}: ${p}`)).slice(0, 3).join("; "));
  if (process.env.SHOT_DIR) await page.locator("#series-line-weekly-max").screenshot({ path: `${process.env.SHOT_DIR}/series-line-weekly-max-390-200pc.png` });
  await page.setViewportSize({ width: 1280, height: 900 });
  await settle(page);
  if (process.env.SHOT_DIR) await page.locator("#series-bar-weekly").screenshot({ path: `${process.env.SHOT_DIR}/series-bar-weekly-1280-200pc.png` });
  await context.close();
} finally {
  await browser.close();
}
console.log(results.join("\n"));
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
