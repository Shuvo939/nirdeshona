import { notFound } from "next/navigation";

import { QuestionForm } from "@/components/admin/forms/question-form";
import { AdminHeader, Badge } from "@/components/admin/ui";
import { toInitial } from "@/lib/admin/question-initial";
import { curriculum, getQuestionFull } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export default async function EditQuestion({ params }: PageProps<"/[lang]/admin/questions/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  await requireRole(lang, "teacher");
  const [q, levels] = await Promise.all([getQuestionFull(id), curriculum()]);
  if (!q) notFound();
  return (
    <>
      <AdminHeader title="Edit question" text={q.rubricVersions > 1 ? `Rubric version ${q.rubricVersions}` : undefined} action={<Badge value={q.status} />} />
      <QuestionForm key={`${q.id}-${q.updatedAt.getTime()}`} levels={levels} initial={toInitial(q)} base={`/${lang}/admin/questions`} usedIn={q.usedIn} />
    </>
  );
}
