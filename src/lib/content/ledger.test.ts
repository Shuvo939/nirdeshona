import { mkdirSync, rmSync, writeFileSync } from "node:fs";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { filesOf, hashOf } from "../../../scripts/content/ledger";
import { ictCourseRow } from "../ict/course-rows";

const DIR = "node_modules/.ledger-test";

describe("the content ledger", () => {
  beforeAll(() => {
    mkdirSync(DIR, { recursive: true });
    writeFileSync(`${DIR}/a.ts`, 'import { b } from "./b";\nimport x from "some-package";\nexport { c } from "@/lib/content/toc";\n');
    writeFileSync(`${DIR}/b.ts`, 'export const b = 1;\nimport data from "./data.json";\n');
    writeFileSync(`${DIR}/data.json`, "{}");
  });
  afterAll(() => rmSync(DIR, { recursive: true, force: true }));

  it("a part stands on its files and everything they import, but not on packages or the database's schema", () => {
    const files = filesOf([`${DIR}/a.ts`]);
    expect(files).toEqual(expect.arrayContaining([`${DIR}/a.ts`, `${DIR}/b.ts`, `${DIR}/data.json`, "src/lib/content/toc.ts"]));
    expect(filesOf(["scripts/content/kit-courses.ts"]).filter((f) => f.startsWith("src/lib/db/"))).toEqual([]);
  });
  it("a change in any of them changes the mark; line ends do not", () => {
    const files = filesOf([`${DIR}/a.ts`]);
    const was = hashOf(files);
    writeFileSync(`${DIR}/data.json`, '{ "n": 1 }\n');
    const now = hashOf(files);
    expect(now).not.toBe(was);
    writeFileSync(`${DIR}/data.json`, '{ "n": 1 }\r\n');
    expect(hashOf(files)).toBe(now);
  });
  it("the built-in courses are marked by their lessons", () => {
    expect(ictCourseRow.slug).toBe("hsc-ict");
    expect(filesOf(["src/lib/ict/course-rows.ts"]).some((f) => /ict\/content\/ch1/.test(f))).toBe(true);
    expect(filesOf(["src/lib/eng2/course-rows.ts"]).some((f) => f.endsWith("eng2/content/synonyms-a.ts"))).toBe(true);
  });
});
