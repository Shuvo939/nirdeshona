import { notFound } from "next/navigation";

import { QuestionImport } from "@/components/admin/question-import";
import { AdminHeader } from "@/components/admin/ui";
import { curriculum } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export default async function ImportQuestions({ params }: PageProps<"/[lang]/admin/questions/import">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const levels = await curriculum();
  return (
    <>
      <AdminHeader title="Import questions (CSV)" text="Check the file first — nothing is saved until you press Import." />
      <QuestionImport
        backHref={`/${lang}/admin/questions`}
        levels={levels.map((l) => ({ id: l.id, nameEn: l.nameEn, subjects: l.subjects.map((s) => ({ id: s.id, nameEn: s.nameEn })) }))}
      />
    </>
  );
}
