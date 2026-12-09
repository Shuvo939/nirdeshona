import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, NotebookPen, SlidersHorizontal } from "lucide-react";
import { notFound } from "next/navigation";

import { TuitionCardView } from "@/components/tutors/tuition-card";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict, type Dict } from "@/lib/i18n/dict";
import { getMyTutor, levelNames, levelOptions } from "@/lib/tutors";
import { DISTRICTS } from "@/lib/tutors/places";
import { listTuition } from "@/lib/tutors/tuition";
import { TUITION_MODES } from "@/lib/tutors/tuition-rules";
import { cn, href } from "@/lib/utils";

const PER_PAGE = 20;

export async function generateMetadata({ params }: PageProps<"/[lang]/tuition">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").tuition;
  return { title: L.title, description: L.text, alternates: { canonical: `/${lang}/tuition` } };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || null;

/** Open tuition posts for tutors to browse, with "post a tuition" for parents. */
export default async function TuitionPage({ params, searchParams }: PageProps<"/[lang]/tuition">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const t = getDict(lang);
  const L = t.tuition;
  const f = {
    level: one(sp.level),
    district: DISTRICTS.some((d) => d[0] === one(sp.district)) ? one(sp.district) : null,
    subject: one(sp.subject)?.slice(0, 40) ?? null,
    mode: (TUITION_MODES as readonly string[]).includes(one(sp.mode) ?? "") ? one(sp.mode) : null,
    tutorGender: ["male", "female"].includes(one(sp.tutorGender) ?? "") ? one(sp.tutorGender) : null,
    minSalary: Math.max(0, Math.min(200000, Number(one(sp.minSalary)) || 0)) || null,
    sort: one(sp.sort) === "salary" ? ("salary" as const) : ("new" as const),
  };
  const page = Math.max(1, Math.min(50, Number(one(sp.page)) || 1));
  const user = await getSessionUser();
  const [{ rows, total }, names, levels, tutor] = await Promise.all([
    listTuition({ ...f, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }).catch(() => ({ rows: [], total: 0 })),
    levelNames(lang).catch(() => ({}) as Record<string, string>),
    levelOptions(lang).catch(() => []),
    user ? getMyTutor(user.id).catch(() => null) : Promise.resolve(null),
  ]);
  const active = [f.level, f.district, f.subject, f.mode, f.tutorGender, f.minSalary].filter(Boolean).length;
  const qs = (extra: Record<string, string | number | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, ...extra })) if (v != null && v !== "" && !(k === "sort" && v === "new")) u.set(k, String(v));
    const s = u.toString();
    return href(lang, "/tuition") + (s ? `?${s}` : "");
  };
  const filters = <Filters lang={lang} L={L} f={f} levels={levels} />;
  const cta = (
    <Link href={href(lang, "/tuition/new")} className="hero-pattern flex flex-col gap-2 overflow-hidden rounded-3xl p-5 text-white">
      <NotebookPen className="size-7" />
      <span className="text-lg font-bold">{L.post}</span>
      <span className="text-sm text-white/75">{L.postText}</span>
      <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold">
        {L.post} <ArrowRight className="size-4" />
      </span>
    </Link>
  );
  const side = (
    <>
      {cta}
      {tutor ? (
        <Link href={href(lang, `/tutors/${tutor.code}`)} className="flex items-start gap-3 rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
          <BadgeCheck className="mt-0.5 size-6 shrink-0 text-verified" />
          <span>
            <span className="block font-semibold">{t.tutors.myPage}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{t.tutors.status[tutor.status as keyof typeof t.tutors.status]}</span>
          </span>
        </Link>
      ) : (
        <Link href={href(lang, "/tutors/join")} className="rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
          <span className="block font-semibold">{t.tutors.become}</span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{L.tutorOnly}</span>
        </Link>
      )}
      {user && (
        <Link href={href(lang, "/tuition/mine")} className="rounded-3xl bg-card px-5 py-4 font-semibold shadow-soft transition hover:shadow-hover">
          {L.mine} →
        </Link>
      )}
      <p className="rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">{L.safety}</p>
    </>
  );

  return (
    <>
      <PageHero title={L.title} text={L.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title }]}>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href={href(lang, "/tuition/new")} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
            <NotebookPen className="size-4" />
            {L.post}
          </Link>
          <Link href={href(lang, "/tutors")} className="inline-flex h-11 items-center rounded-full border border-border bg-card px-5 text-sm font-semibold">
            {t.tutors.title}
          </Link>
        </div>
      </PageHero>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_18rem]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-3xl bg-card p-5 shadow-soft">{filters}</div>
        </aside>
        <main className="flex min-w-0 flex-col gap-4">
          <details className="rounded-3xl bg-card shadow-soft lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-semibold">
              <SlidersHorizontal className="size-4" />
              {L.filters}
              {active > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">{formatNumber(active, lang)}</span>}
            </summary>
            <div className="border-t border-border px-5 py-4">{filters}</div>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{L.found.replace("{n}", formatNumber(total, lang))}</h2>
            <nav className="flex gap-1 text-sm">
              {(["new", "salary"] as const).map((s) => (
                <Link key={s} href={qs({ sort: s, page: null })} aria-current={f.sort === s ? "page" : undefined} className={cn("rounded-full px-3 py-1.5 font-semibold transition", f.sort === s ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted")}>
                  {L.sorts[s]}
                </Link>
              ))}
            </nav>
          </div>
          {rows.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {rows.map((p) => (
                <TuitionCardView key={p.id} p={p} locale={lang} L={L} levelNames={names} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-card p-8 text-center shadow-soft">
              <p className="font-semibold">{active ? L.none : L.empty}</p>
              {active > 0 ? (
                <Link href={href(lang, "/tuition")} className="mt-2 inline-block text-sm font-semibold underline underline-offset-4">
                  {L.clear}
                </Link>
              ) : (
                <Link href={href(lang, "/tuition/new")} className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
                  {L.post}
                </Link>
              )}
            </div>
          )}
          {(page > 1 || page * PER_PAGE < total) && (
            <div className="flex justify-center gap-2">
              {page > 1 && (
                <Link href={qs({ page: page - 1 > 1 ? page - 1 : null })} className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted">
                  ←
                </Link>
              )}
              {page * PER_PAGE < total && (
                <Link href={qs({ page: page + 1 })} className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted">
                  {t.tutors.more} →
                </Link>
              )}
            </div>
          )}
          <div className="flex flex-col gap-4 xl:hidden">{side}</div>
        </main>
        <aside className="hidden flex-col gap-4 xl:flex">{side}</aside>
      </div>
    </>
  );
}

function Filters({
  lang,
  L,
  f,
  levels,
}: {
  lang: Locale;
  L: Dict["tuition"];
  f: { level: string | null; district: string | null; subject: string | null; mode: string | null; tutorGender: string | null; minSalary: number | null; sort: string };
  levels: { value: string; label: string }[];
}) {
  const field = "h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-foreground/25";
  const row = "flex flex-col gap-1.5 text-sm font-semibold";
  return (
    <form action={href(lang, "/tuition")} className="flex flex-col gap-3.5">
      {f.sort !== "new" && <input type="hidden" name="sort" value={f.sort} />}
      <label className={row}>
        {L.district}
        <select name="district" defaultValue={f.district ?? ""} className={field}>
          <option value="">{L.any}</option>
          {DISTRICTS.map(([slug, bn, en]) => (
            <option key={slug} value={slug}>
              {lang === "bn" ? bn : en}
            </option>
          ))}
        </select>
      </label>
      <label className={row}>
        {L.level}
        <select name="level" defaultValue={f.level ?? ""} className={field}>
          <option value="">{L.any}</option>
          {levels.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <label className={row}>
        {L.subject}
        <input name="subject" defaultValue={f.subject ?? ""} maxLength={40} className={field} />
      </label>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        <label className={row}>
          {L.mode}
          <select name="mode" defaultValue={f.mode ?? ""} className={field}>
            <option value="">{L.any}</option>
            {TUITION_MODES.map((m) => (
              <option key={m} value={m}>
                {L.modes[m]}
              </option>
            ))}
          </select>
        </label>
        <label className={row}>
          {L.tutorGender}
          <select name="tutorGender" defaultValue={f.tutorGender ?? ""} className={field}>
            <option value="">{L.any}</option>
            <option value="male">{L.tutorGenders.male}</option>
            <option value="female">{L.tutorGenders.female}</option>
          </select>
        </label>
      </div>
      <label className={row}>
        {L.minSalary}
        <input name="minSalary" type="number" min={0} step={500} inputMode="numeric" defaultValue={f.minSalary ?? ""} className={field} />
      </label>
      <div className="flex items-center gap-2 pt-1">
        <button className="h-11 flex-1 rounded-full bg-primary text-sm font-semibold text-primary-foreground">{L.apply}</button>
        <Link href={href(lang, "/tuition")} className="h-11 rounded-full px-4 text-sm font-semibold leading-[2.75rem] text-muted-foreground hover:bg-muted">
          {L.clear}
        </Link>
      </div>
    </form>
  );
}
