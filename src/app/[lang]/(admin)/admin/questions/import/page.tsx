import { notFound } from "next/navigation";

import { PackImport } from "@/components/admin/pack-import";
import { QuestionImport } from "@/components/admin/question-import";
import { AdminHeader } from "@/components/admin/ui";
import { curriculum } from "@/lib/admin/queries";
import { requireStaff, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/i18n/config";
import { recentPacks } from "@/lib/packs/write";

export const metadata = { title: "Import questions (CSV)" };

export default async function ImportQuestions({ params }: PageProps<"/[lang]/admin/questions/import">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireStaff(lang);
  const editor = roleAtLeast(me.role, "editor");
  const [levels, packs] = await Promise.all([curriculum(), editor ? recentPacks(db) : Promise.resolve([])]);
  return (
    <>
      <AdminHeader title="Import questions" text="Check the file first — nothing is saved until you press Import." />
      <div className="flex flex-col gap-6">
        {editor && (
          <PackImport lang={lang} recent={packs.map((p) => ({ slug: (p.note ?? "").replace(/^pack:/, ""), title: p.title, questions: p.questions, at: p.at ? new Date(p.at).toISOString() : null }))} />
        )}
        <section>
          <h2 className="mb-2 text-sm font-semibold">Simple list (CSV)</h2>
          <QuestionImport
            backHref={`/${lang}/admin/questions`}
            levels={levels.map((l) => ({ id: l.id, nameEn: l.nameEn, subjects: l.subjects.map((s) => ({ id: s.id, nameEn: s.nameEn })) }))}
          />
        </section>
      </div>
    </>
  );
}
