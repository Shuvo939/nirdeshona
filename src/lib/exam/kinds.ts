/*
 * What sort of paper an exam is, for the filter on /exams. Nothing is stored: the form comes from its question
 * types, the occasion from its name and pattern, so an exam added tomorrow finds its place by itself.
 * One of each group can be chosen together (board + creative).
 */
export const FORMS = ["mcq", "creative", "reading", "grammar", "written"] as const;
export const OCCASIONS = ["board", "model", "chapter"] as const;
export type ExamForm = (typeof FORMS)[number];
export type ExamOccasion = (typeof OCCASIONS)[number];
export type ExamKind = ExamForm | ExamOccasion;

const OBJECTIVE = ["mcq_single", "mcq_multi", "true_false", "numeric", "fill_blank", "matching"];

export function examKinds(e: { title: string; slug: string; types: string[]; pattern: boolean }): ExamKind[] {
  const has = (...t: string[]) => e.types.some((x) => t.includes(x));
  const name = `${e.title} ${e.slug.replace(/-/g, " ")}`;
  const out: ExamKind[] = [];

  if (has("creative")) out.push("creative");
  else if (has("grammar") || /\bgrammar\b|ব্যাকরণ/i.test(name)) out.push("grammar");
  else if (has("comprehension")) out.push("reading");
  else if (has("written", "short_answer")) out.push("written");
  if (has("mcq_single", "mcq_multi") && e.types.every((t) => OBJECTIVE.includes(t))) out.push("mcq");

  // "Board questions of chapter 3" is both; a model test covers every chapter, so it is never a chapter test.
  if (/বোর্ড|\bboard\b/i.test(name)) out.push("board");
  if (/মডেল\s*টেস্ট|\bmodel test\b/i.test(name) || (e.pattern && !/অধ্যায়|অধ্যায়|\bchapter\b/i.test(name))) out.push("model");
  else if (/অধ্যায়|অধ্যায়|\bchapter\b/i.test(name)) out.push("chapter");
  return out;
}

/** `kind=board,creative` → at most one form and one occasion. */
export function parseKinds(raw: string | undefined): { form?: ExamForm; occasion?: ExamOccasion } {
  const asked = (raw ?? "").split(",");
  return { form: FORMS.find((k) => asked.includes(k)), occasion: OCCASIONS.find((k) => asked.includes(k)) };
}

export function kindsParam(k: { form?: ExamForm; occasion?: ExamOccasion }): string | undefined {
  return [k.form, k.occasion].filter(Boolean).join(",") || undefined;
}

export type KindChip = { kind: ExamKind; n: number; on: boolean; param: string | undefined };

/**
 * The chips for a list: only sorts that are in it, and none that every exam shares (it would filter nothing).
 * `n` is what choosing it gives next to the other group's choice; `param` is the address after a tap (again = off).
 */
export function kindChips(all: ExamKind[][], chosen: { form?: ExamForm; occasion?: ExamOccasion }): { forms: KindChip[]; occasions: KindChip[] } {
  const useful = (k: ExamKind) => {
    const n = all.filter((x) => x.includes(k)).length;
    return n > 0 && n < all.length;
  };
  const count = (...want: (ExamKind | undefined)[]) => all.filter((x) => want.every((w) => !w || x.includes(w))).length;
  return {
    forms: FORMS.filter((k) => useful(k) || chosen.form === k).map((k) => {
      const on = chosen.form === k;
      return { kind: k, on, n: count(k, chosen.occasion), param: kindsParam({ ...chosen, form: on ? undefined : k }) };
    }),
    occasions: OCCASIONS.filter((k) => useful(k) || chosen.occasion === k).map((k) => {
      const on = chosen.occasion === k;
      return { kind: k, on, n: count(chosen.form, k), param: kindsParam({ ...chosen, occasion: on ? undefined : k }) };
    }),
  };
}
