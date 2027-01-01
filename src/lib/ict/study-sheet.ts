import { kitVerdict, type KitCourse } from "@/lib/course-kit/access";
import type { SheetPiece } from "@/lib/course-kit/sheet";
import { allLessons, type KitContent } from "@/lib/course-kit/content";

export type Term = SheetPiece["terms"][number] & { k: string };
export type SheetPart = { k: string; kind: "formula" | "keys" | "memory" | "tricks"; title: string; items: string[] };
export type StudySheet = { lessons: Record<string, { c: number; /** The chapter's title. */ u: string; title: string; path: string }>; terms: Term[]; parts: SheetPart[] };

/** The lessons' own definitions, formulas, key points, memory aids and tricks, gathered for revision (nothing is written twice). */
export async function studySheet(content: KitContent, course: KitCourse): Promise<StudySheet> {
  const pieces = await content.sheet();
  const out: StudySheet = { lessons: {}, terms: [], parts: [] };
  const seen = new Set<string>();
  for (const { chapter, lesson, key } of allLessons(content)) {
    if (kitVerdict(content, course, { lesson: key }, "free") !== "open") continue;
    out.lessons[key] = { c: chapter.n, u: chapter.title, title: lesson.title, path: `${content.kit.path}/${chapter.slug}/${lesson.slug}` };
    for (const x of pieces[key]?.terms ?? [])
      if (!seen.has(x.t)) {
        seen.add(x.t);
        out.terms.push({ ...x, k: key });
      }
    for (const p of pieces[key]?.parts ?? []) out.parts.push({ k: key, ...p });
  }
  return out;
}
