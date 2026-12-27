import { notFound } from "next/navigation";

import { SathiAnswerForm } from "@/components/admin/forms/sathi-answer-form";
import { AdminHeader, Card } from "@/components/admin/ui";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "New Disha answer" };

export default async function NewSathiAnswer({ params, searchParams }: PageProps<"/[lang]/admin/disha/knowledge/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const locale = sp(s, "locale") === "en" ? "en" : "bn";
  return (
    <>
      <AdminHeader title="New Disha answer" text="Disha will answer this question (and close ones) with one of these versions, without AI." />
      <Card>
        <SathiAnswerForm base={`/${lang}/admin/disha/knowledge`} preset={{ question: sp(s, "q") ?? "", locale, aliases: (sp(s, "also") ?? "").split("|").filter(Boolean) }} />
      </Card>
    </>
  );
}
