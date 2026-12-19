import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudioQuestionForm } from "@/components/studio/question-editor";
import { PageHero } from "@/components/ui/page-hero";
import { toInitial } from "@/lib/admin/question-initial";
import { getQuestionFull } from "@/lib/admin/queries";
import { instructorsPublishQuestions } from "@/lib/auth/capacity";
import { canEditQuestion } from "@/lib/auth/ownership";
import { sourcesOf } from "@/lib/exam/bank";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { STUDIO_PART_TYPES, STUDIO_TYPES, studioCurriculum } from "@/lib/studio";
import { requireTeacher } from "@/lib/studio/guard";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function EditStudioQuestion({ params }: PageProps<"/[lang]/dashboard/studio/questions/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await requireTeacher(lang, `/${lang}/dashboard/studio/questions/${id}`);
  const [q, sources] = await Promise.all([getQuestionFull(id), sourcesOf(id)]);
  if (!q || !(await canEditQuestion(user, q.id))) notFound();
  const t = getDict(lang);
  const Q = t.studio.q;
  const crumbs = [{ label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: Q.myQuestions, href: href(lang, "/dashboard/studio/questions") }, { label: Q.editQ }];
  // Kinds Studio edits; gap tables, flow charts and passages with other part types stay in the console's full editor.
  const tableLike = !!q.display && q.display.kind !== "cloze" && !(q.type === "matching" && q.display.kind === "order");
  const otherParts = q.type === "comprehension" && q.parts.some((p) => !(STUDIO_PART_TYPES as readonly string[]).includes(p.type) || p.display);
  if (!(STUDIO_TYPES as readonly string[]).includes(q.type) || tableLike || otherParts) {
    return (
      <>
        <PageHero title={Q.editQ} crumbs={crumbs} />
        <div className="mx-3 flex flex-col items-start gap-3 rounded-3xl bg-card p-5 shadow-soft sm:mx-4 lg:mx-0">
          <p className="text-sm text-muted-foreground">{Q.unsupported}</p>
        </div>
      </>
    );
  }
  const [levels, canPublish] = await Promise.all([studioCurriculum(lang), instructorsPublishQuestions(user)]);
  return (
    <>
      <PageHero title={Q.editQ} crumbs={crumbs}>
        <span className="mt-4 inline-flex rounded-full bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">{Q.status[q.status as keyof typeof Q.status] ?? q.status}</span>
      </PageHero>
      <div className="px-4 lg:px-0">
        <StudioQuestionForm key={`${q.id}-${q.updatedAt.getTime()}`} L={Q} levels={levels} initial={toInitial(q, sources)} base={`/${lang}/dashboard/studio/questions`} canPublish={canPublish} />
      </div>
    </>
  );
}
