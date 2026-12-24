import { notFound } from "next/navigation";

import { ReviewQueue } from "@/components/admin/review-queue";
import { AdminHeader, btnGhost, Empty, input, Pager } from "@/components/admin/ui";
import { Markdown } from "@/components/content/markdown";
import Link from "@/components/ui/link";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { curriculum } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth/session";
import { QUEUE_STATUSES, queueCounts, reviewQueue, SOURCE_KINDS, VERDICTS, type QueueFilter } from "@/lib/exam/review-queue";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata = { title: "Question review" };

const pick = <T extends string>(v: string | undefined, list: readonly T[]) => (list.includes(v as T) ? (v as T) : undefined);
const uuid = (v: string | undefined) => (v && /^[0-9a-f-]{36}$/i.test(v) ? v : undefined);

const VERDICT_LABEL: Record<string, string> = { agree: "Agrees", unsure: "Unsure", disagree: "Disagrees", skipped: "Not sampled", none: "No answer", manual: "By a person" };

/** Questions waiting for a person (P4): the AI factory's output and drafts sent to review. */
export default async function ReviewQueuePage({ params, searchParams }: PageProps<"/[lang]/admin/questions/review">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  const s = await searchParams;
  const f: QueueFilter = {
    status: pick(sp(s, "status"), QUEUE_STATUSES),
    verdict: pick(sp(s, "verdict"), VERDICTS),
    source: pick(sp(s, "source"), SOURCE_KINDS),
    subjectId: uuid(sp(s, "subject")),
    chapterId: uuid(sp(s, "node")),
    page: pageOf(s),
  };
  const [{ rows, hasNext }, counts, levels] = await Promise.all([reviewQueue(f), queueCounts(f), curriculum()]);
  const subject = levels.flatMap((l) => l.subjects).find((x) => x.id === f.subjectId);
  const base = `/${lang}/admin/questions`;
  const here = `${base}/review`;
  const link = (over: Partial<Record<keyof QueueFilter, string | number | undefined>>) =>
    qs(here, { status: f.status, verdict: f.verdict, source: f.source, subject: f.subjectId, node: f.chapterId, ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k === "subjectId" ? "subject" : k === "chapterId" ? "node" : k, v])) });

  return (
    <>
      <AdminHeader
        title="Review queue"
        text="Read each question, check the answer, then publish or reject. The AI factory's questions show what the second model thought. Rejected questions are kept, never shown to students."
        action={<Link className={btnGhost} href={`${base}/factory`}>AI factory</Link>}
      />
      <form method="get" className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <select name="subject" defaultValue={f.subjectId ?? ""} className={input}>
          <option value="">All subjects</option>
          {levels.map((l) =>
            l.subjects.length ? (
              <optgroup key={l.id} label={l.nameEn}>
                {l.subjects.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nameEn}
                  </option>
                ))}
              </optgroup>
            ) : null,
          )}
        </select>
        <select name="node" defaultValue={f.chapterId ?? ""} className={input} disabled={!subject}>
          <option value="">{subject ? "Whole subject" : "Pick a subject first"}</option>
          {subject?.chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={f.status ?? ""} className={input}>
          <option value="">ai checked + review</option>
          {QUEUE_STATUSES.map((x) => (
            <option key={x} value={x}>
              {x.replace("_", " ")}
            </option>
          ))}
        </select>
        <select name="source" defaultValue={f.source ?? ""} className={input}>
          <option value="">Any source</option>
          {SOURCE_KINDS.map((x) => (
            <option key={x} value={x}>
              {x === "ai" ? "AI factory" : x.replace("_", " ")}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          {f.verdict && <input type="hidden" name="verdict" value={f.verdict} />}
          <button className={btnGhost}>Filter</button>
          <Link className={btnGhost} href={here}>
            Clear
          </Link>
        </div>
      </form>
      <nav className="mb-4 flex flex-wrap gap-2 text-sm" aria-label="Second-model verdict">
        <Link href={link({ verdict: undefined, page: undefined })} className={cn("rounded-full px-3 py-1.5", !f.verdict ? "bg-primary text-primary-foreground" : "bg-card shadow-soft")}>
          All · {counts.total}
        </Link>
        {[...VERDICTS, "manual" as const].map((v) =>
          counts.by[v] ? (
            v === "manual" ? (
              <span key={v} className="rounded-full bg-card px-3 py-1.5 text-muted-foreground shadow-soft">
                {VERDICT_LABEL[v]} · {counts.by[v]}
              </span>
            ) : (
              <Link key={v} href={link({ verdict: v, page: undefined })} className={cn("rounded-full px-3 py-1.5", f.verdict === v ? "bg-primary text-primary-foreground" : "bg-card shadow-soft")}>
                {VERDICT_LABEL[v]} · {counts.by[v]}
              </Link>
            )
          ) : null,
        )}
      </nav>
      {rows.length === 0 ? (
        <Empty>{f.page > 1 ? "No more questions on this page." : "Nothing waiting for review here."}</Empty>
      ) : (
        <ReviewQueue
          base={base}
          items={rows.map((r) => ({
            id: r.id,
            type: r.type,
            stem: <Markdown math>{r.stem}</Markdown>,
            explanation: r.explanation ? <Markdown math>{r.explanation}</Markdown> : null,
            difficulty: r.difficulty,
            status: r.status,
            where: [r.level, r.subject, r.chapter].filter(Boolean).join(" · ") || "No subject",
            options: r.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey })),
            sources: r.sources,
            parts: r.parts,
            reports: r.reports,
            ai: r.verdict
              ? { verdict: r.verdict, confidence: r.confidence, notes: r.notes, by: `${r.provider} / ${r.model}${r.verifierModel ? ` · checked by ${r.verifierModel}` : ""}`, checks: r.checks ?? [] }
              : null,
          }))}
        />
      )}
      <Pager page={f.page} hasNext={hasNext} hrefFor={(p) => link({ page: p })} />
    </>
  );
}
