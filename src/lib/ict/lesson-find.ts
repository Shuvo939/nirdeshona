import { normalize } from "@/lib/help/search";
import { searchTerms } from "@/lib/tutor/rules";

import { CHAPTERS } from "./content";
import { lessonText } from "./tutor-rules";

/** The HSC ICT lesson a question belongs to, by its words, or null when none clearly does. Lessons in words only, no AI. */
export function lessonFor(question: string): { title: string; path: string } | null {
  const terms = searchTerms(question);
  if (!terms.length) return null;
  let best: { title: string; path: string; score: number } | null = null;
  for (const c of CHAPTERS)
    for (const l of c.lessons) {
      const title = normalize(l.title);
      const inTitle = terms.filter((t) => title.includes(t)).length;
      if (!inTitle) continue;
      const body = normalize(lessonText(l.blocks));
      const score = inTitle * 3 + terms.filter((t) => body.includes(t)).length;
      if (!best || score > best.score) best = { title: l.title, path: `/ict/${c.slug}/${l.slug}`, score };
    }
  // Most of what was asked must be there: one shared common word isn't a match.
  return best && best.score >= 3 + Math.ceil(terms.length / 2) ? { title: best.title, path: best.path } : null;
}
