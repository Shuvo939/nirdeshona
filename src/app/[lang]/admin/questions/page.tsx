import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, input, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { curriculum, listQuestionsAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { QUESTION_TYPES, TYPE_LABELS } from "@/lib/exam/question-input";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export default async function QuestionsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/questions">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const s = await searchParams;
  const f = { levelId: sp(s, "level"), subjectId: sp(s, "subject"), type: sp(s, "type"), status: sp(s, "status"), q: sp(s, "q"), page: pageOf(s) };
  const [{ rows, hasNext }, levels] = await Promise.all([listQuestionsAdmin(f), curriculum()]);
  const subjects = levels.find((l) => l.id === f.levelId)?.subjects ?? [];
  const base = `/${lang}/admin/questions`;
  return (
    <>
      <AdminHeader title="Question bank" text="Every question, reusable across exams." action={<Link className={btnPrimary} href={`${base}/new`}>+ New question</Link>} />
      <form method="get" className="mb-4 grid gap-2 sm:grid-cols-6">
        <input name="q" defaultValue={f.q} placeholder="Search question text" className={cn(input, "sm:col-span-2")} />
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
            {["draft", "review", "active", "retired"].map((x) => <option key={x}>{x}</option>)}
          </select>
          <button className={btnGhost}>Filter</button>
        </div>
      </form>
      {rows.length === 0 ? <Empty>No questions yet.</Empty> : (
        <Table head={["Question", "Type", "Level · Subject", "Marks", "Status"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-muted/40">
              <td className="max-w-md px-4 py-3">
                <Link href={`${base}/${r.id}`} className="line-clamp-2 font-medium hover:text-primary">{r.stem.replace(/[#*_>`]/g, "").slice(0, 160)}</Link>
                {r.parts > 0 && <p className="text-xs text-muted-foreground">{r.parts} parts</p>}
              </td>
              <td className="px-4 py-3 text-xs">{TYPE_LABELS[r.type]}<br /><span className="text-muted-foreground">{r.evaluation}</span></td>
              <td className="px-4 py-3 text-xs">{r.level ?? "—"}<br />{r.subject ?? ""}</td>
              <td className="px-4 py-3 tabular-nums">{r.totalMarks}</td>
              <td className="px-4 py-3"><Badge value={r.status} /></td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={f.page} hasNext={hasNext} hrefFor={(p) => qs(base, { q: f.q, level: f.levelId, subject: f.subjectId, type: f.type, status: f.status, page: p })} />
    </>
  );
}
