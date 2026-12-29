import { CourseColumns } from "@/components/course-kit/course-right";
import type { Metadata } from "next";
import { Trophy } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { AppList, AppRow } from "@/components/course-kit/app-list";
import { ChallengeTick } from "@/components/course-kit/home-client";
import { Segments } from "@/components/course-kit/segments";
import { PageHero } from "@/components/ui/page-hero";
import { CHALLENGES } from "@/lib/ict/challenges";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { ICT } from "@/lib/ict/kit";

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
    <CourseColumns course={ICT} locale={lang}>
      <PageHero compact className="mb-0 max-sm:mt-0 sm:mb-0" title={L.challenges} text={L.challengesText} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: base }, { label: L.challenges }]} aside={<IconArt><Trophy className="size-[38%]" /></IconArt>} />
      <div className="mx-auto w-full max-w-6xl px-4 pb-12">
        <Segments
          label={L.challenges}
          items={([1, 2, 3] as const).map((lv) => ({
            id: `level-${lv}`,
            label: L.level[lv],
            panel: (
              <AppList cols>
                {CHALLENGES.filter((c) => c.level === lv).map((c) => (
                  <AppRow
                    key={c.key}
                    href={`${base}/challenges/${c.key}`}
                    lead={<span className="grid h-11 w-14 shrink-0 place-items-center rounded-2xl bg-muted text-xs font-bold">{LANG[c.lang]}</span>}
                    title={c.title}
                    sub={c.md.replace(/`/g, "")}
                    wrap
                    trail={<ChallengeTick id={c.key} label={L.app.passed} />}
                  />
                ))}
              </AppList>
            ),
          }))}
        />
      </div>
    </CourseColumns>
  );
}
