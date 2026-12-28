import { parseCsv } from "@/lib/exam/csv";

/*
 * Many quotes from one CSV file. The first row names the columns: quote, author, source, and if you like url, language,
 * topic, tags (with |), checked, background, meaning, original, translator, note. Pure: what is known already is
 * compared in lib/quotes/admin.ts.
 */
export const IMPORT_COLUMNS = ["quote", "author", "source", "url", "language", "topic", "tags", "checked", "background", "meaning", "original", "translator", "note"] as const;
export const IMPORT_MAX = 500;

export type ImportRow = {
  line: number;
  text: string;
  author: string;
  source: string | null;
  checkedUrl: string | null;
  locale: "bn" | "en";
  topic: string | null;
  tags: string[];
  checked: boolean;
  context: string | null;
  meaning: string | null;
  original: string | null;
  translator: string | null;
  staffNote: string | null;
  /** Why it can't be taken. */
  error: string | null;
};

const YES = /^(1|y|yes|true|checked|হ্যাঁ)$/i;

export function readQuoteCsv(csv: string): { rows: ImportRow[]; problem: string | null } {
  const [head, ...body] = parseCsv(csv).filter((r) => r.some((c) => c.trim()));
  const at = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c, (head ?? []).findIndex((h) => h.trim().toLowerCase() === c)])) as Record<(typeof IMPORT_COLUMNS)[number], number>;
  if (at.quote < 0 || at.author < 0 || at.source < 0) return { rows: [], problem: "The first row must name the columns: at least quote, author and source." };
  if (body.length > IMPORT_MAX) return { rows: [], problem: `At most ${IMPORT_MAX} quotes at a time.` };
  const rows = body.map((r, i): ImportRow => {
    const get = (c: (typeof IMPORT_COLUMNS)[number], max: number) => (at[c] < 0 ? "" : (r[at[c]] ?? "").normalize("NFC").trim().slice(0, max)) || null;
    const text = get("quote", 5000) ?? "";
    const author = get("author", 500) ?? "";
    const source = get("source", 500);
    const url = get("url", 500);
    const lang = get("language", 10)?.toLowerCase() ?? null;
    const checked = YES.test(get("checked", 20) ?? "");
    const error =
      text.length < 3 ? "No quote"
      : text.length > 2000 ? "The quote is too long"
      : !author ? "No author"
      : author.length > 120 ? "The author's name is too long"
      : source && source.length > 200 ? "The source is too long"
      : lang && lang !== "bn" && lang !== "en" ? "The language is bn or en"
      : url && !/^https?:\/\/\S+$/i.test(url) ? "The url is not a web address"
      : checked && !source ? "Checked, but no source"
      : null;
    return {
      line: i + 2,
      text,
      author,
      source,
      checkedUrl: url,
      locale: lang === "en" || lang === "bn" ? lang : /[\u0980-\u09ff]/.test(text) ? "bn" : "en",
      topic: get("topic", 80),
      tags: (get("tags", 300) ?? "").split("|").map((x) => x.trim().toLowerCase()).filter(Boolean).slice(0, 6),
      checked,
      context: get("background", 1000),
      meaning: get("meaning", 1000),
      original: get("original", 2000),
      translator: get("translator", 120),
      staffNote: get("note", 500),
      error,
    };
  });
  return { rows, problem: rows.length ? null : "The file has no quotes." };
}
