import { notFound } from "next/navigation";

import { ExerciseForm } from "@/components/admin/forms/exercise-form";
import { AdminHeader } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata = { title: "New exercise" };

export default async function NewExercise({ params }: PageProps<"/[lang]/admin/exercises/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  return (
    <>
      <AdminHeader title="New exercise" text="Pick a type, write the content in its short format, check the live preview, then publish." />
      <ExerciseForm base={`/${lang}/admin/exercises`} labels={{ bn: getDict("bn").exercise, en: getDict("en").exercise }} />
    </>
  );
}
