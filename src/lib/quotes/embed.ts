import { quotePath } from "./path";

/*
 * A quote inside a post or a blog entry is plain Markdown: a block quote whose last line links to the
 * quote's own page (older ones by its id, newer ones by its number). It reads well everywhere Markdown is shown; ours draws it as a card.
 */
const ADDRESS = /^(?:https?:\/\/(?:www\.)?nirdeshona\.com)?\/(?:bn|en)\/quotes\/[a-z0-9-]+\/(?:[1-9][0-9]{15}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;

export const isQuoteAddress = (href: string | null | undefined): href is string => !!href && ADDRESS.test(href);

/** Marks Markdown would read as formatting, kept as they are written. */
const plain = (s: string) => s.replace(/([\\`*_[\]<>$~|])/g, "\\$1");

export function quoteMarkdown(locale: string, q: { no: number; text: string; author: string; source: string | null; categorySlug: string | null }): string {
  const words = q.text.trim().split(/\s*\n+\s*/).map((l) => `> ${plain(l)}`).join("\n>\n");
  const by = plain(`${q.author}${q.source ? `, ${q.source}` : ""}`.replace(/\s+/g, " "));
  return `${words}\n>\n> [${by}](/${locale}${quotePath(q.categorySlug, q.no)})`;
}

/** Where a quote waits while the reader goes to the community to write about it. */
export const QUOTE_FOR_POST = "nd:quote-for-post";
