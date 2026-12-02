import { Download, ExternalLink, FileText, Quote } from "lucide-react";

import { EmptyArt } from "@/components/illustrations/art";
import { listDocuments, listQuotes } from "@/lib/content/queries";
import { pick, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

import { CopyButton } from "./copy-button";

export async function DocumentList({ locale, categoryId }: { locale: Locale; categoryId?: string }) {
  const t = getDict(locale);
  const docs = await listDocuments(categoryId);
  if (docs.length === 0) return <EmptyArt title={t.section.emptyTitle} text={t.documents.empty} />;
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {docs.map((d) => {
        const file = d.fileKey ? `/api/documents/${d.id}/download` : null;
        const desc = pick(d, "description", locale);
        let host: string | null = null;
        try {
          host = d.sourceUrl ? new URL(d.sourceUrl).hostname.replace(/^www\./, "") : null;
        } catch {
          host = null;
        }
        return (
          <li key={d.id} className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft transition hover:border-primary/30">
            <div className="flex gap-4">
              <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
                <FileText className="size-6" />
                {file && <span className="absolute -bottom-1 -right-1 rounded-md bg-primary px-1 text-[0.6rem] font-bold text-primary-foreground">PDF</span>}
              </span>
              <div className="min-w-0">
                <p className="font-semibold leading-snug">{pick(d, "title", locale)}</p>
                {desc && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>}
                {host && <p className="mt-1.5 text-xs text-primary/80">{host}</p>}
              </div>
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              {file && (
                <a href={file} rel="nofollow" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  <Download className="size-4" /> {t.documents.download}
                </a>
              )}
              {d.sourceUrl && (
                <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-primary hover:text-primary">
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
  if (items.length === 0) return <EmptyArt title={t.section.emptyTitle} text={t.section.empty} />;
  return (
    <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
      {items.map((q, i) => (
        <figure
          key={q.id}
          className={`relative mb-5 break-inside-avoid overflow-hidden rounded-3xl border p-6 shadow-soft ${i % 5 === 0 ? "hero-pattern border-transparent text-white" : "border-border bg-card"}`}
        >
          <Quote className={`size-8 ${i % 5 === 0 ? "text-accent" : "text-primary/25"}`} aria-hidden />
          <blockquote className="mt-3 font-display text-xl leading-relaxed">{q.text}</blockquote>
          <figcaption className="mt-4 flex items-end justify-between gap-3">
            <span className={`text-sm font-semibold ${i % 5 === 0 ? "text-white" : "text-primary"}`}>
              — {q.author}
              {q.source && <span className={`block font-normal ${i % 5 === 0 ? "text-white/70" : "text-muted-foreground"}`}>{q.source}</span>}
            </span>
            <CopyButton text={`“${q.text}” — ${q.author}`} labels={{ copy: t.section.copy, copied: t.section.copied }} className={i % 5 === 0 ? "text-white/80 hover:bg-white/10 hover:text-white" : undefined} />
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
