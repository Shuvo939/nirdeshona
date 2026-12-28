import { notFound } from "next/navigation";

import { FilterBar } from "@/components/admin/filter-bar";
import { FilterSearch, FilterSelect } from "@/components/admin/filter-fields";
import { AdminHeader, Badge, btnPrimary, Empty, Pager } from "@/components/admin/ui";
import { AuthorFace } from "@/components/quotes/author-face";
import Link from "@/components/ui/link";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { authorList, PER } from "@/lib/quotes/admin";

export const metadata = { title: "Quote authors" };

export default async function QuoteAuthors({ params, searchParams }: PageProps<"/[lang]/admin/quotes/authors">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const base = `/${lang}/admin/quotes`;
  const s = await searchParams;
  const q = sp(s, "q");
  const missing = sp(s, "missing");
  const page = pageOf(s);
  const { rows, total } = await authorList(q, missing, page);
  return (
    <>
      <AdminHeader title="Quote authors" text="Who said it: names in both languages, a line about them, dates and a licensed photo." action={<Link href={`${base}/authors/new`} className={btnPrimary}>Add author</Link>} />
      <FilterBar>
        <FilterSearch value={q} placeholder="Any spelling of a name" label="Search authors" />
        <FilterSelect name="missing" value={missing} label="What is missing">
          <option value="">All authors</option>
          <option value="photo">No photo</option>
          <option value="name">A name in only one language</option>
          <option value="bio">No line about them</option>
        </FilterSelect>
      </FilterBar>
      {rows.length === 0 ? <Empty>No author found.</Empty> : (
        <ul className="grid gap-3 max-sm:gap-px md:grid-cols-2">
          {rows.map((a) => (
            <li key={a.id}>
              <Link href={`${base}/authors/${a.id}`} className="flex items-center gap-3 rounded-2xl bg-card p-4 text-sm shadow-soft transition hover:shadow-hover">
                <AuthorFace name={a.nameEn || a.nameBn} photo={a.photo} />
                <span className="min-w-0 flex-1"><b className="block truncate">{a.nameBn || a.nameEn}</b><span className="block truncate text-muted-foreground">{a.nameEn || "No English name"}</span></span>
                {a.quiet && <Badge value="draft">not learned from</Badge>}
                <span className="tabular-nums text-muted-foreground">{a.n}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={total} per={PER} hrefFor={(p) => qs(`${base}/authors`, { q, missing, page: p })} />
    </>
  );
}
