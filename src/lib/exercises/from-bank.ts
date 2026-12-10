import type { ChildKind } from "./model";

/*
 * Question bank → exercise source text. A teacher picks bank questions and gets a ready
 * "question set" (=== type …) they can still edit. Only rule-checkable types convert;
 * essays, grammar, comprehension and creative questions are skipped.
 * Which questions may be used at all (not in a running live exam) is decided on the server (bank.ts).
 */

export type BankQuestion = {
  type: string;
  stem: string;
  options: { text: string; isCorrect: boolean; matchKey: string | null }[];
  key: { accepted: string[]; numericValue: number | null; tolerance: number } | null;
};

export const CONVERTIBLE = ["mcq_single", "mcq_multi", "true_false", "fill_blank", "short_answer", "numeric", "matching"] as const;

const TRUE = new Set(["true", "সত্য", "ঠিক", "সঠিক", "yes", "হ্যাঁ"]);
const FALSE = new Set(["false", "মিথ্যা", "ভুল", "no", "না"]);
const BLANK_RUN = /_{3,}|\.{4,}|…{2,}/g;

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
/** Question text: drop leading markers the exercise syntax would read (`* `, `- `, `= `, `===`). */
const stemText = (s: string) =>
  s
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/^(\s*)([*\-+=]\s|===|\d+[.)]\s|#\s)/, "$1​$2"))
    .join("\n")
    .trim();
/** Option text on one line; `::` would start a tip. */
const opt = (s: string) => oneLine(s).replace(/::/g, ": :");
/** Inside a blank `*a/b*` the characters `* / |` are syntax. */
const blankWord = (s: string) => oneLine(s).replace(/[*/|]/g, " ").trim();

export function bankToChild(q: BankQuestion): { kind: ChildKind; text: string } | null {
  const stem = stemText(q.stem);
  if (!stem) return null;
  const accepted = (q.key?.accepted ?? []).map(oneLine).filter(Boolean);
  switch (q.type) {
    case "mcq_single":
    case "mcq_multi": {
      const os = q.options.filter((o) => oneLine(o.text));
      if (os.length < 2 || !os.some((o) => o.isCorrect)) return null;
      return { kind: "choice", text: [stem, ...os.map((o) => `${o.isCorrect ? "*" : "-"} ${opt(o.text)}`)].join("\n") };
    }
    case "true_false": {
      const right = q.options.find((o) => o.isCorrect)?.text ?? accepted[0] ?? "";
      const v = oneLine(right).toLowerCase();
      if (!TRUE.has(v) && !FALSE.has(v)) return null;
      return { kind: "true_false", text: `${stem}\n= ${TRUE.has(v) ? "true" : "false"}` };
    }
    case "fill_blank": {
      if (!accepted.length) return null;
      const runs = stem.match(BLANK_RUN) ?? [];
      if (runs.length === 1) {
        const words = accepted.map(blankWord).filter(Boolean);
        if (words.length) return { kind: "blanks", text: stem.replace(BLANK_RUN, `*${words.join("/")}*`) };
      }
      return { kind: "short_answer", text: [stem, ...accepted.map((a) => `= ${a}`)].join("\n") };
    }
    case "short_answer":
      return accepted.length ? { kind: "short_answer", text: [stem, ...accepted.map((a) => `= ${a}`)].join("\n") } : null;
    case "numeric": {
      const v = q.key?.numericValue;
      if (v === null || v === undefined || !Number.isFinite(v)) return null;
      return { kind: "numeric", text: [stem, `= ${v}`, ...(q.key!.tolerance ? [`~ ${q.key!.tolerance}`] : [])].join("\n") };
    }
    case "matching": {
      const pairs = q.options.filter((o) => o.matchKey && oneLine(o.text)).map((o) => `${opt(o.text).replace(/ = /g, " - ")} = ${opt(o.matchKey!).replace(/ = /g, " - ")}`);
      return pairs.length >= 2 ? { kind: "matching", text: [stem.replace(/ = /g, " - "), ...pairs].join("\n") } : null;
    }
  }
  return null;
}

/** Several converted questions as one question-set source. */
export function setSource(children: { kind: ChildKind; text: string }[]): string {
  return children.map((c) => `=== ${c.kind}\n${c.text}`).join("\n");
}
