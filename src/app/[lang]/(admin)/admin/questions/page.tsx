import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { QuestionList } from "@/components/admin/question-list";
import { FilterBar } from "@/components/admin/filter-bar";
import { FilterSearch, FilterSelect } from "@/components/admin/filter-fields";
import { AdminHeader, btnGhost, btnPrimary, Empty, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { curriculum, listQuestionsAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { QUESTION_STATUSES, QUESTION_TYPES, TYPE_LABELS } from "@/lib/exam/question-input";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Question bank" };

export default async function QuestionsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/questions">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const s = await searchParams;
  const f = { levelId: sp(s, "level"), subjectId: sp(s, "subject"), type: sp(s, "type"), status: sp(s, "status"), q: sp(s, "q"), job: sp(s, "job"), page: pageOf(s) };
  const [{ rows, pages }, levels] = await Promise.all([listQuestionsAdmin(f), curriculum()]);
  const subjects = levels.find((l) => l.id === f.levelId)?.subjects ?? [];
  const base = `/${lang}/admin/questions`;
  return (
    <>
      <AdminHeader title="Question bank" text="Every question, reusable across exams." action={<span className="flex flex-wrap gap-2"><Link className={btnGhost} href={`${base}/import`}>Import CSV</Link><Link className={btnPrimary} href={`${base}/new`}>+ New question</Link></span>} />
      {f.job && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-secondary px-4 py-2 text-sm">
          Showing the questions of one AI factory job. <Link className="font-semibold underline" href={base}>Show all</Link>
        </p>
      )}
      <FilterBar>
        <FilterSearch value={f.q} placeholder="Search question text" />
        <FilterSelect name="level" value={f.levelId} label="Level" clears="subject">
          <option value="">All levels</option>
          {levels.map((l) => <option key={l.id} value={l.id}>{l.nameEn}</option>)}
        </FilterSelect>
        <FilterSelect name="subject" value={f.subjectId} label="Subject" disabled={!f.levelId}>
          <option value="">All subjects</option>
          {subjects.map((x) => <option key={x.id} value={x.id}>{x.nameEn}</option>)}
        </FilterSelect>
        <FilterSelect name="type" value={f.type} label="Type">
          <option value="">All types</option>
          {QUESTION_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </FilterSelect>
        <FilterSelect name="status" value={f.status} label="Status">
          <option value="">In use</option>
          <option value="all">Any status</option>
          {QUESTION_STATUSES.map((x) => <option key={x} value={x}>{x.replace("_", " ")}</option>)}
          <option value="reported">reported by readers</option>
          <option value="no_criteria">active, no marking criteria</option>
        </FilterSelect>
      </FilterBar>
      {rows.length === 0 ? (
        <Empty>No questions yet.</Empty>
      ) : (
        <QuestionList
          base={base}
          rows={rows.map((r) => ({
            id: r.id,
            stem: r.stem.replace(/[#*_>`]/g, "").slice(0, 160),
            parts: r.parts,
            typeLabel: TYPE_LABELS[r.type],
            evaluation: r.evaluation,
            level: r.level,
            subject: r.subject,
            totalMarks: r.totalMarks,
            status: r.status,
            reports: r.reports,
            pastPaper: r.pastPaper,
          }))}
        />
      )}
      <Pager page={f.page} pages={pages} hrefFor={(p) => qs(base, { q: f.q, level: f.levelId, subject: f.subjectId, type: f.type, status: f.status, job: f.job, page: p })} />
    </>
  );
}
