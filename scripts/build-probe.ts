/**
 * Write dist/probe/layout-probe.script.js, the probe as plain script text for a
 * driver that injects or evaluates a string: it defines the globals
 * `auditLayout`, `splitFindings` and `PROBE_PARTS`. Built from the compiled
 * module, so the two forms cannot differ. Run by `pnpm build`, after tsc.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export function toPlainScript(module: string): string {
  if (/^\s*import\b/m.test(module)) throw new Error("the probe must not import anything");
  const body = module
    .replace(/^\/\/# sourceMappingURL=.*$/m, "")
    .replace(/^export \{[^}]*\};?$/gm, "")
    .replace(/^export (?=const|function)/gm, "");
  if (/^\s*export\b/m.test(body)) throw new Error("the probe has an export form this script does not handle");
  const globals = ["auditLayout", "splitFindings", "PROBE_PARTS"].map((n) => `globalThis.${n} = ${n};`).join("\n");
  return `(() => {\n${body.trimEnd()}\n${globals}\n})();\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const dir = resolve(import.meta.dirname, "../dist/probe");
  writeFileSync(resolve(dir, "layout-probe.script.js"), toPlainScript(readFileSync(resolve(dir, "layout-probe.js"), "utf8")));
}
