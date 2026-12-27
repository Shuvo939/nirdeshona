import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { QuestionList } from "@/components/admin/question-list";
import { AdminHeader, btnGhost, btnPrimary, Empty, input, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { curriculum, listQuestionsAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { QUESTION_STATUSES, QUESTION_TYPES, TYPE_LABELS } from "@/lib/exam/question-input";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Question bank" };

export default async function QuestionsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/questions">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const s = await searchParams;
  const f = { levelId: sp(s, "level"), subjectId: sp(s, "subject"), type: sp(s, "type"), status: sp(s, "status"), q: sp(s, "q"), job: sp(s, "job"), page: pageOf(s) };
  const [{ rows, hasNext }, levels] = await Promise.all([listQuestionsAdmin(f), curriculum()]);
  const subjects = levels.find((l) => l.id === f.levelId)?.subjects ?? [];
  const base = `/${lang}/admin/questions`;
  return (
    <>
      <AdminHeader title="Question bank" text="Every question, reusable across exams." action={<span className="flex flex-wrap gap-2"><Link className={btnGhost} href={`${base}/review`}>Review queue</Link><Link className={btnGhost} href={`${base}/papers`}>Past papers</Link><Link className={btnGhost} href={`${base}/factory`}>AI factory</Link><Link className={btnGhost} href={`${base}/duplicates`}>Duplicates</Link><Link className={btnGhost} href={`${base}/import`}>Import CSV</Link><Link className={btnPrimary} href={`${base}/new`}>+ New question</Link></span>} />
      {f.job && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-secondary px-4 py-2 text-sm">
          Showing the questions of one AI factory job. <Link className="font-semibold underline" href={base}>Show all</Link>
        </p>
      )}
      <form method="get" className="mb-4 grid gap-2 sm:grid-cols-6">
        <input name="q" defaultValue={f.q} placeholder="Search question text" className={cn(input, "sm:col-span-2")} />
        <VoiceButton />
        <select name="level" defaultValue={f.levelId ?? ""} className={input}>
          <option value="">All levels</option>
          {levels.map((l) => <option key={l.id} value={l.id}>{l.nameEn}</option>)}
        </select>
        <select name="subject" defaultValue={f.subjectId ?? ""} className={input} disabled={!f.levelId}>
          <option value="">All subjects</option>
          {subjects.map((x) => <option key={x.id} value={x.id}>{x.nameEn}</option>)}
        </select>
        <select name="type" defaultValue={f.type ?? ""} className={input}>
          <option value="">All types</option>
          {QUESTION_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>
        <div className="flex gap-2">
          <select name="status" defaultValue={f.status ?? ""} className={input}>
            <option value="">Any</option>
            {QUESTION_STATUSES.map((x) => <option key={x} value={x}>{x.replace("_", " ")}</option>)}
            <option value="reported">reported by readers</option>
            <option value="no_criteria">active, no marking criteria</option>
          </select>
          <button className={btnGhost}>Filter</button>
        </div>
      </form>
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
      <Pager page={f.page} hasNext={hasNext} hrefFor={(p) => qs(base, { q: f.q, level: f.levelId, subject: f.subjectId, type: f.type, status: f.status, job: f.job, page: p })} />
    </>
  );
}
