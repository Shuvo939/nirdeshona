import type { Metadata } from "next";
import { LogIn, PenLine } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { WritingCheck } from "@/components/study/writing-check";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { creditsFor } from "@/lib/credits";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/study/writing">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).study.writing;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/study/writing`, languages: { bn: "/bn/study/writing", en: "/en/study/writing" } } };
}

export default async function WritingPage({ params }: PageProps<"/[lang]/study/writing">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.study.writing;
  const user = await getSessionUser();
  const credits = user && (await creditsFor(user.id));

  return (
    <>
      <PageHero
        title={L.title}
        text={L.text}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: t.study.title, href: href(lang, "/study") }, { label: L.title }]}
        aside={
          <IconArt>
            <PenLine className="size-[38%]" />
          </IconArt>
        }
      />
      <div className="mx-auto max-w-3xl px-4 pb-10">
        {user && credits ? (
          <WritingCheck L={L} lang={lang} credits={{ ...credits, cost: credits.prices.writing }} />
        ) : (
          <section className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-lg font-semibold">{L.login}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{L.loginText}</p>
            </div>
            <Link
              href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/study/writing`)}`}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
            >
              <LogIn className="size-4" /> {t.nav.login}
            </Link>
          </section>
        )}
      </div>
    </>
  );
}
