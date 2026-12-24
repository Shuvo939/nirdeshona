import { notFound } from "next/navigation";

import { ChapterTests, TemplatePicker } from "@/components/admin/patterns";
import { AdminHeader, Badge, btnGhost, btnPrimary, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { curriculum } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth/session";
import { listPatterns } from "@/lib/exam/patterns";
import { TEMPLATES, totals } from "@/lib/exam/patterns/rules";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Exam patterns" };

/** Exam patterns (P6): saved blueprints, built-in templates and chapter-wise model tests. */
export default async function Patterns({ params }: PageProps<"/[lang]/admin/exams/patterns">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  const [patterns, levels] = await Promise.all([listPatterns(), curriculum()]);
  const base = `/${lang}/admin/exams/patterns`;
  const pick = levels.map((l) => ({ id: l.id, nameEn: l.nameEn, subjects: l.subjects.filter((s) => !s.hidden).map((s) => ({ id: s.id, nameEn: s.nameEn, chapters: s.chapters.map((c) => ({ id: c.id, label: c.label, hidden: c.hidden })) })) }));
  return (
    <>
      <AdminHeader
        title="Exam patterns"
        text="A pattern is an exam's layout: sections from the syllabus, how many questions and marks each, the difficulty mix, time and negative marking. Make a model test from it in one click — the same paper for everyone, or a fresh paper for every attempt."
        action={
          <span className="flex flex-wrap gap-2">
            <Link className={btnGhost} href={`/${lang}/admin/exams`}>
              Exams
            </Link>
            <Link className={btnPrimary} href={`${base}/new`}>
              + Blank pattern
            </Link>
          </span>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="flex flex-col gap-6">
          <div>
            <h2 className="mb-3 text-base font-semibold">Patterns</h2>
            {patterns.length === 0 ? (
              <Empty>No patterns yet. Start from a template below.</Empty>
            ) : (
              <div className="flex flex-col gap-3">
                {patterns.map(({ p, level, exams }) => {
                  const t = totals(p.sections);
                  const unmapped = p.sections.filter((s) => !s.subjectId).length;
                  return (
                    <Link key={p.id} href={`${base}/${p.id}`} className="block rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                      <div className="flex flex-wrap items-start gap-2">
                        <p className="min-w-0 flex-1 font-semibold">{p.name}</p>
                        {p.hidden && <Badge value="hidden" />}
                        {unmapped > 0 && <Badge value="review">{unmapped} section{unmapped > 1 ? "s" : ""} need a subject</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {[level, `${p.sections.length} sections`, `${t.questions} questions`, `${t.marks} marks`, `${p.durationMinutes} min`, p.negativePerWrong ? `−${p.negativePerWrong} per wrong` : null, `${exams} ${exams === 1 ? "exam" : "exams"} made`].filter(Boolean).join(" · ")}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
          <div>
            <h2 className="mb-1 text-base font-semibold">Start from a template</h2>
            <p className="mb-3 text-sm text-muted-foreground">Layouts from recent circulars — check the latest one, then pick the subject for each section.</p>
            <TemplatePicker base={base} templates={TEMPLATES.map((t) => ({ key: t.key, name: t.name, description: t.description }))} />
          </div>
        </section>
        <aside>
          <Card className="flex flex-col gap-3">
            <h2 className="text-base font-semibold">Chapter-wise model tests</h2>
            <p className="text-sm text-muted-foreground">One practice test per chapter of a subject, from its active questions. Chapters with too few questions are listed; chapters that already have one are skipped.</p>
            <ChapterTests levels={pick} />
          </Card>
        </aside>
      </div>
    </>
  );
}
