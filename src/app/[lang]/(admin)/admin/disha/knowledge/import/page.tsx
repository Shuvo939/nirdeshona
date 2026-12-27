import { notFound } from "next/navigation";

import { ImportAnswers } from "@/components/admin/forms/disha-forms";
import { AdminHeader, btnGhost, Card } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Import Disha answers" };

export default async function ImportPage({ params }: PageProps<"/[lang]/admin/disha/knowledge/import">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  return (
    <>
      <AdminHeader
        title="Import or export answers"
        text="Many answers at once, as a CSV file."
        action={
          // eslint-disable-next-line @next/next/no-html-link-for-pages -- a file from the API, not a page
          <a href="/api/admin/disha/export" className={btnGhost}>
            Download all answers
          </a>
        }
      />
      <Card>
        <p className="mb-4 max-w-2xl text-sm text-muted-foreground">
          The first row names the columns: <b className="text-foreground">question</b>, <b className="text-foreground">answer</b>, and if you like answer_2, answer_3, language (bn or en), kind (help or study), keywords and aliases (separated by |). A question Disha already
          has an answer to is left alone.
        </p>
        <ImportAnswers />
      </Card>
    </>
  );
}
