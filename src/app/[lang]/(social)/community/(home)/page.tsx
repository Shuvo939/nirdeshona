import type { Metadata } from "next";
import { MessageCircleQuestion } from "lucide-react";
import { notFound } from "next/navigation";

import { AdSlot } from "@/components/ads/ad-slot";
import { BlogHome } from "@/components/blog/blog-home";
import Link from "@/components/ui/link";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { listQuestions } from "@/lib/forum";
import { categoryCounts, getCategories, getSection } from "@/lib/content/queries";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const revalidate = 86400;

export async function generateMetadata({ params }: PageProps<"/[lang]/community">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.social.name, description: t.social.tagline, alternates: { canonical: `/${lang}/community`, languages: { bn: "/bn/community", en: "/en/community" } } };
}

/** The community home: one feed with the composer to ask, write or post in a group. */
export default async function CommunityPage({ params }: PageProps<"/[lang]/community">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const section = await getSection(BLOG_SECTION);
  if (!section) notFound();
  const [categories, counts, questions] = await Promise.all([
    getCategories(section.id),
    categoryCounts(section.id, section.kind, lang),
    listQuestions({ sort: "active", limit: 4 }).catch(() => []),
  ]);
  const L = t.qa;
  const n = (v: number) => formatNumber(v, lang);
  const qa = questions.length > 0 && (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <MessageCircleQuestion className="size-4" /> {L.title}
        </h2>
        <Link href={href(lang, "/community/questions")} className="text-sm font-semibold text-muted-foreground hover:text-foreground">
          {t.social.seeAll}
        </Link>
      </div>
      <ul className="flex flex-col">
        {questions.map((q) => (
          <li key={q.id}>
            <Link href={href(lang, `/community/questions/${q.id}`)} className="flex items-start gap-3 rounded-xl px-2 py-2 transition hover:bg-muted">
              <span className={`mt-0.5 min-w-8 rounded-md px-1.5 py-0.5 text-center text-xs font-bold tabular-nums ${q.solved ? "bg-success text-white" : "bg-muted text-muted-foreground"}`}>{n(q.answerCount)}</span>
              <span className="min-w-0 text-[15px] font-medium leading-snug">{q.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
  const extra = (
    <>
      {qa}
      <AdSlot slot="feed-inline" />
    </>
  );
  return (
    <>
      <h1 className="sr-only">{t.social.name}</h1>
      <BlogHome locale={lang} sectionId={section.id} categories={categories} counts={counts} community extra={extra} />
    </>
  );
}
