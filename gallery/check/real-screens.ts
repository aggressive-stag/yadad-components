/**
 * Real-browser check for three looks found on real screens (card 57), on
 * #group-real-screens and the dialogs a row action opens, at 1280 wide and at
 * 390 and 320 with touch, light and dark, text at 100% and 200%:
 *   1. A boolean: under a finger the area that takes the tap is the set's tap
 *      target (44px at 100%) around a box that keeps its size; a tap there or
 *      on the label toggles it, two rows' areas never overlap, a disabled box
 *      takes none, and focus and error outlines stay. With a mouse the box is
 *      the target, as before.
 *   2. A table title: on one line when it fits beside nothing, wrapped when it
 *      does not, never wider than the table, and still the table's name.
 *   3. A dialog's buttons never touch and keep their tap height, and its
 *      title keeps its words whole beside (or under) the close control.
 *
 *   GALLERY_URL=http://localhost:5199/ node gallery/check/real-screens.ts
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

/** The box's own side, and whether points `reach` px from its centre (left, right, up, down) land on it. */
const probe = (box: Locator, reach: number): Promise<{ size: number; hits: boolean[]; under: string }> =>
  box.evaluate((el, r) => {
    el.scrollIntoView({ block: "center" });
    const b = el.getBoundingClientRect();
    const x = b.left + b.width / 2;
    const y = b.top + b.height / 2;
    const at = [[-r, 0], [r, 0], [0, -r], [0, r]].map(([dx, dy]) => document.elementFromPoint(x + dx!, y + dy!));
    const under = at.map((e) => (e === null ? "nothing" : e === el ? "box" : `${e.tagName}#${e.id}[${e.getAttribute("data-part") ?? ""}]`)).join();
    return { size: b.width, hits: at.map((e) => e === el), under: `${under} at ${Math.round(x)},${Math.round(y)}` };
  }, reach);

/** A real tap `dx`,`dy` px from the box's centre. */
async function tapAt(page: Page, box: Locator, dx: number, dy: number): Promise<void> {
  await box.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const b = (await box.boundingBox())!;
  await page.touchscreen.tap(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy);
}

async function booleans(page: Page, run: string, touch: boolean, scale: number): Promise<void> {
  const size = 24 * scale;
  const tap = 44 * scale;
  const reach = tap / 2 - 2;
  const boxes = page.locator('#group-real-screens input[data-yadad="boolean"], #group-boolean input[data-yadad="boolean"]');
  const count = await boxes.count();
  check(`${run} boolean: the boxes are on the page`, count >= 9, String(count));
  for (let i = 0; i < count; i++) {
    const box = boxes.nth(i);
    const got = await probe(box, touch ? reach : size / 2 + 3);
    const id = (await box.getAttribute("id")) ?? String(i);
    check(`${run} boolean ${id}: the box keeps its size`, Math.abs(got.size - size) < 0.5, `${got.size}px`);
    if (touch) check(`${run} boolean ${id}: ${tap}px around it takes the tap`, got.hits.every(Boolean), got.under);
    else check(`${run} boolean ${id}: with a mouse only the box does`, got.hits.every((h) => !h), got.hits.join());
  }

  const flag = page.locator("#g-real-flag");
  const label = page.locator('#real-flags label[for="g-real-flag"]');
  if (touch) {
    for (const [dx, dy, where] of [[reach, 0, "beside"], [0, reach, "below"]] as const) {
      const before = await flag.isChecked();
      await tapAt(page, flag, dx, dy);
      check(`${run} boolean: a tap ${where} the box toggles it`, (await flag.isChecked()) !== before);
    }
    const labelHeight = (await label.boundingBox())!.height;
    check(`${run} boolean: the label is as tall as a tap target`, labelHeight >= tap - 0.5, `${labelHeight}px`);
    const before = await flag.isChecked();
    await label.tap();
    check(`${run} boolean: a tap on the label toggles it`, (await flag.isChecked()) !== before);

    await flag.evaluate((el: HTMLInputElement) => (el.disabled = true));
    const locked = await flag.isChecked();
    await tapAt(page, flag, reach, 0);
    check(`${run} boolean: a disabled box takes no tap`, (await flag.isChecked()) === locked);
    await flag.evaluate((el: HTMLInputElement) => (el.disabled = false));

    const [one, two] = [page.locator("#g-real-cell-1"), page.locator("#g-real-cell-2")];
    await tapAt(page, one, 0, reach);
    check(`${run} boolean cells: a tap at the foot of row 1's area ticks row 1 only`, (await one.isChecked()) && !(await two.isChecked()));
    await tapAt(page, two, 0, -reach);
    check(`${run} boolean cells: a tap at the head of row 2's area ticks row 2 only`, (await one.isChecked()) && (await two.isChecked()));
  }

  await flag.focus();
  const was = await flag.isChecked();
  await page.keyboard.press("Space");
  check(`${run} boolean: Space toggles it`, (await flag.isChecked()) !== was);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  const ring = await flag.evaluate((el) => `${getComputedStyle(el).outlineStyle} ${getComputedStyle(el).outlineWidth}`);
  check(`${run} boolean: keyboard focus draws its ring`, ring.startsWith("solid") && !ring.endsWith(" 0px"), ring);
  const error = await page.locator("#g-real-flag-error").evaluate((el) => getComputedStyle(el).outlineStyle);
  check(`${run} boolean: an invalid box is outlined`, error === "solid", error);
}

