/**
 * Real-browser check for card 58 (RFC 0013 item 19 / yadad card 110t):
 * the chosen day, the pressable days and the phone month grid (point 1),
 * and the reference-colour agreement between the entry swatches and the
 * legend (point 2). At 1280 and 390x844 with touch, in light and dark, at
 * 100% and 200% text. The 320px phone-frame state is checked at the desktop
 * viewport (its content width is the frame's, not the page's).
 *
 * Point 1 fails before the change: the old calendar drew no data-chosen, no
 * aria-selected, no Chosen badge, no phone grid and no pressable days.
 * Point 2 fails before the change: the entry swatch painted the record-id
 * hash while the legend painted the reference's own colour, so the two
 * disagreed on the palette slot and on the painted colour.
 *
 * Run from the repo root (gallery running on 5199):
 *   GALLERY_URL=http://localhost:5199/ node --experimental-strip-types gallery/check/calendar-chosen.ts
 * Set SHOT_DIR to save screenshots.
 */
import { chromium } from "playwright-core";

const url = process.env.GALLERY_URL ?? "http://localhost:5199/";
const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {};
const results: string[] = [];
const check = (name: string, ok: boolean, extra = ""): void => {
  results.push(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
};

const browser = await chromium.launch(launch);
try {
  for (const [label, opts] of [
    ["desktop", { viewport: { width: 1280, height: 900 } }],
    ["390px touch", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ] as const) {
    const context = await browser.newContext(opts);
    const page = await context.newPage();

    for (const mode of ["light", "dark"] as const) {
      for (const size of ["100%", "200%"] as const) {
        // A fresh page per tag: the press check below moves the chosen day,
        // and every tag must start from the state's own chosen day.
        await page.goto(url, { waitUntil: "domcontentloaded" });
        await page.locator(".controls button", { hasText: mode }).first().click({ force: true });
        await page.locator(".controls button", { hasText: size }).first().click({ force: true });
        await page.waitForTimeout(250);
        const tag = `${label} ${mode} ${size}`;

        // --- Point 1: the chosen day on the laptop month grid --------------
        if (label === "desktop") {
          const chosen = await page.locator("#calendar-chosen").evaluate((root) => {
            const days = [...root.querySelectorAll('[data-part="day"]')];
            const marked = days.filter((d) => d.getAttribute("data-chosen") === "true");
            const cell = marked[0];
            const badge = cell?.querySelector('[data-part="chosen-badge"]');
            const badgeBox = badge?.getBoundingClientRect();
            const today = days.find((d) => d.getAttribute("data-today") === "true");
            return {
              total: days.length,
              markedCount: marked.length,
              chosenDate: cell?.getAttribute("data-date") ?? null,
              ariaSelected: cell?.getAttribute("aria-selected") ?? null,
              ariaLabel: cell?.getAttribute("aria-label") ?? null,
              badgeText: badge?.textContent ?? null,
              badgeVisible: !!badgeBox && badgeBox.width > 0 && badgeBox.height > 0,
              todayAriaCurrent: today?.getAttribute("aria-current") ?? null,
              allPressable: days.length > 0 && days.every((d) => d.getAttribute("tabindex") === "0"),
              note: root.querySelector('[data-part="chosen-note"]')?.textContent ?? null,
            };
          });
          check(
            `${tag}: exactly one day is chosen, marked data-chosen + aria-selected with a visible Chosen badge`,
            chosen.markedCount === 1 && chosen.chosenDate === "2026-10-20" && chosen.ariaSelected === "true" && chosen.badgeVisible && (chosen.badgeText ?? "").trim() === "Chosen",
            JSON.stringify(chosen),
          );
          check(
            `${tag}: the chosen day's accessible name carries the date, the entry count and "chosen"`,
            /2026-10-20|20 October 2026/.test(chosen.ariaLabel ?? "") && /5 entries/.test(chosen.ariaLabel ?? "") && /, chosen$/.test(chosen.ariaLabel ?? ""),
            chosen.ariaLabel ?? "",
          );
          check(`${tag}: today keeps aria-current="date"`, chosen.todayAriaCurrent === "date", `aria-current=${chosen.todayAriaCurrent}`);
          check(
            `${tag}: every day is a touch target (tabindex 0) when onDayChosen is set`,
            chosen.allPressable,
            `${chosen.total} days`,
          );
          check(
            `${tag}: the host's note shows the chosen day`,
            (chosen.note ?? "").includes("2026-10-20"),
            chosen.note ?? "",
          );

          // V3 edge case: the chosen day is also the busy day (5 entries, cap
          // 3): at 200% text the marks must stay inside the cell — no sideways
          // clipping, the "+2 more" button and the badge both visible.
          const busy = await page.locator('#calendar-chosen [data-date="2026-10-20"]').evaluate((cell) => {
            const box = cell.getBoundingClientRect();
            const more = cell.querySelector('[data-part="overflow"]');
            const moreBox = more?.getBoundingClientRect();
            const badge = cell.querySelector('[data-part="chosen-badge"]');
            const badgeBox = badge?.getBoundingClientRect();
            return {
              clipped: cell.scrollWidth > cell.clientWidth + 2,
              scrollW: cell.scrollWidth,
              clientW: cell.clientWidth,
              moreText: more?.textContent ?? null,
              moreVisible: !!moreBox && moreBox.width > 0 && moreBox.height > 0,
              badgeVisible: !!badgeBox && badgeBox.width > 0 && badgeBox.height > 0,
              cellH: Math.round(box.height),
            };
          });
          check(
            `${tag}: a day with more marks than fit keeps them inside the cell (no sideways clip, +2 more and the badge visible)`,
            !busy.clipped && busy.moreVisible && busy.badgeVisible && (busy.moreText ?? "").includes("+2"),
            JSON.stringify(busy),
          );

          // A press on a day moves the mark and the host's note. A press on an
          // entry's control is not a press on the day: the busy day's "+2 more"
          // expands the list instead of choosing.
          await page.locator('#calendar-chosen [data-date="2026-10-05"]').click();
          const afterPress = await page.locator("#calendar-chosen").evaluate((root) => ({
            chosenDate: root.querySelector('[data-chosen="true"]')?.getAttribute("data-date") ?? null,
            note: root.querySelector('[data-part="chosen-note"]')?.textContent ?? null,
          }));
          check(
            `${tag}: a press on a day calls onDayChosen — the mark and the note move to it`,
            afterPress.chosenDate === "2026-10-05" && (afterPress.note ?? "").includes("2026-10-05"),
            JSON.stringify(afterPress),
          );
          await page.locator('#calendar-chosen [data-date="2026-10-20"] [data-part="overflow"]').click();
          const afterMore = await page.locator("#calendar-chosen").evaluate((root) => ({
            chosenDate: root.querySelector('[data-chosen="true"]')?.getAttribute("data-date") ?? null,
            expanded: root.querySelectorAll('[data-date="2026-10-20"] [data-part="entry"]').length,
          }));
          check(
            `${tag}: a press on an entry's control (+2 more) is not a press on the day`,
            afterMore.chosenDate === "2026-10-05" && afterMore.expanded === 5,
            JSON.stringify(afterMore),
          );
        }

        // --- Point 1: the phone month grid ---------------------------------
        for (const [stateId, frame] of [
          ["calendar-phone-grid", "390px"],
          ["calendar-phone-grid-320", "320px"],
        ] as const) {
          const grid = await page.locator(`#${stateId}`).evaluate((root) => {
            const cal = root.querySelector('[data-yadad="calendar"]');
            const days = [...root.querySelectorAll('[data-part="phone-grid-day"]')];
            const sizes = days.map((d) => {
              const b = d.getBoundingClientRect();
              return { w: b.width, h: b.height };
            });
            const minW = sizes.length ? Math.min(...sizes.map((s) => s.w)) : 0;
            const minH = sizes.length ? Math.min(...sizes.map((s) => s.h)) : 0;
            const list = root.querySelector('[data-part="grid"]');
            return {
              phoneLayout: cal?.getAttribute("data-phone-layout") ?? null,
              gridVisible: !!root.querySelector('[data-part="phone-grid"]'),
              days: days.length,
              allButtons: days.length > 0 && days.every((d) => d.tagName === "BUTTON"),
              rovingCount: days.filter((d) => d.getAttribute("tabindex") === "0").length,
              entryDays: days.filter((d) => d.getAttribute("data-has-entries") === "true").map((d) => d.getAttribute("data-date")),
              chosenDays: days.filter((d) => d.getAttribute("data-chosen") === "true").map((d) => d.getAttribute("data-date")),
              listHidden: list ? getComputedStyle(list).display === "none" : false,
              minW: Math.round(minW),
              minH: Math.round(minH),
            };
          });
          check(
            `${tag}: the ${frame} frame shows the phone month grid in place of the day list`,
            grid.phoneLayout === "grid" && grid.gridVisible && grid.listHidden && grid.days === 42,
            JSON.stringify({ phoneLayout: grid.phoneLayout, days: grid.days, listHidden: grid.listHidden }),
          );
          check(
            `${tag}: the grid marks the days that have entries and the chosen day`,
            JSON.stringify(grid.entryDays) === JSON.stringify(["2026-10-05", "2026-10-16", "2026-10-20", "2026-10-22"]) && JSON.stringify(grid.chosenDays) === JSON.stringify(["2026-10-20"]),
            JSON.stringify({ entryDays: grid.entryDays, chosenDays: grid.chosenDays }),
          );
          check(
            `${tag}: every day in the grid is a touch target (button, one roving tabindex)`,
            grid.allButtons && grid.rovingCount === 1,
            `${grid.days} days, ${grid.rovingCount} with tabindex 0`,
          );
          if (frame === "390px") {
            check(`${tag}: V2 — every day is at least 44x44 px at 390 px`, grid.minW >= 44 && grid.minH >= 44, `min ${grid.minW}x${grid.minH}`);
          } else {
            // V2: the 320 px size, written down.
            check(`${tag}: V2 — the 320 px day size is written down (min ${grid.minW}x${grid.minH} px, at least 44x44)`, grid.minW >= 44 && grid.minH >= 44, `min ${grid.minW}x${grid.minH}`);
          }
        }

        // --- Point 2: the reference colour agrees with the legend ----------
        const colours = await page.locator("#calendar-reference-colours").evaluate((root) => {
          const entries = [...root.querySelectorAll('[data-part="entry-color"]')].map((s) => ({
            slot: s.getAttribute("data-slot"),
            bg: getComputedStyle(s).backgroundColor,
          }));
          const legend = [...root.querySelectorAll('[data-part="legend-swatch"]')].map((s) => ({
            slot: s.getAttribute("data-slot"),
            bg: getComputedStyle(s).backgroundColor,
          }));
          return { entries, legend };
        });
        check(
          `${tag}: the entry swatches paint the reference's own colour — palette slots, not the record-id hash`,
          colours.entries.length === 2 && colours.entries[0]?.slot === "1" && colours.entries[1]?.slot === "0",
          JSON.stringify(colours.entries.map((e) => e.slot)),
        );
        check(
          `${tag}: every entry swatch agrees with the legend swatch of its slot — same slot, same painted colour`,
          colours.entries.length > 0 &&
            colours.entries.every((e) => {
              const l = colours.legend.find((x) => x.slot === e.slot);
              return !!l && l.bg === e.bg;
            }),
          JSON.stringify(colours),
        );

        if (process.env.SHOT_DIR) {
          for (const id of ["calendar-chosen", "calendar-reference-colours", "calendar-phone-grid", "calendar-phone-grid-320"]) {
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
