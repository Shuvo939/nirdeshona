import type { Metadata } from "next";
import { BookOpenText, ClipboardList, GraduationCap, ListChecks } from "@/components/icons";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { AdminHeader, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { articleInsights, courseInsights, examInsights, hardestQuestions } from "@/lib/admin/insights";
import { avgProgress, band, plainLine, rate } from "@/lib/admin/insights-core";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Insights" };

const TONE = { good: "bg-success-soft text-success", warn: "bg-warning-soft text-warning", bad: "bg-danger-soft text-danger", none: "bg-muted text-muted-foreground" };
const TYPE: Record<string, string> = { mcq_single: "MCQ", mcq_multi: "MCQ multi", true_false: "True/false", fill_blank: "Fill in", short_answer: "Short", numeric: "Number", matching: "Matching", written: "Written", grammar: "Grammar" };

function Pct({ v, warn, bad }: { v: number | null; warn?: number; bad?: number }) {
  return <span className={cn("inline-flex min-w-12 justify-center rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums", TONE[band(v, warn, bad)])}>{v === null ? "—" : `${v}%`}</span>;
}

function Section({ icon: I, title, text, children }: { icon: typeof ListChecks; title: string; text: string; children: ReactNode }) {
  return (
    <Card className="min-w-0 p-0">
      <div className="border-b border-border p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <I className="size-5 text-muted-foreground" /> {title}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
      </div>
      <div className="overflow-x-auto">{children}</div>
    </Card>
  );
}

const th = "px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground whitespace-nowrap";
const td = "px-4 py-2.5 align-top";
const Empty = ({ text }: { text: string }) => <p className="p-5 text-sm text-muted-foreground">{text}</p>;

/** Teacher+: how exams, questions, courses (and, for editors, articles) are doing. */
export default async function InsightsPage({ params }: PageProps<"/[lang]/admin/insights">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "editor");
  const editor = roleAtLeast(user.role, "editor");
  const base = `/${lang}/admin`;
  const n = (v: number) => formatNumber(v, "en");

  const [exams, questions, courses, articles] = await Promise.all([examInsights(30), hardestQuestions(90, 5), courseInsights(), editor ? articleInsights() : Promise.resolve(null)]);

  return (
    <>
      <AdminHeader title="Insights" text="What students find hard, which exams they leave unfinished, how far they get in courses and what readers open." />
      <div className="flex flex-col gap-5">
        <Section icon={ListChecks} title="Hardest questions" text="Last 90 days, questions with at least 5 graded answers, lowest score first. Fix unclear wording or wrong keys here.">
          {questions.length === 0 ? (
            <Empty text="Not enough answers yet." />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className={th}>Question</th>
                  <th className={th}>Answers</th>
                  <th className={th}>Correct</th>
                  <th className={th}>Skipped</th>
                  <th className={th}>Avg time</th>
                  <th className={th}>Most picked wrong option</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {questions.map((q) => (
                  <tr key={q.id}>
                    <td className={cn(td, "min-w-64")}>
                      <Link href={`${base}/questions/${q.id}`} className="font-medium hover:underline">
                        {plainLine(q.stem, 110)}
                      </Link>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{TYPE[q.type] ?? q.type}</span>
                    </td>
                    <td className={cn(td, "tabular-nums")}>{n(q.answers)}</td>
                    <td className={td}>
                      <Pct v={q.correctPct} />
                    </td>
                    <td className={cn(td, "tabular-nums")}>{q.skippedPct}%</td>
                    <td className={cn(td, "tabular-nums whitespace-nowrap")}>{q.avgSec === null ? "—" : `${q.avgSec}s`}</td>
                    <td className={cn(td, "min-w-40 text-muted-foreground")}>{q.topWrong ? plainLine(q.topWrong, 60) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <Section icon={ClipboardList} title="Exams" text="Last 30 days, by attempts started (students' own random quizzes left out). A low finish rate often means the exam is too long or the timer too short.">
          {exams.length === 0 ? (
            <Empty text="No attempts in the last 30 days." />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className={th}>Exam</th>
                  <th className={th}>Started</th>
                  <th className={th}>Finished</th>
                  <th className={th}>Abandoned</th>
                  <th className={th}>Avg score</th>
                  <th className={th}>Avg time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {exams.map((e) => (
                  <tr key={e.id}>
                    <td className={cn(td, "min-w-56")}>
                      <Link href={`${base}/exams/${e.id}`} className="font-medium hover:underline">
                        {e.title}
                      </Link>
                      <span className="mt-0.5 block text-xs capitalize text-muted-foreground">{e.mode}</span>
                    </td>
                    <td className={cn(td, "tabular-nums")}>{n(e.started)}</td>
                    <td className={td}>
                      <span className="tabular-nums">{n(e.finished)}</span> <Pct v={rate(e.finished, e.started)} warn={75} bad={50} />
                    </td>
                    <td className={cn(td, "tabular-nums")}>{n(e.abandoned)}</td>
                    <td className={td}>
                      <Pct v={e.avgPct} />
                    </td>
                    <td className={cn(td, "tabular-nums whitespace-nowrap")}>{e.avgMin === null ? "—" : `${e.avgMin} min`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <Section icon={GraduationCap} title="Courses" text="Students enrolled, how many finished, and average progress through the lessons.">
          {courses.length === 0 ? (
            <Empty text="No courses yet." />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className={th}>Course</th>
                  <th className={th}>Enrolled</th>
                  <th className={th}>Finished</th>
                  <th className={th}>Avg progress</th>
                  <th className={th}>Lessons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td className={cn(td, "min-w-56")}>
                      <Link href={`${base}/courses/${c.id}`} className="font-medium hover:underline">
                        {c.title}
                      </Link>
                      <span className="mt-0.5 block text-xs capitalize text-muted-foreground">{c.status}</span>
                    </td>
                    <td className={cn(td, "tabular-nums")}>{n(c.enrolled)}</td>
                    <td className={cn(td, "tabular-nums")}>
                      {n(c.completed)} <Pct v={rate(c.completed, c.enrolled)} warn={30} bad={10} />
                    </td>
                    <td className={td}>
                      <Pct v={avgProgress(c.doneRows, c.enrolled, c.lessons)} warn={50} bad={25} />
                    </td>
                    <td className={cn(td, "tabular-nums")}>{n(c.lessons)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        {articles && (
          <div className="grid gap-5 lg:grid-cols-2">
            {(
              [
                ["Most read articles", "All-time views.", articles.top],
                ["Quiet articles", "Published over two weeks ago with the fewest views — worth a better title, links or a share.", articles.quiet],
              ] as const
            ).map(([title, text, list]) => (
              <Section key={title} icon={BookOpenText} title={title} text={text}>
                {list.length === 0 ? (
                  <Empty text="Nothing here yet." />
                ) : (
                  <ol className="divide-y divide-border text-sm">
                    {list.map((a) => (
                      <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                        <Link href={`${base}/blog/${a.id}/edit`} className="min-w-0 truncate font-medium hover:underline">
                          {a.title}
                        </Link>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{n(a.views)} views</span>
                      </li>
                    ))}
                  </ol>
                )}
              </Section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
