/**
 * Real-browser check for the open controls (RFC 0013 item 2, card 56), on
 * #open-table, #open-calendar and #open-board at 1280 wide and at 390×844 with
 * touch, light and dark, text at 100% and 200%:
 *   1. Every button's accessible name contains its visible text.
 *   2. No button, entry or card text is clipped: nothing overflows its own box
 *      or sticks out of its row, day or column, and the stacked table needs no
 *      sideways scroll.
 *   3. A record with nothing to open has no control, no pointer cursor, no
 *      hover look and no place in the tab order; a click or tap opens nothing.
 *   4. Its checkbox and move control work by click or tap and by keyboard, and
 *      an openable record still opens with Enter.
 * A finger drag is the other check's subject (move-panel-touch, board drag tests).
 *
 *   GALLERY_URL=http://localhost:5199/ node gallery/check/open-controls.ts
 *
 * SHOT_DIR=<dir> also saves a screenshot of each state in each run.
 */
import { chromium, type Locator, type Page } from "playwright-core";

const url = process.env.GALLERY_URL ?? "http://localhost:5199/";
const shots = process.env.SHOT_DIR;
const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {};
const results: string[] = [];
let failed = 0;
const check = (name: string, ok: boolean, extra = ""): void => {
  if (!ok) failed++;
  results.push(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
};

const KINDS = [
  { id: "open-calendar", item: '[data-part="entry"]', kind: "entry", box: '[data-part="day"]' },
  { id: "open-board", item: '[data-part="card"]', kind: "card", box: '[data-part="column"]' },
] as const;

/** Buttons whose name lacks their visible text. */
const misnamed = (root: Locator): Promise<string[]> =>
  root.locator("button[aria-label]").evaluateAll((els) =>
    els
      // An open control draws the record's content; its name is the action's label (the title is in both).
      .filter((e) => !["entry-open", "card-open", "move-trigger", "actions-trigger"].includes(e.getAttribute("data-part") ?? ""))
      .filter((e) => !e.getAttribute("aria-label")!.toLowerCase().includes((e as HTMLElement).innerText.trim().toLowerCase()))
      .map((e) => `"${(e as HTMLElement).innerText}" named "${e.getAttribute("aria-label")}"`),
  );

/** Text that overflows its own box, or a control that sticks out of the row, day or column holding it. */
const clipped = (root: Locator, box: string): Promise<string[]> =>
  root.evaluate((el, boxSelector) => {
    const bad: string[] = [];
    const name = (e: Element): string => `${e.getAttribute("data-part") ?? e.tagName} "${(e.textContent ?? "").slice(0, 30)}"`;
    for (const e of el.querySelectorAll<HTMLElement>('button, [data-part="entry-static"], [data-part="card-static"], [data-part="entry-content"] > *, [data-part="card-content"] > *')) {
      if (!e.checkVisibility() || e.closest('[data-part="navigator"]')) continue;
      if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") bad.push(`${name(e)} overflows itself ${e.scrollWidth}>${e.clientWidth}`);
      const holder = e.closest<HTMLElement>(boxSelector);
      if (!holder) continue;
      const a = e.getBoundingClientRect();
      const b = holder.getBoundingClientRect();
      if (a.right > b.right + 1 || a.left < b.left - 1) bad.push(`${name(e)} sticks out of its ${holder.getAttribute("data-part")} by ${Math.round(Math.max(a.right - b.right, b.left - a.left))}px`);
    }
    return bad;
  }, box);

async function tabbedParts(page: Page, root: Locator): Promise<string[]> {
  const first = root.locator("button, input, select, [tabindex='0']").first();
  await first.focus();
  const seen: string[] = [];
  for (let i = 0; i < 60; i++) {
    const part = await root.evaluate((el) => (el.contains(document.activeElement) ? `${document.activeElement!.getAttribute("data-part") ?? document.activeElement!.tagName}|${document.activeElement!.closest('[data-part="entry"],[data-part="card"]')?.textContent ?? ""}` : null));
    if (part === null) break;
    seen.push(part);
    await page.keyboard.press("Tab");
  }
  return seen;
}

const browser = await chromium.launch(launch);
try {
  for (const vp of [
    { id: "1280", width: 1280, height: 900, hasTouch: false },
    { id: "390", width: 390, height: 844, hasTouch: true },
  ]) {
    for (const theme of ["light", "dark"]) {
      for (const scale of ["100%", "200%"]) {
        const run = `[${vp.id} ${theme} ${scale}]`;
        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.hasTouch });
        const press = (target: Locator): Promise<void> => (vp.hasTouch ? target.tap() : target.click());
        await page.goto(url, { waitUntil: "networkidle" });
        await page.getByRole("button", { name: theme, exact: true }).click();
        await page.getByRole("button", { name: scale, exact: true }).click();

        const table = page.locator("#open-table");
        check(`${run} table: names contain the text`, (await misnamed(table)).length === 0, (await misnamed(table)).join("; "));
        const logSets = table.getByRole("button", { name: "Log sets — Squat" });
        check(`${run} table: a labelled button shows only its text`, (await logSets.innerText()) === "Log sets", await logSets.innerText());
        check(`${run} table: the row with nothing to open has no open button`, (await table.getByRole("button", { name: /Rest note/ }).count()) === 0);
        const cut = await clipped(table, '[data-part="cell"]');
        check(`${run} table: nothing clipped`, cut.length === 0, cut.slice(0, 4).join("; "));
        if (vp.id === "390") {
          const over = await table.locator('[data-yadad="table"]').evaluate((e) => e.scrollWidth - e.clientWidth);
          check(`${run} table: the stacked table needs no sideways scroll`, over <= 1, `${over}px`);
        }
        await press(logSets);
        check(`${run} table: it opens`, (await table.locator("[data-opened]").innerText()) === "Log sets — Squat");
        if (shots) await table.screenshot({ path: `${shots}/open-table-${vp.id}-${theme}-${parseInt(scale)}.png` });

        for (const { id, item, kind, box } of KINDS) {
          const root = page.locator(`#${id}`);
          const opened = root.locator("[data-opened]");
          const rest = root.locator(item, { hasText: "Rest note" });
          const squat = root.locator(item, { hasText: "Squat" }).filter({ hasText: "5 x 5" });
          await rest.scrollIntoViewIfNeeded();
          if (shots) await root.screenshot({ path: `${shots}/${id}-${vp.id}-${theme}-${parseInt(scale)}.png` });
          const overflowing = await clipped(root, box);
          check(`${run} ${kind}: nothing clipped`, overflowing.length === 0, overflowing.slice(0, 4).join("; "));
          check(`${run} ${kind}: names contain the text`, (await misnamed(root)).length === 0, (await misnamed(root)).join("; "));
          check(`${run} ${kind}: no control for nothing to open`, (await rest.locator(`[data-part="${kind}-open"]`).count()) === 0);
          check(`${run} ${kind}: openLabel names the control`, (await squat.locator(`[data-part="${kind}-open"]`).getAttribute("aria-label")) === "Log sets — Squat");

          const still = rest.locator(`[data-part="${kind}-static"]`);
          const look = (): Promise<string> => rest.evaluate((e) => [e, ...e.querySelectorAll('[data-part$="-static"]')].map((n) => { const s = getComputedStyle(n); return `${s.backgroundColor} ${s.outlineStyle} ${s.borderColor}`; }).join());
          const before = await look();
          await still.hover();
          check(`${run} ${kind}: no hover look`, (await look()) === before);
          const cursor = await still.evaluate((e) => getComputedStyle(e).cursor);
          check(`${run} ${kind}: no pointer cursor`, cursor !== "pointer", cursor);
          await press(still);
          check(`${run} ${kind}: a press opens nothing`, (await opened.innerText()) === "");

          const stops = await tabbedParts(page, root);
          const ofRest = stops.filter((s) => s.split("|")[1]!.includes("Rest note")).map((s) => s.split("|")[0]);
          check(`${run} ${kind}: tab stops of the record are its checkbox and move control`, ofRest.join() === "done-input,move-trigger", ofRest.join());

          const done = rest.locator('[data-part="done-input"]');
          await press(done);
          check(`${run} ${kind}: ${vp.hasTouch ? "tap" : "click"} checks it`, await done.isChecked());
          await done.focus();
          await page.keyboard.press("Space");
          check(`${run} ${kind}: Space unchecks it`, !(await done.isChecked()));

          // Move by pointer, then back by keyboard.
          const moveTo = kind === "card" ? "v:done" : "2026-10-15";
          const moveBack = kind === "card" ? "v:todo" : "2026-10-16";
          const holder = (): Promise<string | null> => rest.evaluate((e, sel) => e.closest(sel)!.getAttribute(sel.includes("day") ? "data-date" : "data-column-id"), box);
          await press(rest.locator('[data-part="move-trigger"]'));
          const field = rest.locator(kind === "card" ? '[data-part="move-select"]' : '[data-part="move-input"]');
          if (kind === "card") await field.selectOption(moveTo);
          else await field.fill(moveTo);
          await press(rest.locator('[data-part="move-confirm"]'));
          check(`${run} ${kind}: moved by ${vp.hasTouch ? "touch" : "mouse"}`, (await holder()) === moveTo, String(await holder()));
          await rest.locator('[data-part="move-trigger"]').focus();
          await page.keyboard.press("Enter");
          if (kind === "card") await field.selectOption(moveBack);
          else await field.fill(moveBack);
          await rest.locator('[data-part="move-confirm"]').focus();
          await page.keyboard.press("Enter");
          check(`${run} ${kind}: moved back by keyboard`, (await holder()) === moveBack, String(await holder()));
          check(`${run} ${kind}: moving opened nothing`, (await opened.innerText()) === "");

          await squat.locator(`[data-part="${kind}-open"]`).focus();
          await page.keyboard.press("Enter");
          check(`${run} ${kind}: Enter opens an openable record`, (await opened.innerText()) === "squat");
        }
        // Scoped to these states: the page as a whole is phone-touch's subject.
        const sideways = await page.locator("#group-open .state").evaluateAll((els) => els.map((e) => `${e.id}:${e.scrollWidth - e.clientWidth}`).filter((x) => Number(x.split(":")[1]) > 1));
        check(`${run} no state spills sideways`, sideways.length === 0, sideways.join());
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
console.log(results.filter((r) => r.startsWith("FAIL")).join("\n"));
console.log(`${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
