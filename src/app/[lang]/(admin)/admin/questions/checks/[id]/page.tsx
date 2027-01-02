import { and, asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CheckEditor } from "@/components/admin/check-editor";
import { EvalSamples, type SampleRow } from "@/components/admin/eval-samples";
import { AdminHeader, btnGhost, Card, Empty } from "@/components/admin/ui";
import { Markdown } from "@/components/content/markdown";
import Link from "@/components/ui/link";
import { getSessionUser, requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { aiEvalSamples } from "@/lib/db/schema";
import { allChecks } from "@/lib/grading/checks";
import { rubricForChecks } from "@/lib/grading/checks-admin";
import { isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { robots: { index: false }, title: "Marking checks" };

export default async function QuestionChecksPage({ params }: PageProps<"/[lang]/admin/questions/checks/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireStaff(lang);
  const [d, me] = await Promise.all([rubricForChecks(id), getSessionUser()]);
  if (!d) notFound();
  const { question: q, rubric } = d;
  const approved = rubric?.checksStatus === "approved";
  const samples = approved
    ? await db
        .select()
        .from(aiEvalSamples)
        .where(and(eq(aiEvalSamples.rubricId, rubric.id), eq(aiEvalSamples.active, true)))
        .orderBy(asc(aiEvalSamples.createdAt))
    : [];
  const rows: SampleRow[] = samples.map((s) => {
    const state = s.final ? "final" : s.second ? "differs" : "second";
    // The first judgement reaches the page only once the second is given.
    return { id: s.id, answer: s.answer, state, mine: s.firstBy === me?.id, first: s.second ? s.first : null, second: s.second };
  });

  return (
    <>
      <AdminHeader title="Marking checks" text={approved ? "Approved: used for marking when grade-v2 is on." : "A draft marks nothing until you approve it."} action={<Link className={btnGhost} href={`/${lang}/admin/questions/checks`}>All questions</Link>} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <Card className="flex flex-col gap-4 self-start text-sm">
          {d.parentStem && (
            <details>
              <summary className="cursor-pointer font-semibold">Passage</summary>
              <Markdown>{d.parentStem}</Markdown>
            </details>
          )}
          <section>
            <h2 className="mb-1 font-semibold">Question ({Number(q.marks)} marks)</h2>
            <Markdown>{q.stem}</Markdown>
          </section>
          {rubric && (
            <>
              <section>
                <h2 className="mb-1 font-semibold">Model answer</h2>
                <Markdown>{rubric.modelAnswer}</Markdown>
              </section>
              {rubric.keyPoints.length > 0 && (
                <section>
                  <h2 className="mb-1 font-semibold">Key points</h2>
                  <ul className="list-disc pl-5">
                    {rubric.keyPoints.map((k, i) => (
                      <li key={i}>{k}</li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </Card>
        <Card>
          {rubric?.criteria.length ? (
            <CheckEditor key={`${rubric.id}-${rubric.checksStatus}`} questionId={q.id} base={rubric.id} marks={Number(q.marks)} criteria={rubric.criteria} status={rubric.checksStatus} />
          ) : (
            <Empty>This question has no marking criteria. Add them in the question editor first.</Empty>
          )}
        </Card>
      </div>
      {approved && (
        <Card className="mt-4">
          <h2 className="font-semibold">Answers for the model test</h2>
          <p className="mb-3 text-sm text-muted-foreground">Two teachers judge each answer on their own. Saving changed checks starts a new version, and answers judged on the old one are no longer shown here.</p>
          <EvalSamples questionId={q.id} checks={allChecks(rubric.criteria)} samples={rows} />
        </Card>
      )}
    </>
  );
}
