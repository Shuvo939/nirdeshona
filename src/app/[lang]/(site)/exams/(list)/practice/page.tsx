import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GuestNote } from "@/components/study/kit/guest-note";
import { ToolShell } from "@/components/study/kit/shell";
import { PracticeTool } from "@/components/study/practice/practice-tool";
import { getSessionUser } from "@/lib/auth/session";
import { coachStats } from "@/lib/coach";
import { creditsFor } from "@/lib/credits";
import { customQuizOptions } from "@/lib/exam/custom";
import { practiceSetsOf } from "@/lib/exam/saved";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { practiceText } from "@/lib/i18n/practice";
import { myClass } from "@/lib/prefs";

export async function generateMetadata({ params }: PageProps<"/[lang]/exams/practice">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return { title: getDict(lang).study.practice, description: practiceText(lang).text, alternates: { canonical: `/${lang}/exams/practice`, languages: { bn: "/bn/exams/practice", en: "/en/exams/practice" } } };
}

export default async function PracticePage({ params, searchParams }: PageProps<"/[lang]/exams/practice">) {
  const { lang } = await params;
  const sp = await searchParams;
  if (!isLocale(lang)) notFound();
  const one = (v: string | string[] | undefined) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : undefined);
  const user = await getSessionUser();
  const t = getDict(lang);
  const T = practiceText(lang);
  const bn = lang === "bn";
  const [bank, mine, stats, credits, sets] = await Promise.all([
    customQuizOptions(lang, user?.id ?? null),
    user ? myClass(user.id).catch(() => null) : null,
    user ? coachStats(user.id, lang).catch(() => null) : null,
    user ? creditsFor(user.id).catch(() => null) : null,
    user ? practiceSetsOf(user.id).catch(() => []) : [],
  ]);
  return (
    <ToolShell lang={lang} tool="practice" title={t.study.practice} text={T.text}>
      {!user && <GuestNote lang={lang} title={T.guest.title} text={T.guest.text} login={T.guest.login} next="/exams/practice" />}
      <PracticeTool
        lang={lang}
        userId={user?.id ?? null}
        t={t.exams}
        q={t.quiz}
        initial={{ subject: one(sp.subject), chapter: one(sp.chapter), source: sp.source === "board" ? "board" : undefined, set: one(sp.set), like: one(sp.like) }}
        mine={mine}
        weak={(stats?.weak ?? []).flatMap((w) => (w.chapterId ? [w.chapterId] : []))}
        credits={credits ? { left: credits.left, perAnswer: credits.prices.grade } : null}
        sets={sets}
        rows={bank.map((o) => ({
          levelId: o.levelId,
          levelSlug: o.levelSlug,
          parentSlug: o.parentSlug,
          subjectSlug: o.subjectSlug,
          levelName: bn ? o.levelBn : (o.levelEn ?? o.levelBn),
          subjectId: o.subjectId,
          subjectName: bn ? o.subjectBn : (o.subjectEn ?? o.subjectBn),
          chapterId: o.chapterId,
          chapterName: bn ? o.chapterBn : (o.chapterEn ?? o.chapterBn),
          type: o.type,
          difficulty: o.difficulty,
          parts: o.parts,
          n: o.n,
          unseen: o.unseen,
          mistakes: o.mistakes,
          saved: o.saved,
          board: o.board,
        }))}
      />
    </ToolShell>
  );
}
