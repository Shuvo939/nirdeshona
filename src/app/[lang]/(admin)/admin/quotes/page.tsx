import { notFound } from "next/navigation";

import { FilterBar } from "@/components/admin/filter-bar";
import { FilterCheck, FilterSearch, FilterSelect } from "@/components/admin/filter-fields";
import { NewQuote, QuoteDesk, QuoteList } from "@/components/admin/quotes/quote-manager";
import { AdminHeader, AdminTabs, Pager } from "@/components/admin/ui";
import { SharePictures } from "@/components/quotes/share-pictures";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { sectionsWithCategories } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { PER, quoteList, quoteStatusCounts } from "@/lib/quotes/admin";
import { quoteAuthors, quoteTagNames } from "@/lib/quotes/queries";

export const metadata = { title: "Quotes" };

export default async function QuotesAdmin({ params, searchParams }: PageProps<"/[lang]/admin/quotes">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const q = sp(s, "q");
  const [status, source, language, topic, sent, order] = [sp(s, "status"), sp(s, "source"), sp(s, "language"), sp(s, "topic"), sp(s, "sent"), sp(s, "order")];
  const page = pageOf(s);
  const [{ rows, total }, n, sections, tags, authors] = await Promise.all([
    quoteList({ q, status, source, lang: language, topic, sent: !!sent, order }, page),
    quoteStatusCounts(),
    sectionsWithCategories(),
    quoteTagNames("en"),
    quoteAuthors(lang, 1000),
  ]);
  const cats = sections.find((x) => x.slug === "quotes")?.categories ?? [];
  const topics = cats.map((c) => ({ id: c.id, nameEn: c.nameEn }));
  const base = `/${lang}/admin/quotes`;
  const tab = (to: string | undefined, label: string, n: number) => ({ href: qs(base, { q, status: to, source, language, topic, sent, order }), label, count: n, active: (status ?? "") === (to ?? "") });
  return (
    <QuoteDesk choices={{ topics, tags, authors: [...new Set(authors.map((a) => a.author))] }}>
      <AdminHeader
        title="Quotes (বাণী)"
        text="Add, change, publish or delete right here. Nothing reloads, and a deleted quote can be brought back."
        action={<NewQuote />}
        tabs={
          <AdminTabs
            label="Status"
            items={[
              tab(undefined, "All", (n.published ?? 0) + (n.draft ?? 0) + (n.review ?? 0)),
              tab("published", "Published", n.published ?? 0),
              tab("draft", "Drafts", n.draft ?? 0),
              tab("review", "Sent in", n.review ?? 0),
              tab("archived", "Archived", n.archived ?? 0),
            ]}
          />
        }
      />
      <FilterBar keep={["status"]}>
        {status && <input type="hidden" name="status" value={status} />}
        <FilterSearch value={q} placeholder="Words, author or source" label="Search quotes" />
        <FilterSelect name="topic" value={topic} label="Topic">
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nameEn}
            </option>
          ))}
          <option value="none">No topic</option>
        </FilterSelect>
        <FilterSelect name="source" value={source} label="Source">
          <option value="">Any source</option>
          <option value="checked">Source checked</option>
          <option value="unsure">Not certain</option>
        </FilterSelect>
        <FilterSelect name="language" value={language} label="Language">
          <option value="">Both languages</option>
          <option value="bn">Bangla</option>
          <option value="en">English</option>
        </FilterSelect>
        <FilterSelect name="order" value={order} label="Order">
          <option value="">Newest first</option>
          <option value="best">Highest priority</option>
          <option value="last">Lowest priority</option>
        </FilterSelect>
        <FilterCheck name="sent" on={!!sent}>
          From members
        </FilterCheck>
      </FilterBar>
      <div>
        <QuoteList rows={rows} status={status} lang={lang} topics={topics} L={getDict("en").today} />
        <Pager page={page} total={total} per={PER} hrefFor={(p) => qs(base, { q, status, source, language, topic, sent, order, page: p })} />
        <SharePictures show />
      </div>
    </QuoteDesk>
  );
}
