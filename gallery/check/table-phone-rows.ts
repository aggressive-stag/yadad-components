/**
 * Real-browser check for card 58 points 3-5: the phone table faults the
 * fitnotes calendar page showed. At the desktop viewport (the 320px
 * phone-frame states carry their own content width), in light and dark, at
 * 100% and 200% text.
 *
 * Point 3 — the caption: a stacked table's caption must span the table, not
 * squeeze into one narrow column (card 57 fixed this in 0.53.1; this is the
 * regression guard on the calendar page's table, "Sets on the selected day").
 * Point 4 — a short two-column table on a phone is a tall stack of cards,
 * about 180 px a row; where the row's content fits, it draws as one line a
 * row. Fails before the change: the rows stack, two cells per card.
 * Point 5 — at 320 px and 200% text, column labels in stacked tables break
 * inside short words ("Ite/m", "Weigh/t"). Fails before the change: the
 * label column is a fixed 40% and overflow-wrap: anywhere breaks the word.
 *
 * Run from the repo root (gallery running on 5199):
 *   GALLERY_URL=http://localhost:5199/ node --experimental-strip-types gallery/check/table-phone-rows.ts
 * Set SHOT_DIR to save screenshots.
 */
import { chromium } from "playwright-core";

const url = process.env.GALLERY_URL ?? "http://localhost:5199/";
const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {};
const results: string[] = [];
const check = (name: string, ok: boolean, extra = ""): void => {
  results.push(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
};

/** Every stacked cell's ::before label box in a state: height vs one line. */
const labelLines = (root: Element): { label: string; h: number; line: number }[] => {
  const out: { label: string; h: number; line: number }[] = [];
  for (const cell of root.querySelectorAll('[data-part="cell"]')) {
    const label = cell.getAttribute("data-label");
    if (!label) continue;
    const cs = getComputedStyle(cell, "::before");
    const h = parseFloat(cs.height);
    // line-height computes to "normal" here (nothing sets it); the used value
    // is ~1.2x the font size, which is what one line of the label occupies.
    let line = parseFloat(cs.lineHeight);
    if (!Number.isFinite(line) || line <= 0) line = parseFloat(cs.fontSize) * 1.2;
    if (!Number.isFinite(h) || !Number.isFinite(line) || line <= 0) continue;
    out.push({ label, h, line });
  }
  return out;
};

const browser = await chromium.launch(launch);
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  for (const mode of ["light", "dark"] as const) {
    for (const size of ["100%", "200%"] as const) {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await page.locator(".controls button", { hasText: mode }).first().click({ force: true });
      await page.locator(".controls button", { hasText: size }).first().click({ force: true });
      await page.waitForTimeout(250);
      const tag = `desktop ${mode} ${size}`;

      // --- Point 3: the caption spans the table, not a narrow column -------
      const caption = await page.locator("#table-two-col-phone").evaluate((root) => {
        const cap = root.querySelector('[data-part="caption"]');
        const table = root.querySelector('[data-yadad="table"]');
        if (!cap || !table) return null;
        const capBox = cap.getBoundingClientRect();
        const tableBox = table.getBoundingClientRect();
        const cs = getComputedStyle(cap);
        return {
          text: cap.textContent ?? "",
          widthRatio: tableBox.width > 0 ? capBox.width / tableBox.width : 0,
          display: cs.display,
        };
      });
      check(
        `${tag}: the caption spans the table (not squeezed into one narrow column)`,
        !!caption && caption.widthRatio >= 0.9 && caption.display === "block",
        JSON.stringify(caption),
      );

      // --- Point 4: a short two-column table draws one line a row ----------
      if (size === "100%") {
        const rows = await page.locator("#table-two-col-phone").evaluate((root) => {
          const table = root.querySelector('[data-yadad="table"]');
          const out = [];
          for (const row of root.querySelectorAll('[data-part="row"]')) {
            const cells = [...row.querySelectorAll('[data-part="cell"]')];
            const tops = cells.map((c) => Math.round(c.getBoundingClientRect().top));
            const box = row.getBoundingClientRect();
            out.push({ cells: cells.length, sameLine: tops.length === 2 && Math.abs(tops[0]! - tops[1]!) <= 1, rowH: Math.round(box.height) });
          }
          return { columnCount: table?.getAttribute("data-column-count") ?? null, rows: out };
        });
        check(
          `${tag}: the component marks a two-column table (data-column-count)`,
          rows.columnCount === "2",
          `data-column-count=${rows.columnCount}`,
        );
        check(
          `${tag}: a short two-column table draws one line a row where it fits`,
          rows.rows.length === 3 && rows.rows.every((r) => r.cells === 2 && r.sameLine && r.rowH <= 80),
          JSON.stringify(rows.rows),
        );
      }

      // --- Point 5: column labels never break inside a word ----------------
      if (size === "200%") {
        for (const id of ["table-two-col-phone", "table-groups-phone", "pager-registry-phone"]) {
          const labels = await page.locator(`#${id}`).evaluate(labelLines);
          const broken = labels.filter((l) => l.h > l.line * 1.2);
          check(
            `${tag}: #${id} — no column label breaks inside a word at 320 px and 200% text`,
            labels.length > 0 && broken.length === 0,
            broken.length ? JSON.stringify(broken) : `${labels.length} labels, all one line`,
          );
        }
      }

      if (process.env.SHOT_DIR) {
        for (const id of ["table-two-col-phone", "table-groups-phone", "pager-registry-phone"]) {
          await page.locator(`#${id}`).scrollIntoViewIfNeeded();
          await page.locator(`#${id}`).screenshot({ path: `${process.env.SHOT_DIR}/desktop-${mode}-${size.replace("%", "")}-${id}.png` });
        }
      }
    }
  }
  check("desktop: no sideways page scroll", await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  await context.close();
} finally {
  await browser.close();
}
console.log(results.join("\n"));
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
