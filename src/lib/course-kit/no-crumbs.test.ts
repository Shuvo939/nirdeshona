import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

import { KIT_LIST } from "./kit";
import { moduleName, unitNo } from "./numbers";

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : f.name.endsWith(".tsx") ? [join(dir, f.name)] : []));

it("shows no breadcrumb trail on any page of a course (the sidebar and the header say where you are)", () => {
  const all = ["src/app/[lang]/(learn)", "src/components/course", "src/components/course-kit"].flatMap(files);
  expect(all.length).toBeGreaterThan(50);
  expect(all.filter((f) => /crumb/i.test(readFileSync(f, "utf8")))).toEqual([]);
});

it("names no module or chapter in front of a lesson's title, which reads like a trail too", () => {
  const all = ["src/app/[lang]/(learn)", "src/components/course", "src/components/course-kit"].flatMap(files);
  expect(all.filter((f) => /\{(?:L\.chapter|lesson\.moduleTitle)\}[^\n]*·/.test(readFileSync(f, "utf8")))).toEqual([]);
});

it("shows a unit only by unitNo, so that no course starts at 0", () => {
  const all = ["src/app/[lang]/(learn)/english-2nd", "src/components/course-kit"].flatMap(files);
  expect(all.filter((f) => /formatNumber\((?:c|x|u|g|next|before)\.n\b/.test(readFileSync(f, "utf8")))).toEqual([]);
  for (const k of KIT_LIST) expect(unitNo(k, k.first)).toBe(1);
  expect(moduleName("মডিউল ০: ভিত্তি")).toBe("ভিত্তি");
  expect(moduleName("অধ্যায় ৩: সংখ্যা পদ্ধতি")).toBe("সংখ্যা পদ্ধতি");
  expect(moduleName("Module 2 - Verbs")).toBe("Verbs");
  expect(moduleName("Module 2")).toBe("Module 2");
  expect(moduleName("মনে রাখার বিজ্ঞান")).toBe("মনে রাখার বিজ্ঞান");
});
