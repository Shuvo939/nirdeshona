import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { CourseColumns } from "@/components/course-kit/course-right";
import { SetList } from "@/components/course-kit/set-list";
import { PageHero } from "@/components/ui/page-hero";
import type { KitContent } from "@/lib/course-kit/content";
import { practiceRows } from "@/lib/course-kit/sets";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

const T = {
  bn: { how: "কীভাবে কাজ করে", steps: [["ধারণা জড়ো করো", "কয়েকটি প্রশ্নের উত্তর এক-দুই শব্দে লেখো"], ["সাজাও", "কোন অংশের পরে কোনটি, দেখে নাও"], ["প্রথম বাক্য", "একটি ধাঁচ বেছে নিজের কথা বসাও"], ["লেখো", "লিখতে লিখতেই কাঠামো, দৈর্ঘ্য আর চেনা ভুল ধরা পড়ে"], ["মডেলের সাথে মেলাও", "পাস, ভালো আর A+ মানের উত্তর, কেন কোনটি এমন"]], marks: "{n} নম্বর", soon: "তৈরি হচ্ছে" },
  en: { how: "How it works", steps: [["Gather ideas", "Answer a few questions in a word or two"], ["Plan", "See which part comes after which"], ["The first sentence", "Choose a pattern and put your own idea in it"], ["Write", "Form, length and common slips are checked as you write"], ["Compare", "Pass, good and A+ answers, and why each is what it is"]], marks: "{n} marks", soon: "Being made" },
};

/** The writing studio of a course: its topics by question. Names only; a topic itself opens behind the gate like any set. */
export function KitStudio({ course, lang }: { course: KitContent; lang: Locale }) {
  const L = course.labels(lang);
  const t = T[lang];
  const base = href(lang, course.kit.path);
  const items = course.sets?.items.filter((i) => i.write) ?? [];
  const writing = course.papers?.find((p) => p.id === "writing");
  const coming = writing && "from" in writing ? course.units.filter((u) => u.n >= writing.from && u.n <= writing.to && !items.some((i) => i.module === u.n)) : [];
  const marks = (n: number) => t.marks.replace("{n}", formatNumber(course.marks?.[n - course.kit.first] ?? 0, lang));
  const name = (n: number) => {
    const u = course.units.find((x) => x.n === n)!;
    return lang === "bn" ? u.title : u.en;
  };
  return (
    <CourseColumns course={course} locale={lang}>
      <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
        <PageHero compact className="max-sm:mt-0" title={L.playground} text={L.playgroundText} />
        <div className="flex flex-col gap-8">
          {items.map((i) => (
            <section key={i.id}>
              <GroupTitle note={marks(i.module)}>{name(i.module)}</GroupTitle>
              <SetList rows={practiceRows(i)} base={base} locale={lang} item={i} />
            </section>
          ))}
          {coming.length > 0 && (
            <section>
              <GroupTitle>{t.soon}</GroupTitle>
              <AppList cols>{coming.map((u) => <AppRow key={u.n} title={name(u.n)} sub={marks(u.n)} />)}</AppList>
            </section>
          )}
          <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
            <h2 className="font-bold">{t.how}</h2>
            <ol className="mt-2 grid gap-x-8 sm:grid-cols-2">
              {t.steps.map(([a, b], i) => (
                <li key={a} className="flex gap-3 py-2.5">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">{formatNumber(i + 1, lang)}</span>
                  <p className="text-[15px] leading-snug"><b>{a}</b><span className="block text-muted-foreground">{b}</span></p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </CourseColumns>
  );
}
