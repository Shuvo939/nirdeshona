import { existsSync, readdirSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * A loading.tsx above a page starts streaming before the page runs, which fixes
 * the HTTP status at 200: notFound() and redirect() then stream instead of
 * returning 404/307. Public pages that look up a [param] must have no loading.tsx
 * above them. Keep list skeletons in a route group next to them, e.g.
 * exams/(list)/loading.tsx, so they do not wrap exams/[slug].
 */
const APP = join(process.cwd(), "src", "app", "[lang]");
const GROUPS = ["(site)", "(social)", "(quotes)", "(help)", "(learn)"];

/** Private pages (signed-in only, noindex) and ISR pages, where a skeleton is fine. */
const ALLOWED = [
  "(learn)/courses/[slug]/learn/",
  "(learn)/courses/[slug]/progress",
  "(site)/exams/attempt/",
  "(dash)/dashboard/studio/writing/[id]",
  "(site)/[section]",
  "(social)/blog/[category]",
  "(site)/tools/[tool]",
];

function pages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? pages(join(dir, e.name)) : e.name === "page.tsx" ? [dir] : [],
  );
}

describe("not-found pages return 404", () => {
  const offenders: string[] = [];
  for (const g of GROUPS) {
    for (const dir of pages(join(APP, g))) {
      const rel = relative(APP, dir).split(sep).join("/");
      if (!rel.includes("[") || ALLOWED.some((a) => rel.startsWith(a))) continue;
      for (let d = dir; relative(APP, d) !== ""; d = dirname(d)) {
        if (existsSync(join(d, "loading.tsx"))) offenders.push(`${rel} <- ${relative(APP, d).split(sep).join("/")}/loading.tsx`);
      }
    }
  }

  it("has no loading.tsx above a public [param] page", () => {
    expect(offenders).toEqual([]);
  });
});
