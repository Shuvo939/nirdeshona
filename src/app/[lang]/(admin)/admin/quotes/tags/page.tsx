import { notFound } from "next/navigation";

import { TagForm } from "@/components/admin/quotes/forms";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { tagList } from "@/lib/quotes/admin";

export const metadata = { title: "Quote tags" };

export default async function QuoteTagsAdmin({ params }: PageProps<"/[lang]/admin/quotes/tags">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const tags = await tagList();
  return (
    <>
      <AdminHeader title="Quote tags" text="What a quote is about, beside its topic. Readers never see them: search and &quot;For you&quot; use them." />
      <Card className="mb-6"><h2 className="mb-3 font-semibold">New tag</h2><TagForm key={tags.length} /></Card>
      <ul className="grid gap-3 max-sm:gap-px md:grid-cols-2">
        {tags.map((t) => (
          <li key={t.slug} className="rounded-2xl bg-card p-4 shadow-soft">
            <details>
              <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm"><span><b>{t.nameBn}</b> · {t.nameEn}</span><span className="tabular-nums text-muted-foreground">{t.n} quotes</span></summary>
              <div className="mt-4"><TagForm t={t} /></div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
