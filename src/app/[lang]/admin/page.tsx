import type { Metadata } from "next";
import { count, eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/ui/page-hero";
import { configuredProviders } from "@/lib/ai";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { articles, attemptAnswers, examAttempts, exams, gradingJobs, questions, users } from "@/lib/db/schema";
import { formatNumber, isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { robots: { index: false }, title: "Admin" };

// Staff overview. Content editors (articles, question bank, exams) come in the next phase — see docs/ROADMAP.md.
export default async function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");

  const n = async (q: Promise<{ value: number }[]>) => (await q)[0]?.value ?? 0;
  const [u, a, q, e, at, review, failed] = await Promise.all([
    n(db.select({ value: count() }).from(users)),
    n(db.select({ value: count() }).from(articles)),
    n(db.select({ value: count() }).from(questions)),
    n(db.select({ value: count() }).from(exams)),
    n(db.select({ value: count() }).from(examAttempts)),
    n(db.select({ value: count() }).from(attemptAnswers).where(eq(attemptAnswers.status, "needs_review"))),
    n(db.select({ value: count() }).from(gradingJobs).where(eq(gradingJobs.status, "failed"))),
  ]);
  const stats = [
    ["Users", u],
    ["Articles", a],
    ["Questions", q],
    ["Exams", e],
    ["Attempts", at],
    ["Needs teacher review", review],
    ["Failed grading jobs", failed],
  ] as const;
  const ai = configuredProviders();

  return (
    <>
      <PageHero title="Admin" text="Nirdeshona control room" />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-3xl border border-border bg-card p-5 shadow-sm">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="text-3xl font-bold tabular-nums text-brand-deep">{formatNumber(value, "en")}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 rounded-2xl bg-muted p-4 text-sm">AI grading providers: {ai.length ? ai.join(" → ") : "none configured (written answers will wait for a teacher)"}</p>
      </div>
    </>
  );
}
