import type { BoxPhrase } from "@/lib/course-kit/sets";

/*
 * The box of question 3 (special uses): the phrases a set needs, as the board paper prints them, and the
 * forms a learner can choose from. Made from the answers of the set, in alphabetical order, so it says
 * nothing about which phrase goes where.
 */
export type { BoxPhrase };
const PHRASES: BoxPhrase[] = [
  { label: "as if", forms: ["as if"] },
  { label: "as soon as", forms: ["as soon as"] },
  { label: "as though", forms: ["as though"] },
  { label: "had better", forms: ["had better"] },
  { label: "have to / has to", forms: ["have to", "has to", "had to"] },
  { label: "it", forms: ["it"] },
  { label: "let alone", forms: ["let alone"] },
  { label: "there", forms: ["there"] },
  { label: "was born", forms: ["was born", "were born"] },
  { label: "what does … look like", forms: ["what does … look like"] },
  { label: "what if", forms: ["what if"] },
  { label: "what's … like", forms: ["what's … like"] },
  { label: "would rather", forms: ["would rather"] },
];

/** The phrase box of a set, from the first answer of each gap. */
export function boxOf(answers: string[]): BoxPhrase[] {
  const need = new Set(answers.map((a) => a.toLowerCase()));
  return PHRASES.filter((p) => p.forms.some((f) => need.has(f)));
}

/** "What does … look like": the part for the gap and the part for the second blank ("___") after it. */
export const phraseHalves = (a: string): [string, string] => {
  const [first, rest = ""] = a.split("…");
  return [first.trim(), rest.trim()];
};
