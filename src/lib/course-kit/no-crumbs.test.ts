import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : f.name.endsWith(".tsx") ? [join(dir, f.name)] : []));

it("shows no breadcrumb trail on any page of a course (the sidebar and the header say where you are)", () => {
  const all = ["src/app/[lang]/(learn)", "src/components/course", "src/components/course-kit"].flatMap(files);
  expect(all.length).toBeGreaterThan(50);
  expect(all.filter((f) => /crumb/i.test(readFileSync(f, "utf8")))).toEqual([]);
});
