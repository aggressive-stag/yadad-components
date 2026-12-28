/**
 * Real-browser check for card 52 (RFC 0013 item 5): the grouped table draws
 * one tbody per group, each headed by a th scope="rowgroup" as its first
 * row, "(continued)" on the carried-over group only, and the heading stays
 * a visible, readable band in the phone layout — at 1280 and 390x844 with
 * touch, in light and dark, at 100% and 200% text. The 320px phone-frame
 * state is checked at the desktop viewport (its content width is the frame's,
 * not the page's).
 *
 * Run from the repo root (gallery running on 5199):
 *   GALLERY_URL=http://localhost:5199/ node --experimental-strip-types gallery/check/table-groups.ts
 * Set SHOT_DIR to save screenshots.
 */
import { chromium } from "playwright-core";

const url = process.env.GALLERY_URL ?? "http://localhost:5199/";
const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {};
const results: string[] = [];
const check = (name: string, ok: boolean, extra = ""): void => {
  results.push(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
};

const lum = (c: string): number => {
  const [r, g, b] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
    const s = Number(v) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const HEADINGS = ["Sunday 2026-10-05", "Saturday 2026-10-04", "Friday 2026-10-03"];

const browser = await chromium.launch(launch);
try {
  for (const [label, opts] of [
    ["desktop", { viewport: { width: 1280, height: 900 } }],
    ["390px touch", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ] as const) {
    const context = await browser.newContext(opts);
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded" });

    for (const mode of ["light", "dark"] as const) {
      for (const size of ["100%", "200%"] as const) {
        await page.locator(".controls button", { hasText: mode }).first().click({ force: true });
        await page.locator(".controls button", { hasText: size }).first().click({ force: true });
        await page.waitForTimeout(250);
        const tag = `${label} ${mode} ${size}`;

        // Structure: one tbody per group, headed by the row-group header.
        const struct = await page.locator("#table-groups").evaluate((root) => {
          const bodies = [...root.querySelectorAll("tbody")];
          return {
            bodies: bodies.length,
            heads: bodies.map((b) => {
              const first = b.querySelector("tr");
              const th = first?.querySelector('th[scope="rowgroup"]');
              return th ? { text: th.textContent ?? "", colspan: th.getAttribute("colspan"), first: th.closest("tr") === first } : null;
            }),
            rowsPerBody: bodies.map((b) => b.querySelectorAll('tr[data-part="row"]').length),
            continued: root.querySelectorAll('[data-part="continued"]').length,
          };
        });
        check(`${tag}: one tbody per group, each headed by a th scope=rowgroup as its first row`, struct.bodies === 3 && struct.heads.every((h) => h !== null && h.first), JSON.stringify(struct.heads.map((h) => h?.text)));
        check(`${tag}: the headings read in order`, JSON.stringify(struct.heads.map((h) => h?.text.split(" (")[0])) === JSON.stringify(HEADINGS), JSON.stringify(struct.heads.map((h) => h?.text.split(" (")[0])));
        check(`${tag}: (continued) on the carried-over group only`, struct.continued === 1 && (struct.heads[0]?.text ?? "").includes("(continued)") && struct.heads.slice(1).every((h) => !(h?.text ?? "").includes("(continued)")), `continued markers: ${struct.continued}`);
        check(`${tag}: rows land under their own group`, JSON.stringify(struct.rowsPerBody) === JSON.stringify([2, 2, 1]), JSON.stringify(struct.rowsPerBody));
        check(`${tag}: the heading spans every column`, struct.heads.every((h) => h?.colspan === "2"), JSON.stringify(struct.heads.map((h) => h?.colspan)));

        // Look: the heading is a visible band whose text reads on it.
        const look = await page.locator("#table-groups [data-part='group-header']").first().evaluate((el) => {
          const cs = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          return { bg: cs.backgroundColor, fg: cs.color, w: box.width, h: box.height };
        });
        check(`${tag}: the heading is a visible band`, look.w > 0 && look.h > 0, JSON.stringify(look));
        check(`${tag}: heading text on its band reads (>= 4.5)`, contrast(look.fg, look.bg) >= 4.5, `contrast ${contrast(look.fg, look.bg).toFixed(1)}`);

        if (label === "desktop") {
          // The 320px frame: headings stay, rows stack as cards.
          const phone = await page.locator("#table-groups-phone").evaluate((root) => {
            const th = root.querySelector('[data-part="group-header"]');
            const row = root.querySelector('[data-part="row"]');
            const box = th?.getBoundingClientRect();
            return {
              heads: root.querySelectorAll('th[scope="rowgroup"]').length,
              headVisible: !!box && box.width > 0 && box.height > 0,
              rowDisplay: row ? getComputedStyle(row).display : "",
              headDisplay: th ? getComputedStyle(th).display : "",
            };
          });
          check(`${tag}: the 320px frame keeps its headings and stacks rows`, phone.heads === 3 && phone.headVisible && phone.rowDisplay === "block" && phone.headDisplay === "block", JSON.stringify(phone));
        } else {
          // At 390 the frame is the stacked case; the full-width table keeps
          // its heading visible either way (50ch is font-dependent).
          const phone = await page.locator("#table-groups-phone").evaluate((root) => {
            const th = root.querySelector('[data-part="group-header"]');
            const row = root.querySelector('[data-part="row"]');
            const box = th?.getBoundingClientRect();
            return {
              heads: root.querySelectorAll('th[scope="rowgroup"]').length,
              headVisible: !!box && box.width > 0 && box.height > 0,
              rowDisplay: row ? getComputedStyle(row).display : "",
            };
          });
          check(`${tag}: at 390 the frame keeps its headings and stacks rows`, phone.heads === 3 && phone.headVisible && phone.rowDisplay === "block", JSON.stringify(phone));
          const wide = await page.locator("#table-groups [data-part='group-header']").first().evaluate((el) => {
            const box = el.getBoundingClientRect();
            return { w: box.width, h: box.height };
          });
          check(`${tag}: at 390 the full-width table keeps its heading visible`, wide.w > 0 && wide.h > 0, JSON.stringify(wide));
        }

        if (process.env.SHOT_DIR) {
          for (const id of ["table-groups", "table-groups-phone"]) {
            await page.locator(`#${id}`).scrollIntoViewIfNeeded();
            await page.locator(`#${id}`).screenshot({ path: `${process.env.SHOT_DIR}/${label.replace(/ /g, "-")}-${mode}-${size.replace("%", "")}-${id}.png` });
          }
        }
      }
    }
    check(`${label}: no sideways page scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(results.join("\n"));
process.exit(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);