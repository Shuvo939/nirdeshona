import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { QuoteForm } from "@/components/admin/forms/quote-form";
import { SharePictures } from "@/components/quotes/share-pictures";
import { AdminHeader, Badge, btnGhost, Card, Empty, input, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listQuotesAdmin, sectionsWithCategories } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { quotes } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { quoteAuthors, quoteTagNames } from "@/lib/quotes/queries";
import { isLocale } from "@/lib/i18n/config";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Quotes" };

export default async function QuotesAdmin({ params, searchParams }: PageProps<"/[lang]/admin/quotes">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const q = sp(s, "q");
  const editId = sp(s, "edit");
  const page = pageOf(s);
  const [{ rows, hasNext }, sections, editing, tags, authors] = await Promise.all([
    listQuotesAdmin(q, page),
    sectionsWithCategories(),
    editId && /^[0-9a-f-]{36}$/.test(editId) ? db.select().from(quotes).where(eq(quotes.id, editId)).then((r) => r[0]) : undefined,
    quoteTagNames("en"),
    quoteAuthors(lang, 1000),
  ]);
  const cats = sections.find((x) => x.slug === "quotes")?.categories ?? [];
  const base = `/${lang}/admin/quotes`;
  return (
    <>
      <AdminHeader title="Quotes (বাণী)" />
      <SharePictures show />
      <Card className="mb-6">
        <h2 className="mb-3 font-semibold">{editing ? "Edit quote" : "Add a quote"}</h2>
        <QuoteForm key={editing?.id ?? "new"} categories={cats} tags={tags} authors={[...new Set(authors.map((a) => a.author))]} quote={editing} base={base} />
      </Card>
      <form method="get" className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Search text or author" className={input} />
      <VoiceButton /><button className={btnGhost}>Search</button></form>
      {rows.length === 0 ? <Empty>No quotes yet.</Empty> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id} className="rounded-2xl bg-card p-4 text-sm shadow-soft">
              <p>“{r.text}”</p>
              <p className="mt-2 flex items-center justify-between text-muted-foreground">
                <span>— {r.author} <Badge value={r.status} /></span>
                <Link href={`${base}?edit=${r.id}`} className="text-primary">Edit</Link>
              </p>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { q, page: p })} />
    </>
  );
}
