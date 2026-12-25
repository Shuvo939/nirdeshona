import type { Metadata } from "next";
import { NotebookPen, Search, Sparkles } from "@/components/icons";
import { notFound } from "next/navigation";

import { TutorIcon } from "@/components/icons/nd-icons";
import { BlogHome } from "@/components/blog/blog-home";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { categoryCounts, getCategories, getSection } from "@/lib/content/queries";
import { TuitionCardView } from "@/components/tutors/tuition-card";
import { TutorCardView } from "@/components/tutors/tutor-card";
import Link from "@/components/ui/link";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { levelNames } from "@/lib/tutors";
import { tutorFeed } from "@/lib/tutors/feed";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/community/tutors">): Promise<Metadata> {
  const { lang } = await params;
  const T = getDict(isLocale(lang) ? lang : "bn").tutors;
  return { title: T.feedTitle, alternates: { canonical: `/${lang}/community/tutors` } };
}

/**
 * The community's Tutors tab: tutors and tuition posts in one personalised feed (a tutor sees fitting
 * tuition first, a parent or student sees tutors near them first), with the full tutor pages one tap away.
 */
export default async function CommunityTutorsPage({ params }: PageProps<"/[lang]/community/tutors">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const T = t.tutors;
  const user = await getSessionUser();
  const [{ items, isTutor, personal }, names] = await Promise.all([
    tutorFeed(user?.id ?? null).catch(() => ({ items: [], isTutor: false, personal: false })),
    levelNames(lang).catch(() => ({}) as Record<string, string>),
  ]);
  const section = await getSection(BLOG_SECTION);
  if (!section) notFound();
  const [categories, counts] = await Promise.all([getCategories(section.id), categoryCounts(section.id, section.kind, lang)]);
  const header = (
    <header className="bg-card p-4 shadow-soft sm:rounded-2xl sm:p-5">
      <h1 className="flex items-center gap-2 text-xl font-bold">
        <TutorIcon className="size-6" /> {T.feedTitle}
      </h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        {personal && <Sparkles className="size-3.5" aria-hidden />}
        {personal ? (isTutor ? T.feedTutor : T.feedSeeker) : T.feedGuest}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-sm font-semibold">
        <Link href={href(lang, "/tutors")} className="flex flex-col items-center gap-1 rounded-xl bg-muted px-2 py-2.5 text-center hover:bg-foreground/10">
          <Search className="size-4" /> {T.findTutors}
        </Link>
        <Link href={href(lang, "/tuition")} className="flex flex-col items-center gap-1 rounded-xl bg-muted px-2 py-2.5 text-center hover:bg-foreground/10">
          <NotebookPen className="size-4" /> {T.tuitionPosts}
        </Link>
        <Link href={href(lang, "/tuition/new")} className="flex flex-col items-center gap-1 rounded-xl bg-primary px-2 py-2.5 text-center text-primary-foreground">
          <TutorIcon className="size-4" /> {t.tuition.post}
        </Link>
      </div>
    </header>
  );
  // Matching tutors / tuition first (their own personal order), then tutors' posts as a learning feed with ⚙.
  const matches = items.length ? (
    <section className="overflow-hidden bg-card shadow-soft sm:rounded-2xl">
      <div className="flex items-center justify-between px-4 pb-1 pt-3.5">
        <h2 className="text-[15px] font-bold">{T.matchTitle}</h2>
        <Link href={href(lang, isTutor ? "/tuition" : "/tutors")} className="text-sm font-semibold text-muted-foreground hover:text-foreground">
          {T.seeAllMatches}
        </Link>
      </div>
      <div className="flex flex-col divide-y divide-border">
        {items.slice(0, 3).map((it) =>
          it.kind === "tuition" ? (
            <TuitionCardView key={`p${it.p.id}`} p={it.p} locale={lang} L={t.tuition} levelNames={names} match={(it.p.fit ?? 0) >= 4} />
          ) : (
            <TutorCardView key={`t${it.t.code}`} t={it.t} locale={lang} L={T} levelNames={names} />
          ),
        )}
      </div>
    </section>
  ) : (
    <p className="bg-card p-6 text-center text-sm text-muted-foreground shadow-soft sm:rounded-2xl">{T.feedEmpty}</p>
  );
  return (
    <BlogHome
      locale={lang}
      sectionId={section.id}
      categories={categories}
      counts={counts}
      community
      kind="tutors"
      composerOverride={header}
      extra={
        <>
          {matches}
          <h2 className="px-4 pt-1 text-[15px] font-bold sm:px-1">{T.postsTitle}</h2>
        </>
      }
    />
  );
}
