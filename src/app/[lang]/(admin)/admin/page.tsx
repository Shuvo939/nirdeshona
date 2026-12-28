import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import { Activity, ArrowRight, CheckCircle2, ChevronRight, BookOpenText, ClipboardCheck, ClipboardList, Eye, FilePlus2, Flag, GraduationCap, Inbox, ListChecks, MessageSquare, NotebookPen, PenLine, Plus, Upload, UserCog, UserPlus, Users, TriangleAlert, HardDrive, Receipt, Bot, TrendingUp } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { ApproveButton } from "@/components/admin/approve-button";
import { OftenUsed } from "@/components/admin/often-used";
import { AdminHeader } from "@/components/admin/ui";
import { configuredProviders, workersAiAvailable } from "@/lib/ai";
import { googleEnabled } from "@/lib/auth/google";
import { emailConfigured } from "@/lib/email";
import { myQueues, risingTopics } from "@/lib/admin/interests";
import { adminOverview, articlesAwaitingReview, countNewMessages } from "@/lib/admin/queries";
import { blogStatusCounts, pendingApplicationCount } from "@/lib/blog/queries";
import { openReportTotal } from "@/lib/reports";
import { storedBytes } from "@/lib/admin/media";
import { formatBytes, storageLevel } from "@/lib/admin/media-core";
import { setting } from "@/lib/settings";
import { requireStaff, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { attemptAnswers, examAttempts, exams, gradingJobs, questions } from "@/lib/db/schema";
import { reportCounts } from "@/lib/help/reports";
import { pendingPurchases } from "@/lib/purchases";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { TINTS } from "@/lib/content/tint";

export const metadata: Metadata = { robots: { index: false }, title: "Admin" };

/** Staff home: what needs a decision first, then the numbers. */
export default async function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireStaff(lang);
  const editor = roleAtLeast(user.role, "editor");
  const admin = roleAtLeast(user.role, "admin");
  const owner = roleAtLeast(user.role, "super_admin");
  const base = `/${lang}/admin`;

  const n = async (q: Promise<{ value: number }[]>) => (await q)[0]?.value ?? 0;
  const [q, e, at, toGrade, failed, inbox, waiting, openReports, ov, applications, blogWaiting, storage, buying, disha, mine, rising] = await Promise.all([
    n(db.select({ value: count() }).from(questions)),
    n(db.select({ value: count() }).from(exams)),
    n(db.select({ value: count() }).from(examAttempts)),
    n(db.select({ value: count() }).from(attemptAnswers).where(eq(attemptAnswers.status, "needs_review"))),
    n(db.select({ value: count() }).from(gradingJobs).where(eq(gradingJobs.status, "failed"))),
    editor ? countNewMessages() : Promise.resolve(0),
    editor ? articlesAwaitingReview(10) : Promise.resolve([]),
    editor ? openReportTotal() : Promise.resolve(0),
    adminOverview(),
    editor ? pendingApplicationCount() : Promise.resolve(0),
    editor ? blogStatusCounts().then((c) => c.review) : Promise.resolve(0),
    editor ? Promise.all([storedBytes(), setting("media.alertMb")]).then(([b, mb]) => storageLevel(b, mb)) : Promise.resolve(null),
    owner ? pendingPurchases() : Promise.resolve(0),
    editor ? reportCounts() : Promise.resolve(null),
    myQueues(user.id).catch(() => ({}) as Record<string, number>),
    editor ? risingTopics().catch(() => []) : Promise.resolve([]),
  ]);

  const tasks = [
    disha && { icon: Bot, label: "Reports on Disha", value: disha.open, href: `${base}/disha/reports`, hint: disha.severe ? "One or more reported as harmful" : "Answers readers found wrong" },
    owner && { icon: Receipt, label: "Purchase requests", value: buying, href: `${base}/purchases`, hint: "Approve once the money has come" },
    editor && { icon: NotebookPen, label: "Blog posts to review", value: blogWaiting, href: `${base}/blog`, hint: "Writers are waiting for a decision" },
    editor && { icon: PenLine, label: "Writer applications", value: applications, href: `${base}/writers`, hint: "Members asking to write for the blog" },
    { icon: ClipboardCheck, label: "Written answers to grade", value: toGrade, href: `${base}/review`, hint: "Students are waiting for marks" },
    editor && { icon: Flag, label: "Open reports", value: openReports, href: `${base}/reports`, hint: "Posts, comments and questions readers flagged" },
    editor && { icon: Inbox, label: "New messages", value: inbox, href: `${base}/inbox`, hint: "Contact form and error reports" },
    admin && { icon: TriangleAlert, label: "Failed AI grading jobs", value: failed, href: `${base}/review`, hint: "Retry or grade by hand" },
  ].filter(Boolean) as { icon: typeof Inbox; label: string; value: number; href: string; hint: string }[];
  // The queues this person works on come first; the order above stays for the rest.
  const often = (to: string) => mine[to.slice(base.length + 1).split("/")[0]!] ?? 0;
  tasks.sort((a, b) => often(b.href) - often(a.href));

  const ai = configuredProviders();
  const allClear = tasks.every((t) => t.value === 0);

  return (
    <>
      <AdminHeader title="Overview" text="Nirdeshona control room — what needs you first, then the numbers." />
      <div className="flex flex-col gap-6 sm:gap-8">
        {storage?.over && (
          <Link href={`${base}/media?unused=1&sort=largest`} className="flex items-start gap-3 rounded-2xl bg-warning-soft p-4 text-sm">
            <HardDrive className="mt-0.5 size-5 shrink-0 text-warning" />
            <span>
              <b>Stored files passed the storage alert:</b> {formatBytes(storage.bytes)} of {formatBytes(storage.limitBytes)} ({storage.pct}%). Delete unused files, or raise the alert in Settings.
            </span>
          </Link>
        )}
        {allClear ? (
          <p className="flex items-center gap-2 rounded-3xl bg-success-soft p-4 text-sm font-semibold text-success">
            <CheckCircle2 className="size-4 shrink-0" /> All clear: nothing is waiting. Reviews, reports, messages and grading show up here when they come in.
          </p>
        ) : (
          <section className="overflow-hidden rounded-3xl bg-card shadow-soft">
            <h2 className="px-4 pt-4 text-lg font-bold sm:px-5">Waiting for you</h2>
            <ul className="mt-1 grid gap-px sm:grid-cols-2 lg:grid-cols-3">
              {tasks
                .filter((t) => t.value > 0)
                .map((t) => (
                  <li key={t.label} className="min-w-0">
                    <Link href={t.href} className="group flex h-full items-center gap-3 px-4 py-3 transition hover:bg-muted/60 sm:px-5">
                      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-warning-soft text-warning">
                        <t.icon className="size-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold leading-snug">{t.label}</span>
                        <span className="block text-xs text-muted-foreground">{t.hint}</span>
                      </span>
                      <span className="text-xl font-bold tabular-nums">{formatNumber(t.value, "en")}</span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
            </ul>
            <div className="h-2" />
          </section>
        )}

        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-6">
          {(
            [
              [Users, "Members", ov.usersTotal, `+${formatNumber(ov.usersWeek, "en")} this week`, admin ? `${base}/users` : undefined],
              [BookOpenText, "Published posts", ov.published, `${formatNumber(ov.drafts, "en")} drafts / in review`, editor ? `${base}/blog?tab=published` : undefined],
              [ListChecks, "Questions", q, "in the bank", `${base}/questions`],
              [ClipboardList, "Exams", e, "all kinds", `${base}/exams`],
              [ClipboardCheck, "Attempts (7 days)", ov.attemptsWeek, `${formatNumber(at, "en")} all time`, undefined],
              [MessageSquare, "Comments (7 days)", ov.commentsWeek, `${formatNumber(openReports, "en")} open reports`, editor ? `${base}/comments?status=all` : undefined],
            ] as const
          ).map(([Ico, label, value, sub, to], i) => {
            const body = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-2xl font-bold tabular-nums sm:text-3xl">{formatNumber(value, "en")}</p>
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl sm:size-10", TINTS[i % TINTS.length])}>
                    <Ico className="size-[18px]" />
                  </span>
                </div>
                <p className="mt-1 text-[13px] font-medium leading-tight sm:text-sm">{label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>
              </>
            );
            const card = "min-w-0 rounded-2xl bg-card p-3.5 shadow-soft sm:rounded-3xl sm:p-4";
            return to ? (
              <Link key={label} href={to} className={cn(card, "transition hover:shadow-hover")}>
                {body}
              </Link>
            ) : (
              <div key={label} className={card}>
                {body}
              </div>
            );
          })}
        </section>

        <OftenUsed base={base} access={{ content: editor, admin, owner, staff: true }} />

        <section aria-label="Quick actions" className="no-scrollbar -mx-4 -my-1 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {(
            [
              editor && [FilePlus2, "New post", `${base}/blog/new`],
              [Plus, "New question", `${base}/questions/new`],
              [Upload, "Import questions", `${base}/questions/import`],
              [ClipboardCheck, "New exam", `${base}/exams/new`],
              [GraduationCap, "New course", `${base}/courses/new`],
              admin ? [UserCog, "Manage users", `${base}/users`] : [ListChecks, "Grading", `${base}/review`],
            ].filter(Boolean) as [typeof Plus, string, string][]
          ).map(([Ico, label, to]) => (
            <Link key={label} href={to} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-semibold shadow-soft transition hover:shadow-hover">
              <Ico className="size-4 text-muted-foreground" /> {label}
            </Link>
          ))}
        </section>

        {waiting.length > 0 && (
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <h2 className="flex items-center justify-between gap-3 text-lg font-bold">
              Posts waiting for review
              <Link href={`${base}/blog?tab=review`} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
                All <ArrowRight className="size-3.5" />
              </Link>
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Health and legal posts need an expert&rsquo;s approval. {admin ? "Read each one, then approve it — your name is recorded as the reviewer." : "An admin approves them."}
            </p>
            <ul className="flex flex-col divide-y divide-border">
              {waiting.slice(0, 5).map((w) => (
                <li key={w.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1 basis-full sm:basis-auto">
                    <Link href={`${base}/blog/${w.id}`} className="font-semibold hover:text-primary">
                      {w.title}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {[w.sectionName, w.locale.toUpperCase(), w.author, formatDate(w.updatedAt, "en")].filter(Boolean).join(" · ")}
                      {w.expertReview ? " · expert review" : ""}
                    </span>
                  </span>
                  <Link href={`${base}/blog/${w.id}/edit`} className="inline-flex min-h-10 items-center rounded-full border border-border px-3.5 text-sm font-semibold">
                    Read
                  </Link>
                  {admin && <ApproveButton id={w.id} compact />}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="grid gap-3 sm:gap-4 lg:grid-cols-3 [&>*]:min-w-0">
          <Trend title="Sign-ups" days={ov.signups} />
          <Trend title="Exam attempts" days={ov.attemptsDaily} />
          <Trend title="Comments" days={ov.commentsDaily} />
        </section>

        <section className="grid gap-3 sm:gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          <Panel title="Most read posts" icon={Eye} more={editor ? `${base}/blog?tab=published` : undefined}>
            {ov.topArticles.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <Link href={`${base}/blog/${r.id}/edit`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                  {r.title}
                </Link>
                <span className="text-xs uppercase text-muted-foreground">{r.locale}</span>
                <span className="w-16 text-right text-sm font-semibold tabular-nums">{formatNumber(r.views, "en")}</span>
              </li>
            ))}
          </Panel>
          {rising.length > 0 && (
            <Panel title="What members read about" icon={TrendingUp}>
              {rising.map((r) => (
                <li key={r.key} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    <b className="text-foreground tabular-nums">{formatNumber(r.fresh, "en")}</b> this week · {formatNumber(r.people, "en")} in all
                  </span>
                </li>
              ))}
            </Panel>
          )}
          <Panel title="Latest comments" icon={MessageSquare} more={editor ? `${base}/comments?status=all` : undefined}>
            {ov.recentComments.map((c) => (
              <li key={c.id} className="py-2.5">
                <p className="line-clamp-1 text-sm">{c.body}</p>
                <p className="text-xs text-muted-foreground">
                  {c.author} · {c.title ?? "—"} · {formatDate(c.createdAt, "en", true)}
                  {c.status !== "visible" ? ` · ${c.status}` : ""}
                </p>
              </li>
            ))}
          </Panel>
          {admin && (
            <Panel title="New members" icon={UserPlus} more={`${base}/users`}>
              {ov.recentUsers.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <Link href={`${base}/users/${r.id}`} className="block truncate text-sm font-medium hover:underline">
                      {r.name}
                    </Link>
                    <span className="block truncate text-xs text-muted-foreground">{r.email}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold capitalize">{r.role.replace("_", " ")}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(r.createdAt, "en")}</span>
                </li>
              ))}
            </Panel>
          )}
          {user.role === "super_admin" && (
            <Panel title="Staff activity" icon={Activity} more={`${base}/activity`}>
              {ov.recentActivity.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{r.actor ?? "System"}</span> <span className="font-mono text-xs text-muted-foreground">{r.action}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(r.createdAt, "en", true)}</span>
                </li>
              ))}
            </Panel>
          )}
        </section>

        {admin && (
          <section className="rounded-3xl bg-card p-5 shadow-soft">
            <h2 className="text-lg">Members by role</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {ov.roles.map((r) => (
                <Link key={r.role} href={`${base}/users?role=${r.role}`} className="rounded-2xl border border-border px-4 py-2 text-sm hover:bg-muted">
                  <span className="font-semibold capitalize">{r.role.replace("_", " ")}</span> <span className="tabular-nums text-muted-foreground">{formatNumber(r.n, "en")}</span>
                </Link>
              ))}
              <span className="rounded-2xl bg-muted px-4 py-2 text-sm text-muted-foreground">
                {formatNumber(ov.enrolled, "en")} course enrolments · {formatNumber(ov.coursesLive, "en")} live courses
              </span>
            </div>
          </section>
        )}

        {/* Which keys the live Worker can see (yes/no only — values are never shown). */}
        <section className="rounded-3xl bg-card p-5 shadow-soft">
          <h2 className="text-lg">Services</h2>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {(
              [
                ["Email (Resend) — sign-up, reset, codes", emailConfigured()],
                ["Google sign-in", googleEnabled()],
                ["Staff 2-step codes", emailConfigured()],
                ["Workers AI (Disha's help, comment translation, safety)", workersAiAvailable()],
              ] as const
            ).map(([label, on]) => (
              <p key={label} className="flex items-center gap-2">
                {on ? <CheckCircle2 className="size-4 shrink-0 text-success" /> : <TriangleAlert className="size-4 shrink-0 text-danger" />}
                <span className="min-w-0">
                  {label}
                  {!on && <span className="text-muted-foreground"> (key not found)</span>}
                </span>
              </p>
            ))}
            <p className="sm:col-span-2">AI grading providers: {ai.length ? ai.join(" → ") : "none configured (written answers will wait for a teacher)"}</p>
          </div>
        </section>
      </div>
    </>
  );
}

function Trend({ title, days }: { title: string; days: { d: string; n: number }[] }) {
  const max = Math.max(1, ...days.map((x) => x.n));
  const total = days.reduce((x, y) => x + y.n, 0);
  return (
    <div className="min-w-0 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold">{title}</h3>
        <span className="text-xs text-muted-foreground">last 14 days</span>
      </div>
      <p className="mt-1 text-2xl font-bold tabular-nums">{formatNumber(total, "en")}</p>
      <div className="mt-3 flex h-16 items-end gap-1 sm:h-20" aria-hidden>
        {days.map((x) => (
          <span key={x.d} title={`${x.d}: ${x.n}`} className="flex-1 rounded-t-md bg-foreground/80" style={{ height: `${Math.max(4, (x.n / max) * 100)}%`, opacity: x.n ? 1 : 0.15 }} />
        ))}
      </div>
    </div>
  );
}

function Panel({ title, icon: Ico, more, children }: { title: string; icon: typeof Eye; more?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      <div className="flex items-center gap-2">
        <Ico className="size-4 text-muted-foreground" />
        <h3 className="flex-1 font-semibold">{title}</h3>
        {more && (
          <Link href={more} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
            All <ArrowRight className="size-3.5" />
          </Link>
        )}
      </div>
      <ul className="mt-2 divide-y divide-border">{children}</ul>
    </div>
  );
}
