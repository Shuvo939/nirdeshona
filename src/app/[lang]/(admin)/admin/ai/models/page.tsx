import { notFound } from "next/navigation";

import { ApproveAnswer, ModelTestForm, RunWatch, StopTest } from "@/components/admin/model-test";
import { AdminHeader, Badge, Card, Empty, Table } from "@/components/admin/ui";
import { CircleCheck, CircleX } from "@/components/icons";
import Link from "@/components/ui/link";
import { evalCounts, evalLimits, latestRuns, recentRuns, runDetail } from "@/lib/ai/eval";
import { EVAL_TOOLS, type EvalTool } from "@/lib/ai/eval/jobs";
import { markingShortfalls, type EvalNumbers } from "@/lib/ai/eval/metrics";
import { configuredProviders } from "@/lib/ai";
import { OWN, type OwnProvider } from "@/lib/ai/own-rules";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { marksByModel } from "@/lib/exam/model-marks";
import { shadowPairs } from "@/lib/exam/shadow";
import { changedOften, compareShadows, REVIEWS_MIN } from "@/lib/exam/shadow-rules";
import { checksProgress } from "@/lib/grading/checks-admin";
import { parseGrader } from "@/lib/grading/grade-v2";
import { env } from "@/lib/env";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Model test" };

const TOOL: Record<EvalTool, string> = { marking: "Marking", pdf: "PDF assistant", tutor: "Disha's teacher", "ict-tutor": "ICT teacher", summary: "Note summary", quizmaker: "Quiz", coach: "Coach", writing: "Written-answer check" };
const pc = (v: number | null) => (v === null ? "–" : `${Math.round(v * 1000) / 10}%`);
const company = (p: string) => OWN[p as OwnProvider]?.name ?? p;

