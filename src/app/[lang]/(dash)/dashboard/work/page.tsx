import type { Metadata } from "next";
import { CheckCircle2, ClipboardCheck, Flag, Inbox, ListChecks, NotebookPen, PenLine, School, Sparkles } from "@/components/icons";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";

import { Markdown } from "@/components/content/markdown";
import { GradeItem, InboxItem, PostItem, QuestionItem, ReportItem, TutorItem, WriterItem } from "@/components/today/work-items";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { todaysWork } from "@/lib/today";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/**
 * Today's work: the everyday queues on the main site (grading, question and post review, writer
 * and tutor requests, reports, contact messages), decided in place with the console's own actions.
 * The admin console stays for the rarer, important jobs.
 */
export default async function TodaysWork({ params }: PageProps<"/[lang]/dashboard/work">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const here = `/${lang}/dashboard/work`;
  const user = await requireUser(lang, here);
  if (user.needsCode) redirect(`/${lang}/verify-login?next=${encodeURIComponent(here)}`);
  if (!roleAtLeast(user.role, "teacher")) redirect(`/${lang}/dashboard`);
  const t = getDict(lang);
  const L = t.today;
  const n = (v: number) => formatNumber(v, lang);
  const w = await todaysWork(user);
  const total = w.grade.total + w.questions.total + w.posts.total + w.writers.total + w.reports.total + w.inbox.total + w.tutors.total;
  const more = (total: number, shown: number) => (total > shown ? <p className="px-2 text-xs text-muted-foreground">{L.more.replace("{n}", n(total - shown))}</p> : null);
  const when = (d: Date | null | undefined) => (d ? formatDate(d, lang, true) : "");

  return (
    <>
      <PageHero title={L.title} text={L.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: L.title }]}>
        {total > 0 && (
          <div className="no-scrollbar -mx-1 mt-5 flex gap-2 overflow-x-auto px-1">
            {(
              [
                ["grade", L.grade, w.grade.total],
                ["questions", L.questions, w.questions.total],
                ["posts", L.posts, w.posts.total],
                ["writers", L.writers, w.writers.total],
                ["reports", L.reports, w.reports.total],
                ["inbox", L.inbox, w.inbox.total],
                ["tutors", L.tutors, w.tutors.total],
              ] as const
            )
              .filter(([, , c]) => c > 0)
              .map(([k, label, c]) => (
                <a key={k} href={`#${k}`} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-card px-3 text-sm font-semibold shadow-soft">
                  {label} <span className="grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[11px] text-background">{n(c)}</span>
                </a>
              ))}
          </div>
        )}
      </PageHero>

      <div className="flex flex-col gap-6 px-4 lg:px-0">
        {total === 0 && (
          <section className="flex flex-col items-center gap-3 rounded-3xl bg-card p-8 text-center shadow-soft" data-all-done>
            <span className="grid size-14 place-items-center rounded-2xl bg-success-soft text-success">
              <CheckCircle2 className="size-7" />
            </span>
            <p className="text-lg font-semibold">{L.allDone}</p>
            <p className="max-w-md text-sm text-muted-foreground">{L.allDoneText}</p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <Link href={href(lang, "/dashboard/studio")} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
                <Sparkles className="size-4" /> {t.studio.title}
              </Link>
              <Link href={href(lang, "/dashboard/studio/questions")} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
                <ListChecks className="size-4" /> {t.studio.q.myQuestions}
              </Link>
            </div>
          </section>
        )}

        {w.grade.total > 0 && (
          <Queue id="grade" icon={<ClipboardCheck className="size-5" />} title={L.grade} text={L.gradeText} n={n(w.grade.total)}>
            {w.grade.rows.map((r) => (
              <GradeItem
                key={r.id}
                L={L}
                id={r.id}
                max={r.maxScore}
                initial={r.score}
                answer={r.text}
                model={r.modelAnswer}
                head={
                  <>
                    <p className="text-xs text-muted-foreground">
                      {r.exam} · {r.student} · {when(r.submittedAt)}
                    </p>
                    <div className="mt-1 text-[15px] font-medium leading-snug">
                      {r.partLabel ? `(${r.partLabel}) ` : ""}
                      <Markdown math className="prose-sm inline">{r.stem.slice(0, 600)}</Markdown>
                    </div>
                  </>
                }
              />
            ))}
            {more(w.grade.total, w.grade.rows.length)}
          </Queue>
        )}

        {w.questions.total > 0 && (
          <Queue id="questions" icon={<ListChecks className="size-5" />} title={L.questions} text={L.questionsText} n={n(w.questions.total)}>
            {w.questions.rows.map((q) => (
              <QuestionItem key={q.id} L={L} id={q.id} head={<Markdown math className="text-[15px] leading-snug">{q.stem.slice(0, 1200)}</Markdown>}>
                {q.options.length > 0 && (
                  <ul className="flex flex-col gap-1.5">
                    {q.options.map((o, i) => (
                      <li key={i} className={cn("rounded-2xl px-3 py-2 text-sm", o.ok ? "bg-success-soft font-semibold text-success" : "bg-muted/70")}>
                        {o.text}
                      </li>
                    ))}
                  </ul>
                )}
                {q.explanation && <p className="text-sm text-muted-foreground">{q.explanation.slice(0, 400)}</p>}
              </QuestionItem>
            ))}
            {more(w.questions.total, w.questions.rows.length)}
          </Queue>
        )}

        {w.posts.total > 0 && (
          <Queue id="posts" icon={<PenLine className="size-5" />} title={L.posts} text={L.postsText} n={n(w.posts.total)}>
            {w.posts.rows.map((p) => (
              <PostItem
                key={p.id}
                L={L}
                id={p.id}
                categoryId={p.categoryId}
                head={
                  <>
                    <p className="text-lg font-bold leading-snug">{p.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.author} · {when(p.submittedAt)}
                    </p>
                    {p.excerpt && <p className="mt-2 text-sm text-muted-foreground">{p.excerpt}</p>}
                  </>
                }
              >
                <Markdown className="prose-sm">{p.body}</Markdown>
              </PostItem>
            ))}
            {more(w.posts.total, w.posts.rows.length)}
          </Queue>
        )}

        {w.writers.total > 0 && (
          <Queue id="writers" icon={<NotebookPen className="size-5" />} title={L.writers} n={n(w.writers.total)}>
            {w.writers.rows.map((a) => (
              <WriterItem
                key={a.id}
                L={L}
                id={a.id}
                head={
                  <>
                    <p className="font-semibold">{a.name}</p>
                    <p className="text-xs text-muted-foreground">{when(a.createdAt)}</p>
                  </>
                }
              >
                <p className="whitespace-pre-wrap text-[15px]">{a.about}</p>
                {a.sampleUrl && (
                  <a href={a.sampleUrl} target="_blank" rel="noreferrer nofollow" className="break-all text-sm font-semibold underline">
                    {L.sample}: {a.sampleUrl}
                  </a>
                )}
              </WriterItem>
            ))}
            {more(w.writers.total, w.writers.rows.length)}
          </Queue>
        )}

        {w.reports.total > 0 && (
          <Queue id="reports" icon={<Flag className="size-5" />} title={L.reports} text={L.reportsText} n={n(w.reports.total)}>
            {w.reports.rows.map((r) => (
              <ReportItem
                key={`${r.type}:${r.id}`}
                L={L}
                type={r.type}
                id={r.id}
                link={r.link}
                head={
                  <>
                    <p className="font-semibold">{r.title ?? r.type}</p>
                    <p className="text-xs text-muted-foreground">
                      {L.times.replace("{n}", n(r.count))} · {r.reasons.join(", ")}
                      {r.author ? ` · ${r.author}` : ""}
                    </p>
                  </>
                }
              >
                {r.excerpt && <p className="rounded-2xl bg-muted/70 px-4 py-3 text-sm">{r.excerpt}</p>}
              </ReportItem>
            ))}
            {more(w.reports.total, w.reports.rows.length)}
          </Queue>
        )}

        {w.inbox.total > 0 && (
          <Queue id="inbox" icon={<Inbox className="size-5" />} title={L.inbox} n={n(w.inbox.total)}>
            {w.inbox.rows.map((m) => (
              <InboxItem
                key={m.id}
                L={L}
                id={m.id}
                email={m.email}
                subject={`Re: Nirdeshona — ${m.topic}`}
                head={
                  <>
                    <p className="font-semibold">{m.name}</p>
                    <p className="break-all text-xs text-muted-foreground">
                      {m.email} · {m.topic} · {when(m.createdAt)}
                    </p>
                  </>
                }
              >
                <p className="whitespace-pre-wrap text-[15px]">{m.message}</p>
                {m.pageUrl && <p className="break-all text-xs text-muted-foreground">{m.pageUrl}</p>}
              </InboxItem>
            ))}
            {more(w.inbox.total, w.inbox.rows.length)}
          </Queue>
        )}

        {w.tutors.total > 0 && (
          <Queue id="tutors" icon={<School className="size-5" />} title={L.tutors} n={n(w.tutors.total)}>
            {w.tutors.rows.map((tu) => (
              <TutorItem
                key={tu.userId}
                L={L}
                userId={tu.userId}
                docUrl={tu.hasDoc ? `/api/tutors/doc/${encodeURIComponent(tu.userId)}` : null}
                profileUrl={href(lang, `/tutors/${tu.code}`)}
                head={
                  <>
                    <p className="font-semibold">
                      {tu.name} <span className="font-mono text-xs text-muted-foreground">{tu.code}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{tu.headline}</p>
                    <p className="text-xs text-muted-foreground">
                      {tu.subjects.slice(0, 5).join(", ")} · {tu.district}
                    </p>
                  </>
                }
              />
            ))}
            {more(w.tutors.total, w.tutors.rows.length)}
          </Queue>
        )}

        {roleAtLeast(user.role, "admin") && <p className="rounded-2xl px-2 text-xs text-muted-foreground">{L.console}</p>}
      </div>
    </>
  );
}

function Queue({ id, icon, title, text, n, children }: { id: string; icon: ReactNode; title: string; text?: string; n: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-card shadow-soft">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-lg font-bold leading-tight">
            {title} <span className="rounded-full bg-foreground px-2 text-xs leading-5 text-background">{n}</span>
          </h2>
          {text && <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>}
        </div>
      </div>
      <ul className="flex flex-col gap-3">{children}</ul>
    </section>
  );
}
