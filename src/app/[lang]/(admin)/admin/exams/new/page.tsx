import { notFound } from "next/navigation";

import { ExamForm } from "@/components/admin/forms/exam-form";
import { AdminHeader } from "@/components/admin/ui";
import { curriculum } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "New exam" };

export default async function NewExam({ params }: PageProps<"/[lang]/admin/exams/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  return (
    <>
      <AdminHeader title="New exam" text="Save it as a draft, add questions, then open it." />
      <ExamForm levels={await curriculum()} base={`/${lang}/admin/exams`} />
    </>
  );
}
