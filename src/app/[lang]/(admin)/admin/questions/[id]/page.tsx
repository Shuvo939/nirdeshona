import { notFound } from "next/navigation";

import { QuestionForm } from "@/components/admin/forms/question-form";
import { QuestionHistory, QuestionReports } from "@/components/admin/question-extras";
import { AdminHeader, Badge } from "@/components/admin/ui";
import { toInitial } from "@/lib/admin/question-initial";
import { curriculum, getQuestionFull } from "@/lib/admin/queries";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { openReportsOf, revisionsOf, sourcesOf } from "@/lib/exam/bank";
import { isLocale } from "@/lib/i18n/config";

export default async function EditQuestion({ params }: PageProps<"/[lang]/admin/questions/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await requireRole(lang, "teacher");
  const [q, levels, sources, revisions, reports] = await Promise.all([getQuestionFull(id), curriculum(), sourcesOf(id), revisionsOf(id), openReportsOf(id)]);
  if (!q) notFound();
  return (
    <>
      <AdminHeader title="Edit question" text={q.rubricVersions > 1 ? `Rubric version ${q.rubricVersions}` : undefined} action={<Badge value={q.status} />} />
      {reports.length > 0 && (
        <div className="mb-5">
          <QuestionReports questionId={q.id} reports={reports} canResolve={roleAtLeast(user.role, "editor")} />
        </div>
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
