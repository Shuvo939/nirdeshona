import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, Search, SlidersHorizontal, UserRoundPlus } from "lucide-react";
import { notFound, redirect } from "next/navigation";

import { TutorCardView } from "@/components/tutors/tutor-card";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict, type Dict } from "@/lib/i18n/dict";
import { getMyTutor, getTutor, levelNames, levelOptions, listTutors, tutorCounts } from "@/lib/tutors";
import { DISTRICTS } from "@/lib/tutors/places";
import { GENDERS, MEDIUMS, MODES, normalizeCode } from "@/lib/tutors/rules";
import { cn, href } from "@/lib/utils";

const PER_PAGE = 24;

export async function generateMetadata({ params }: PageProps<"/[lang]/tutors">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").tutors;
  return { title: L.title, description: L.text, alternates: { canonical: `/${lang}/tutors` } };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || null;

/** The verified tutor directory: search, filters and cards, with "join as a tutor" on the side. */
export default async function TutorsPage({ params, searchParams }: PageProps<"/[lang]/tutors">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const t = getDict(lang);
  const L = t.tutors;

  const q = one(sp.q)?.slice(0, 80) ?? null;
  // A tutor code goes straight to that tutor.
  const code = q ? normalizeCode(q) : null;
  if (code && (await getTutor(code, null))) redirect(href(lang, `/tutors/${code}`));

  const f = {
    q: code ? null : q,
    subject: one(sp.subject)?.slice(0, 40) ?? null,
    level: one(sp.level),
    district: DISTRICTS.some((d) => d[0] === one(sp.district)) ? one(sp.district) : null,
    mode: (MODES as readonly string[]).includes(one(sp.mode) ?? "") ? one(sp.mode) : null,
    medium: (MEDIUMS as readonly string[]).includes(one(sp.medium) ?? "") ? one(sp.medium) : null,
    gender: (GENDERS as readonly string[]).includes(one(sp.gender) ?? "") ? one(sp.gender) : null,
    sort: (["rank", "new", "fee"] as const).find((s) => s === one(sp.sort)) ?? "rank",
  };
  const page = Math.max(1, Math.min(50, Number(one(sp.page)) || 1));
  const user = await getSessionUser();
  const [{ rows, total }, names, levelOpts, counts, mine] = await Promise.all([
    listTutors({ ...f, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }).catch(() => ({ rows: [], total: 0 })),
    levelNames(lang).catch(() => ({}) as Record<string, string>),
    levelOptions(lang).catch(() => []),
    tutorCounts().catch(() => ({ tutors: 0, districts: 0 })),
    user ? getMyTutor(user.id).catch(() => null) : Promise.resolve(null),
  ]);
  const filtered = !!(f.q || f.subject || f.level || f.district || f.mode || f.medium || f.gender);
  const active = [f.subject, f.level, f.district, f.mode, f.medium, f.gender].filter(Boolean).length;
  const qs = (extra: Record<string, string | number | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...f, ...extra })) if (v != null && v !== "" && !(k === "sort" && v === "rank")) u.set(k, String(v));
    const s = u.toString();
    return href(lang, "/tutors") + (s ? `?${s}` : "");
  };

  const filters = <Filters lang={lang} L={L} f={f} levels={levelOpts} />;
  const join = mine ? (
    <Link href={href(lang, `/tutors/${mine.code}`)} className="flex items-start gap-3 rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
      <BadgeCheck className="mt-0.5 size-6 shrink-0 text-verified" />
      <span>
        <span className="block font-semibold">{L.myPage}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{L.status[mine.status as keyof typeof L.status]}</span>
      </span>
    </Link>
  ) : (
    <Link href={href(lang, "/tutors/join")} className="hero-pattern flex flex-col gap-2 overflow-hidden rounded-3xl p-5 text-white">
      <UserRoundPlus className="size-7" />
      <span className="text-lg font-bold">{L.become}</span>
      <span className="text-sm text-white/75">{L.becomeText}</span>
      <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold">
        {L.become} <ArrowRight className="size-4" />
      </span>
    </Link>
  );

  return (
    <>
      <PageHero title={L.title} text={L.text} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title }]}>
        <form action={href(lang, "/tutors")} className="search-field mt-6 flex max-w-xl items-center gap-2 bg-card p-1.5 pl-4">
          <Search className="size-5 shrink-0 text-muted-foreground" />
          <input name="q" defaultValue={q ?? ""} placeholder={L.searchPh} aria-label={L.searchPh} maxLength={80} className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          <button className="h-10 shrink-0 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">{L.search}</button>
        </form>
        {counts.tutors > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            {L.stats.replace("{n}", formatNumber(counts.tutors, lang)).replace("{d}", formatNumber(counts.districts, lang))}
          </p>
        )}
      </PageHero>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_18rem]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-3xl bg-card p-5 shadow-soft">{filters}</div>
        </aside>

        <main className="flex min-w-0 flex-col gap-4">
          <details className="group rounded-3xl bg-card shadow-soft lg:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-semibold">
              <SlidersHorizontal className="size-4" />
              {L.filters}
              {active > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">{formatNumber(active, lang)}</span>}
            </summary>
            <div className="border-t border-border px-5 py-4">{filters}</div>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{L.found.replace("{n}", formatNumber(total, lang))}</h2>
            <nav className="flex gap-1 text-sm" aria-label={L.sort}>
              {(["rank", "new", "fee"] as const).map((s) => (
                <Link key={s} href={qs({ sort: s, page: null })} aria-current={f.sort === s ? "page" : undefined} className={cn("rounded-full px-3 py-1.5 font-semibold transition", f.sort === s ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted")}>
                  {L.sorts[s]}
                </Link>
              ))}
            </nav>
          </div>

          {rows.length ? (
            <div className="grid gap-4 md:grid-cols-2">
              {rows.map((r) => (
                <TutorCardView key={r.userId} t={r} locale={lang} L={L} levelNames={names} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-card p-8 text-center shadow-soft">
              <p className="font-semibold">{filtered ? L.none : L.empty}</p>
              {!filtered && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Link href={href(lang, "/tutors/join")} className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
                    {L.become}
                  </Link>
                  <Link href={href(lang, "/tuition/new")} className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm font-semibold">
                    {t.tuition.post}
                  </Link>
                </div>
              )}
              {filtered && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {L.noneHint}{" "}
                  <Link href={href(lang, "/tutors")} className="font-semibold text-foreground underline underline-offset-4">
                    {L.clear}
                  </Link>
                </p>
              )}
            </div>
          )}

          <div className="xl:hidden">{join}</div>

          {(page > 1 || page * PER_PAGE < total) && (
            <div className="flex justify-center gap-2">
              {page > 1 && (
                <Link href={qs({ page: page - 1 > 1 ? page - 1 : null })} className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted">
                  ←
                </Link>
              )}
              {page * PER_PAGE < total && (
                <Link href={qs({ page: page + 1 })} className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted">
                  {L.more} →
                </Link>
              )}
            </div>
          )}
        </main>

        <aside className="hidden flex-col gap-4 xl:flex">
          {join}
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <h2 className="font-bold">{L.howTitle}</h2>
            <ol className="mt-3 flex flex-col gap-3 text-sm">
              {L.how.map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">{formatNumber(i + 1, lang)}</span>
                  <span className="text-muted-foreground">{s}</span>
                </li>
              ))}
            </ol>
          </section>
          <Link href={href(lang, "/tuition/new")} className="rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
            <span className="block font-semibold">{t.tuition.post}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{t.tuition.postText}</span>
          </Link>
          <p className="rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">{L.safety}</p>
        </aside>
      </div>
    </>
  );
}

