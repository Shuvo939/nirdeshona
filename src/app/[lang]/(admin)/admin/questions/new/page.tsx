import { notFound } from "next/navigation";

import { QuestionForm } from "@/components/admin/forms/question-form";
import { blankQuestion } from "@/lib/exam/question-defaults";
import { AdminHeader } from "@/components/admin/ui";
import { curriculum } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "New question" };

export default async function NewQuestion({ params }: PageProps<"/[lang]/admin/questions/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  return (
    <>
      <AdminHeader title="New question" />
      <QuestionForm levels={await curriculum()} initial={blankQuestion()} base={`/${lang}/admin/questions`} />
    </>
  );
}