function Result({ n, marking }: { n: EvalNumbers; marking: boolean }) {
  const rows: [string, string][] = marking
    ? [
        ["Verdicts like the teachers'", pc(n.agree)],
        ["Marks within 0.5 of theirs", pc(n.close)],
        ["Within 0.5 of our own model", pc(n.baseClose)],
        ["Average difference", n.bias === null ? "–" : `${n.bias > 0 ? "+" : ""}${n.bias.toFixed(2)}`],
        ["Usable, with real quotes", pc(n.valid)],
        ["Same mark three times", pc(n.same)],
      ]
    : [
        ["Passed the checks", pc(n.valid)],
        ["At the first try", pc(n.firstTry)],
      ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-base font-semibold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Which models do their job well enough, and which may give marks. Super admins only. */
export default async function ModelTestPage({ params, searchParams }: PageProps<"/[lang]/admin/ai/models">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const open = sp(await searchParams, "run");
  const [latest, recent, settings, progress, counts, pairs, marks, detail] = await Promise.all([latestRuns(), recentRuns(), getSettings(), checksProgress(), evalCounts(), shadowPairs(), marksByModel(), open && /^[0-9a-f-]{36}$/.test(open) ? runDetail(open) : null]);
  const limits = evalLimits(settings);
  const here = `/${lang}/admin/ai/models`;
  const grader = parseGrader(env("GRADING_MODEL"));
  const shadow = compareShadows(pairs);
  const sum = (k: "approved" | "draft" | "none") => progress.reduce((n, p) => n + p[k], 0);
  const models = [...Map.groupBy(latest, (r) => `${r.provider}/${r.model}`)];
  const left = detail?.run.numbers && detail.run.tool === "marking" ? markingShortfalls(detail.run.numbers, limits, detail.run.origin === "fixture" ? 0 : undefined) : [];
  const steps = [
    { done: sum("approved") > 0, text: `Marking checks approved by a teacher: ${sum("approved")} of ${sum("approved") + sum("draft") + sum("none")} questions`, href: `/${lang}/admin/questions/checks` },
    { done: counts.final >= limits.samples, text: `Real answers judged by two teachers: ${counts.final} of ${limits.samples}`, href: `/${lang}/admin/questions/checks?state=approved` },
    { done: !!grader, text: grader ? `Our marking model: ${grader.name}` : "A fixed marking model in GRADING_MODEL (now the name can move)" },
    { done: shadow.answers >= 100, text: `Compared with today's marks on practice answers, unseen by students: ${shadow.answers} (share in Settings: ${settings["grading.shadow"]}%)`, href: `/${lang}/admin/settings` },
    { done: settings["grading.v2"] > 0, text: "Marking by checks switched on", href: `/${lang}/admin/settings` },
  ];

  return (
    <>
      <AdminHeader title="Model test" text="Does a model mark like our teachers, and do its answers pass the tools' checks? Only a model that passed on the teachers' answers may give marks, ours and a member's own alike." />
      {recent.some((r) => r.status === "running") && <RunWatch />}
      <div className="flex flex-col gap-4">
        <Card>
          <h2 className="text-lg font-semibold">Before marks can come this way</h2>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {steps.map((s) => (
              <li key={s.text} className="flex items-start gap-2.5">
                {s.done ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                {s.href ? (
                  <Link href={s.href} className="underline decoration-border underline-offset-4 hover:decoration-foreground">
                    {s.text}
                  </Link>
                ) : (
                  s.text
                )}
              </li>
            ))}
          </ul>
        </Card>

        {detail && (
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">
                {TOOL[detail.run.tool as EvalTool]}, {detail.run.model}
              </h2>
              <Badge value={detail.run.status === "done" ? (detail.run.passed ? "active" : "failed") : detail.run.status}>{detail.run.status === "done" ? (detail.run.passed ? "Passed" : "Failed") : detail.run.status}</Badge>
              <Link href={here} className="ml-auto text-sm font-semibold underline">
                Close
              </Link>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {company(detail.run.provider)}, {detail.run.origin === "fixture" ? "made-up samples (opens nothing)" : "answers judged by teachers"}, {formatDate(detail.run.createdAt, "en", true)}, {detail.run.promptVersion}
            </p>
            {detail.run.numbers && (
              <div className="mt-4">
                <Result n={detail.run.numbers} marking={detail.run.tool === "marking"} />
              </div>
            )}
            {left.length > 0 && <p className="mt-3 rounded-2xl bg-warning-soft px-4 py-3 text-sm">{left.join("; ")}.</p>}
            {detail.run.passedSubjects.length > 0 && <p className="mt-3 text-sm">May mark: {detail.run.passedSubjects.join(", ")}.</p>}
            {detail.run.tool === "marking" && detail.run.bySubject && (
              <Table head={["Subject", "Answers", "Verdicts", "Marks", "Difference", "Same mark"]} className="mt-4 border border-border shadow-none">
                {Object.entries(detail.run.bySubject).map(([s, n]) => (
                  <tr key={s}>
                    <td className="px-4 py-2.5 font-medium">{s}</td>
                    <td className="px-4 py-2.5 tabular-nums">{n.samples}</td>
                    <td className="px-4 py-2.5 tabular-nums">{pc(n.agree)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{pc(n.close)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{n.bias === null ? "–" : n.bias.toFixed(2)}</td>
                    <td className="px-4 py-2.5 tabular-nums">{pc(n.same)}</td>
                  </tr>
                ))}
              </Table>
            )}
            <h3 className="mt-5 font-semibold">{detail.run.tool === "marking" ? "Where it differed" : "Answers to read"}</h3>
            <ul className="mt-2 flex flex-col divide-y divide-border text-sm">
              {detail.items
                .filter((i) => (detail.run.tool === "marking" ? !i.valid || i.score !== i.expectedScore : true))
                .slice(0, 60)
                .map((i) => (
                  <li key={i.id} className="flex flex-col gap-1.5 py-3">
                    <span className="flex flex-wrap items-center gap-2">
                      <strong>{i.sample}</strong> <span className="text-muted-foreground">{i.subject}</span>
                      {!i.valid && <Badge value="failed">Not usable: {i.problems.join(", ") || "unreadable"}</Badge>}
                      {i.valid && i.expectedScore != null && (
                        <span className="tabular-nums">
                          gave {i.score}, teachers {i.expectedScore}
                        </span>
                      )}
                    </span>
                    {i.output && (
                      <details>
                        <summary className="cursor-pointer font-semibold underline underline-offset-4">Read the answer</summary>
                        <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-muted/60 p-3 font-sans text-sm">{i.output}</pre>
                        <div className="mt-2">
                          <ApproveAnswer id={i.id} approved={i.approved} />
                        </div>
                      </details>
                    )}
                  </li>
                ))}
            </ul>
          </Card>
        )}

        <Card>
          <h2 className="mb-3 text-lg font-semibold">Test a model</h2>
          <ModelTestForm tools={EVAL_TOOLS.map((id) => ({ id, label: TOOL[id], samples: counts.fixtures[id] }))} ready={configuredProviders()} teacher={counts.final} />
          <p className="mt-3 max-w-prose text-sm text-muted-foreground">Each marking sample is asked three times. It goes on in the background and can be stopped. Only made-up or nameless answers are sent.</p>
        </Card>

        {shadow.answers > 0 && (
          <Card>
            <h2 className="text-lg font-semibold">New marks beside the old ones</h2>
            <p className="mt-1 max-w-prose text-sm text-muted-foreground">Practice answers judged by checks after the student got the usual mark. Nobody else sees these.</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              {(
                [
                  ["Answers compared", String(shadow.answers)],
                  ["Within 0.5 of the old mark", pc(shadow.close)],
                  ["Average difference", shadow.bias === null ? "–" : `${shadow.bias > 0 ? "+" : ""}${shadow.bias.toFixed(2)}`],
                  ["Usable replies", pc(shadow.usable)],
                  ["Unsure, for a teacher", pc(shadow.unsure)],
                  ["Also marked by a teacher", String(shadow.teachers)],
                  ["Old mark near the teacher's", pc(shadow.oldNear)],
                  ["New mark near the teacher's", pc(shadow.newNear)],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-base font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            {shadow.apart.length > 0 && (
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer font-semibold underline underline-offset-4">Furthest apart ({shadow.apart.length})</summary>
                <ul className="mt-2 flex flex-col divide-y divide-border">
                  {shadow.apart.slice(0, 30).map((r) => (
                    <li key={r.answerId} className="flex flex-col gap-1 py-3">
                      <Link href={`/${lang}/admin/questions/checks/${r.questionId}`} className="line-clamp-2 font-medium underline decoration-border underline-offset-4">
                        {r.stem}
                      </Link>
                      <span className="text-muted-foreground tabular-nums">
                        {r.subject ? `${r.subject}: ` : ""}old {r.oldScore}, new {r.newScore} of {r.maxScore}
                        {r.teacher !== null && `, teacher ${r.teacher}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Card>
        )}

        {marks.length > 0 && (
          <div>
            <h2 className="mb-2 text-lg font-semibold">Marks teachers changed, last 30 days</h2>
            <Table head={["Model", "Marked", "Looked at", "Changed", "Average change"]}>
              {marks.map((m) => (
                <tr key={`${m.provider}/${m.model}/${m.promptVersion}`}>
                  <td className="px-4 py-3">
                    <span className="font-medium">{m.model}</span>
                    <span className="block text-xs text-muted-foreground">
                      {company(m.provider)}, {m.promptVersion}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{m.marked}</td>
                  <td className="px-4 py-3 tabular-nums">{m.reviewed}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {m.changed}
                    {m.reviewed > 0 && ` (${pc(m.changed / m.reviewed)})`} {changedOften(m, settings["eval.changed"]) && <Badge value="failed">Too often</Badge>}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{m.bias === null ? "–" : `${m.bias > 0 ? "+" : ""}${m.bias.toFixed(2)}`}</td>
                </tr>
              ))}
            </Table>
            <p className="mt-2 text-sm text-muted-foreground">Changed means by more than half a mark. A warning comes after {REVIEWS_MIN} answers, above the limit in Settings ({settings["eval.changed"]}%).</p>
          </div>
        )}

        {models.length > 0 && (
          <div>
            <h2 className="mb-2 text-lg font-semibold">Models</h2>
            <Table head={["Model", ...EVAL_TOOLS.map((t) => TOOL[t])]}>
              {models.map(([name, runs]) => (
                <tr key={name}>
                  <td className="px-4 py-3 font-medium">{name}</td>
                  {EVAL_TOOLS.map((t) => {
                    // The teachers' answers count before the made-up ones.
                    const r = runs.find((x) => x.tool === t && x.origin === "teacher") ?? runs.find((x) => x.tool === t);
                    return (
                      <td key={t} className="px-4 py-3">
                        {r ? (
                          <Link href={`${here}?run=${r.id}`} className="inline-flex flex-col gap-0.5">
                            <Badge value={r.passed ? "active" : "failed"}>{r.passed ? "Passed" : "Failed"}</Badge>
                            {t === "marking" && <span className="text-xs text-muted-foreground">{r.origin === "teacher" ? r.passedSubjects.join(", ") || "no subject" : "dry run"}</span>}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">–</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </Table>
          </div>
        )}

        <div>
          <h2 className="mb-2 text-lg font-semibold">Tests</h2>
          {recent.length === 0 ? (
            <Empty>No model has been tested yet. Start with a dry run on the made-up samples.</Empty>
          ) : (
            <Table head={["Model", "Job", "Samples", "State", ""]}>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <Link href={`${here}?run=${r.id}`} className="font-medium underline decoration-border underline-offset-4">
                      {r.model}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {company(r.provider)}, {formatDate(r.createdAt, "en", true)}
                    </span>
                  </td>
                  <td className="px-4 py-3">{TOOL[r.tool as EvalTool]}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {r.done}/{r.total}
                    {r.origin === "fixture" ? ", made-up" : ", teachers"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge value={r.status === "done" ? (r.passed ? "active" : "failed") : r.status}>{r.status === "done" ? (r.passed ? "Passed" : "Failed") : r.status}</Badge>
                  </td>
                  <td className="px-4 py-3">{r.status === "running" && <StopTest id={r.id} />}</td>
                </tr>
              ))}
            </Table>
          )}
        </div>
      </div>
    </>
  );
}
