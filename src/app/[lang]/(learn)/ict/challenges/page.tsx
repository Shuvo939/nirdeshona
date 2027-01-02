import { CourseColumns } from "@/components/course-kit/course-right";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { ChallengeCount, ChallengeTick } from "@/components/course-kit/home-client";
import { Segments } from "@/components/course-kit/segments";
import { PageHero } from "@/components/ui/page-hero";
import { kitContent } from "@/lib/course-kit/all";
import type { SlimChallenge } from "@/lib/course-kit/content";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { kitMeta } from "@/lib/course-kit/meta";
import { getDict } from "@/lib/i18n/dict";
import { CHALLENGE_TEXT } from "@/lib/i18n/ict-challenges";
import { href } from "@/lib/utils";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/challenges">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return kitMeta(await kitContent("ict"), lang, `/challenges`, `${L.challenges} — HSC ICT`, CHALLENGE_TEXT[isLocale(lang) ? lang : "bn"].text);
}

const ROOMS = [
  { chapter: 4, name: "HTML" },
  { chapter: 5, name: "C" },
  { chapter: 6, name: "SQL" },
] as const;

/** By chapter, and in it from easy to hard. */
export default async function ChallengesPage({ params }: PageProps<"/[lang]/ict/challenges">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const L = getDict(lang).ict;
  const T = CHALLENGE_TEXT[lang];
  const base = href(lang, "/ict");
  const course = await kitContent("ict");
  const group = (title: string, list: SlimChallenge[]) =>
    list.length > 0 && (
      <section key={title}>
        <GroupTitle note={<ChallengeCount ids={list.map((c) => c.key)} text={T.solvedOf} locale={lang} />}>{title}</GroupTitle>
        <AppList cols>
          {list.map((c) => (
            <AppRow key={c.key} href={`${base}/challenges/${c.key}`} title={c.title.replace(/^(Python|SQL): /, "")} sub={c.md.replace(/`/g, "")} wrap trail={<ChallengeTick id={c.key} label={L.app.passed} />} />
          ))}
        </AppList>
      </section>
    );
  return (
    <CourseColumns course={course} locale={lang}>
      <PageHero compact className="mb-0 max-sm:mt-0 sm:mb-0" title={L.challenges} text={T.text} />
      <div className="mx-auto w-full max-w-6xl px-4 pb-12">
        <Segments
          label={L.challenges}
          items={ROOMS.map(({ chapter, name }) => {
            const here = course.challenges.filter((c) => c.chapter === chapter);
            return {
              id: name.toLowerCase(),
              label: `${lang === "bn" ? "অধ্যায়" : "Chapter"} ${formatNumber(chapter, lang)} · ${name}`,
              panel: (
                <div className="flex flex-col gap-7">
                  {([1, 2, 3] as const).map((lv) => group(L.level[lv], here.filter((c) => c.level === lv && c.lang !== "python")))}
                  {group(T.python, here.filter((c) => c.lang === "python"))}
                </div>
              ),
            };
          })}
        />
      </div>
    </CourseColumns>
  );
}
