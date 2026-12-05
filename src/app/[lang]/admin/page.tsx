import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import { ArrowRight, ClipboardCheck, FileClock, Inbox, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ApproveButton } from "@/components/admin/approve-button";
import { PageHero } from "@/components/ui/page-hero";
import { configuredProviders, workersAiAvailable } from "@/lib/ai";
import { googleEnabled } from "@/lib/auth/google";
import { emailConfigured } from "@/lib/email";
import { articlesAwaitingReview, countNewMessages } from "@/lib/admin/queries";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { articles, attemptAnswers, examAttempts, exams, gradingJobs, questions, users } from "@/lib/db/schema";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Admin" };

/** Staff home: what needs a decision first, then the numbers. */
export default async function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "teacher");
  const editor = roleAtLeast(user.role, "editor");
  const admin = roleAtLeast(user.role, "admin");
  const base = `/${lang}/admin`;

  const n = async (q: Promise<{ value: number }[]>) => (await q)[0]?.value ?? 0;
  const [u, a, q, e, at, toGrade, failed, inbox, waiting, inReview] = await Promise.all([
    n(db.select({ value: count() }).from(users)),
    n(db.select({ value: count() }).from(articles)),
    n(db.select({ value: count() }).from(questions)),
    n(db.select({ value: count() }).from(exams)),
    n(db.select({ value: count() }).from(examAttempts)),
    n(db.select({ value: count() }).from(attemptAnswers).where(eq(attemptAnswers.status, "needs_review"))),
    n(db.select({ value: count() }).from(gradingJobs).where(eq(gradingJobs.status, "failed"))),
    editor ? countNewMessages() : Promise.resolve(0),
    editor ? articlesAwaitingReview(10) : Promise.resolve([]),
    editor ? n(db.select({ value: count() }).from(articles).where(eq(articles.status, "review"))) : Promise.resolve(0),
  ]);

  const tasks = [
    editor && { icon: FileClock, label: "Articles waiting for review", value: inReview, href: `${base}/articles?status=review`, hint: "Hidden from readers until approved" },
    { icon: ClipboardCheck, label: "Written answers to grade", value: toGrade, href: `${base}/review`, hint: "Students are waiting for marks" },
    editor && { icon: Inbox, label: "New messages", value: inbox, href: `${base}/inbox`, hint: "Contact form and error reports" },
    admin && { icon: TriangleAlert, label: "Failed AI grading jobs", value: failed, href: `${base}/review`, hint: "Retry or grade by hand" },
  ].filter(Boolean) as { icon: typeof Inbox; label: string; value: number; href: string; hint: string }[];

  const stats = [
    ["Users", u],
    ["Articles", a],
    ["Questions", q],
    ["Exams", e],
    ["Exam attempts", at],
  ] as const;
  const ai = configuredProviders();
  const allClear = tasks.every((t) => t.value === 0);

  return (
    <>
      <PageHero title="Admin" text="Nirdeshona control room" />
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10">
        <section>
          <h2 className="mb-3 text-xl text-brand-deep">Waiting for you</h2>
          {allClear && <p className="mb-3 rounded-2xl bg-success-soft p-4 text-sm font-semibold text-success">All clear — nothing is waiting.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {tasks.map((t) => (
              <Link
                key={t.label}
                href={t.href}
                className={cn("group flex items-center gap-4 rounded-3xl border bg-card p-4 shadow-sm transition hover:border-primary/40", t.value > 0 ? "border-warning/40" : "border-border")}
              >
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", t.value > 0 ? "bg-warning-soft text-warning" : "bg-muted text-muted-foreground")}>
                  <t.icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t.label}</span>
                  <span className="block text-xs text-muted-foreground">{t.hint}</span>
                </span>
                <span className="text-2xl font-bold tabular-nums text-brand-deep">{formatNumber(t.value, "en")}</span>
                <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </section>

        {waiting.length > 0 && (
          <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-lg text-brand-deep">Articles waiting for review</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Health and legal articles need an expert&rsquo;s approval. {admin ? "Read each one, then approve it — your name is recorded as the reviewer." : "An admin approves them."}
            </p>
            <ul className="flex flex-col divide-y divide-border">
              {waiting.map((w) => (
                <li key={w.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <Link href={`${base}/articles/${w.id}`} className="font-semibold hover:text-primary">
                      {w.title}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {w.sectionName} · {w.locale.toUpperCase()} · {w.author ?? "—"} · {formatDate(w.updatedAt, "en")}
                      {w.expertReview ? " · expert review" : ""}
                    </span>
                  </span>
                  <Link href={`${base}/articles/${w.id}`} className="inline-flex min-h-10 items-center rounded-full border border-border px-3.5 text-sm font-semibold hover:border-primary">
                    Read
                  </Link>
                  {admin && <ApproveButton id={w.id} compact />}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="mb-3 text-xl text-brand-deep">At a glance</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-3xl border border-border bg-card p-5 shadow-sm">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="text-3xl font-bold tabular-nums text-brand-deep">{formatNumber(value, "en")}</p>
              </div>
            ))}
          </div>
          {/* Which keys the live Worker can see (yes/no only — values are never shown). */}
          <div className="mt-4 grid gap-2 rounded-2xl bg-muted p-4 text-sm sm:grid-cols-2">
            {(
              [
                ["Email (Resend) — sign-up, reset, codes", emailConfigured()],
                ["Google sign-in", googleEnabled()],
                ["Staff 2-step codes", emailConfigured()],
                ["Workers AI (translation backup)", workersAiAvailable()],
              ] as const
            ).map(([label, on]) => (
              <p key={label} className="flex items-center gap-2">
                <span className={on ? "text-success" : "text-danger"}>{on ? "✓" : "✗"}</span> {label}
                {!on && <span className="text-muted-foreground">— key not found</span>}
              </p>
            ))}
            <p className="sm:col-span-2">AI grading providers: {ai.length ? ai.join(" → ") : "none configured (written answers will wait for a teacher)"}</p>
          </div>
        </section>
      </div>
    </>
  );
}
