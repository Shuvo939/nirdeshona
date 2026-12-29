import { existsSync, globSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

import { ACTION_DOORS, API_DOORS, PAGE_DOORS } from "./doors";
import { KIT_LIST } from "./kit";

vi.mock("server-only", () => ({}));

/* Shut unless said otherwise: every page, API and server action of every course says who may come in. */
const slash = (p: string) => p.replace(/\\/g, "/");
const pagesOf = (path: string) => globSync(`src/app/?lang?/(learn)${path}/**/page.tsx`).map(slash);
const placeOf = (path: string, file: string) => file.slice(file.indexOf(`(learn)${path}`) + `(learn)${path}`.length + 1).replace(/\/?page\.tsx$/, "");
const apis = ["src/app/api/ict", "src/app/api/course/[kit]"].flatMap((root) => globSync(`${root.replace("[kit]", "?kit?")}/**/route.ts`).map((f) => ({ file: slash(f), name: slash(f).slice(root.length + 1).replace(/\/route\.ts$/, "") })));

describe("every entrance says who may come in", () => {
  for (const kit of KIT_LIST)
    it(`pages of ${kit.path}`, () => {
      const pages = pagesOf(kit.path);
      expect(pages.length).toBeGreaterThan(5);
      for (const f of pages) expect(PAGE_DOORS, `${f}: say in lib/course-kit/doors.ts whether it is for all or needs the gate`).toHaveProperty([placeOf(kit.path, f)]);
    });

  it("APIs, each made with courseApi and named after itself", () => {
    expect(apis.length).toBeGreaterThan(10);
    for (const { file, name } of apis) {
      const src = readFileSync(file, "utf8");
      const methods = [...src.matchAll(/export (?:async function|function|const) (GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)\b/g)].map((m) => m[1]);
      expect(methods.length, file).toBeGreaterThan(0);
      for (const m of methods) {
        expect(API_DOORS, `${file} ${m}: say in lib/course-kit/doors.ts whether it is for all or needs the gate`).toHaveProperty([`${name} ${m}`]);
        expect(src, `${file}: ${m} must be made with courseApi("${name} ${m}", …)`).toMatch(new RegExp(`export const ${m} = courseApi<[^\\n]*>\\("${name.replace(/[[\]]/g, "\\$&")} ${m}",`));
      }
    }
  });

  it("a course of the kit has no API elsewhere", () => {
    for (const kit of KIT_LIST) expect(["/api/ict", `/api/course/${kit.id}`], `${kit.id}: only addresses these tests look at`).toContain(kit.api);
  });

  it("server actions that touch a course's content", () => {
    for (const f of globSync("src/app/actions/*.{ts,tsx}").map(slash)) {
      const src = readFileSync(f, "utf8");
      // Staff actions that only tell the pages of a change (renew, changed; kit is the list of courses) hand out nothing of a course.
      const from = [...src.matchAll(/from "@\/(?:lib|components)\/((?:course-kit|ict|eng2)\/[^"]+)"/g)].map((m) => m[1]).filter((m) => !["course-kit/renew", "course-kit/changed", "course-kit/kit"].includes(m));
      if (!from.length) continue;
      for (const [, name] of src.matchAll(/export (?:async function|const) (\w+)/g)) expect(ACTION_DOORS, `${f} ${name}: say who may use it in lib/course-kit/doors.ts`).toHaveProperty([`${f.split("/").pop()} ${name}`]);
    }
  });

  it("nothing is said about pages and APIs that are gone", () => {
    const places = new Set(KIT_LIST.flatMap((k) => pagesOf(k.path).map((f) => placeOf(k.path, f))));
    expect(Object.keys(PAGE_DOORS).filter((p) => !places.has(p))).toEqual([]);
    const names = new Set<string>(apis.flatMap(({ file, name }) => [...readFileSync(file, "utf8").matchAll(/export const ([A-Z]+) = courseApi/g)].map((m) => `${name} ${m[1]}`)));
    expect(Object.keys(API_DOORS).filter((a) => !names.has(a))).toEqual([]);
    expect(Object.keys(ACTION_DOORS).filter((a) => !existsSync(`src/app/actions/${a.split(" ")[0]}`))).toEqual([]);
  });
});
