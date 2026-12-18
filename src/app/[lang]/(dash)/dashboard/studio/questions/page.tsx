import type { Metadata } from "next";
import { ArrowUpRight, Plus, Search } from "lucide-react";
import { notFound } from "next/navigation";

import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { MathText } from "@/components/content/math";
import { plainStem } from "@/lib/content/plain-stem";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { myQuestions } from "@/lib/studio";
import { requireTeacher } from "@/lib/studio/guard";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const FILTERS = ["", "active", "review", "draft", "retired"] as const;

/** Studio → my questions: filter by status, search, open to edit. */
export default async function StudioQuestions({ params, searchParams }: PageProps<"/[lang]/dashboard/studio/questions">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const base = `/${lang}/dashboard/studio/questions`;
  const user = await requireTeacher(lang, base);
  const sp = await searchParams;
  const status = FILTERS.find((f) => f === sp.status) ?? "";
  const q = typeof sp.q === "string" ? sp.q : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const t = getDict(lang);
  const Q = t.studio.q;
  const n = (v: number) => formatNumber(v, lang);
  const { rows, hasNext } = await myQuestions(user.id, { status: status || undefined, q, page });
  const qs = (o: Record<string, string | number>) => {
    const u = new URLSearchParams(Object.entries({ status, q, ...o }).filter(([k, v]) => v !== "" && !(k === "page" && Number(v) === 1)).map(([k, v]) => [k, String(v)]));
    return u.size ? `?${u}` : "";
  };

  return (
    <>
      <PageHero title={Q.myQuestions} text={Q.myText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: Q.myQuestions }]}>
        <Link href={`${base}/new`} className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft">
          <Plus className="size-4" /> {Q.newQ}
        </Link>
      </PageHero>
      <div className="flex flex-col gap-3 px-4 lg:px-0">
        <form className="flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} placeholder={Q.search} className="h-12 w-full rounded-2xl bg-card px-4 text-[15px] shadow-soft outline-none" />
          <button aria-label={Q.search} className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <Search className="size-5" />
          </button>
        </form>
        <nav className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {FILTERS.map((f) => (
            <Link key={f || "all"} href={`${base}${qs({ status: f, page: 1 })}`} className={cn("h-9 shrink-0 rounded-full px-4 text-sm font-semibold leading-9 transition", status === f ? "bg-foreground text-background" : "bg-card shadow-soft")}>
              {f ? Q.status[f] : Q.all}
            </Link>
          ))}
        </nav>
        {rows.length === 0 ? (
          <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">{Q.empty}</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`${base}/${r.id}`} className="flex items-start gap-3 px-4 py-3 transition hover:bg-muted/60">
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[15px] leading-snug"><MathText text={plainStem(r.stem)} /></span>
                    <span className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                      <span className={cn("rounded-full px-2 py-0.5 font-medium", r.status === "active" ? "bg-success-soft text-success" : "bg-muted text-foreground/80")}>{Q.status[r.status as keyof typeof Q.status] ?? r.status}</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-foreground/80">{Q.types[r.type as keyof typeof Q.types] ?? t.exams.types[r.type as keyof typeof t.exams.types] ?? r.type}</span>
                      <span className="px-1 text-muted-foreground">
                        {n(r.marks)} {Q.marks}
                      </span>
                    </span>
                  </span>
                  <ArrowUpRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {(page > 1 || hasNext) && (
          <div className="flex justify-between">
            {page > 1 ? <Link href={`${base}${qs({ page: page - 1 })}`} className="rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-soft">←</Link> : <span />}
            {hasNext && <Link href={`${base}${qs({ page: page + 1 })}`} className="rounded-full bg-card px-4 py-2 text-sm font-semibold shadow-soft">→</Link>}
          </div>
        )}
      </div>
    </>
  );
}