/** Plain GET form, so filters work without JavaScript and every result has a shareable URL. */
function Filters({
  lang,
  L,
  f,
  levels,
}: {
  lang: Locale;
  L: Dict["tutors"];
  f: { q: string | null; subject: string | null; level: string | null; district: string | null; mode: string | null; medium: string | null; gender: string | null; sort: string };
  levels: { value: string; label: string }[];
}) {
  const field = "h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-foreground/25";
  const row = "flex flex-col gap-1.5 text-sm font-semibold";
  return (
    <form action={href(lang, "/tutors")} className="flex flex-col gap-3.5">
      {f.q && <input type="hidden" name="q" value={f.q} />}
      {f.sort !== "rank" && <input type="hidden" name="sort" value={f.sort} />}
      <label className={row}>
        {L.subject}
        <input name="subject" defaultValue={f.subject ?? ""} placeholder={L.subjectPh} maxLength={40} className={field} />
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
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        <label className={row}>
          {L.mode}
          <select name="mode" defaultValue={f.mode ?? ""} className={field}>
            <option value="">{L.any}</option>
            {MODES.map((m) => (
              <option key={m} value={m}>
                {L.modes[m]}
              </option>
            ))}
          </select>
        </label>
        <label className={row}>
          {L.gender}
          <select name="gender" defaultValue={f.gender ?? ""} className={field}>
            <option value="">{L.any}</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {L.genders[g]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={row}>
        {L.medium}
        <select name="medium" defaultValue={f.medium ?? ""} className={field}>
          <option value="">{L.any}</option>
          {MEDIUMS.map((m) => (
            <option key={m} value={m}>
              {L.mediums[m]}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-2 pt-1">
        <button className="h-11 flex-1 rounded-full bg-primary text-sm font-semibold text-primary-foreground">{L.apply}</button>
        <Link href={href(lang, "/tutors")} className="h-11 rounded-full px-4 text-sm font-semibold leading-[2.75rem] text-muted-foreground hover:bg-muted">
          {L.clear}
        </Link>
      </div>
    </form>
  );
}
