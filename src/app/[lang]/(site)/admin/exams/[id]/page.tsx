import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { ExamActions } from "@/components/admin/forms/exam-actions";
import { ExamForm } from "@/components/admin/forms/exam-form";
import { ExamQuestions } from "@/components/admin/forms/exam-questions";
import { AdminHeader, Badge, Card, Table } from "@/components/admin/ui";
import { sp } from "@/lib/admin/params";
import { curriculum, examResults, getExamAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";

export default async function EditExam({ params, searchParams }: PageProps<"/[lang]/admin/exams/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  await requireRole(lang, "teacher");
  const tab = sp(await searchParams, "tab") ?? "setup";
  const [data, levels] = await Promise.all([getExamAdmin(id), curriculum()]);
  if (!data) notFound();
  const { exam, items, stats } = data;
  const base = `/${lang}/admin/exams`;
  const tabs = [["setup", "Setup"], ["questions", `Questions (${items.length})`], ["results", `Results (${stats.attempts})`]];

  return (
    <>
      <AdminHeader
        title={exam.title}
        text={`${exam.mode} · ${exam.durationMinutes} min${stats.attempts ? ` · avg ${stats.avg?.toFixed(1) ?? "–"}` : ""}`}
        action={<div className="flex items-center gap-2"><Badge value={exam.status} /><Link className="text-sm text-primary" href={`/${exam.locale}/exams/${exam.slug}`} target="_blank">Public page ↗</Link></div>}
      />
      <nav className="mb-4 flex gap-1">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`${base}/${id}?tab=${k}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === k ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}>{label}</Link>
        ))}
      </nav>

      {tab === "setup" && (
        <div className="flex flex-col gap-4">
          <ExamForm key={exam.updatedAt.getTime()} levels={levels} exam={exam} base={base} />
          <ExamActions examId={exam.id} base={base} />
        </div>
      )}

      {tab === "questions" && (
        <ExamQuestions
          examId={exam.id}
          locked={stats.attempts > 0}
          subjectId={exam.subjectId}
          initial={items.map((i) => ({ questionId: i.questionId, type: i.type, stem: i.stem.replace(/[#*_>`]/g, "").slice(0, 200), marks: i.marks, marksOverride: i.marksOverride }))}
        />
      )}

      {tab === "results" && <Results examId={exam.id} />}
    </>
  );
}

async function Results({ examId }: { examId: string }) {
  const rows = await examResults(examId);
  if (rows.length === 0) return <Card><p className="text-sm text-muted-foreground">No attempts yet.</p></Card>;
  return (
    <Table head={["#", "Student", "Score", "Status", "Submitted", "Flags"]}>
      {rows.map(({ attempt, name, email }, i) => (
        <tr key={attempt.id}>
          <td className="px-4 py-3 tabular-nums">{i + 1}</td>
          <td className="px-4 py-3">{name}<p className="text-xs text-muted-foreground">{email}</p></td>
          <td className="px-4 py-3 tabular-nums font-semibold">{attempt.totalScore} / {attempt.maxScore}</td>
          <td className="px-4 py-3"><Badge value={attempt.status} /></td>
          <td className="px-4 py-3 text-xs">{attempt.submittedAt ? formatDate(attempt.submittedAt, "en", true) : "—"}</td>
          <td className="px-4 py-3 text-xs">{attempt.events.filter((e) => e.type === "tab_hidden").length || ""}{attempt.events.some((e) => e.type === "tab_hidden") ? " tab switches" : ""}</td>
        </tr>
      ))}
    </Table>
  );
}
