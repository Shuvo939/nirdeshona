import "server-only";

import { normalize } from "@/lib/help/search";
import { searchTerms } from "@/lib/tutor/rules";

import { kitContent } from "./all";
import type { KitId } from "./kit";

/** The courses that teach a subject (lib/help/chat-subject.ts), the likeliest first. */
export const kitsAbout = (subject: string): KitId[] => (subject === "ict" ? ["ict"] : subject === "english" ? ["eng2", "eng1"] : []);

export type FoundLesson = { kit: KitId; key: string; title: string; path: string };

/** The lesson of these courses a question belongs to, by its words, or null when none clearly does. Lessons in words only, no AI. */
export async function lessonFor(question: string, kits: KitId[] = ["ict"]): Promise<FoundLesson | null> {
  const terms = searchTerms(question);
  if (!terms.length) return null;
  let best: (FoundLesson & { score: number }) | null = null;
  for (const id of kits) {
    const { kit, entries } = await kitContent(id, true);
    for (const l of await entries()) {
      if (l.kind !== "lesson") continue;
      const title = normalize(l.title);
      const inTitle = terms.filter((t) => title.includes(t)).length;
      if (!inTitle) continue;
      const body = normalize(l.text.body);
      const score = inTitle * 3 + terms.filter((t) => body.includes(t)).length;
      if (!best || score > best.score) best = { kit: id, key: `${kit.unit}${l.chapter}/${l.path.split("/").at(-1)}`, title: l.title, path: l.path, score };
    }
  }
  // Most of what was asked must be there: one shared common word isn't a match.
  return best && best.score >= 3 + Math.ceil(terms.length / 2) ? { kit: best.kit, key: best.key, title: best.title, path: best.path } : null;
}
