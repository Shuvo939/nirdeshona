import { notFound } from "next/navigation";

import { QgenAutoRefresh, QgenControl } from "@/components/admin/qgen-controls";
import { QgenForm } from "@/components/admin/qgen-form";
import { AdminHeader, Badge, btnGhost, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { curriculum } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { listJobs, MAX_JOB, pilotReport, qgenConfigured } from "@/lib/qgen";
import { EASY_VERIFY_RATE } from "@/lib/qgen/checks";
import { setting } from "@/lib/settings";

export const metadata = { title: "AI question factory" };

const usd = (v: number | null) => (v === null ? "—" : v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(2)}`);
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

const REASONS: Record<string, string> = {
  unreadable_reply: "reply unreadable",
  wrong_type: "wrong type",
  stem_too_short: "question too short",
  stem_too_long: "question too long",
  not_4_options: "not 4 options",
  option_length: "option empty or long",
  options_not_distinct: "options repeat",
  all_none_of_the_above: "“all/none of the above”",
  no_single_correct: "no single correct answer",
  no_explanation: "no explanation",
  explanation_too_long: "explanation too long",
  wrong_language: "wrong language",
  answer_mismatch: "answer recomputed wrong",
};

/** AI question factory (docs/QUESTION_BANK.md P3): request jobs, watch them, and the pilot report. */
export default async function QuestionFactory({ params }: PageProps<"/[lang]/admin/questions/factory">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const [levels, jobs, report, cap] = await Promise.all([curriculum(), listJobs(), pilotReport(), setting("ai.qgen")]);
  const base = `/${lang}/admin/questions`;
  const running = jobs.some((j) => j.job.status === "queued" || j.job.status === "running");
  const configured = qgenConfigured();
  return (
    <>
      <QgenAutoRefresh active={running} />
      <AdminHeader
        title="AI question factory"
        text="Ask for questions on a syllabus part. Every draft passes rule checks and a duplicate check; a second AI model solves medium, hard and computed questions (and a sample of easy ones). Nothing is published here — the questions wait as “ai checked” or “review” until a person publishes them."
        action={
          <div className="flex flex-wrap gap-2">
            <Link className={btnGhost} href={`${base}/starter`}>Starter bank</Link>
            <Link className={btnGhost} href={`${base}/review`}>Review queue</Link>
          </div>
        }
      />

      <h2 className="mb-3 text-base font-semibold">Pilot report</h2>
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="font-display text-2xl tabular-nums">{report.saved}</p>
          <p className="text-xs text-muted-foreground sm:text-sm">saved of {report.asked} drafts · {report.jobs} jobs</p>
        </Card>
        <Card className="p-4">
          <p className="font-display text-2xl tabular-nums">{pct(report.dropped + report.duplicates, report.asked)}</p>
          <p className="text-xs text-muted-foreground sm:text-sm">dropped by the checks ({report.dropped}) or duplicates ({report.duplicates})</p>
        </Card>
        <Card className="p-4">
          <p className="font-display text-2xl tabular-nums">{report.accepted} / {report.rejected}</p>
          <p className="text-xs text-muted-foreground sm:text-sm">published / rejected by people · {report.waiting} waiting · {pct(report.edited, report.saved)} edited</p>
        </Card>
        <Card className="p-4">
          <p className="font-display text-2xl tabular-nums">{usd(report.costPerAccepted ?? report.costPerSaved)}</p>
          <p className="text-xs text-muted-foreground sm:text-sm">{report.costPerAccepted !== null ? "per published question" : "per saved question"} · {usd(report.cost)} total · {report.calls} calls</p>
        </Card>
      </div>
      {report.saved > 0 && (
        <p className="-mt-5 mb-8 text-xs text-muted-foreground">
          Second-model verdicts: {report.verdicts.agree} agree · {report.verdicts.unsure} unsure · {report.verdicts.disagree} disagree · {report.verdicts.skipped} not sampled · {report.verdicts.none} no answer. Costs are estimates from list prices; free tiers cost nothing until they run out.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="order-2 lg:order-1">
          <h2 className="mb-3 text-base font-semibold">Jobs</h2>
          {jobs.length === 0 ? (
            <Empty>No jobs yet. The pilot: about 100 questions over 5 subjects, then read the report above before asking for more.</Empty>
          ) : (
            <div className="flex flex-col gap-3">
              {jobs.map(({ job: j, subject, level, node }) => {
                const reasons = Object.entries(j.dropReasons ?? {}).sort((a, b) => b[1] - a[1]);
                return (
                  <Card key={j.id} className="flex flex-col gap-3 p-4">
                    <div className="flex flex-wrap items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">
                          {level} · {subject}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {node ?? "Whole subject"} · {j.language} · {j.types.join(", ")} · {j.mix.easy}/{j.mix.medium}/{j.mix.hard}% · {j.createdAt.toLocaleDateString("en-GB")}
                        </p>
                      </div>
                      <Badge value={j.status} />
                    </div>
                    <div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, (j.made / j.count) * 100)}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {j.made} of {j.count} saved · {j.aiChecked} ai checked · {j.toReview} to review · {j.dropped} dropped · {j.duplicates} duplicates · {j.calls} calls · {usd(j.costUsd)}
                      </p>
                    </div>
                    {reasons.length > 0 && <p className="text-xs text-muted-foreground">Dropped: {reasons.map(([r, n]) => `${REASONS[r] ?? r} ×${n}`).join(" · ")}</p>}
                    {j.error && <p className="rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning">{j.error}</p>}
                    <div className="flex flex-wrap gap-2">
                      {j.made > 0 && (
                        <Link className={btnGhost} href={`${base}?job=${j.id}`}>
                          See questions
                        </Link>
                      )}
                      {(j.status === "queued" || j.status === "running") && <QgenControl id={j.id} what="stop" />}
                      {(j.status === "stopped" || j.status === "failed") && j.made < j.count && configured && <QgenControl id={j.id} what="resume" />}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
        <aside className="order-1 lg:order-2">
          <Card className="flex flex-col gap-3">
            <h2 className="text-base font-semibold">New job</h2>
            {configured ? (
              <QgenForm levels={levels.map((l) => ({ id: l.id, nameEn: l.nameEn, subjects: l.subjects.filter((s) => !s.hidden).map((s) => ({ id: s.id, nameEn: s.nameEn, chapters: s.chapters.map((c) => ({ id: c.id, label: c.label, hidden: c.hidden })) })) }))} max={MAX_JOB} perQuestion={report.costPerSaved} />
            ) : (
              <p className="text-sm text-muted-foreground">No AI provider is configured (GEMINI_API_KEY, DEEPSEEK_API_KEY or GROQ_API_KEY).</p>
            )}
            <p className="text-xs text-muted-foreground">
              {cap > 0 ? `Daily cap: ${cap} AI calls (Settings → AI budget). ` : ""}A batch of 5 questions takes about 2 calls. Easy questions are checked by the second model at {Math.round(EASY_VERIFY_RATE * 100)}%.
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}
