import { z } from "zod";

import type { QuestionDisplay } from "@/lib/db/schema";

/*
 * Question packs: one JSON file = a set of questions (and optionally a ready practice exam) for one
 * subject. Packs are how content reaches the database without code: upload one at
 * Admin → Questions → Import → Question pack, or drop it in content/packs/ (imported on deploy).
 * Full format with examples: docs/QUESTION_PACKS.md. Pure (no database) so it is unit-tested.
 *
 * {
 *   "slug": "hsc-english-1-reading-01",          unique; the exam's slug too; a pack is imported once
 *   "title": "…", "description": "…", "language": "en" | "bn",
 *   "level": "hsc", "subject": "english",          slugs that exist in the syllabus
 *   "path": ["English 1st Paper", "Reading"],      paper → chapter → topic by name, made if missing
 *   "publish": true,                               questions active + exam open (else review + draft)
 *   "source": "teacher" | "ai" | "book",           where the questions come from (default teacher)
 *   "exam": { "minutes": 90, "passPercent": 33, "negative": 0, "shuffle": false, "guest": false },
 *   "questions": [ … ]                             see Question below
 * }
 */

/** Where a past-paper question came from: `{ "name": "dhaka", "year": 2019 }`; `name: "none"` turns the pack's board off for a question. */
const BoardRef = z.object({ name: z.string().trim().min(2).max(40), year: z.number().int().min(1980).max(2100).optional(), exam: z.string().trim().max(60).optional() });
export type BoardRef = z.infer<typeof BoardRef>;
/** One paper, or every paper the same question came in (the first one shows on the badge). */
const BoardRefs = z.union([BoardRef, z.array(BoardRef).min(1).max(12)]).transform((b) => (Array.isArray(b) ? b : [b]));

const text = (max: number) => z.string().trim().min(1).max(max);
const accepted = z.union([text(500), z.array(text(500)).min(1).max(30)]).transform((a) => (Array.isArray(a) ? a : [a]));
const common = {
  marks: z.number().min(0.25).max(100).optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  explain: z.string().trim().max(5000).optional(),
  topic: z.string().trim().max(120).optional(),
  /** Overrides the pack's path for this question. */
  path: z.array(text(160)).max(4).optional(),
  label: z.string().trim().max(8).optional(),
  board: BoardRefs.optional(),
};

/** One choice. A list of answers: any of them gets the mark (a flawed question in a real paper gives it for every option). */
const Mcq = z.object({ type: z.literal("mcq"), q: text(5000), options: z.array(text(1000)).min(2).max(8), answer: z.union([z.number().int().min(0), z.array(z.number().int().min(0)).min(2)]), ...common });
const McqMulti = z.object({ type: z.literal("mcq_multi"), q: text(5000), options: z.array(text(1000)).min(2).max(8), answer: z.array(z.number().int().min(0)).min(1), ...common });
const TrueFalse = z.object({ type: z.literal("tf"), q: text(5000), answer: z.boolean(), ...common });
const Fill = z.object({ type: z.literal("fill"), q: text(5000), answer: accepted, ...common });
const Numeric = z.object({ type: z.literal("numeric"), q: text(5000), answer: z.number(), tolerance: z.number().min(0).optional(), ...common });
/** Free text with known right forms (rules first) and, optionally, a model answer for AI when no form matches. */
const Short = z.object({ type: z.enum(["short", "grammar"]), q: text(5000), answer: accepted.optional(), model: z.string().trim().max(10_000).optional(), points: z.array(text(500)).max(20).optional(), ...common });
/** Meaning-based answer, AI-graded against a model answer / key points. */
const Written = z.object({ type: z.literal("written"), q: text(10_000), model: text(10_000), points: z.array(text(500)).max(20).optional(), ...common });
const Matching = z.object({ type: z.literal("matching"), q: text(5000), pairs: z.array(z.tuple([text(500), text(500)])).min(2).max(10), ...common });
/**
 * Gaps written in place as {answer|also right}: a cloze passage (typed, with a word table, or drag & drop pieces),
 * an information table or a flow chart. `each` = marks per gap (default 1); `extra` = more words/pieces than gaps.
 */
