/* My results: what is counted, filtered and averaged. Pure, for the page and the tests. */

export type SubjectPart = { id: string; name: string; score: number; max: number };
export type ResultItem = {
  id: string;
  title: string;
  slug: string;
  status: string; // in_progress | submitted | grading | graded
  /** own: made with "own practice". */
  kind: "own" | "practice" | "live";
  /** An answer waits for a teacher's mark or for credits. */
  incomplete?: boolean;
  score: number;
  max: number;
  startedAt: string;
  submittedAt: string | null;
  attemptNo: number;
  passMarks: number | null;
  /** Result published (exams can hold results until a set time). */
  visible: boolean;
  canRetake: boolean;
  /** Answers right, wrong, left out and waiting; null when not known (unpublished, very old). */
  counts: { right: number; wrong: number; skipped: number; pending: number } | null;
  subjects: SubjectPart[];
};

/** Only finished, published results are counted: an incomplete one has no final score yet. */
export const counted = (r: ResultItem) => r.status === "graded" && r.visible && !r.incomplete;
export const pctOf = (r: Pick<ResultItem, "score" | "max">) => (r.max > 0 ? Math.min(100, Math.round((Math.max(0, r.score) / r.max) * 100)) : 0);

export type ResultQuery = { text: string; subject: string; kind: "" | ResultItem["kind"]; /** Days back; 0 = always. */ days: number };

export function filterResults(items: ResultItem[], q: ResultQuery, now: number): ResultItem[] {
  const words = q.text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter((r) => {
    if (q.subject && !r.subjects.some((s) => s.id === q.subject)) return false;
    if (q.kind && r.kind !== q.kind) return false;
    if (q.days && now - Date.parse(r.startedAt) > q.days * 86_400_000) return false;
    const hay = `${r.title} ${r.subjects.map((s) => s.name).join(" ")}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);

/** The last results in order of time, and how the last few compare with the few before them. */
export function trendOf(items: ResultItem[], take = 12): { points: ResultItem[]; now: number; before: number; n: number } | null {
  const all = items.filter(counted).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  if (all.length < 2) return null;
  const n = Math.min(5, Math.floor(all.length / 2));
  const pct = all.map(pctOf);
  return { points: all.slice(-take), now: mean(pct.slice(-n)), before: mean(pct.slice(-2 * n, -n)), n };
}

/** Marks got of marks asked in each subject, weakest first. */
export function subjectAverages(items: ResultItem[]): { id: string; name: string; pct: number; exams: number }[] {
  const m = new Map<string, { id: string; name: string; score: number; max: number; exams: number }>();
  for (const r of items.filter(counted))
    for (const s of r.subjects) {
      const x = m.get(s.id) ?? { id: s.id, name: s.name, score: 0, max: 0, exams: 0 };
      x.score += s.score;
      x.max += s.max;
      x.exams++;
      m.set(s.id, x);
    }
  return [...m.values()]
    .filter((x) => x.max > 0)
    .map(({ id, name, score, max, exams }) => ({ id, name, exams, pct: pctOf({ score, max }) }))
    .sort((a, b) => a.pct - b.pct);
}

/** Every subject met in the results, for the filter. */
export function subjectsIn(items: ResultItem[]): { id: string; name: string }[] {
  return [...new Map(items.flatMap((r) => r.subjects).map((s) => [s.id, { id: s.id, name: s.name }])).values()].sort((a, b) => a.name.localeCompare(b.name, "bn"));
}
