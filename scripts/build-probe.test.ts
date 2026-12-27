// The plain-script form of the probe, built from the compiled module.
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { toPlainScript } from "./build-probe.ts";

const source = readFileSync(resolve(__dirname, "../probe/layout-probe.ts"), "utf8");
const script = toPlainScript(stripTypeScriptTypes(source));

describe("the probe as a plain script", () => {
  it("defines the globals and leaks nothing else", () => {
    const context: Record<string, unknown> = {};
    runInNewContext(script, context);
    expect(Object.keys(context).sort()).toEqual(["PROBE_PARTS", "auditLayout", "splitFindings"]);
  });

  it("can be evaluated twice in one page", () => {
    const context: Record<string, unknown> = {};
    runInNewContext(script, context);
    expect(() => runInNewContext(script, context)).not.toThrow();
  });

  it("refuses a module that imports something", () => {
    expect(() => toPlainScript('import x from "y";\nexport function auditLayout() {}')).toThrow(/import/);
  });
});
