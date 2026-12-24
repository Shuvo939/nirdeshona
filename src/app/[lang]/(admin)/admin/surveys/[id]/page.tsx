import { notFound } from "next/navigation";

import { SurveyEditForm } from "@/components/admin/forms/survey-form";
import { AdminHeader, btnGhost } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getSurveyAdmin, responseCount } from "@/lib/surveys";

export const metadata = { title: "Edit survey" };

/** New (`/new`) or edit one survey. */
export default async function SurveyEdit({ params }: PageProps<"/[lang]/admin/surveys/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const isNew = id === "new";
  const s = isNew ? null : /^[0-9a-f-]{36}$/.test(id) ? await getSurveyAdmin(id) : null;
  if (!isNew && !s) notFound();
  const responses = s ? await responseCount(s.id) : 0;
  return (
    <>
      <AdminHeader
        title={s ? "Edit survey" : "New survey"}
        text={s && responses ? `${responses} ${responses === 1 ? "answer" : "answers"} — it can be closed, not deleted.` : undefined}
        action={
          s ? (
            <div className="flex flex-wrap gap-2">
              <Link className={btnGhost} href={`/${lang}/admin/surveys/${s.id}/results`}>
                Results
              </Link>
              <Link className={btnGhost} href={`/${lang}/surveys/${s.slug}`}>
                {s.status === "draft" ? "Preview" : "View"}
              </Link>
            </div>
          ) : undefined
        }
      />
      <SurveyEditForm s={s ?? undefined} base={`/${lang}/admin/surveys`} responses={responses} />
    </>
  );
}
