import { notFound } from "next/navigation";

import { SathiAnswerForm } from "@/components/admin/forms/sathi-answer-form";
import { AdminHeader, Card } from "@/components/admin/ui";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "New Sathi answer" };

export default async function NewSathiAnswer({ params, searchParams }: PageProps<"/[lang]/admin/sathi/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const locale = sp(s, "locale") === "en" ? "en" : "bn";
  return (
    <>
      <AdminHeader title="New Sathi answer" text="Sathi will answer this question (and close ones) with one of these versions, without AI." />
      <Card>
        <SathiAnswerForm base={`/${lang}/admin/sathi`} preset={{ question: sp(s, "q") ?? "", locale }} />
      </Card>
    </>
  );
}
