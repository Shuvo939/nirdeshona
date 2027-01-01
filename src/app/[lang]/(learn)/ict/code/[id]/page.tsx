import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ToolGate } from "@/components/course-kit/tool-gate";
import { OpenStudio } from "@/components/ict/studio/open";
import { requireUser } from "@/lib/auth/session";
import { kitAsk } from "@/lib/course-kit/access";
import { kitContent } from "@/lib/course-kit/all";
import { getProject } from "@/lib/ict/progress";
import { isKind } from "@/lib/ict/studio";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

/** A saved project in the code studio; only its owner sees it. */
export default async function ProjectPage({ params }: PageProps<"/[lang]/ict/code/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(lang, `/${lang}/ict/code/${id}`);
  const p = await getProject(user.id, id);
  if (!p || !isKind(p.kind)) notFound();
  const course = await kitContent("ict");
  const studio = <OpenStudio locale={lang} L={getDict(lang).ict} project={{ id: p.id, title: p.title, kind: p.kind, files: p.files }} />;
  // Answered here, on a page that is the learner's alone: kept for use without internet, it then opens without asking again.
  if ((await kitAsk(course, user.id, { tool: "playground" })).verdict === "open") return studio;
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-4">
      <ToolGate course={course} tool="playground" locale={lang}>
        {studio}
      </ToolGate>
    </div>
  );
}