const gapExtras = { each: z.number().min(0.25).max(20).optional(), ...common };
const Cloze = z.object({ type: z.literal("cloze"), q: text(20_000), mode: z.enum(["type", "box", "drag"]).default("type"), extra: z.array(text(300)).max(20).optional(), ...gapExtras });
const Table = z.object({ type: z.literal("table"), q: text(10_000), head: z.array(text(300)).max(8).optional(), rows: z.array(z.array(z.string().trim().max(500)).min(1).max(8)).min(1).max(20), ...gapExtras });
const Flow = z.object({ type: z.literal("flow"), q: text(10_000), steps: z.array(text(500)).min(2).max(12), ...gapExtras });
/** Sentences given in the right order; students see them shuffled and put them in order. */
const Order = z.object({ type: z.literal("order"), q: text(5000), items: z.array(text(1000)).min(3).max(12), ...common });

const Leaf = z.discriminatedUnion("type", [Mcq, McqMulti, TrueFalse, Fill, Numeric, Short, Written, Matching, Cloze, Table, Flow, Order]);
/** A passage / stimulus shown once, with its own questions (any leaf type) as parts a, b, c … */
const Passage = z.object({ type: z.enum(["passage", "creative"]), q: text(20_000), parts: z.array(Leaf).min(1).max(20), ...common });

export const PackQuestion = z.union([Leaf, Passage]);
export type PackQuestion = z.infer<typeof PackQuestion>;
export type PackLeaf = z.infer<typeof Leaf>;

export const PACK_MAX_QUESTIONS = 300;

export const Pack = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9][a-z0-9-]{2,100}$/, "slug: lower-case letters, digits and hyphens"),
  /** Raise it to replace a pack already imported: the old questions are retired and the old exam archived. */
  version: z.number().int().min(1).max(999).default(1),
  title: text(200),
  description: z.string().trim().max(1000).optional(),
  language: z.enum(["bn", "en"]),
  level: text(80),
  subject: text(80),
  path: z.array(text(160)).max(4).default([]),
  publish: z.boolean().default(false),
  source: z.enum(["teacher", "ai", "book"]).default("teacher"),
  /**
   * Real past papers: the pack's questions (or single ones, see `board` on a question) came in this board's exam.
   * Only for questions checked against the paper; they show a board badge.
   */
  board: BoardRefs.optional(),
  exam: z
    .object({
      title: text(200).optional(),
      minutes: z.number().int().min(1).max(600),
      passPercent: z.number().min(0).max(100).optional(),
      negative: z.number().min(0).max(10).optional(),
      shuffle: z.boolean().optional(),
      guest: z.boolean().optional(),
      /** Each attempt gets this many of the pack's questions, at random (e.g. any 5 of a paper's 8). */
      draw: z.number().int().min(1).max(300).optional(),
    })
    .optional(),
  questions: z.array(PackQuestion).min(1).max(PACK_MAX_QUESTIONS),
});
export type Pack = z.infer<typeof Pack>;

/* ------------------------------------------------------------------ normalised rows */

export type RowType = "mcq_single" | "mcq_multi" | "true_false" | "fill_blank" | "numeric" | "short_answer" | "grammar" | "written" | "matching" | "comprehension" | "creative";

export type Row = {
  type: RowType;
  evaluation: "rule" | "ai" | "hybrid";
  stem: string;
  marks: number;
  difficulty: "easy" | "medium" | "hard";
  explanation: string | null;
  topic: string | null;
  path: string[] | null;
  board: BoardRef[] | null;
  partLabel: string | null;
  options: { text: string; isCorrect: boolean; matchKey: string | null }[];
  key: { accepted: string[]; numericValue: number | null; tolerance: number } | null;
  rubric: { modelAnswer: string; keyPoints: string[] } | null;
  display: QuestionDisplay | null;
  parts: Row[];
};

