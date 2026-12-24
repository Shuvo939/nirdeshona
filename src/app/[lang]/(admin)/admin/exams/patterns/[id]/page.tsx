import { notFound } from "next/navigation";

import { GeneratePanel, PatternEditor } from "@/components/admin/patterns";
import { AdminHeader, btnGhost } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { curriculum } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { getPattern, sectionSupply } from "@/lib/exam/patterns";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Edit exam pattern" };

/** Edit a pattern (or start a blank one at /new) and make exams from it. */
export default async function PatternPage({ params }: PageProps<"/[lang]/admin/exams/patterns/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const isNew = id === "new";
  if (!isNew && !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [p, levels] = await Promise.all([isNew ? null : getPattern(id), curriculum()]);
  if (!isNew && !p) notFound();
  const supply = p ? await sectionSupply(p.sections) : null;
  const base = `/${lang}/admin/exams/patterns`;
  const pick = levels.map((l) => ({ id: l.id, nameEn: l.nameEn, subjects: l.subjects.filter((s) => !s.hidden).map((s) => ({ id: s.id, nameEn: s.nameEn, chapters: s.chapters.map((c) => ({ id: c.id, label: c.label, hidden: c.hidden })) })) }));
  const initial = p
    ? { id: p.id, name: p.name, description: p.description, levelId: p.levelId, sections: p.sections, durationMinutes: p.durationMinutes, negativePerWrong: p.negativePerWrong, preset: p.preset, passPercent: p.passPercent, locale: p.locale as "bn" | "en", hidden: p.hidden }
    : { name: "", description: null, levelId: null, sections: [{ title: "Section 1", subjectId: null, chapterId: null, count: 25, marks: 1, mix: null }], durationMinutes: 30, negativePerWrong: null, preset: "normal" as const, passPercent: 33, locale: "bn" as const, hidden: false };
  const ready = !!p && p.sections.length > 0 && p.sections.every((s) => s.subjectId);
  return (
    <>
      <AdminHeader title={p ? p.name : "New pattern"} text={p?.template ? "Started from a built-in template. Check the latest circular before relying on it." : undefined} action={<Link className={btnGhost} href={base}>All patterns</Link>} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <PatternEditor key={p?.updatedAt.getTime() ?? "new"} initial={initial} levels={pick} base={base} supply={supply} />
        <aside>
          {p && ready ? (
            <GeneratePanel patternId={p.id} name={p.name} examsBase={`/${lang}/admin/exams`} />
          ) : (
            <p className="rounded-3xl bg-card p-5 text-sm text-muted-foreground shadow-soft">{p ? "Pick a subject for every section and save — then you can make exams from this pattern." : "Save the pattern first."}</p>
          )}
        </aside>
      </div>
    </>
  );
}
