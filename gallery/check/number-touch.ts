/**
 * The number steppers under a finger (the touch behaviour jsdom cannot show,
 * since it neither scrolls nor cancels a pointer). At 390x844 with touch, at
 * 100% and 200% text, against #number-steppers-live, with real touch events:
 *   1. A swipe that starts on - or + scrolls the page and leaves the value.
 *   2. A tap steps the value once, and the next tap once more.
 *   3. Holding a button repeats, and stops on release.
 *
 * Run from the repo root (gallery running on 5199):
 *   GALLERY_URL=http://localhost:5199/ node gallery/check/number-touch.ts
 *
 * Exits non-zero on failure. PLAYWRIGHT_EXECUTABLE_PATH points at a different Chromium.
 */
import { chromium, type CDPSession, type Locator, type Page } from "playwright-core";

const url = process.env.GALLERY_URL ?? "http://localhost:5199/";
const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {};
const results: string[] = [];
const check = (name: string, ok: boolean, extra = ""): void => {
  results.push(`${ok ? "PASS" : "FAIL"} ${name}${extra ? " - " + extra : ""}`);
};

async function centre(button: Locator): Promise<{ x: number; y: number }> {
  await button.evaluate((e) => e.scrollIntoView({ block: "center" }));
  const box = (await button.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A finger that goes down on the button and travels 200px up, as a scroll does. */
async function swipe(page: Page, cdp: CDPSession, button: Locator): Promise<number> {
  const { x, y } = await centre(button);
  const before = await page.evaluate(() => window.scrollY);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let i = 1; i <= 10; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - i * 20 }] });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(700); // past the hold delay, and any fling
  return (await page.evaluate(() => window.scrollY)) - before;
}

const browser = await chromium.launch(launch);
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  const cdp = await context.newCDPSession(page);
  const state = page.locator("#number-steppers-live");
  const input = state.locator("[data-part=input]");
  const value = async (): Promise<number> => Number(await input.inputValue());

  for (const size of ["100%", "200%"]) {
    await page.getByRole("button", { name: size, exact: true }).click();
    await page.waitForTimeout(350);
    for (const part of ["decrement", "increment"]) {
      const button = state.locator(`[data-part=${part}]`);
      const before = await value();
      const scrolled = await swipe(page, cdp, button);
      const after = await value();
      check(`${size} a swipe from ${part} scrolls and changes nothing`, scrolled > 50 && after === before, `scrolled ${scrolled}px, ${before} -> ${after}`);
    }
    const plus = state.locator("[data-part=increment]");
    await centre(plus);
    const start = await value();
    await plus.tap();
    await page.waitForTimeout(200);
    const once = await value();
    await plus.tap();
    await page.waitForTimeout(200);
    const twice = await value();
    check(`${size} each tap steps once`, once === start + 2.5 && twice === start + 5, `${start} -> ${once} -> ${twice}`);

    const at = await centre(plus);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] });
    await page.waitForTimeout(1000);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const released = await value();
    await page.waitForTimeout(500);
    const later = await value();
    check(`${size} a hold repeats and stops on release`, released >= twice + 5 && later === released, `${twice} -> ${released}, later ${later}`);
  }
  await context.close();
} finally {
  await browser.close();
}
console.log(results.join("\n"));
process.exit(results.length === 0 || results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
