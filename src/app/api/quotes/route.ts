import { z } from "zod";

import { json } from "@/lib/http";
import { browseQuotes } from "@/lib/quotes/queries";

const PAGE = 12;

const Query = z.object({
  locale: z.enum(["bn", "en"]),
  sort: z.enum(["latest", "popular", "random", "mix"]).default("latest"),
  cat: z.string().regex(/^[a-z0-9-]{1,80}$/).optional(),
  author: z.string().trim().min(1).max(120).optional(),
  tag: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  lang: z.enum(["bn", "en"]).optional(),
  q: z.string().trim().min(1).max(80).optional(),
  seed: z.string().regex(/^[a-z0-9]{1,16}$/).optional(),
  offset: z.coerce.number().int().min(0).max(5000).default(0),
});

/** Browsing the quotes section: the page renders the first batch, later ones come from here. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const q = Query.safeParse(Object.fromEntries([...p.entries()].filter(([, v]) => v !== "")));
  if (!q.success) return json({ error: "invalid" }, 400);
  const { locale, sort, cat, author, tag, lang, q: text, seed, offset } = q.data;
  const rows = await browseQuotes({ locale, sort, categorySlug: cat, author, tag, lang, q: text, seed, limit: PAGE + 1, offset }).catch(() => null);
  if (!rows) return json({ error: "failed" }, 503);
  const res = json({ items: rows.slice(0, PAGE), more: rows.length > PAGE });
  res.headers.set("cache-control", sort === "random" ? "private, no-store" : "public, max-age=30, s-maxage=60");
  return res;
}