async function titles(page: Page, run: string): Promise<void> {
  for (const id of ["real-title-short", "real-title-long", "real-title-word", "table-unsortable"]) {
    const got = await page.locator(`#${id} caption`).evaluate((el) => {
      el.scrollIntoView({ block: "center" });
      const table = el.closest("table")!;
      const root = table.parentElement!;
      const lines = (node: Element): number => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      };
      // The width the title wants on one line, in the caption's own font.
      const ruler = document.createElement("span");
      ruler.textContent = el.textContent;
      ruler.style.cssText = "position:absolute;white-space:nowrap";
      el.append(ruler);
      const wants = ruler.getBoundingClientRect().width;
      ruler.remove();
      return { wants, has: table.getBoundingClientRect().width, lines: lines(el), spill: root.scrollWidth - root.clientWidth, text: el.textContent! };
    });
    const fits = got.wants <= got.has - 1;
    check(`${run} ${id}: ${fits ? "one line where it fits" : "wraps where it does not"}`, fits ? got.lines === 1 : got.lines > 1, `${got.lines} lines, wants ${Math.round(got.wants)} of ${Math.round(got.has)}px`);
    check(`${run} ${id}: the table is not widened`, got.spill <= 1, `${got.spill}px`);
    check(`${run} ${id}: the title still names the table`, (await page.locator(`#${id}`).getByRole("table", { name: got.text, exact: true }).count()) === 1);
  }
}

/** Words of the dialog's title that were broken across lines, and whether the close control is inside the header's end. */
async function heading(dialog: Locator, run: string, what: string): Promise<void> {
  const got = await dialog.evaluate((el) => {
    const header = el.querySelector('[data-part="header"]')!;
    const title = header.querySelector('[data-part="title"]')!;
    const close = header.querySelector('[data-part="close"]')!.getBoundingClientRect();
    const text = title.firstChild!;
    const range = document.createRange();
    const broken = [...text.textContent!.matchAll(/\S+/g)].filter((word) => {
      range.setStart(text, word.index);
      range.setEnd(text, word.index + word[0].length);
      return range.getClientRects().length > 1;
    });
    const box = header.getBoundingClientRect();
    return { broken: broken.map((w) => w[0]), spill: header.scrollWidth - header.clientWidth, end: box.right - close.right, start: close.left - box.left };
  });
  check(`${run} ${what}: the title's words are whole`, got.broken.length === 0, got.broken.join());
  check(`${run} ${what}: the close control stays at the end`, got.spill <= 1 && got.end < got.start, `spill ${got.spill}, ${Math.round(got.start)}/${Math.round(got.end)}px`);
}

async function buttons(dialog: Locator, run: string, what: string, scale: number, expected: number): Promise<void> {
  const got = await dialog.evaluate((el) => {
    const body = el.querySelector('[data-part="body"]')!;
    const rects = [...body.querySelectorAll('[data-yadad="button"]')].map((b) => b.getBoundingClientRect());
    const gaps = rects.slice(1).map((r, i) => Math.max(r.top - rects[i]!.bottom, r.left - rects[i]!.right));
    return { gaps, heights: rects.map((r) => r.height), spill: body.scrollWidth - body.clientWidth };
  });
  check(`${run} ${what}: has its ${expected} buttons`, got.heights.length === expected, String(got.heights.length));
  check(`${run} ${what}: a gap between buttons`, got.gaps.every((g) => g >= 8 * scale - 0.5), got.gaps.map(Math.round).join());
  check(`${run} ${what}: buttons keep their tap height`, got.heights.every((h) => h >= 44 * scale - 0.5), got.heights.map(Math.round).join());
  check(`${run} ${what}: no sideways scroll`, got.spill <= 1, `${got.spill}px`);
}

const browser = await chromium.launch(launch);
try {
  for (const vp of [
    { id: "1280", width: 1280, height: 900, hasTouch: false },
    { id: "390", width: 390, height: 844, hasTouch: true },
    { id: "320", width: 320, height: 700, hasTouch: true },
  ]) {
    for (const theme of ["light", "dark"]) {
      for (const scale of [1, 2]) {
        const run = `[${vp.id} ${theme} ${scale * 100}%]`;
        const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.hasTouch });
        await page.goto(url, { waitUntil: "networkidle" });
        await page.getByRole("button", { name: theme, exact: true }).click();
        await page.getByRole("button", { name: `${scale * 100}%`, exact: true }).click();

        await booleans(page, run, vp.hasTouch, scale);
        await titles(page, run);
        await buttons(page.locator("#real-dialog-buttons dialog"), run, "composed dialog", scale, 3);
        for (const id of ["actions-dialog-confirm", "actions-dialog-reason"]) {
          await page.locator(`#${id} [data-part="action"], #${id} [data-part="actions-trigger"]`).first().click();
          const dialog = page.locator(`#${id} dialog`);
          await dialog.waitFor();
          await buttons(dialog, run, id, scale, 2);
          await heading(dialog, run, id);
          if (shots) await page.screenshot({ path: `${shots}/${id}-${vp.id}-${theme}-${scale * 100}.png` });
          await page.keyboard.press("Escape");
          await dialog.waitFor({ state: "detached" });
        }
        // Last: capturing an element taller than the viewport drops the touch emulation.
        if (shots) for (const id of ["real-flags", "real-flag-cells", "real-title-short", "real-title-long", "real-title-word", "real-dialog-buttons"]) await page.locator(`#${id}`).screenshot({ path: `${shots}/${id}-${vp.id}-${theme}-${scale * 100}.png` });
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
