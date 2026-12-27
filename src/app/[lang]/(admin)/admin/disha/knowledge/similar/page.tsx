import { notFound } from "next/navigation";

import { MergeButton } from "@/components/admin/forms/disha-forms";
import { AdminHeader, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { similarLearned } from "@/lib/help/learned";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Similar questions" };

/** Learned answers to much the same question: join them, or correct the one that says something else. */
export default async function SimilarAnswers({ params }: PageProps<"/[lang]/admin/disha/knowledge/similar">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const pairs = await similarLearned();
  const base = `/${lang}/admin/disha/knowledge`;
  return (
    <>
      <AdminHeader title="Similar questions" text="Two answers to one question may contradict each other. Keep the better one: it is then found by both wordings, and the other goes to the trash." />
      {!pairs.length && <Empty>No two live answers are about the same question.</Empty>}
      <div className="flex flex-col gap-4">
        {pairs.map(({ a, b, same }) => (
          <Card key={a.id + b.id}>
            <p className="mb-3 text-sm font-semibold">{same ? "Same answer twice" : "Different answers: check that both are right"}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                [a, b],
                [b, a],
              ].map(([keep, drop]) => (
                <div key={keep!.id} className="flex flex-col gap-2 rounded-2xl border border-border p-4">
                  <Link href={`${base}/${keep!.id}`} className="font-semibold hover:underline">
                    {keep!.question}
                  </Link>
                  <p className="line-clamp-6 whitespace-pre-wrap text-sm text-muted-foreground">{keep!.answers[0]}</p>
                  <p className="text-xs text-muted-foreground">
                    Used {keep!.uses} times, {keep!.helped} helpful, {keep!.unhelpful} not
                  </p>
                  <MergeButton into={keep!.id} from={drop!.id} />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
