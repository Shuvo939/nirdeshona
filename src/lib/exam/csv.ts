/*
 * CSV import for the question bank. Pure functions (no database) so they are unit-tested.
 *
 * Columns (header row required, order free, names case-insensitive):
 *   type, stem, option_a … option_f, correct, answer, marks, negative_marks, difficulty,
 *   level, subject, chapter, topic, explanation, model_answer, key_points, language, status,
 *   board, year, exam, paper_ref (past-paper questions only)
 *
 * - type: mcq_single | mcq_multi | true_false | fill_blank | short_answer | numeric | written
 *         (Bangla aliases accepted: এমসিকিউ, সত্য-মিথ্যা, শূন্যস্থান, সংক্ষিপ্ত, সংখ্যা, লিখিত)
 * - correct: option letters ("A", "A,C", "ক") — for true_false: true/false/সত্য/মিথ্যা
 * - answer: accepted answers separated by "|" (fill_blank, short_answer) or the number (numeric)
 * - key_points: separated by "|"
 * - chapter: its name or number ("৩") within the subject
 * - board + year: together they make a past-paper source. Its badge shows only once a person has checked the row
 *   against the printed paper (the import form's tick, or later in the question editor).
 */

import { criteriaProblem } from "@/lib/grading/criteria";
import { boardSlug } from "./boards";
import { QuestionInput, type QuestionPayload, type QuestionType } from "./question-input";

/** RFC 4180 parser: quoted fields, "" escapes, CRLF/LF, BOM. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"' && field === "") quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const TYPE_ALIASES: Record<string, QuestionType> = {
  mcq: "mcq_single",
  mcq_single: "mcq_single",
  "এমসিকিউ": "mcq_single",
  "বহুনির্বাচনি": "mcq_single",
  mcq_multi: "mcq_multi",
  true_false: "true_false",
  tf: "true_false",
  "সত্য-মিথ্যা": "true_false",
  fill_blank: "fill_blank",
  "শূন্যস্থান": "fill_blank",
  short_answer: "short_answer",
  short: "short_answer",
  "সংক্ষিপ্ত": "short_answer",
  numeric: "numeric",
  "সংখ্যা": "numeric",
  written: "written",
  "লিখিত": "written",
  essay: "written",
};
export const CSV_TYPES = [...new Set(Object.values(TYPE_ALIASES))];

const LETTERS = ["a", "b", "c", "d", "e", "f"];
const BN_LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ"];
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const toAsciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));

const split = (s: string | undefined) =>
  (s ?? "")
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean);

export type Lookup = { levels: { id: string; slug: string; nameBn: string; nameEn: string; subjects: { id: string; slug: string; nameBn: string; nameEn: string; chapters?: { id: string; nameBn: string; nameEn: string | null }[] }[] }[] };
export type Defaults = { levelId?: string | null; subjectId?: string | null; language: "bn" | "en"; status: "draft" | "review" | "active"; /** The person importing has checked the past-paper rows against the printed paper. */ verified?: boolean };
export type RowResult = { line: number; ok: true; payload: QuestionPayload; summary: string } | { line: number; ok: false; error: string };

const norm = (s: string) => s.trim().toLowerCase();

function findLevel(lookup: Lookup, v: string) {
  const k = norm(v);
  return lookup.levels.find((l) => norm(l.slug) === k || norm(l.nameBn) === k || norm(l.nameEn) === k);
}

/** A chapter by its full name, the name after the colon, or its number ("৩", "3", "অধ্যায় ৩"). */
export function findChapter(list: { id: string; nameBn: string; nameEn: string | null }[], v: string) {
  const k = norm(v);
  const names = (c: { nameBn: string; nameEn: string | null }) => [c.nameBn, c.nameEn ?? ""].flatMap((x) => [norm(x), norm(x.split(/[:：]/).slice(1).join(":"))]).filter(Boolean);
  const exact = list.find((c) => names(c).includes(k));
  if (exact) return exact;
  const no = toAsciiDigits(k).match(/^(?:অধ্যায়|অধ্যায়|chapter)?\s*(\d{1,2})$/)?.[1];
  if (!no) return undefined;
  return list.find((c) => toAsciiDigits(norm(c.nameBn)).match(/^(?:অধ্যায়|অধ্যায়)\s*(\d{1,2})(?!\d)/)?.[1] === no);
}

