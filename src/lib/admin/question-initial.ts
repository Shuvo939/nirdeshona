import "server-only";

import { PART_TYPES, type PartType, type QuestionInitial } from "@/lib/exam/question-defaults";
import type { getQuestionFull } from "@/lib/admin/queries";
import type { sourcesOf } from "@/lib/exam/bank";

type Full = NonNullable<Awaited<ReturnType<typeof getQuestionFull>>>;
type Row = Omit<Full, "parts" | "usedIn">;

const keyOf = (k: Row["key"]) => ({
  accepted: (k?.accepted ?? []).join("\n"),
  patterns: (k?.patterns ?? []).join("\n"),
  numericValue: k?.numericValue === null || k?.numericValue === undefined ? "" : String(k.numericValue),
  tolerance: String(k?.tolerance ?? 0),
  caseSensitive: k?.caseSensitive ?? false,
  partialCredit: k?.partialCredit ?? true,
  gapNotes: k?.gapNotes ?? [],
  gapMarks: (k?.gapMarks ?? []).map(Number),
});
const rubricOf = (r: Row["rubric"]) => ({
  modelAnswer: r?.modelAnswer ?? "",
  keyPoints: (r?.keyPoints ?? []).join("\n"),
  criteria: (r?.criteria ?? []).map((c) => ({ name: c.name, maxScore: c.maxScore })),
  acceptedAlternatives: r?.acceptedAlternatives ?? "",
  deductions: r?.deductions ?? "",
});

/** Database rows → the question editor's state. */
export function toInitial(q: Full, sources: Awaited<ReturnType<typeof sourcesOf>> = []): QuestionInitial {
  return {
    id: q.id,
    type: q.type,
    evaluation: q.evaluation,
    language: q.language === "en" ? "en" : "bn",
    levelId: q.levelId,
    subjectId: q.subjectId,
    chapterId: q.chapterId,
    topic: q.topic ?? "",
    stem: q.stem,
    display: q.display ?? null,
    marks: q.marks,
    negativeMarks: q.negativeMarks,
    difficulty: q.difficulty,
    board: q.board ?? "",
    examYear: q.examYear ? String(q.examYear) : "",
    explanation: q.explanation ?? "",
    status: q.status,
    options: q.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey ?? "", explanation: o.explanation ?? "" })),
    key: keyOf(q.key),
    rubric: rubricOf(q.rubric),
    sources: sources.map((s) => ({
      id: s.id,
      kind: s.kind,
      authority: s.authority ?? "",
      exam: s.exam ?? "",
      year: s.year ? String(s.year) : "",
      paperRef: s.paperRef ?? "",
      fileKey: s.fileKey ?? "",
      page: s.page ? String(s.page) : "",
      note: s.note ?? "",
      verified: !!s.verifiedAt,
      verifiedBy: s.verifiedBy,
    })),
    parts: q.parts.map((p) => ({
      id: p.id,
      partLabel: p.partLabel ?? "",
      type: ((PART_TYPES as string[]).includes(p.type) ? p.type : "written") as PartType,
      stem: p.stem,
      marks: p.marks,
      evaluation: p.evaluation,
      rubric: rubricOf(p.rubric),
      key: keyOf(p.key),
      options: p.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey ?? "" })),
      display: p.display ?? null,
    })),
  };
}
