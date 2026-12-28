import { notFound } from "next/navigation";

import { QuoteTabs } from "@/components/admin/quotes/quote-tabs";
import { SourceForm } from "@/components/admin/quotes/forms";
import { AdminHeader, Badge, Card, Empty, Pager } from "@/components/admin/ui";
import { pageOf, qs } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { sourceQueue } from "@/lib/quotes/admin";

export const metadata = { title: "Check sources" };

export default async function QuoteSources({ params, searchParams }: PageProps<"/[lang]/admin/quotes/sources">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const base = `/${lang}/admin/quotes`;
  const page = pageOf(await searchParams);
  const { rows, total } = await sourceQueue(page);
  return (
    <>
      <AdminHeader title="Check sources" text="Find the words in the book, poem or speech itself. Until then readers see that the source is not certain." tabs={<QuoteTabs lang={lang} on="/sources" />} />
      {rows.length === 0 ? <Empty>Every quote has a checked source.</Empty> : (
        <ul className="flex flex-col gap-4">
          {rows.map((q) => (
            <li key={q.id}>
              <Card>
                <p className="leading-relaxed">“{q.text}”</p>
                <p className="mb-4 mt-1 text-sm text-muted-foreground">— {q.author} <Badge value={q.status} /></p>
                <SourceForm q={q} />
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={total} per={10} hasNext={page * 10 < total} hrefFor={(p) => qs(`${base}/sources`, { page: p })} />
    </>
  );
}
