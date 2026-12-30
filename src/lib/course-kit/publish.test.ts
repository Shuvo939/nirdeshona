import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import { KIT_LIST } from "./kit";

import { listed } from "../../../scripts/courses/bucket";
import { onlyTexts } from "../../../scripts/courses/texts-only";

describe("publishing texts without a build", () => {
  it("knows a lesson's text", () => {
    for (const f of ["src/lib/ict/content/ch1.ts", "src/lib/eng2/content/verbs-a.ts", "src/lib/ict/content/bank/cq/ch6.ts", "content/ict/deep/ch1.txt", "docs/ICT.md", "CLAUDE.md", "e2e/home.spec.ts", "src/lib/eng2/eng2.test.ts"]) expect(onlyTexts(f), f).toBe(true);
  });
  it("everything else needs a build", () => {
    for (const f of ["src/lib/content/queries.ts", "src/lib/eng2/marks.ts", "src/lib/eng2/kit.ts", "src/lib/eng2/source.ts", "src/lib/ict/content/figure.tsx", "src/components/ict/figures/index.tsx", "content/packs/hsc/a.json", "drizzle/0200_x.sql", "package.json", ".github/workflows/deploy.yml", "scripts/content/kit-courses.ts", "public/a.svg", "content/docs/bn/start/introduction.md"]) expect(onlyTexts(f), f).toBe(false);
  });
  it("every course can go one step back", () => {
    const options = /options: \[(.+)\]/.exec(readFileSync(".github/workflows/course-back.yml", "utf8"))![1].split(", ");
    expect(options.sort()).toEqual(KIT_LIST.map((k) => k.id).sort());
  });
  it("reads the bucket's list in both parts", () => {
    expect(listed("<ListBucketResult><IsTruncated>true</IsTruncated><Contents><Key>courses/a&amp;b.json</Key></Contents><NextContinuationToken>x=</NextContinuationToken></ListBucketResult>")).toEqual({ keys: ["courses/a&b.json"], next: "x=" });
    expect(listed("<IsTruncated>false</IsTruncated>")).toEqual({ keys: [], next: undefined });
  });
});
