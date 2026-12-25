import { Download } from "@/components/icons";
import { notFound } from "next/navigation";

import { SurveyResults } from "@/components/surveys/survey-results";
import { AdminHeader, btnGhost, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getSurveyAdmin, surveyResults, textAnswers } from "@/lib/surveys";
import { isText } from "@/lib/surveys/rules";

export const metadata = { title: "Surveys — results" };

const LABELS = { resultsTitle: "Results", resultsNote: "Total answers", average: "Average", textHidden: "" };

/** Totals and the latest written answers of one survey (editor). */
export default async function SurveyResultsAdmin({ params }: PageProps<"/[lang]/admin/surveys/[id]/results">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = /^[0-9a-f-]{36}$/.test(id) ? await getSurveyAdmin(id) : null;
  if (!s) notFound();
  const textQs = s.questions.filter((q) => isText(q.kind));
  const [{ total, results }, texts] = await Promise.all([surveyResults(s), Promise.all(textQs.map(async (q) => [q.id, await textAnswers(s.id, q.id)] as const))]);
  return (
    <>
      <AdminHeader
        title={s.titleEn || s.titleBn}
        text="Choice and rating totals, and the latest 100 written answers per question. The CSV has every answer (no names or accounts)."
        action={
          <div className="flex flex-wrap gap-2">
            <Link className={btnGhost} href={`/${lang}/admin/surveys/${s.id}`}>
              Edit
            </Link>
            <a className={btnGhost} href={`/api/admin/surveys/${s.id}/csv`}>
              <Download className="size-4" /> CSV
            </a>
          </div>
        }
      />
      <Card className="p-6">
        <SurveyResults questions={s.questions} results={results} total={total} lang="en" labels={LABELS} texts={Object.fromEntries(texts)} />
      </Card>
    </>
  );
}
