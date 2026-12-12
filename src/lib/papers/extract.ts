import { z } from "zod";

import { normalizeText } from "@/lib/exam/dedupe";

/*
 * Past-paper importer (docs/QUESTION_BANK.md, P5) — the pure parts: the reader prompt, the shape it returns and the
 * checks. Past papers are copied as printed: no "all of the above" rule, no rewording; only broken items are dropped.
 */

export const PAPER_PROMPT_VERSION = "paper-v1";

export const ItemSchema = z.object({
  number: z.coerce.string().trim().max(12).catch(""),
  page: z.coerce.number().int().min(1).max(500).catch(1),
  kind: z.enum(["mcq", "other"]).catch("mcq"),
  stem: z.string().trim().catch(""),
  options: z.array(z.coerce.string().trim()).catch([]),
  // Index of the correct option when the paper prints the answer (or marks it); otherwise -1.
  correct: z.coerce.number().int().catch(-1),
  keyOnPaper: z.boolean().catch(false),
  unclear: z.boolean().catch(false), // the scan is hard to read here
});
export type PaperItem = z.infer<typeof ItemSchema>;

export function parseItems(data: unknown): PaperItem[] {
  const list = Array.isArray(data) ? data : Array.isArray((data as { questions?: unknown })?.questions) ? (data as { questions: unknown[] }).questions : [];
  return list.flatMap((x) => {
    const r = ItemSchema.safeParse(x);
    return r.success ? [r.data] : [];
  });
}

/** Why an MCQ cannot be imported as it is (null = fine). */
export function itemProblem(it: PaperItem): string | null {
  if (it.stem.length < 5) return "no_question_text";
  if (it.options.length < 2 || it.options.length > 6) return "options_count";
  if (it.options.some((o) => !o || o.length > 500)) return "option_empty";
  if (new Set(it.options.map((o) => normalizeText(o))).size !== it.options.length) return "options_repeat";
  return null;
}

/** Option letters the papers print ("ক.", "(খ)", "A)", "1.") are not part of the text. */
export function cleanOption(text: string): string {
  return text.replace(/^\s*(\(?[কখগঘঙচ]\)?|\(?[A-Fa-f]\)?|\(?[1-6]\)?)[.)।:]\s+/u, "").trim();
}

export function readerPrompt(c: { exam: string; authority: string | null; year: number | null; paperRef: string | null; subject: string; language: "bn" | "en" }) {
  const system = [
    "You transcribe Bangladeshi exam papers (board exams, admission and job tests) into JSON, exactly as printed.",
    "Copy the text faithfully: do not correct, reword, translate or complete anything. Keep Bangla in Bengali script and keep numbers, symbols and units as printed.",
    "Write formulas in plain text (x^2, H2O, v = u + at). Leave out option letters (ক, খ, A, B, 1) from the option text.",
    "For each question give its printed number, the page it is on (1-based, in this file), kind (mcq when it has options, otherwise other), the question text, the options in order,",
    "correct = the index (0-based) of the answer only when the paper itself prints or marks the answer (an answer key, a tick, a bold option), with keyOnPaper true; otherwise correct -1 and keyOnPaper false.",
    "unclear = true when the scan is hard to read for that question. For kind other, give only number, page, kind and the stem.",
    "Shared passages or diagrams: include the needed text in the stem; write [figure] where a picture is needed.",
    'Reply with JSON only: {"questions":[{"number":"1","page":1,"kind":"mcq","stem":"…","options":["…","…","…","…"],"correct":-1,"keyOnPaper":false,"unclear":false}]}',
  ].join("\n");
  const user = [
    `Exam: ${c.exam}${c.authority ? ` (${c.authority})` : ""}${c.year ? `, ${c.year}` : ""}${c.paperRef ? `, ${c.paperRef}` : ""}`,
    `Subject: ${c.subject}. Language of the paper: ${c.language === "bn" ? "Bangla" : "English"}.`,
    "Transcribe every question in the file, in order.",
  ].join("\n");
  return { system, user };
}
