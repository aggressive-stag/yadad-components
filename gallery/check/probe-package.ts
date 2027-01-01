/**
 * The layout probe as a consumer gets it: from the packed tarball, installed
 * into an empty project with no peer dependency at all. Checks that the types
 * compile, that importing `@yadad/components/layout-probe` works in Node with
 * no React or stylesheet present, and that the plain script, injected into a
 * page in Chromium, finds a fault and sorts it. Run `pnpm build` first; needs
 * no dev server and no registry:
 *
 *   node gallery/check/probe-package.ts
 *
 * Exits non-zero on failure. Set PLAYWRIGHT_EXECUTABLE_PATH to use another
 * Chromium.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const launch: { executablePath?: string } = process.env.PLAYWRIGHT_EXECUTABLE_PATH
  ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH }
  : {};
const root = path.resolve(import.meta.dirname, "../..");
const tmp = mkdtempSync(path.join(tmpdir(), "yadad-probe-"));
let failed = 0;
const check = (name: string, ok: boolean, detail = ""): void => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !detail ? "" : `\n     ${detail}`}`);
};
const run = (cmd: string, args: string[], cwd: string): string => execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: "pipe" });

try {
  // The repo pins pnpm through corepack; where corepack is not installed
  // (this machine runs pnpm directly), pack with pnpm itself — the same
  // pack the consumer installs.
  let pm = "corepack";
  try {
    execFileSync("corepack", ["--version"], { stdio: "pipe" });
  } catch {
    pm = "pnpm";
  }
  run(pm, pm === "corepack" ? ["pnpm", "pack", "--pack-destination", tmp] : ["pack", "--pack-destination", tmp], root);
  const tarball = readdirSync(tmp).find((f) => f.endsWith(".tgz"))!;
  writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: "consumer", private: true, type: "module" }));
  run("npm", ["install", "--legacy-peer-deps", "--no-audit", "--no-fund", "--ignore-scripts", `./${tarball}`], tmp);
  check("installed with no React beside it", !existsSync(path.join(tmp, "node_modules/react")));

  writeFileSync(
    path.join(tmp, "consumer.ts"),
    `import { auditLayout, PROBE_PARTS, splitFindings, type AcceptEntry, type LayoutAuditOptions, type LayoutFinding, type SplitFindings } from "@yadad/components/layout-probe";
const options: LayoutAuditOptions = { touch: true, page: "home" };
const accept: AcceptEntry[] = [{ defect: "V2", selector: "table", why: "scrolls in its wrapper" }];
export const audit = (): SplitFindings => splitFindings(auditLayout(options), accept);
export const first: LayoutFinding | undefined = audit().failures[0];
export const parts: string[] = PROBE_PARTS.map((p) => p.part);
`,
  );
  try {
    run(path.join(root, "node_modules/.bin/tsc"), ["--ignoreConfig", "--noEmit", "--strict", "--module", "nodenext", "--target", "es2022", "--lib", "es2022,dom", "consumer.ts"], tmp);
    check("the types compile", true);
  } catch (e) {
    check("the types compile", false, String((e as { stdout?: string }).stdout ?? e));
  }

  writeFileSync(
    path.join(tmp, "consumer.mjs"),
    `import * as probe from "@yadad/components/layout-probe";
console.log(Object.keys(probe).sort().join(","));
console.log(import.meta.resolve("@yadad/components/layout-probe.script.js"));`,
  );
  const [names, scriptUrl] = run(process.execPath, ["consumer.mjs"], tmp).trim().split("\n");
  check("the module imports with no peer installed", names === "PROBE_PARTS,auditLayout,splitFindings", names);
  const scriptPath = path.join(tmp, "node_modules/@yadad/components/dist/probe/layout-probe.script.js");
  check("the script sits at its documented path", scriptUrl!.endsWith("/dist/probe/layout-probe.script.js") && existsSync(scriptPath), scriptUrl);
  const module = readFileSync(path.join(tmp, "node_modules/@yadad/components/dist/probe/layout-probe.js"), "utf8");
  check("the module imports nothing", !/^\s*import\b|\bimport\(/m.test(module));

  const browser = await chromium.launch(launch);
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    await page.setContent('<div data-yadad="button" data-part="root"><button style="height:20px;width:20px">x</button></div>');
    await page.addScriptTag({ path: scriptPath });
    const out = await page.evaluate(() => {
      const g = globalThis as unknown as typeof import("../../probe/layout-probe.ts");
      const findings = g.auditLayout({ page: "home" });
      return {
        defects: findings.map((f) => f.defect).join(","),
        plain: g.splitFindings(findings, []).failures.length,
        accepted: g.splitFindings(findings, [{ defect: "V7", pagePattern: "^home$", why: "test" }]).failures.length,
        stale: g.splitFindings([], [{ defect: "V7", text: "x", why: "test" }]).failures.map((f) => f.defect).join(","),
      };
    });
    check("the injected script finds the planted fault", out.defects === "V7", out.defects);
    check("the injected script sorts it", out.plain === 1 && out.accepted === 0 && out.stale === "V0", JSON.stringify(out));
  } finally {
    await browser.close();
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
process.exit(failed === 0 ? 0 : 1);
