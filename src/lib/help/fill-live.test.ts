import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

vi.mock("../../../scripts/courses/bucket", () => ({ get: vi.fn(), put: vi.fn(), remove: vi.fn(), noBucket: () => null }));
import { fileOk } from "../../../scripts/disha-fill/live";

describe("the way into the live store", () => {
  it("takes only the files of its own batch", () => {
    for (const ok of ["paths.json", "b001/state.json", "b001/verdicts.json", "b001/write/w1-2.json"]) expect(fileOk("b001", ok), ok).toBe(true);
    for (const no of ["../x.json", "b002/state.json", "b001/../put.ts", "b001/write/../../live.ts", "b001/write/a/b.json", "/etc/x.json", "b001/put.json"]) expect(fileOk("b001", no), no).toBe(false);
  });
  it("runs by hand from main only, with jobs from a fixed list and no input inside a command", () => {
    const yml = readFileSync(".github/workflows/disha-fill.yml", "utf8");
    expect(yml).toMatch(/on:\s+workflow_dispatch:/);
    expect(yml).not.toMatch(/^ {2}(?:push|pull_request|schedule)/m);
    expect(yml).toContain("if: github.ref == 'refs/heads/main'");
    expect(yml).toContain("options: [put, read]");
    const run = yml.slice(yml.indexOf("run: |"), yml.indexOf("JOB: ${{"));
    expect(run).not.toContain("${{");
  });
});
