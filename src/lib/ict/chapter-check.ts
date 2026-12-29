/*
 * The check at the end of a chapter: a step of the course like a lesson, after the last one and before
 * the next chapter. It keeps its result under "ch1/test" beside the lessons' results. Safe for the browser
 * (no chapter text is imported here).
 */
export const CHECK_SLUG = "test";
export const CHECK_MAX = 30;

export const checkKey = (chapter: number, unit = "ch") => `${unit}${chapter}/${CHECK_SLUG}`;
/** The check that belongs to a chapter, from one of its lessons' keys. */
export const checkBeside = (lessonKey: string) => `${lessonKey.split("/")[0]}/${CHECK_SLUG}`;
/** The chapter number of a check's key, else null (a lesson). */
export const checkChapter = (key: string): number | null => {
  const m = key.match(/^[a-z]+(\d{1,2})\/test$/);
  return m ? Number(m[1]) : null;
};

/**
 * One question from each lesson, then a second one from each and so on up to `max`, kept in lesson order; always the same set.
 * Nothing beyond the syllabus: such lessons and questions stay in the lesson's own test.
 */
export function pickChecks<Q extends { beyond?: boolean }>(all: { extra?: boolean; checks: Q[] }[], max = CHECK_MAX): Q[] {
  const lessons = all.filter((l) => !l.extra).map((l) => ({ checks: l.checks.filter((q) => !q.beyond) }));
  const out: { at: number; q: Q }[] = [];
  const most = Math.max(0, ...lessons.map((l) => l.checks.length));
  for (let round = 0; round < most && out.length < max; round++)
    for (let i = 0; i < lessons.length && out.length < max; i++) {
      const { checks } = lessons[i];
      if (round < checks.length) out.push({ at: i, q: checks[(i + round) % checks.length] });
    }
  return out.sort((a, b) => a.at - b.at).map((x) => x.q);
}

/**
 * The chapter whose check comes before lesson `next` (its key; null when every lesson is done): all its
 * lessons are finished, the check was never tried, and the next chapter hasn't been started.
 */
export function checkDue(chapters: { n: number; keys: string[] }[], next: string | null, done: (key: string) => boolean, tried: (key: string) => boolean): number | null {
  const at = next ? chapters.findIndex((c) => c.keys.includes(next)) : chapters.length;
  const prev = chapters[at - 1];
  if (!prev || !prev.keys.length || !prev.keys.every(done) || tried(prev.keys[0].includes("/") ? checkBeside(prev.keys[0]) : checkKey(prev.n))) return null;
  return chapters[at]?.keys.some(done) ? null : prev.n;
}
