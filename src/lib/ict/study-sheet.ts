import { kitVerdict, type KitCourse } from "@/lib/course-kit/access";
import { allLessons, type KitContent } from "@/lib/course-kit/content";

export type Term = { t: string; e: string; d: string; k: string };
export type SheetPart = { k: string; kind: "formula" | "keys" | "memory" | "tricks"; title: string; items: string[] };
export type StudySheet = { lessons: Record<string, { c: number; title: string; path: string }>; terms: Term[]; parts: SheetPart[] };

/** The lessons' own definitions, formulas, key points, memory aids and tricks, gathered for revision (nothing is written twice). */
export function studySheet(content: KitContent, course: KitCourse): StudySheet {
  const out: StudySheet = { lessons: {}, terms: [], parts: [] };
  const seen = new Set<string>();
  for (const { chapter, lesson, key } of allLessons(content)) {
    if (kitVerdict(content, course, { lesson: key }, "free") !== "open") continue;
    out.lessons[key] = { c: chapter.n, title: lesson.title, path: `${content.kit.path}/${chapter.slug}/${lesson.slug}` };
    for (const b of lesson.blocks) {
      if (b.t === "def" && !seen.has(b.term)) {
        seen.add(b.term);
        out.terms.push({ t: b.term, e: b.en ?? "", d: b.md, k: key });
      }
      if (b.t === "formula") out.parts.push({ k: key, kind: "formula", title: b.title, items: [b.expr] });
      if (b.t === "keys") out.parts.push({ k: key, kind: "keys", title: b.title ?? "", items: b.items });
      if (b.t === "memory") out.parts.push({ k: key, kind: "memory", title: "", items: [b.md] });
      if (b.t === "tricks") out.parts.push({ k: key, kind: "tricks", title: "", items: b.items });
    }
  }
  return out;
}
