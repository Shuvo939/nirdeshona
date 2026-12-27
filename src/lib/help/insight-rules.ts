/* What Disha's counts suggest doing (pure, tested in insight-rules.test.ts). Nothing here points at one person: a question counts from three times on. */

export const MIN_ASKED = 3;
export type TopicWeek = { topic: string; n: number; before: number; up: number; down: number; none: number };
export type PageStuck = { page: string; n: number; stuck: number };
export type Rising = { query: string; locale: string; n: number; before: number; answered: boolean };
export type Idea = { kind: "answer" | "topic" | "page" | "course"; text: string; q?: string; locale?: string; topic?: string };

/** Asked at least three times, and at least twice as often as in the same time before. */
export const isRising = (n: number, before: number) => n >= MIN_ASKED && n >= before * 2;

const pct = (a: number, b: number) => Math.round((a / b) * 100);
export const topicLabel = (t: string) => (t === "ict" ? "ICT" : t.charAt(0).toUpperCase() + t.slice(1));

/** What to write or fix next, most useful first. */
export function ideas(d: { open: { query: string; locale: string; n: number }[]; topics: TopicWeek[]; pages: PageStuck[]; rising: Rising[] }): Idea[] {
  const out: Idea[] = [];
  for (const o of d.open.filter((x) => x.n >= MIN_ASKED).slice(0, 5)) out.push({ kind: "answer", text: `Write an answer to “${o.query}”: asked ${o.n} times with none.`, q: o.query, locale: o.locale });
  for (const t of d.topics) {
    const votes = t.up + t.down;
    if (t.topic === "talk" || t.topic === "other") continue;
    if (votes >= 5 && t.down / votes >= 0.4) out.push({ kind: "topic", text: `Look at the answers on ${topicLabel(t.topic)}: ${pct(t.down, votes)}% of ${votes} votes say they didn't help.`, topic: t.topic });
    else if (t.n >= 5 && t.none / t.n >= 0.25) out.push({ kind: "topic", text: `Add help on ${topicLabel(t.topic)}: ${pct(t.none, t.n)}% of its questions had no answer.`, topic: t.topic });
  }
  for (const p of d.pages.filter((x) => x.n >= 5 && x.stuck / x.n >= 0.4).slice(0, 3)) out.push({ kind: "page", text: `Make ${p.page} clearer: ${p.stuck} of ${p.n} questions asked there had no answer or didn't help.` });
  const study = d.topics.find((t) => t.topic === "study");
  if (study && isRising(study.n, study.before) && study.n >= 10) out.push({ kind: "course", text: `Study questions went from ${study.before} to ${study.n}. The questions asked may point to a lesson, a course or a blog post worth making.`, topic: "study" });
  return out.slice(0, 10);
}
