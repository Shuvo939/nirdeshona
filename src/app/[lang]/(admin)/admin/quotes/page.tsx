import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { QuoteForm } from "@/components/admin/forms/quote-form";
import { SharePictures } from "@/components/quotes/share-pictures";
import { AdminHeader, Badge, btnGhost, Card, Empty, input, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { sectionsWithCategories } from "@/lib/admin/queries";
import { PER, quoteList } from "@/lib/quotes/admin";
import { DraftList } from "@/components/admin/quotes/draft-list";
import { QuoteTabs } from "@/components/admin/quotes/quote-tabs";
import { QuoteItem } from "@/components/today/work-items";
import { getDict } from "@/lib/i18n/dict";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { quotes } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { quoteAuthors, quoteTagNames } from "@/lib/quotes/queries";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Quotes" };

export default async function QuotesAdmin({ params, searchParams }: PageProps<"/[lang]/admin/quotes">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const q = sp(s, "q");
  const editId = sp(s, "edit");
  const [status, source, language, sent] = [sp(s, "status"), sp(s, "source"), sp(s, "language"), sp(s, "sent")];
  const page = pageOf(s);
  const [{ rows, total }, sections, editing, tags, authors] = await Promise.all([
    quoteList({ q, status, source, lang: language, sent: !!sent }, page),
    sectionsWithCategories(),
    editId && /^[0-9a-f-]{36}$/.test(editId) ? db.select().from(quotes).where(eq(quotes.id, editId)).then((r) => r[0]) : undefined,
    quoteTagNames("en"),
    quoteAuthors(lang, 1000),
  ]);
  const cats = sections.find((x) => x.slug === "quotes")?.categories ?? [];
  const base = `/${lang}/admin/quotes`;
  return (
    <>
      <AdminHeader title="Quotes (বাণী)" tabs={<QuoteTabs lang={lang} on="" />} />
      <SharePictures show />
      <Card className="mb-6">
        <h2 className="mb-3 font-semibold">{editing ? "Edit quote" : "Add a quote"}</h2>
        <QuoteForm key={editing?.id ?? "new"} categories={cats} tags={tags} authors={[...new Set(authors.map((a) => a.author))]} quote={editing} base={base} />
      </Card>
      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <span className="flex min-w-0 flex-1 basis-64 gap-2"><input name="q" defaultValue={q} placeholder="Words, author or source" aria-label="Search quotes" className={input} /><VoiceButton /></span>
        <select name="status" defaultValue={status ?? ""} aria-label="Status" className={cn(input, "w-auto")}><option value="">Any status</option>{["draft", "review", "published", "archived"].map((x) => <option key={x}>{x}</option>)}</select>
        <select name="source" defaultValue={source ?? ""} aria-label="Source" className={cn(input, "w-auto")}><option value="">Any source</option><option value="checked">Checked</option><option value="unsure">Not certain</option></select>
        <select name="language" defaultValue={language ?? ""} aria-label="Language" className={cn(input, "w-auto")}><option value="">Both languages</option><option value="bn">Bangla</option><option value="en">English</option></select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sent" value="1" defaultChecked={!!sent} className="size-4" /> Sent in by members</label>
        <button className={btnGhost}>Search</button>
      </form>
      {rows.length === 0 ? <Empty>No quotes here.</Empty> : status === "draft" ? <DraftList key={page} rows={rows} base={base} /> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            r.status === "review" && r.by ? (
              <QuoteItem key={r.id} L={getDict("en").today} id={r.id} head={<div className="text-sm"><p>“{r.text}”</p><p className="mt-2 text-muted-foreground">— {r.author}{r.source && `, ${r.source}`} · sent by {r.by} <Link href={`${base}?edit=${r.id}`} className="font-semibold text-primary">Edit</Link></p></div>} />
            ) : (
              <li key={r.id} className="flex flex-col gap-2 rounded-2xl bg-card p-4 text-sm shadow-soft">
                <p className="whitespace-pre-line">“{r.text}”</p>
                <p className="text-muted-foreground">— {r.author}{r.source && `, ${r.source}`}</p>
                {r.staffNote && <p className="rounded-xl bg-warning-soft px-3 py-2 text-warning">{r.staffNote}</p>}
                {r.by && <p className="text-muted-foreground">Sent by {r.by}{r.note && `: ${r.note}`}</p>}
                <p className="mt-auto flex flex-wrap items-center gap-2">
                  <Badge value={r.status} /> <Badge value={r.sourceState === "checked" ? "verified" : "pending"}>{r.sourceState === "checked" ? "source checked" : "source not certain"}</Badge>
                  {r.checkedUrl && <a href={r.checkedUrl} target="_blank" rel="noreferrer" className="font-semibold text-primary">Where</a>}
                  <Link href={`${base}?edit=${r.id}`} className="ml-auto font-semibold text-primary">Edit</Link>
                </p>
              </li>
            )
          ))}
        </ul>
      )}
      <Pager page={page} total={total} per={PER} hasNext={page * PER < total} hrefFor={(p) => qs(base, { q, status, source, language, sent, page: p })} />
    </>
  );
}
