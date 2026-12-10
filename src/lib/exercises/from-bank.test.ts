import { describe, expect, it } from "vitest";

import { bankToChild, setSource, type BankQuestion } from "./from-bank";
import { parseExercise } from "./parse";

const Q = (o: Partial<BankQuestion>): BankQuestion => ({ type: "mcq_single", stem: "Q?", options: [], key: null, ...o });
const opt = (text: string, isCorrect = false, matchKey: string | null = null) => ({ text, isCorrect, matchKey });

describe("question bank → exercise", () => {
  it("converts every supported type into source that parses", () => {
    const qs = [
      Q({ stem: "বাংলাদেশের রাজধানী?", options: [opt("ঢাকা", true), opt("খুলনা"), opt("a :: b")] }),
      Q({ type: "mcq_multi", stem: "Prime numbers?", options: [opt("2", true), opt("3", true), opt("4")] }),
      Q({ type: "true_false", stem: "সূর্য পূর্বে ওঠে।", options: [opt("সত্য", true), opt("মিথ্যা")] }),
      Q({ type: "fill_blank", stem: "The capital is ____.", key: { accepted: ["Dhaka", "dhaka/DAC"], numericValue: null, tolerance: 0 } }),
      Q({ type: "fill_blank", stem: "Name the capital", key: { accepted: ["Dhaka"], numericValue: null, tolerance: 0 } }),
      Q({ type: "short_answer", stem: "জাতীয় পাখি?", key: { accepted: ["দোয়েল"], numericValue: null, tolerance: 0 } }),
      Q({ type: "numeric", stem: "2 + 2", key: { accepted: [], numericValue: 4, tolerance: 0.5 } }),
      Q({ type: "matching", stem: "Match", options: [opt("H2O", false, "Water"), opt("NaCl", false, "Salt")] }),
    ];
    const kids = qs.map(bankToChild);
    expect(kids.map((k) => k?.kind)).toEqual(["choice", "choice", "true_false", "blanks", "short_answer", "short_answer", "numeric", "matching"]);
    const r = parseExercise("set", setSource(kids.map((k) => k!)));
    expect(r.ok, r.ok ? "" : r.error).toBe(true);
    if (!r.ok) return;
    expect(r.data.items).toHaveLength(8);
    const blanks = r.data.items[3].data as { blanks: { accepted: string[] }[] };
    expect(blanks.blanks[0].accepted).toEqual(["Dhaka", "dhaka DAC"]);
    const choice = r.data.items[0].data as { options: { text: string }[] };
    expect(choice.options[2].text).toBe("a : : b");
  });

  it("keeps stem lines that look like syntax from breaking the question", () => {
    const k = bankToChild(Q({ stem: "Which is true?\n- not an option\n* nor this", options: [opt("A", true), opt("B")] }))!;
    const r = parseExercise("choice", k.text);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.options).toHaveLength(2);
  });

  it("skips what cannot be checked by rules or lacks an answer", () => {
    expect(bankToChild(Q({ type: "written", stem: "Essay" }))).toBeNull();
    expect(bankToChild(Q({ type: "creative", stem: "Stimulus" }))).toBeNull();
    expect(bankToChild(Q({ options: [opt("A"), opt("B")] }))).toBeNull();
    expect(bankToChild(Q({ type: "short_answer", key: { accepted: [], numericValue: null, tolerance: 0 } }))).toBeNull();
    expect(bankToChild(Q({ type: "true_false", options: [opt("maybe", true)] }))).toBeNull();
  });
});
