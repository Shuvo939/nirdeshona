import { notFound } from "next/navigation";

import { QuoteTabs } from "@/components/admin/quotes/quote-tabs";
import { AuthorForm, MergeAuthor } from "@/components/admin/quotes/forms";
import { AdminHeader, btnGhost, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { authorNames, authorRow } from "@/lib/quotes/admin";

export const metadata = { title: "Quote author" };

export default async function QuoteAuthorEdit({ params }: PageProps<"/[lang]/admin/quotes/authors/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const base = `/${lang}/admin/quotes`;
  const isNew = id === "new";
  const a = isNew ? null : /^[0-9a-f-]{36}$/.test(id) ? await authorRow(id) : null;
  if (!isNew && !a) notFound();
  const all = a && !a.mergedInto ? await authorNames() : [];
  return (
    <>
      <AdminHeader title={a ? a.nameEn || a.nameBn : "New author"} text={a?.mergedInto ? "Joined with another author: this address leads there." : undefined} action={a && <Link href={`/${lang}/quotes/authors/${a.slug}`} className={btnGhost}>See the page</Link>} tabs={<QuoteTabs lang={lang} on="/authors" />} />
      <Card><AuthorForm key={a?.id ?? "new"} a={a ?? undefined} base={base} /></Card>
      {a && !a.mergedInto && (
        <Card className="mt-6">
          <h2 className="mb-2 font-semibold">The same person twice?</h2>
          <MergeAuthor a={a} all={all} base={base} />
        </Card>
      )}
    </>
  );
}
