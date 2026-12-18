import type { AnswerResponse } from "@/lib/db/schema";

import { normalizeText, parseNumber } from "./normalize";

/*
 * Deterministic grading — no AI call, no cost. Used for MCQ, true/false, fill in the blanks,
 * numeric answers, matching, and grammar answers that match an accepted form or pattern.
 *
 * `decided: false` means the rules could not judge the answer (e.g. a grammar answer that
 * matches none of the accepted forms). For hybrid questions that answer then goes to AI.
 */

export type RuleQuestion = {
  type: string;
  marks: number;
  negativeMarks: number;
  options: { id: string; isCorrect: boolean; matchKey: string | null }[];
  key: {
    accepted: string[];
    patterns: string[];
    numericValue: number | null;
    tolerance: number;
    caseSensitive: boolean;
    ignorePunctuation: boolean;
    partialCredit: boolean;
    /** Gap questions: each gap's share of the marks (weights). Empty = equal shares. */
    gapMarks?: number[] | null;
  } | null;
};

export type RuleResult = { decided: boolean; score: number; correct?: boolean };

const round2 = (n: number) => Math.round(n * 100) / 100;
const penalty = (q: RuleQuestion) => (q.negativeMarks > 0 ? -q.negativeMarks : 0);

function isEmpty(r: AnswerResponse | null | undefined): boolean {
  if (!r) return true;
  if ("optionIds" in r) return r.optionIds.length === 0;
  if ("text" in r) return r.text.trim() === "";
  if ("blanks" in r) return r.blanks.every((b) => b.trim() === "");
  if ("value" in r) return r.value.trim() === "";
  if ("pairs" in r) return Object.keys(r.pairs).length === 0;
  return true;
}

function matchesText(answer: string, q: RuleQuestion): boolean {
  const key = q.key;
  if (!key) return false;
  const opts = { caseSensitive: key.caseSensitive, ignorePunctuation: key.ignorePunctuation };
  const a = normalizeText(answer, opts);
  if (key.accepted.some((acc) => normalizeText(acc, opts) === a)) return true;
  return key.patterns.some((p) => {
    try {
      return new RegExp(p, key.caseSensitive ? "u" : "iu").test(a);
    } catch {
      return false;
    }
  });
}

export function gradeByRules(q: RuleQuestion, response: AnswerResponse | null | undefined): RuleResult {
  if (isEmpty(response)) return { decided: true, score: 0, correct: false };
  const r = response!;

  switch (q.type) {
    case "mcq_single":
    case "true_false": {
      if (!("optionIds" in r)) return { decided: true, score: 0, correct: false };
      const chosen = r.optionIds[0];
      const ok = q.options.some((o) => o.id === chosen && o.isCorrect);
      return { decided: true, correct: ok, score: ok ? q.marks : penalty(q) };
    }

    case "mcq_multi": {
      if (!("optionIds" in r)) return { decided: true, score: 0, correct: false };
      const correct = new Set(q.options.filter((o) => o.isCorrect).map((o) => o.id));
      const chosen = new Set(r.optionIds);
      const right = [...chosen].filter((id) => correct.has(id)).length;
      const wrong = chosen.size - right;
      const exact = wrong === 0 && right === correct.size;
      if (exact) return { decided: true, correct: true, score: q.marks };
      if (!(q.key?.partialCredit ?? true) || correct.size === 0) return { decided: true, correct: false, score: penalty(q) };
      // Each right choice earns a share; each wrong choice cancels one.
      const share = Math.max(0, right - wrong) / correct.size;
      return { decided: true, correct: false, score: round2(q.marks * share) };
    }

    case "numeric": {
      const raw = "value" in r ? r.value : "text" in r ? r.text : "";
      const n = parseNumber(raw);
      const target = q.key?.numericValue;
      if (n === null || target === null || target === undefined) return { decided: true, score: 0, correct: false };
      const ok = Math.abs(n - target) <= (q.key?.tolerance ?? 0) + 1e-9;
      return { decided: true, correct: ok, score: ok ? q.marks : penalty(q) };
    }

    case "fill_blank": {
      if ("blanks" in r) {
        // One accepted list per blank, separated by "||" inside each accepted string: "Dhaka||ঢাকা"
        const perBlank = (q.key?.accepted ?? []).map((s) => s.split("||"));
        if (perBlank.length === 0) return { decided: false, score: 0 };
        let right = 0;
        // Weights per gap (the editor's per-gap marks); equal shares when none are set.
        const w = perBlank.map((_, i) => Math.max(0, Number(q.key?.gapMarks?.[i] ?? 0)));
        const weighted = w.some((x) => x > 0);
        let got = 0;
        perBlank.forEach((acc, i) => {
          const a = normalizeText(r.blanks[i] ?? "");
          if (a && acc.some((x) => normalizeText(x) === a)) {
            right++;
            got += weighted ? w[i]! : 1;
          }
        });
        const totalW = weighted ? w.reduce((x, y) => x + y, 0) : perBlank.length;
        const exact = right === perBlank.length;
        // Marks set per blank mean each blank earns its own share; otherwise part marks only when the question allows them.
        const score = exact ? q.marks : weighted || q.key?.partialCredit ? round2((q.marks * got) / totalW) : 0;
        return { decided: true, correct: exact, score };
      }
      if ("text" in r) {
        const ok = matchesText(r.text, q);
        return { decided: true, correct: ok, score: ok ? q.marks : 0 };
      }
      return { decided: true, score: 0, correct: false };
    }

    case "short_answer":
    case "grammar": {
      if (!("text" in r)) return { decided: true, score: 0, correct: false };
      if (matchesText(r.text, q)) return { decided: true, correct: true, score: q.marks };
      // Not one of the known forms: may still be right (many valid narrations) → let AI decide.
      return { decided: false, score: 0 };
    }

    case "matching": {
      if (!("pairs" in r)) return { decided: true, score: 0, correct: false };
      const withKey = q.options.filter((o) => o.matchKey);
      if (withKey.length === 0) return { decided: false, score: 0 };
      const right = withKey.filter((o) => r.pairs[o.id] === o.matchKey).length;
      const exact = right === withKey.length;
      return { decided: true, correct: exact, score: exact ? q.marks : round2((q.marks * right) / withKey.length) };
    }

    default:
      // written, comprehension, creative: meaning matters → AI.
      return { decided: false, score: 0 };
  }
}