export function rowsToQuestions(text: string, lookup: Lookup, defaults: Defaults, maxRows = 500): { header: string[]; results: RowResult[]; error?: string } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { header: [], results: [], error: "The file needs a header row and at least one question." };
  const header = rows[0].map((h) => norm(h).replace(/\s+/g, "_"));
  if (!header.includes("stem")) return { header, results: [], error: 'Missing the required "stem" column.' };
  if (rows.length - 1 > maxRows) return { header, results: [], error: `Too many rows (max ${maxRows} per import).` };

  const results = rows.slice(1).map((cells, i): RowResult => {
    const line = i + 2;
    const r: Record<string, string> = {};
    header.forEach((h, j) => (r[h] = (cells[j] ?? "").trim()));
    try {
      const type = TYPE_ALIASES[norm(r.type || "mcq_single")];
      if (!type) return { line, ok: false, error: `Unknown type "${r.type}"` };

      // Curriculum
      let levelId = defaults.levelId ?? null;
      let subjectId = defaults.subjectId ?? null;
      let level = levelId ? lookup.levels.find((l) => l.id === levelId) : undefined;
      if (r.level) {
        level = findLevel(lookup, r.level);
        if (!level) return { line, ok: false, error: `Unknown level "${r.level}"` };
        levelId = level.id;
        subjectId = null;
      }
      if (r.subject) {
        const k = norm(r.subject);
        const sub = level?.subjects.find((s) => norm(s.slug) === k || norm(s.nameBn) === k || norm(s.nameEn) === k);
        if (!sub) return { line, ok: false, error: `Unknown subject "${r.subject}"${level ? ` in ${level.nameEn}` : " (set a level first)"}` };
        subjectId = sub.id;
      }
      let chapterId: string | null = null;
      if (r.chapter) {
        const sub = level?.subjects.find((s) => s.id === subjectId);
        if (!sub) return { line, ok: false, error: `Chapter "${r.chapter}" needs a level and a subject` };
        const ch = findChapter(sub.chapters ?? [], r.chapter);
        if (!ch) return { line, ok: false, error: `Unknown chapter "${r.chapter}" in ${sub.nameEn}` };
        chapterId = ch.id;
      }

      // A past-paper question: board and year always come together (never a guess), and the badge waits for a check.
      const board = r.board ? boardSlug(r.board) : undefined;
      const year = r.year ? Number(toAsciiDigits(r.year)) : null;
      if (!!board !== !!year) return { line, ok: false, error: "A past-paper question needs both board and year" };

      // Options
      const optionTexts = LETTERS.map((l) => r[`option_${l}`]).filter((x): x is string => !!x);
      const correctRaw = norm(r.correct ?? "");
      const correctIdx = new Set(
        correctRaw
          .split(/[,;\s]+/)
          .filter(Boolean)
          .map((c) => {
            const li = LETTERS.indexOf(c);
            if (li >= 0) return li;
            const bi = BN_LETTERS.indexOf(c);
            if (bi >= 0) return bi;
            const n = Number(toAsciiDigits(c));
            return Number.isInteger(n) && n >= 1 ? n - 1 : -1;
          }),
      );
      let options: { text: string; isCorrect: boolean }[] = [];
      if (type === "mcq_single" || type === "mcq_multi") options = optionTexts.map((t, j) => ({ text: t, isCorrect: correctIdx.has(j) }));
      if (type === "true_false") {
        const yes = ["true", "t", "yes", "সত্য", "হ্যাঁ", "1", "a", "ক"].includes(correctRaw);
        const no = ["false", "f", "no", "মিথ্যা", "না", "0", "b", "খ"].includes(correctRaw);
        if (!yes && !no) return { line, ok: false, error: 'true_false needs correct = "true" or "false"' };
        const bn = (r.language || defaults.language) !== "en";
        options = [
          { text: bn ? "সত্য" : "True", isCorrect: yes },
          { text: bn ? "মিথ্যা" : "False", isCorrect: !yes },
        ];
      }

      const answers = split(r.answer);
      const key =
        type === "fill_blank" || type === "short_answer"
          ? { accepted: answers, patterns: [], tolerance: 0, caseSensitive: false, partialCredit: true }
          : type === "numeric"
            ? { accepted: [], patterns: [], numericValue: Number(toAsciiDigits(r.answer ?? "")), tolerance: Number(toAsciiDigits(r.tolerance || "0")) || 0, caseSensitive: false, partialCredit: false }
            : undefined;
      if (type === "numeric" && !Number.isFinite(key?.numericValue)) return { line, ok: false, error: "numeric needs a number in the answer column" };
      if ((type === "fill_blank" || type === "short_answer") && answers.length === 0 && type === "fill_blank") return { line, ok: false, error: "fill_blank needs at least one accepted answer" };

      const rubric =
        type === "written" || type === "short_answer"
          ? { modelAnswer: r.model_answer ?? "", keyPoints: split(r.key_points), criteria: [] }
          : undefined;
      if (type === "written" && !r.model_answer && split(r.key_points).length === 0) return { line, ok: false, error: "written needs model_answer or key_points for AI grading" };

      const difficulty = (["easy", "medium", "hard"].includes(norm(r.difficulty ?? "")) ? norm(r.difficulty) : "medium") as "easy" | "medium" | "hard";
      const wanted = (["draft", "review", "active"].includes(norm(r.status ?? "")) ? norm(r.status) : defaults.status) as Defaults["status"];
      const language = (norm(r.language ?? "") === "en" ? "en" : norm(r.language ?? "") === "bn" ? "bn" : defaults.language) as "bn" | "en";
      const evaluation = type === "written" ? "ai" : type === "short_answer" ? "hybrid" : "rule";

      // The file has no marking criteria, and an AI-marked question can't be live without them: it waits as a draft.
      const held = wanted === "active" && criteriaProblem({ type, evaluation, marks: 1 }, rubric?.criteria) !== null;
      const status = held ? "draft" : wanted;

      const payload: QuestionPayload = {
        type,
        evaluation,
        language,
        levelId,
        subjectId,
        chapterId,
        topic: r.topic || undefined,
        stem: r.stem,
        marks: Number(toAsciiDigits(r.marks || "1")),
        negativeMarks: Number(toAsciiDigits(r.negative_marks || "0")),
        difficulty,
        board,
        examYear: year,
        explanation: r.explanation || undefined,
        status,
        options,
        key,
        rubric,
        parts: [],
        sources: board ? [{ kind: "past_paper", authority: board, year, exam: r.exam || undefined, paperRef: r.paper_ref || undefined, verified: !!defaults.verified }] : [],
      };
      const check = QuestionInput.safeParse(payload);
      if (!check.success) {
        const issue = check.error.issues[0];
        return { line, ok: false, error: `${issue.path.join(".") || "row"}: ${issue.message}` };
      }
      return { line, ok: true, payload, summary: `${type} · ${payload.marks} marks${options.length ? ` · ${options.length} options` : ""}${board ? ` · ${board} ${year}` : ""}${held ? " · draft: add marking criteria" : ""}` };
    } catch (e) {
      return { line, ok: false, error: e instanceof Error ? e.message : "invalid row" };
    }
  });
  return { header, results };
}

export const CSV_TEMPLATE = [
  "type,stem,option_a,option_b,option_c,option_d,correct,answer,marks,negative_marks,difficulty,level,subject,topic,explanation,model_answer,key_points,chapter,board,year,exam,paper_ref",
  'mcq_single,"বাংলাদেশের রাজধানী কোনটি?",ঢাকা,চট্টগ্রাম,খুলনা,রাজশাহী,A,,1,0.25,easy,,,"ভূগোল","ঢাকা বাংলাদেশের রাজধানী।",,',
  'true_false,"সূর্য পূর্ব দিকে ওঠে।",,,,,true,,1,0,easy,,,,,,',
  'fill_blank,"পানির রাসায়নিক সংকেত ____।",,,,,,H2O|H₂O,1,0,easy,,,,,,',
  'numeric,"১২ × ১২ = ?",,,,,,144,1,0,easy,,,,,,',
  'written,"জলবায়ু পরিবর্তনের দুটি কারণ ব্যাখ্যা করো।",,,,,,,4,0,medium,,,,,"গ্রিনহাউস গ্যাস নিঃসরণ ও বন উজাড়…","গ্রিনহাউস গ্যাস|বন উজাড়|উদাহরণ"',
].join("\n");
