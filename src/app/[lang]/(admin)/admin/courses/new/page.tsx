import { notFound } from "next/navigation";

import { CourseForm } from "@/components/admin/forms/course-form";
import { AdminHeader } from "@/components/admin/ui";
import { curriculum } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "New course" };

export default async function NewCourse({ params }: PageProps<"/[lang]/admin/courses/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const levels = await curriculum();
  return (
    <>
      <AdminHeader title="New course" text="Save as a draft, then add modules and lessons, then publish." />
      <CourseForm levels={levels} base={`/${lang}/admin/courses`} />
    </>
  );
}