/*
 * {answer|alt} markers → [[1]], [[2]] … (left alone inside $…$ maths, where braces are TeX).
 * Returns the converted texts and the accepted answers per gap, in reading order.
 */
export function markGaps(texts: string[]): { texts: string[]; answers: string[][] } {
  const answers: string[][] = [];
  const out = texts.map((t) =>
    t
      .split(/(\$\$[^$]*\$\$|\$[^$\n]*\$)/)
      .map((seg, i) => (i % 2 ? seg : seg.replace(/\{([^{}]+)\}/g, (_, body: string) => {
        answers.push(body.split("|").map((x) => x.trim()).filter(Boolean));
        return `[[${answers.length}]]`;
      })))
      .join(""),
  );
  return { texts: out, answers };
}

/** A deterministic shuffle (same pack → same paper), never leaving everything in place. */
function shuffle<T>(list: T[], seedText: string): T[] {
  let s = [...seedText].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((x, i) => x === list[i])) out.reverse();
  return out;
}

const LABELS = "abcdefghijklmnopqrst";
const BN_LABELS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ", "ছ", "জ", "ঝ", "ঞ"];

function leafRow(q: PackLeaf, defaultMarks: number): Row {
  const base = {
    stem: q.q,
    marks: q.marks ?? defaultMarks,
    difficulty: q.difficulty ?? "medium",
    explanation: q.explain ?? null,
    topic: q.topic ?? null,
    path: q.path ?? null,
    board: q.board ?? null,
    partLabel: q.label ?? null,
    options: [] as Row["options"],
    key: null as Row["key"],
    rubric: null as Row["rubric"],
    display: null as Row["display"],
    parts: [] as Row[],
  };
  switch (q.type) {
    case "mcq": {
      const right = [q.answer].flat();
      if (right.some((a) => a >= q.options.length)) throw new Error(`answer ${right.join(", ")} is outside the options: ${q.q.slice(0, 60)}`);
      return { ...base, type: "mcq_single", evaluation: "rule", options: q.options.map((t, i) => ({ text: t, isCorrect: right.includes(i), matchKey: null })) };
    }
    case "mcq_multi":
      if (q.answer.some((a) => a >= q.options.length)) throw new Error(`an answer is outside the options: ${q.q.slice(0, 60)}`);
      return { ...base, type: "mcq_multi", evaluation: "rule", options: q.options.map((t, i) => ({ text: t, isCorrect: q.answer.includes(i), matchKey: null })) };
    case "tf":
      return { ...base, type: "true_false", evaluation: "rule", options: [{ text: "true", isCorrect: q.answer, matchKey: null }, { text: "false", isCorrect: !q.answer, matchKey: null }] };
    case "fill":
      return { ...base, type: "fill_blank", evaluation: "rule", key: { accepted: q.answer, numericValue: null, tolerance: 0 } };
    case "numeric":
      return { ...base, type: "numeric", evaluation: "rule", key: { accepted: [], numericValue: q.answer, tolerance: q.tolerance ?? 0 } };
    case "short":
    case "grammar": {
      const type = q.type === "grammar" ? "grammar" : "short_answer";
      if (!q.answer && !q.model) throw new Error(`give "answer" or "model": ${q.q.slice(0, 60)}`);
      const rubric = q.model || q.points?.length ? { modelAnswer: q.model ?? q.answer?.[0] ?? "", keyPoints: q.points ?? [] } : null;
      // Known forms are checked first; a different answer goes to AI only when there is a model answer.
      const evaluation = q.answer ? (rubric ? "hybrid" : "rule") : "ai";
      return { ...base, type, evaluation, key: q.answer ? { accepted: q.answer, numericValue: null, tolerance: 0 } : null, rubric: rubric ?? (q.answer ? { modelAnswer: q.answer[0], keyPoints: [] } : null) };
    }
    case "written":
      return { ...base, type: "written", evaluation: "ai", rubric: { modelAnswer: q.model, keyPoints: q.points ?? [] } };
    case "matching":
      return { ...base, type: "matching", evaluation: "rule", options: q.pairs.map(([l, r]) => ({ text: l, isCorrect: false, matchKey: r })) };
    case "order": {
      const items = q.items.map((t, i) => ({ text: t, isCorrect: false, matchKey: String(i + 1) }));
      return { ...base, marks: q.marks ?? items.length, type: "matching", evaluation: "rule", options: shuffle(items, q.q + q.items.join()), display: { kind: "order" } };
    }
    case "cloze":
    case "table":
    case "flow": {
      const sources = q.type === "cloze" ? [q.q] : q.type === "flow" ? q.steps : [...(q.head ?? []), ...q.rows.flat()];
      const { texts, answers } = markGaps(sources);
      if (answers.length === 0) throw new Error(`no {answer} gaps: ${q.q.slice(0, 60)}`);
      if (answers.length > 20) throw new Error(`more than 20 gaps: ${q.q.slice(0, 60)}`);
      if (answers.some((a) => a.length === 0)) throw new Error(`an empty {} gap: ${q.q.slice(0, 60)}`);
      let display: QuestionDisplay;
      let stem = q.q;
      if (q.type === "cloze") {
        stem = texts[0];
        const words = [...answers.map((a) => a[0]), ...(q.extra ?? [])];
        const bank = q.mode === "box" ? [...new Set(words)].sort((a, b) => a.localeCompare(b)) : shuffle(words, q.q);
        display = q.mode === "type" ? { kind: "cloze", mode: "type" } : { kind: "cloze", mode: q.mode, bank };
      } else if (q.type === "flow") display = { kind: "flow", steps: texts };
      else {
        const head = q.head ? texts.slice(0, q.head.length) : undefined;
        let k = head?.length ?? 0;
        display = { kind: "table", ...(head ? { head } : {}), rows: q.rows.map((r) => r.map(() => texts[k++])) };
      }
      const each = q.each ?? 1;
      return {
        ...base,
        stem,
        marks: q.marks ?? Math.round(each * answers.length * 100) / 100,
        type: "fill_blank",
        evaluation: "rule",
        key: { accepted: answers.map((a) => a.join("||")), numericValue: null, tolerance: 0 },
        display,
      };
    }
  }
}

