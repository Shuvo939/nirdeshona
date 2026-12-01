import { Download, ExternalLink } from "lucide-react";

import { ArticleCard } from "@/components/content/article-card";
import { listArticles, listDocuments, listQuotes } from "@/lib/content/queries";
import { pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { publicUrl } from "@/lib/storage/url";

export async function ArticleList({ locale, sectionId, categoryId }: { locale: Locale; sectionId: string; categoryId?: string }) {
  const t = getDict(locale);
  const items = await listArticles({ locale, sectionId, categoryId, limit: 30 });
  if (items.length === 0) return <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.section.empty}</p>;
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold text-brand-deep">{t.section.articles}</h2>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((a) => (
          <ArticleCard key={a.id} a={a} locale={locale} />
        ))}
      </div>
    </section>
  );
}

export async function DocumentList({ locale, categoryId }: { locale: Locale; categoryId?: string }) {
  const t = getDict(locale);
  const docs = await listDocuments(categoryId);
  if (docs.length === 0) return <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.documents.empty}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {docs.map((d) => {
        const file = publicUrl(d.fileKey);
        return (
          <li key={d.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">{pick(d, "title", locale)}</p>
              {pick(d, "description", locale) && <p className="text-sm text-muted-foreground">{pick(d, "description", locale)}</p>}
            </div>
            <div className="flex shrink-0 gap-2">
              {file && (
                <a href={file} download={d.fileName ?? undefined} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  <Download className="size-4" /> {t.documents.download}
                </a>
              )}
              {d.sourceUrl && (
                <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary">
                  <ExternalLink className="size-4" /> {t.documents.source}
                </a>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export async function QuoteList({ locale, categoryId }: { locale: Locale; categoryId?: string }) {
  const t = getDict(locale);
  const items = await listQuotes(locale, categoryId);
  if (items.length === 0) return <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">{t.section.empty}</p>;
  return (
    <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
      {items.map((q) => (
        <figure key={q.id} className="mb-5 break-inside-avoid rounded-3xl border border-border bg-card p-6 shadow-sm">
          <blockquote className="text-lg leading-relaxed">“{q.text}”</blockquote>
          <figcaption className="mt-3 text-sm font-semibold text-primary">
            — {q.author}
            {q.source && <span className="font-normal text-muted-foreground">, {q.source}</span>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
