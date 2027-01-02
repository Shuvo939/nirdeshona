import { describe, expect, it, vi } from "vitest";

import { ENG1 } from "@/lib/eng1/kit";
import { ROW_MARKS } from "@/lib/eng2/content";
import { ENG2 } from "@/lib/eng2/kit";
import { MODULE_MARKS } from "@/lib/eng2/marks";
import { ICT } from "@/lib/ict/kit";

import { kitContent } from "./all";
import { allLessons, lessonKeyIn, outlineOf, unitKey } from "./content";
import { lessonAbout } from "./meta";
import { insideKit, keyOfKit, KIT_LIST, KIT_ROOTS, KITS, lessonPathOf, readKey } from "./kit";

vi.mock("server-only", () => ({}));

describe("course kit", () => {
  it.each(KIT_LIST)("$id: addresses, keys and content agree", async ({ id }) => {
    const c = await kitContent(id);
    expect(c.units.map((u) => u.slug)).toEqual([...c.kit.units]);
    expect(c.units.map((u) => u.n)).toEqual(c.kit.units.map((_, i) => c.kit.first + i));
    for (const x of allLessons(c)) {
      const key = lessonKeyIn(c.kit, x.chapter, x.lesson);
      expect(keyOfKit(c.kit, key)).toBe(true);
      expect(lessonPathOf(key)).toBe(`${c.kit.path}/${x.chapter.slug}/${x.lesson.slug}`);
    }
    expect(outlineOf(c).filter((u) => u.soon).map((u) => u.n)).toEqual(c.units.filter((u) => !u.lessons.length).map((u) => u.n));
    // A unit's address never hides a page of the course.
    expect(c.kit.units.some((u) => KIT_ROOTS.includes(u))).toBe(false);
  });
  it("tells the courses apart", () => {
    expect(new Set(KIT_LIST.map((k) => k.unit)).size).toBe(KIT_LIST.length);
    expect(readKey("ch3/conversion")?.kit.id).toBe("ict");
    expect(readKey("m0/sentence")).toMatchObject({ n: 0, unitSlug: "foundation" });
    expect(readKey("ch9/x-y")).toBeNull();
    expect(readKey("zz1/x-y")).toBeNull();
    expect(unitKey(KITS.eng2, 5)).toBe("m5");
    expect(insideKit(KITS.eng2, "/bn/english-2nd/articles")).toEqual(["articles"]);
    expect(insideKit(KITS.ict, "/bn/ict-club")).toBeNull();
  });
  it("English: the modules carry the paper's 100 marks, 60 for grammar", () => {
    expect(MODULE_MARKS.slice(1, 13).reduce((a, b) => a + b)).toBe(60);
    expect(MODULE_MARKS.reduce((a, b) => a + b)).toBe(100);
    expect(MODULE_MARKS).toEqual(ROW_MARKS);
  });
  it("every course says chapter, never module, in both languages", () => {
    const flat = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(flat) : []);
    for (const def of [ICT, ENG1, ENG2]) for (const l of ["bn", "en"] as const) expect(flat(def.labels(l)).filter((s) => /মডিউল|\bmodules?\b/i.test(s)), `${def.kit.id} ${l}`).toEqual([]);
  });
});

describe("what a search result says under a lesson", () => {
  it("has the English name when the title hasn't, and reads as a sentence", () => {
    expect(lessonAbout({ title: "বিশ্বগ্রাম", en: "global village" }, ["ধারণা বলতে পারবে।", "উপাদান চিনবে"])).toBe("Global village. ধারণা বলতে পারবে; উপাদান চিনবে।");
    expect(lessonAbout({ title: "Narration: say, tell", en: "Narration" }, ["বদলাতে পারবে"])).toBe("বদলাতে পারবে।");
  });
});
