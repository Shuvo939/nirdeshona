import { ToolGate } from "@/components/course-kit/tool-gate";
import { ICT } from "@/lib/ict/kit";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Workspace } from "@/components/ict/workspace";
import { Crumbs } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { getProject } from "@/lib/ict/progress";
import type { CodeLang } from "@/lib/ict/types";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** A saved project — only its owner sees it. */
export default async function ProjectPage({ params }: PageProps<"/[lang]/ict/code/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(lang, `/${lang}/ict/code/${id}`);
  const p = await getProject(user.id, id);
  if (!p) notFound();
  const L = getDict(lang).ict;
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-4">
      <Crumbs items={[{ label: L.title, href: href(lang, "/ict") }, { label: L.playground, href: href(lang, "/ict/code") }, { label: p.title }]} className="mb-3 max-sm:hidden" />
      <div className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
        <ToolGate course={ICT} tool="playground" locale={lang}>
          <Workspace locale={lang} L={L} project={{ id: p.id, title: p.title, kind: p.kind as CodeLang, files: p.files }} />
        </ToolGate>
      </div>
    </div>
  );
}
