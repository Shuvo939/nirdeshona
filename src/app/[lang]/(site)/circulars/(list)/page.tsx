import type { Metadata } from "next";
import { Search } from "@/components/icons";
import { notFound } from "next/navigation";

import { CircularCard } from "@/components/circulars/circular-card";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { Pagination } from "@/components/ui/pagination";
import { getSessionUser } from "@/lib/auth/session";
import { listCirculars, mySaved, viewCounts } from "@/lib/circulars";
import { dhakaToday, VIEWS, type View } from "@/lib/circulars/rules";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

const PER_PAGE = 20;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || null;

export async function generateMetadata({ params }: PageProps<"/[lang]/circulars">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").circulars;
  return { title: L.title, description: L.text, alternates: { canonical: `/${lang}/circulars` } };
}

/** Job and admission circulars: open now, opening soon, upcoming exams, closed. */
export default async function CircularsPage({ params, searchParams }: PageProps<"/[lang]/circulars">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const t = getDict(lang);
  const L = t.circulars;
  const view: View = (VIEWS as readonly string[]).includes(one(sp.view) ?? "") ? (one(sp.view) as View) : "open";
  const kind = one(sp.kind) === "job" || one(sp.kind) === "admission" ? (one(sp.kind) as "job" | "admission") : null;
  const q = one(sp.q)?.slice(0, 60) ?? null;
  const page = Math.max(1, Math.min(50, Number(one(sp.page)) || 1));
  const today = dhakaToday();
  const user = await getSessionUser();
  const [{ rows, total }, counts, saved] = await Promise.all([
    listCirculars({ view, kind, q, limit: PER_PAGE, offset: (page - 1) * PER_PAGE, today }).catch(() => ({ rows: [], total: 0 })),
    viewCounts(kind, today).catch(() => ({ open: 0, upcoming: 0, exams: 0, closed: 0 })),
    user && page === 1 && !q ? mySaved(user.id, today).catch(() => []) : Promise.resolve([]),
  ]);
  const qs = (extra: Record<string, string | number | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ view: view === "open" ? null : view, kind, q, ...extra })) if (v != null && v !== "") u.set(k, String(v));
    const s = u.toString();
    return href(lang, "/circulars") + (s ? `?${s}` : "");
  };
  const pill = (on: boolean) => cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition", on ? "bg-foreground text-background" : "bg-card text-muted-foreground shadow-soft hover:text-foreground");

  return (
    <>
      <PageHero title={L.title} text={L.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title }]} />
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4">
        <form action={href(lang, "/circulars")} className="flex gap-2">
          {view !== "open" && <input type="hidden" name="view" value={view} />}
          {kind && <input type="hidden" name="kind" value={kind} />}
          <label className="relative flex-1">
            <span className="sr-only">{L.search}</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={q ?? ""} maxLength={60} placeholder={L.search} className="h-12 w-full rounded-full bg-card pl-11 pr-12 text-sm shadow-soft outline-none focus:ring-2 focus:ring-foreground/25" />
            <VoiceButton className="absolute right-1.5 top-1/2 -translate-y-1/2" />
          </label>
        </form>

        <nav aria-label={L.title} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {(["all", "job", "admission"] as const).map((k) => {
            const on = (k === "all" && !kind) || k === kind;
            return (
              <Link key={k} href={qs({ kind: k === "all" ? null : k, page: null })} aria-current={on ? "page" : undefined} className={pill(on)}>
                {L.kinds[k]}
              </Link>
            );
          })}
        </nav>
        <nav className="-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4">
          {VIEWS.map((v) => (
            <Link
              key={v}
              href={qs({ view: v === "open" ? null : v, page: null })}
              aria-current={view === v ? "page" : undefined}
              className={cn("-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-semibold transition", view === v ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
            >
              {L.views[v]}
              <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{formatNumber(counts[v], lang)}</span>
            </Link>
          ))}
        </nav>

        {saved.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">{L.saved}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {saved.map(({ c }) => (
                <CircularCard key={c.id} c={c} today={today} lang={lang} L={L} />
              ))}
            </div>
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{L.found.replace("{n}", formatNumber(total, lang))}</h2>
          {rows.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {rows.map(({ c, followers }) => (
                <CircularCard key={c.id} c={c} today={today} lang={lang} L={L} followers={followers} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-card p-8 text-center shadow-soft">
              <p className="font-semibold">{L.empty}</p>
              {(q || kind || view !== "open") && (
                <Link href={href(lang, "/circulars")} className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">
                  {L.clear}
                </Link>
              )}
            </div>
          )}
          <Pagination page={page} total={total} per={PER_PAGE} locale={lang} hrefFor={(p) => qs({ page: p > 1 ? p : null })} />
        </section>
        <p className="rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">{L.disclaimer}</p>
      </div>
    </>
  );
}
