import type { Metadata } from "next";
import { ArrowRight, Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { CHALLENGES } from "@/lib/ict/challenges";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/challenges">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return { title: `${L.challenges} — HSC ICT`, description: L.challengesText, alternates: { canonical: `/${lang}/ict/challenges` } };
}

const LANG = { c: "C", python: "Python", sql: "SQL" } as const;

export default async function ChallengesPage({ params }: PageProps<"/[lang]/ict/challenges">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.ict;
  const base = href(lang, "/ict");
  return (
    <>
      <PageHero title={L.challenges} text={L.challengesText} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: base }, { label: L.challenges }]} aside={<IconArt><Trophy className="size-[38%]" /></IconArt>} />
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-2">
        {([1, 2, 3] as const).map((lv) => (
          <section key={lv} className="mb-6">
            <h2 className="mb-3 px-1 text-lg font-bold">{L.level[lv]}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {CHALLENGES.filter((c) => c.level === lv).map((c) => (
                <li key={c.key}>
                  <Link href={`${base}/challenges/${c.key}`} className="flex h-full items-start gap-3 rounded-3xl bg-card p-4 shadow-soft transition hover:shadow-hover">
                    <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs font-bold">{LANG[c.lang]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{c.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{c.md.replace(/`/g, "")}</span>
                    </span>
                    <ArrowRight className="mt-1 size-4 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
