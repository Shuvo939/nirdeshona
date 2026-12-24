import { notFound } from "next/navigation";

import { QuestionForm } from "@/components/admin/forms/question-form";
import { QuestionHistory, QuestionReports } from "@/components/admin/question-extras";
import { AdminHeader, Badge, Card } from "@/components/admin/ui";
import { toInitial } from "@/lib/admin/question-initial";
import { curriculum, getQuestionFull } from "@/lib/admin/queries";
import { canEditQuestion } from "@/lib/auth/ownership";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { openReportsOf, revisionsOf, sourcesOf } from "@/lib/exam/bank";
import { isLocale } from "@/lib/i18n/config";
import { aiMetaOf } from "@/lib/qgen";

export const metadata = { title: "Edit question" };

const VERDICT: Record<string, string> = {
  agree: "The second model got the same answer and found no issues.",
  unsure: "The second model got the same answer but was unsure or noted issues.",
  disagree: "The second model chose a different answer — check the key.",
  skipped: "An easy question outside the verification sample.",
  none: "No verification answer.",
};

export default async function EditQuestion({ params }: PageProps<"/[lang]/admin/questions/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await requireRole(lang, "teacher");
  const [q, levels, sources, revisions, reports, ai] = await Promise.all([getQuestionFull(id), curriculum(), sourcesOf(id), revisionsOf(id), openReportsOf(id), aiMetaOf(id)]);
  if (!q || !(await canEditQuestion(user, q.id))) notFound();
  return (
    <>
      <AdminHeader title="Edit question" text={q.rubricVersions > 1 ? `Rubric version ${q.rubricVersions}` : undefined} action={<Badge value={q.status} />} />
      {reports.length > 0 && (
        <div className="mb-5">
          <QuestionReports questionId={q.id} reports={reports} canResolve={roleAtLeast(user.role, "editor")} />
        </div>
      )}
      {ai && (
        <Card className="mb-5 flex flex-col gap-1 p-4 text-sm">
          <p className="font-semibold">
            Written by the AI factory · <Badge value={ai.verdict === "agree" ? "verified" : ai.verdict === "disagree" ? "rejected" : "review"}>{ai.verdict}</Badge>
          </p>
          <p className="text-muted-foreground">{VERDICT[ai.verdict] ?? ai.verdict}{ai.confidence !== null ? ` Confidence ${Math.round(ai.confidence * 100)}%.` : ""}</p>
          {ai.notes && <p className="rounded-xl bg-warning-soft px-3 py-2 text-warning">{ai.notes}</p>}
          <p className="text-xs text-muted-foreground">
            {ai.provider} / {ai.model} · {ai.promptVersion}{ai.verifierModel ? ` · checked by ${ai.verifierProvider} / ${ai.verifierModel}` : ""} · passed: {ai.checks.join(", ").replaceAll("_", " ") || "—"}
          </p>
        </Card>
      )}
      <QuestionForm key={`${q.id}-${q.updatedAt.getTime()}`} levels={levels} initial={toInitial(q, sources)} base={`/${lang}/admin/questions`} usedIn={q.usedIn} />
      {revisions.length > 0 && (
        <div className="mt-5 xl:max-w-[calc(100%-340px)]">
          <QuestionHistory revisions={revisions} />
        </div>
      )}
    </>
  );
}
