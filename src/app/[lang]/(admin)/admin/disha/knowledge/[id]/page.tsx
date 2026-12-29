import { notFound } from "next/navigation";
import { z } from "zod";

import { SathiAnswerForm } from "@/components/admin/forms/sathi-answer-form";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { getLearned } from "@/lib/help/learned";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Edit Disha answer" };

export default async function EditSathiAnswer({ params }: PageProps<"/[lang]/admin/disha/knowledge/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  await requireRole(lang, "editor");
  const a = await getLearned(id);
  if (!a) notFound();
  const from = a.source === "admin" ? "Written or edited by an editor" : `Written by AI${a.provider ? ` (${a.provider}${a.model ? ` · ${a.model}` : ""})` : ""}`;
  return (
    <>
      <AdminHeader title="Edit Disha answer" text={`${from} · used ${formatNumber(a.uses, "en")}× · updated ${formatDate(a.updatedAt, "en")}. Saving marks it as an editor's answer.`} />
      {a.note && a.status === "pending" && <Card className="mb-4 text-sm">The check says: {a.note}</Card>}
      <Card>
        <SathiAnswerForm base={`/${lang}/admin/disha/knowledge`} answer={a} />
      </Card>
    </>
  );
}