/** Pack questions → rows ready to insert; passages carry their parts (labelled a, b, c… or ক, খ…). */
export function packRows(pack: Pack): Row[] {
  return pack.questions.map((q) => {
    if ("parts" in q) {
      const labels = q.type === "creative" || pack.language === "bn" ? BN_LABELS : LABELS.split("");
      const parts = q.parts.map((p, i) => ({ ...leafRow(p, 1), partLabel: p.label ?? labels[i] ?? String(i + 1) }));
      return {
        type: q.type === "creative" ? "creative" : "comprehension",
        evaluation: "ai",
        stem: q.q,
        marks: parts.reduce((s, p) => s + p.marks, 0),
        difficulty: q.difficulty ?? "medium",
        explanation: q.explain ?? null,
        topic: q.topic ?? null,
        path: q.path ?? null,
        board: q.board ?? null,
        partLabel: null,
        options: [],
        key: null,
        rubric: null,
        display: null,
        parts,
      } satisfies Row;
    }
    return leafRow(q as PackLeaf, 1);
  });
}

/** Validates a pack (already JSON-parsed): the pack, or a list of readable problems. */
export function readPack(raw: unknown): { pack: Pack; rows: Row[] } | { errors: string[] } {
  const parsed = Pack.safeParse(raw);
  if (!parsed.success) return { errors: parsed.error.issues.slice(0, 20).map((i) => `${i.path.join(".") || "pack"}: ${i.message}`) };
  try {
    return { pack: parsed.data, rows: packRows(parsed.data) };
  } catch (e) {
    return { errors: [e instanceof Error ? e.message : String(e)] };
  }
}

export const packTotals = (rows: Row[]) => ({
  questions: rows.length,
  answerable: rows.reduce((n, r) => n + (r.parts.length || 1), 0),
  marks: rows.reduce((s, r) => s + r.marks, 0),
});
