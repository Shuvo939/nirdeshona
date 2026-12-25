import type { Metadata } from "next";
import { Building2, ChevronRight, KeyRound, LogIn, Plus } from "@/components/icons";
import { notFound } from "next/navigation";

import { createInstitutionAction, joinInstitutionAction } from "@/app/actions/institutions";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { myInstitutions } from "@/lib/institutions";
import { NAME_MAX, NAME_MIN } from "@/lib/institutions/rules";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const card = "rounded-3xl bg-card p-6 shadow-soft";
const input = "h-12 w-full rounded-2xl border border-border bg-card px-4 outline-none focus:border-foreground";
const primary = "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground";

/** My institutions, joining with a code, and (teachers) creating one. */
export default async function Institutions({ params, searchParams }: PageProps<"/[lang]/institutions">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const t = getDict(locale);
  const I = t.institutions;
  const sp = await searchParams;
  const problemKey = typeof sp.problem === "string" ? sp.problem : "";
  const problem = problemKey in I.problems ? I.problems[problemKey as keyof typeof I.problems] : null;
  const prefill = typeof sp.code === "string" ? sp.code.slice(0, 20) : "";
  const user = await getSessionUser();
  const mine = user ? await myInstitutions(user.id) : [];
  const canCreate = !!user && roleAtLeast(user.role, "teacher");
  const self = href(locale, `/institutions${prefill ? `?code=${encodeURIComponent(prefill)}` : ""}`);

  return (
    <>
      <PageHero title={I.title} text={I.text} crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: I.title }]} />
      <div className="mx-auto grid max-w-5xl gap-5 px-4 pb-12 md:grid-cols-[1fr_22rem]">
        <section aria-labelledby="mine" className={card}>
          <h2 id="mine" className="mb-4 text-lg font-bold">{I.mine}</h2>
          {mine.length === 0 ? (
            <p className="text-sm text-muted-foreground">{I.none}</p>
          ) : (
            <ul className="divide-y divide-border">
              {mine.map((m) => (
                <li key={m.id}>
                  <Link href={href(locale, `/institutions/${m.slug}`)} className="flex items-center gap-3 py-3 hover:text-foreground">
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted"><Building2 className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{m.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {I.roles[m.role]} · {I.members.replace("{n}", formatNumber(m.members, locale))}
                      </span>
                    </span>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-5">
          {problem && (
            <p role="alert" className="rounded-2xl bg-danger-soft p-3 text-sm text-danger">{problem}</p>
          )}
          <section aria-labelledby="join" className={card}>
            <h2 id="join" className="mb-1 text-lg font-bold">{I.join}</h2>
            <p className="mb-4 text-sm text-muted-foreground">{I.joinText}</p>
            {user ? (
              <form action={joinInstitutionAction} className="flex flex-col gap-3">
                <input type="hidden" name="lang" value={locale} />
                <input
                  name="code"
                  required
                  aria-label={t.exams.comp.code}
                  defaultValue={prefill}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={20}
                  placeholder="ABC234"
                  className={`${input} h-14 text-center font-mono text-2xl font-bold tracking-[0.3em] uppercase`}
                />
                <button type="submit" className={primary}><KeyRound className="size-4" /> {I.joinButton}</button>
              </form>
            ) : (
              <Link href={href(locale, `/login?next=${encodeURIComponent(self)}`)} className={primary}><LogIn className="size-4" /> {I.loginToJoin}</Link>
            )}
          </section>

          {user && (
            <section aria-labelledby="create" className={card}>
              <h2 id="create" className="mb-1 text-lg font-bold">{I.create}</h2>
              {canCreate ? (
                <>
                  <p className="mb-4 text-sm text-muted-foreground">{I.createText}</p>
                  <form action={createInstitutionAction} className="flex flex-col gap-3">
                    <input type="hidden" name="lang" value={locale} />
                    <label className="flex flex-col gap-1.5 text-sm font-semibold">
                      {I.name}
                      <input name="name" required minLength={NAME_MIN} maxLength={NAME_MAX} placeholder={I.namePh} className={`${input} font-normal`} />
                    </label>
                    <button type="submit" className={primary}><Plus className="size-4" /> {I.createButton}</button>
                  </form>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">{I.createOnlyTeachers}</p>
              )}
            </section>
          )}
        </div>
      </div>
    </>
  );
}
