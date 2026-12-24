import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { ExamActions } from "@/components/admin/forms/exam-actions";
import { ExamCompetition } from "@/components/admin/forms/exam-competition";
import { ExamForm } from "@/components/admin/forms/exam-form";
import { ExamQuestions } from "@/components/admin/forms/exam-questions";
import { ExamSlots } from "@/components/admin/forms/exam-slots";
import { AdminHeader, Badge, Card, Table } from "@/components/admin/ui";
import { sp } from "@/lib/admin/params";
import { curriculum, examResults, getExamAdmin } from "@/lib/admin/queries";
import { ownsOrEditor } from "@/lib/auth/ownership-rules";
import { requireRole } from "@/lib/auth/session";
import { listSlots } from "@/lib/exam/slots";
import { entriesForStaff } from "@/lib/exam/competition";
import { institutionName, staffInstitutions } from "@/lib/institutions";
import { issueReadyAt } from "@/lib/exam/competition-rules";
import { formatDate, formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { sheetFileName } from "@/lib/exam/result-sheet";

export const metadata = { title: "Edit exam" };

export default async function EditExam({ params, searchParams }: PageProps<"/[lang]/admin/exams/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await requireRole(lang, "teacher");
  const query = await searchParams;
  const tab = sp(query, "tab") ?? "setup";
  // Sections the pattern generator could not fill (from /admin/exams/patterns).
  const short = sp(query, "short");
  const [data, levels] = await Promise.all([getExamAdmin(id), curriculum()]);
  if (!data || !ownsOrEditor(user, data.exam.createdBy)) notFound();
  const { exam, items, stats } = data;
  const live = exam.mode === "live" && tab === "setup";
  const [slots, entries, myInsts, linked] = await Promise.all([
    live ? listSlots(exam.id) : [],
    live && exam.competition ? entriesForStaff(exam.id) : [],
    live && exam.competition ? staffInstitutions(user.id) : [],
    institutionName(exam.institutionId),
  ]);
  // The linked institution stays in the picker even when this teacher isn't one of its staff.
  const instOptions = linked && exam.institutionId && !myInsts.some((i) => i.id === exam.institutionId) ? [{ id: exam.institutionId, name: linked.name }, ...myInsts] : myInsts;
  const ready = issueReadyAt(exam);
  // datetime-local values in Dhaka time.
  const dhaka = (d: Date) => new Date(d.getTime() + 6 * 3600_000).toISOString().slice(0, 16);
  const base = `/${lang}/admin/exams`;
  // Full results sheet in the exam's own language: every entrant, best attempt, certificate.
  const sl: Locale = isLocale(exam.locale) ? exam.locale : "bn";
  const C = getDict(sl).exams.comp;
  const num = (x: number) => formatNumber(x, sl);
  const sheet = entries.length
    ? {
        locale: sl,
        title: exam.title,
        lines: [C.entrants.replace("{n}", num(entries.length))],
        columns: [
          { label: C.rank, width: 6, align: "center" as const },
          { label: C.name, width: 22 },
          { label: C.instCol, width: 24 },
          { label: C.grade, width: 10 },
          { label: C.score, width: 11, align: "right" as const },
          { label: C.serialCol, width: 27 },
        ],
        rows: entries.map((e) => [
          e.rank === null ? "—" : num(e.rank),
          e.full_name,
          e.institution,
          e.grade ?? "",
          e.score === null ? "—" : `${num(Number(e.score))}/${num(Number(e.max_score))}`,
          e.serial ?? "—",
        ]),
        footer: C.pdfFooter.replace("{d}", new Intl.DateTimeFormat(sl === "bn" ? "bn-BD" : "en-GB", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(new Date())),
        fileName: sheetFileName(exam.title, "results"),
        labels: { download: "Results PDF", busy: "Making PDF…", failed: "Couldn't make the PDF.", page: C.pdfPage },
      }
    : undefined;
  const tabs = [["setup", "Setup"], ["questions", `Questions (${items.length})`], ["results", `Results (${stats.attempts})`]];

  return (
    <>
      <AdminHeader
        title={exam.title}
        text={`${exam.mode} · ${exam.durationMinutes} min${stats.attempts ? ` · avg ${stats.avg?.toFixed(1) ?? "–"}` : ""}`}
        action={<div className="flex items-center gap-2"><Badge value={exam.status} /><Link className="text-sm text-primary" href={`/${exam.locale}/exams/${exam.slug}`} target="_blank">Public page ↗</Link></div>}
      />
      {short && (
        <p className="mb-4 rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning">
          Made from the pattern, but some sections have too few active questions (found / wanted): {short}. Add or publish questions, then pick them under Questions.
        </p>
      )}
      {exam.drawPlan && exam.drawPlan.length > 0 && tab === "setup" && (
        <p className="mb-4 rounded-2xl bg-secondary px-4 py-3 text-sm">
          Fresh paper per attempt: each section draws {exam.drawPlan.join(" + ")} questions from its pool ({exam.drawPlan.reduce((a, b) => a + b, 0)} in all).
        </p>
      )}
      <nav className="mb-4 flex gap-1">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`${base}/${id}?tab=${k}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === k ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}>{label}</Link>
        ))}
      </nav>

      {tab === "setup" && (
        <div className="flex flex-col gap-4">
          <ExamForm key={exam.updatedAt.getTime()} levels={levels} exam={exam} base={base} />
          {exam.mode === "live" && (
            <ExamSlots
              examId={exam.id}
              window={exam.startsAt && exam.endsAt ? { start: dhaka(exam.startsAt), end: dhaka(exam.endsAt) } : null}
              slots={slots.map((x) => ({ id: x.id, when: `${dhaka(x.startsAt).replace("T", " ")} – ${dhaka(x.endsAt).replace("T", " ")}`, capacity: x.capacity, booked: x.booked, started: x.startsAt <= new Date() }))}
            />
          )}
          {exam.mode === "live" && (
            <ExamCompetition
              key={`${exam.competition}-${exam.meritCount}`}
              examId={exam.id}
              meritHref={`/${exam.locale}/exams/${exam.slug}/merit`}
              on={exam.competition}
              meritCount={exam.meritCount}
              sheet={sheet}
              joinCode={exam.joinCode}
              institutionId={exam.institutionId}
              institutions={instOptions}
              lang={exam.locale}
              readyAt={ready && ready > new Date() ? dhaka(ready).replace("T", " ") : null}
              entries={entries.map((e) => ({
                userId: e.user_id,
                name: e.full_name,
                phone: e.phone,
                institution: e.institution,
                grade: e.grade,
                email: e.email,
                score: e.score === null ? null : Number(e.score),
                maxScore: e.max_score === null ? null : Number(e.max_score),
                status: e.status,
                rank: e.rank,
                kind: e.kind,
                serial: e.serial,
              }))}
            />
          )}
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
