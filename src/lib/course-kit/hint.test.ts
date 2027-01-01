import { describe, expect, it, vi } from "vitest";

import { kitContent } from "./all";
import { hintOf } from "./hint";
import { practiceRows } from "./sets";

vi.mock("server-only", () => ({}));

const rules = { past: { name: "Simple past", why: "অতীত" } };
const gap = (over = {}) => ({ given: "", right: false, answers: ["went"], rule: "past", signal: "yesterday", ...over });

describe("a hint in a practice set", () => {
  it("is about the first empty place and says nothing of what was written", () => {
    expect(hintOf({ gaps: [gap({ given: "goed" }), gap()] }, ["goed", ""], rules)).toEqual({ at: 1, name: "Simple past", why: "অতীত", signal: "yesterday" });
    expect(hintOf({ gaps: [gap({ given: "goed" })] }, ["goed"], rules)).toEqual({ done: true });
  });
  it("keeps back a signal that holds the answer, and has none for papers without rules", () => {
    expect(hintOf({ gaps: [gap({ signal: "he went" })] }, [""], rules)).toMatchObject({ signal: null });
    expect(hintOf({ points: [] }, [""], rules)).toEqual({ done: true });
  });
  it("never gives an answer away in any practice set of both papers", async () => {
    for (const id of ["eng2", "eng1"] as const) {
      const c = await kitContent(id);
      for (const item of c.sets!.items) {
        const row = practiceRows(item)[0];
        const r = row && c.rules?.(item.id);
        if (!r) continue;
        const { open } = await c.sets!.paper(row.slug);
        const blank = item.hunt || item.marks ? [] : (open?.cues ?? []).map(() => "");
        const result = (await c.sets!.mark(row.slug, blank)) as { gaps?: { answers: string[] }[] };
        const h = hintOf(result, blank, r);
        if (!result.gaps?.length || "done" in h) continue;
        const g = result.gaps[h.at ?? 0]!;
        expect(g.answers.some((a) => a && h.signal?.toLowerCase().includes(a.toLowerCase())), `${row.slug}: ${h.signal}`).toBe(false);
      }
    }
  });
});
