import type { getDict } from "@/lib/i18n/dict";

/** One quote as the browser gets it (dates as ISO strings). Mirrors lib/quotes QuoteItem. */
export type QuoteView = {
  id: string;
  /** Nothing is learned from it (lib/quotes/quiet.ts). */
  quiet: boolean;
  text: string;
  author: string;
  authorSlug: string | null;
  source: string | null;
  sourceState: "checked" | "unsure";
  locale: string;
  createdAt: string;
  categorySlug: string | null;
  categoryNameBn: string | null;
  categoryNameEn: string | null;
  likes: number;
  comments: number;
};

export type QuoteLabels = ReturnType<typeof getDict>["quotes"];

export const quoteHref = (locale: string, q: Pick<QuoteView, "id" | "categorySlug">) => `/${locale}/quotes/${q.categorySlug ?? "general"}/${q.id}`;

export const quotesHref = (locale: string, f: { cat?: string | null; author?: string | null } = {}) => {
  const base = `/${locale}/quotes${f.cat ? `/${f.cat}` : f.author ? "/all" : ""}`;
  return f.author ? `${base}?author=${encodeURIComponent(f.author)}` : base;
};

/** The author's own page; the list filtered by name while a quote isn't tied to one. */
export const authorHref = (locale: string, q: Pick<QuoteView, "author" | "authorSlug">) => (q.authorSlug ? `/${locale}/quotes/authors/${q.authorSlug}` : quotesHref(locale, { author: q.author }));

export const categoryName = (q: QuoteView, locale: string) => (locale === "en" ? q.categoryNameEn || q.categoryNameBn : q.categoryNameBn || q.categoryNameEn);
