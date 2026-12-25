import type { Metadata } from "next";
import { KeyRound } from "@/components/icons";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { PageHero } from "@/components/ui/page-hero";
import { ipOf, rateLimited } from "@/lib/edge";
import { examByJoinCode } from "@/lib/exam/competition";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Students type the code their teacher gave them and land on the institution quiz's page. */
export default async function JoinQuiz({ params, searchParams }: PageProps<"/[lang]/exams/join">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const t = getDict(locale);
  const J = t.exams.comp.join;
  const raw = (await searchParams).code;
  const typed = typeof raw === "string" ? raw.slice(0, 20) : "";

  let problem: string | null = null;
  if (typed) {
    // Codes are short, so guessing is slowed down per address.
    if (await rateLimited("strict", `join:${ipOf(await headers())}`)) problem = J.tooMany;
    else {
      const found = await examByJoinCode(typed);
      if (found) redirect(href(locale, `/exams/${found.slug}?code=${found.code}`));
      problem = J.notFound;
    }
  }

  return (
    <>
      <PageHero title={J.title} text={J.text} crumbs={[{ label: t.nav.home, href: href(locale, "/") }, { label: t.exams.title, href: href(locale, "/exams") }, { label: J.title }]} />
      <div className="mx-auto max-w-md px-4">
        <form method="get" className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-soft">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t.exams.comp.code}
            <input
              name="code"
              required
              defaultValue={typed}
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={20}
              placeholder="ABC234"
              className="h-14 w-full rounded-2xl border border-border bg-card px-4 text-center font-mono text-2xl font-bold tracking-[0.3em] uppercase outline-none focus:border-foreground"
            />
            <span className="text-xs font-normal text-muted-foreground">{t.exams.comp.codeHint}</span>
          </label>
          {problem && (
            <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">
              {problem}
            </p>
          )}
          <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground">
            <KeyRound className="size-4" /> {J.button}
          </button>
        </form>
      </div>
    </>
  );
}
