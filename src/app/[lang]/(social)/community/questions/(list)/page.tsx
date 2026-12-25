import type { Metadata } from "next";
import { AskComposer } from "@/components/forum/ask-composer";
import { BlogHome } from "@/components/blog/blog-home";
import { BLOG_SECTION } from "@/lib/blog/rules";
import { categoryCounts, getCategories, getSection } from "@/lib/content/queries";
import { AskLink } from "@/components/forum/ask-dialog";
import { MessageCircleQuestion, Search, X } from "@/components/icons";
import { notFound } from "next/navigation";

import { QuestionCard } from "@/components/forum/question-card";
import { QaRail } from "@/components/forum/rails";
import { CommunityFrame } from "@/components/social/frame";
import Link from "@/components/ui/link";
import { Pagination } from "@/components/ui/pagination";
import { listQuestions, type QuestionSort } from "@/lib/forum";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

const SORTS: QuestionSort[] = ["active", "new", "top", "unanswered", "solved"];
const PAGE = 20;

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/community/questions">): Promise<Metadata> {
  const { lang } = await params;
  const sp = await searchParams;
  const L = getDict(isLocale(lang) ? lang : "bn").qa;
  const filtered = !!(sp.q || sp.tag || sp.sort || sp.page);
  return { title: L.title, description: L.text, alternates: { canonical: `/${lang}/community/questions` }, robots: filtered ? { index: false } : undefined };
}

/** The Q&A list: search, sort tabs, a tag filter, question cards and "more". */
export default async function QuestionsPage({ params, searchParams }: PageProps<"/[lang]/community/questions">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const sort = (SORTS as string[]).includes(one(sp.sort)) ? (one(sp.sort) as QuestionSort) : "active";
  const tag = one(sp.tag).slice(0, 40) || null;
  const q = one(sp.q).slice(0, 120) || null;
  const page = Math.max(1, Math.min(50, Number(one(sp.page)) || 1));
  const L = getDict(lang).qa;
  // The Q&A tab itself (no search, tag, sort or page): the community's personalised feed, questions only, with ⚙.
  if (!q && !tag && sort === "active" && page === 1) {
    const section = await getSection(BLOG_SECTION);
    if (!section) notFound();
    const [categories, counts] = await Promise.all([getCategories(section.id), categoryCounts(section.id, section.kind, lang)]);
    const base0 = href(lang, "/community/questions");
    return (
      <>
        <h1 className="sr-only">{L.title}</h1>
        <BlogHome
          locale={lang}
          sectionId={section.id}
          categories={categories}
          counts={counts}
          community
          kind="qa"
          right={<QaRail locale={lang} />}
          composerOverride={<AskComposer href={href(lang, "/community/questions/ask")} prompt={L.askPrompt} />}
          extra={
            <form action={base0} className="flex gap-2 bg-card p-3 shadow-soft sm:rounded-2xl">
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-4 focus-within:ring-2 focus-within:ring-foreground/20">
                <Search className="size-4 shrink-0 text-muted-foreground" />
                <input name="q" placeholder={L.search} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
                <VoiceButton />
              </label>
              <Link href={`${base0}?sort=unanswered`} className="inline-flex h-10 shrink-0 items-center rounded-full bg-muted px-4 text-sm font-semibold hover:bg-foreground/10">
                {L.sorts.unanswered}
              </Link>
            </form>
          }
        />
      </>
    );
  }
  const list = await listQuestions({ sort, tag, q, limit: PAGE + 1, offset: (page - 1) * PAGE }).catch(() => []);
  const more = list.length > PAGE;
  const base = href(lang, "/community/questions");
  const qs = (o: Record<string, string | number | null>) => {
    const u = new URLSearchParams();
    const all: Record<string, string | number | null> = { sort: sort === "active" ? null : sort, tag, q, page: null, ...o };
    for (const [k, v] of Object.entries(all)) if (v !== null && v !== "" && !(k === "page" && String(v) === "1")) u.set(k, String(v));
    const s = u.toString();
    return s ? `${base}?${s}` : base;
  };

  return (
    <CommunityFrame locale={lang} right={<QaRail locale={lang} />}>
      <div className="flex flex-col gap-4">
        <AskComposer href={href(lang, "/community/questions/ask")} prompt={L.askPrompt} />
        <header className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
                <MessageCircleQuestion className="size-6" /> {L.title}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">{L.text}</p>
            </div>
            <AskLink href={href(lang, "/community/questions/ask")} className="inline-flex h-10 shrink-0 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
              {L.ask}
            </AskLink>
          </div>
          <form action={base} className="mt-4 flex gap-2">
            {sort !== "active" && <input type="hidden" name="sort" value={sort} />}
            {tag && <input type="hidden" name="tag" value={tag} />}
            <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-4 focus-within:ring-2 focus-within:ring-foreground/20">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input name="q" defaultValue={q ?? ""} placeholder={L.search} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
              <VoiceButton />
            </label>
            <button className="h-11 shrink-0 rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-foreground/[0.05]">{L.searchBtn}</button>
          </form>
          <nav className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
            {SORTS.map((s) => (
              <Link
                key={s}
                href={qs({ sort: s === "active" ? null : s, page: null })}
                className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition", s === sort ? "bg-foreground text-background" : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground")}
              >
                {L.sorts[s]}
              </Link>
            ))}
          </nav>
          {tag && (
            <p className="mt-3 flex items-center gap-2 text-sm">
              <span className="rounded-md bg-foreground px-2 py-0.5 font-semibold text-background">#{tag}</span>
              <Link href={qs({ tag: null, page: null })} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                <X className="size-4" /> {L.clearTag}
              </Link>
            </p>
          )}
        </header>

        {list.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-soft">
            <MessageCircleQuestion className="mx-auto size-10 text-muted-foreground" />
            <p className="mt-3 text-muted-foreground">{q || tag ? L.noMatch : L.empty}</p>
            <Link href={href(lang, "/community/questions/ask")} className="mt-4 inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">
              {L.ask}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {list.slice(0, PAGE).map((item) => (
              <QuestionCard key={item.id} q={item} locale={lang} L={L} />
            ))}
          </div>
        )}
        <Pagination page={page} hasNext={more} locale={lang} hrefFor={(p) => qs({ page: p })} />
      </div>
    </CommunityFrame>
  );
}
