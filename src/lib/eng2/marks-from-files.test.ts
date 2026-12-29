import { expect, it, vi } from "vitest";

import { kitContent } from "@/lib/course-kit/all";

import { markOf } from "./marking";
import { SET_ITEMS, setSlug } from "./source";

vi.mock("server-only", () => ({}));

it("every set is marked from its file as from the text it was made of", async () => {
  const { sets } = await kitContent("eng2");
  let n = 0;
  for (const { sets: own, ...item } of SET_ITEMS)
    for (const s of own) {
      const slug = setSlug(item, s);
      const none = markOf(item, s, []);
      const right = none.gaps.map((g) => g.answers?.[0] ?? "");
      for (const given of [[], right, right.map((x, i) => (i % 2 ? x : "wrong"))]) expect(await sets!.mark(slug, given), slug).toEqual(JSON.parse(JSON.stringify(markOf(item, s, given))));
      n++;
    }
  expect(n).toBe(sets!.items.flatMap((i) => i.rows).length);
  expect(n).toBeGreaterThan(200);
}, 30_000);
