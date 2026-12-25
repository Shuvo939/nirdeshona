import type { Metadata } from "next";
import { CheckCircle2, Eye, MessageCircleQuestion } from "@/components/icons";
import { notFound } from "next/navigation";
import { z } from "zod";

import { CommentThread } from "@/components/community/comment-thread";
import { Markdown } from "@/components/content/markdown";
import { ViewBeacon } from "@/components/content/view-beacon";
import { RecordRead } from "@/components/blog/record-read";
import { AnswerActions, AnswerComposer, QuestionActions, VoteBox } from "@/components/forum/question-parts";
import { QaRail } from "@/components/forum/rails";
import { CommunityFrame } from "@/components/social/frame";
import { FeedTime } from "@/components/ui/feed-time";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getThread, similarQuestions, type Author } from "@/lib/forum";
import { excerpt } from "@/lib/forum/rules";
import { formatNumber, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { cn, href } from "@/lib/utils";

const Id = z.uuid();

async function load(lang: string, id: string) {
  if (!isLocale(lang) || !Id.safeParse(id).success) notFound();
  const user = await getSessionUser();
  const viewer = user ? { id: user.id, staff: roleAtLeast(user.role, "teacher") } : null;
  const data = await getThread(id, viewer);
  if (!data || data.thread.kind !== "question") notFound();
  return { locale: lang as Locale, viewer, ...data };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/community/questions/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  const { thread } = await load(lang, id);
  return {
    title: thread.title ?? undefined,
    description: excerpt(thread.body, 160) || thread.title,
    alternates: { canonical: `/${lang}/community/questions/${id}` },
    robots: thread.status === "hidden" ? { index: false } : undefined,
  };
}

function Byline({ a, anonymous, verb, date, locale, L }: { a: Author | null; anonymous: boolean; verb: string; date: string; locale: Locale; L: ReturnType<typeof getDict>["qa"] }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 text-sm">
      {a ? (
        <Link href={profileHref(locale, a)} className="shrink-0">
          <UserAvatar name={a.name} image={a.image} className="size-9 text-xs" />
        </Link>
      ) : (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground/[0.08] text-xs font-bold">?</span>
      )}
      <span className="min-w-0">
        <span className="block truncate font-semibold">
          {a ? (
            <Link href={profileHref(locale, a)} className="hover:underline">
              {a.name}
            </Link>
          ) : (
            L.anonymous
          )}
          {a && anonymous && <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium">{L.anonymous}</span>}
        </span>
        <span className="block text-xs text-muted-foreground">
          {verb} · <FeedTime date={date} locale={locale} />
        </span>
      </span>
    </div>
  );
}

/** One question: votes, the question, comments on it, answers (best pinned on top), "your answer". */
export default async function QuestionPage({ params }: PageProps<"/[lang]/community/questions/[id]">) {
  const { lang, id } = await params;
  const { locale, viewer, thread: q, answers } = await load(lang, id);
  const t = getDict(locale);
  const L = t.qa;
  const n = (v: number) => formatNumber(v, locale);
  const staff = !!viewer?.staff;
  const related = await similarQuestions(`${q.title ?? ""} ${q.tags.join(" ")}`, 6, q.id).catch(() => []);
  const listHref = href(locale, "/community/questions");
  const path = href(locale, `/community/questions/${q.id}`);
  const loginHref = `${href(locale, "/login")}?next=${encodeURIComponent(path)}`;
  const best = answers.find((a) => a.accepted);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "QAPage",
    mainEntity: {
      "@type": "Question",
      name: q.title,
      text: q.body || q.title,
      answerCount: answers.length,
      upvoteCount: q.score,
      dateCreated: q.createdAt,
      author: { "@type": "Person", name: q.author?.name ?? L.anonymous },
      ...(best ? { acceptedAnswer: { "@type": "Answer", text: best.body, upvoteCount: best.score, dateCreated: best.createdAt, author: { "@type": "Person", name: best.author?.name ?? L.anonymous } } } : {}),
      suggestedAnswer: answers
        .filter((a) => !a.accepted)
        .slice(0, 5)
        .map((a) => ({ "@type": "Answer", text: a.body, upvoteCount: a.score, dateCreated: a.createdAt, author: { "@type": "Person", name: a.author?.name ?? L.anonymous } })),
    },
  };

  const rail = (
    <>
      {related.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-2 text-base font-semibold">{L.related}</h2>
          <ul className="flex flex-col gap-1">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={href(locale, `/community/questions/${r.id}`)} className="flex items-start gap-2 rounded-lg p-1.5 text-sm transition hover:bg-muted">
                  <span className={cn("mt-px min-w-7 rounded px-1 text-center text-xs font-bold tabular-nums", r.solved ? "bg-success text-white" : "bg-muted text-muted-foreground")}>{n(r.answers)}</span>
                  <span className="min-w-0 leading-snug">{r.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <QaRail locale={locale} />
    </>
  );

  return (
    <CommunityFrame locale={locale} right={rail}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ViewBeacon type="thread" id={q.id} />
      <RecordRead id={`t:${q.id}`} cat={"qa"} author={q.anonymous ? null : (q.author?.id ?? null)} />
      <nav className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground">
        <MessageCircleQuestion className="size-4" />
        <Link href={listHref} className="hover:text-foreground hover:underline">
          {L.title}
        </Link>
      </nav>

      <article className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-6">
        {(q.status !== "open" || q.faq) && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {q.status === "closed" && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold">{L.closed}</span>}
            {q.status === "hidden" && <span className="rounded-full bg-danger/15 px-2.5 py-0.5 text-xs font-bold text-danger">{L.hidden}</span>}
            {q.faq && <span className="rounded-full bg-foreground/[0.08] px-2.5 py-0.5 text-xs font-bold">{L.faq}</span>}
          </div>
        )}
        <h1 className="text-xl font-bold leading-snug sm:text-2xl">{q.title}</h1>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Byline a={q.author} anonymous={q.anonymous} verb={L.asked} date={q.createdAt} locale={locale} L={L} />
          <span className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Eye className="size-4" /> {n(q.viewCount)}
            </span>
            {q.solved && (
              <span className="inline-flex items-center gap-1 font-semibold text-success">
                <CheckCircle2 className="size-4" /> {L.solved}
              </span>
            )}
          </span>
        </div>
        <div className="mt-4 flex gap-4">
          <div className="hidden shrink-0 sm:block">
            <VoteBox type="thread" id={q.id} score={q.score} mine={q.myVote} own={q.mine} locale={locale} L={L} />
          </div>
          <div className="min-w-0 flex-1">
            {q.body && <Markdown className="prose-nd max-w-none text-[16px]">{q.body}</Markdown>}
            {q.tags.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {q.tags.map((tag) => (
                  <li key={tag}>
                    <Link href={`${listHref}?tag=${encodeURIComponent(tag)}`} className="rounded-md bg-foreground/[0.06] px-2 py-0.5 text-xs font-medium transition hover:bg-foreground/[0.12]">
                      #{tag}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {q.editedAt && <p className="mt-3 text-xs text-muted-foreground">({L.edited})</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <div className="sm:hidden">
            <VoteBox type="thread" id={q.id} score={q.score} mine={q.myVote} own={q.mine} locale={locale} L={L} vertical={false} />
          </div>
          <QuestionActions
            id={q.id}
            locale={locale}
            L={L}
            following={q.following}
            mine={q.mine}
            staff={staff}
            status={q.status}
            faq={q.faq}
            pinned={q.pinned}
            title={q.title ?? ""}
            body={q.body}
            tags={q.tags}
            listHref={listHref}
          />
        </div>
        <details className="group mt-3 rounded-xl bg-muted/50 px-3 py-2" open={q.commentCount > 0}>
          <summary className="cursor-pointer list-none text-sm font-semibold text-muted-foreground [&::-webkit-details-marker]:hidden">
            {L.commentsTitle} {q.commentCount > 0 && `(${n(q.commentCount)})`}
          </summary>
          <div className="pt-2">
            <CommentThread
              target={{ kind: "thread", id: q.id }}
              locale={locale}
              loginHref={loginHref}
              signupHref={href(locale, "/signup")}
              postAuthorId={q.anonymous ? null : (q.author?.id ?? null)}
              labels={t.community}
              title=""
              placeholder={L.commentPh}
              empty=""
              anchorId="question-comments"
            />
          </div>
        </details>
      </article>

      <h2 className="mb-3 mt-6 px-1 text-lg font-bold">{answers.length ? L.answersTitle.replace("{n}", n(answers.length)) : L.noAnswers}</h2>
      <div className="flex flex-col gap-3">
        {answers.map((a) => (
          <article
            key={a.id}
            id={`answer-${a.id}`}
            className={cn("scroll-mt-24 rounded-2xl border bg-card p-4 shadow-soft sm:p-5", a.accepted ? "border-success ring-1 ring-success/40" : "border-border")}
          >
            {a.accepted && (
              <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-success px-3 py-1 text-xs font-bold text-white">
                <CheckCircle2 className="size-3.5" /> {L.best}
              </p>
            )}
            <div className="flex gap-4">
              <div className="hidden shrink-0 sm:block">
                <VoteBox type="answer" id={a.id} score={a.score} mine={a.myVote} own={a.mine} locale={locale} L={L} />
              </div>
              <div className="min-w-0 flex-1">
                <Byline a={a.author} anonymous={a.anonymous} verb={L.answered} date={a.createdAt} locale={locale} L={L} />
                <Markdown className="prose-nd mt-3 max-w-none text-[16px]">{a.body}</Markdown>
                {a.editedAt && <p className="mt-2 text-xs text-muted-foreground">({L.edited})</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <div className="sm:hidden">
                    <VoteBox type="answer" id={a.id} score={a.score} mine={a.myVote} own={a.mine} locale={locale} L={L} vertical={false} />
                  </div>
                  <AnswerActions id={a.id} threadId={q.id} locale={locale} L={L} accepted={a.accepted} canAccept={q.mine || staff} mine={a.mine} staff={staff} body={a.body} />
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-6">
        <AnswerComposer threadId={q.id} locale={locale} L={L} closed={q.status !== "open"} />
      </div>
    </CommunityFrame>
  );
}
