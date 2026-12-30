/**
 * A duration written by hand, and the increment (RFC 0013 items 7 and 17,
 * card 53), under a finger at 390x844 with touch:
 *   1. The duration box is a text box: "22:15" can be typed into it, colon
 *      and all, and it stays as typed.
 *   2. A tap on + moves it by the increment (15 s), not by the step.
 *   3. Refused text ("90") stays on screen with its error, and + does not
 *      throw it away.
 *   4. A weight field with an increment of 5 moves by 5, though its step is
 *      0.5.
 *
 * Run from the repo root (gallery running on 5199):
 *   GALLERY_URL=http://localhost:5199/ node gallery/check/number-duration.ts
 *
 * Exits non-zero on failure. PLAYWRIGHT_EXECUTABLE_PATH points at a different Chromium.
 */
import { chromium, type Page } from "playwright-core";

const url = process.env.GALLERY_URL ?? "http://localhost:5199/";
const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH } : {};
const results: string[] = [];
const check = (name: string, ok: boolean, extra = ""): void => {
  results.push(`${ok ? "PASS" : "FAIL"} ${name}${extra ? ` - ${extra}` : ""}`);
};

const browser = await chromium.launch(launch);
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "networkidle" });

  // 1. The duration box is a text box that holds the colon.
  const duration = page.locator("#number-text-duration");
  const box = duration.locator("[data-part=input]");
  check("the duration box is a text box, not a number input", (await box.getAttribute("type")) === "text", `type=${await box.getAttribute("type")}`);
  await box.fill("22:15");
  await page.waitForTimeout(150);
  check("22:15 can be typed into it and stays as typed", (await box.inputValue()) === "22:15", await box.inputValue());

  // 2. A tap on + moves it by the increment (15 s): 22:15 -> 22:30.
  const plus = duration.locator("[data-part=increment]");
  await plus.tap();
  await page.waitForTimeout(250);
  check("a tap on + moves the duration by the increment (22:15 -> 22:30)", (await box.inputValue()) === "22:30", await box.inputValue());

  // 3. Refused text stays with its error; + does not throw it away.
  await box.fill("90");
  await page.waitForTimeout(150);
  const error = duration.locator("#g-number-duration-errors");
  const errorShown = (await error.count()) > 0 && (await error.innerText()).includes("Write minutes and seconds");
  check("refused text shows its error", errorShown, (await error.count()) ? await error.innerText() : "no error element");
  await plus.tap();
  await page.waitForTimeout(250);
  check("a tap on + does not throw the refused text away", (await box.inputValue()) === "90", await box.inputValue());

  // 4. The weight field moves by its increment of 5, though its step is 0.5.
  const weight = page.locator("#number-increment-weight");
  const wbox = weight.locator("[data-part=input]");
  const wplus = weight.locator("[data-part=increment]");
  const before = Number(await wbox.inputValue());
  await wplus.tap();
  await page.waitForTimeout(250);
  const after = Number(await wbox.inputValue());
  check("a tap on + moves the weight by the increment (100 -> 105)", before === 100 && after === 105, `${before} -> ${after}`);

  await context.close();
} finally {
  await browser.close();
}
console.log(results.join("\n"));
process.exit(results.length === 0 || results.some((r) => r.startsWith("FAIL")) ? 1 : 0);