import "server-only";

import { kitContent } from "@/lib/course-kit/all";
import { normalize } from "@/lib/help/search";
import { searchTerms } from "@/lib/tutor/rules";

/** The HSC ICT lesson a question belongs to, by its words, or null when none clearly does. Lessons in words only, no AI. */
export async function lessonFor(question: string): Promise<{ key: string; title: string; path: string } | null> {
  const terms = searchTerms(question);
  if (!terms.length) return null;
  const { kit, entries } = await kitContent("ict", true);
  let best: { key: string; title: string; path: string; score: number } | null = null;
  for (const l of await entries()) {
    if (l.kind !== "lesson") continue;
    const title = normalize(l.title);
    const inTitle = terms.filter((t) => title.includes(t)).length;
    if (!inTitle) continue;
    const body = normalize(l.text.body);
    const score = inTitle * 3 + terms.filter((t) => body.includes(t)).length;
    if (!best || score > best.score) best = { key: `${kit.unit}${l.chapter}/${l.path.split("/").at(-1)}`, title: l.title, path: l.path, score };
  }
  // Most of what was asked must be there: one shared common word isn't a match.
  return best && best.score >= 3 + Math.ceil(terms.length / 2) ? { key: best.key, title: best.title, path: best.path } : null;
}
