import { notFound } from "next/navigation";
import { z } from "zod";

import { AssignReport, FixReport, NoteReport, RejectReport } from "@/components/admin/forms/disha-forms";
import { AdminHeader, Badge, btnGhost, Card } from "@/components/admin/ui";
import { Markdown } from "@/components/content/markdown";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { sourceName } from "@/lib/help/disha-admin";
import { reasonName } from "@/lib/help/report-rules";
import { OPEN, reportDetail } from "@/lib/help/reports";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Disha report" };

/** One problem: what was asked and answered, what readers say, and everything needed to settle it. */
export default async function DishaReport({ params }: PageProps<"/[lang]/admin/disha/reports/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  await requireRole(lang, "editor");
  const d = await reportDetail(id);
  if (!d) notFound();
  const { report: r, all, now, from, article, staff } = d;
  const base = `/${lang}/admin/disha`;
  const open = OPEN.includes(r.status);
  const learnedId = from?.id ?? "";
  const right = all.find((x) => x.r.expected)?.r.expected;
  const facts = [
    ["Answer from", sourceName(r.source)],
    ["Entry", r.sourceId && !from && !article ? r.sourceId : null],
    ["Model", r.model],
    ["Prompt", r.version],
    ["Asked on", r.page],
    ["Language", r.locale === "bn" ? "Bangla" : "English"],
  ].filter((x) => x[1]);
  return (
    <>
      <AdminHeader title={r.question || "A photo or code only"} text={`Reported ${all.length === 1 ? "once" : `${all.length} times`}, first ${formatDate(all[all.length - 1]!.r.createdAt, "en")}.`} action={<Badge value={r.status} />} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <h2 className="font-semibold">What Disha answered</h2>
            <div className="mt-3 text-[15px]">
              <Markdown>{r.answer}</Markdown>
            </div>
            <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
              {facts.map(([k, v]) => (
                <div key={k} className="flex gap-1.5">
                  <dt>{k}:</dt>
                  <dd className="text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          {open && (
            <Card>
              <h2 className="mb-1 font-semibold">Fix it</h2>
              <p className="mb-4 text-sm text-muted-foreground">Published, this answer comes before everything else Disha knows on the question{from ? ", and the learned answer that was wrong is hidden" : ""}.</p>
              <FixReport id={r.id} back={`${base}/reports`} question={r.question.slice(0, 300)} answers={now?.source === "admin" ? now.answers : right ? [right] : []} keywords={now?.keywords ?? []} refundable={all.some((x) => x.r.receipt && x.r.userId)} />
            </Card>
          )}
          <Card>
            <h2 className="font-semibold">Reports</h2>
            <ul className="mt-2 divide-y divide-border">
              {all.map(({ r: x, name, username }) => (
                <li key={x.id} className="flex flex-col gap-1 py-3 text-sm">
                  <p className="flex flex-wrap items-center gap-x-2">
                    <b className="font-semibold">{reasonName(x.reason)}</b>
                    <span className="text-xs text-muted-foreground">
                      {x.reason.startsWith("unhelpful") ? "" : `${username ? `@${username}` : (name ?? "guest")}, `}
                      {formatDate(x.createdAt, "en", true)}
                      {x.refunded ? `, ${x.refunded} credits given back` : ""}
                    </span>
                  </p>
                  {x.comment && <p>{x.comment}</p>}
                  {x.expected && (
                    <p>
                      <span className="text-muted-foreground">Should be:</span> {x.expected}
                    </p>
                  )}
                  {x.before && (
                    <details className="text-xs text-muted-foreground">
                      <summary className="cursor-pointer">Messages before it</summary>
                      <ul className="mt-1 flex flex-col gap-1">
                        {x.before.map((m, i) => (
                          <li key={i} className="whitespace-pre-wrap">
                            <b>{m.role === "user" ? "Reader" : "Disha"}:</b> {m.text}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          {(from || article || now) && (
            <Card>
              <h2 className="font-semibold">Where it is kept</h2>
              <div className="mt-3 flex flex-col items-start gap-2">
                {from && (
                  <Link href={`${base}/knowledge/${from.id}`} className={btnGhost}>
                    The learned answer
                  </Link>
                )}
                {article && (
                  <Link href={`/${lang}/admin/help/${article.id}`} className={btnGhost}>
                    Help article: {article.title}
                  </Link>
                )}
                {now && now.id !== learnedId && (
                  <Link href={`${base}/knowledge/${now.id}`} className={btnGhost}>
                    Its answer now ({now.status})
                  </Link>
                )}
              </div>
            </Card>
          )}
          {open && (
            <Card>
              <AssignReport id={r.id} to={r.assignedTo} staff={staff} />
            </Card>
          )}
          <Card>
            {r.notes.length > 0 && (
              <ul className="mb-4 flex flex-col gap-2 text-sm">
                {r.notes.map((x, i) => (
                  <li key={i} className="rounded-xl bg-muted p-3">
                    <p className="whitespace-pre-wrap">{x.text}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {x.by}, {formatDate(x.at, "en", true)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <NoteReport id={r.id} />
          </Card>
          {open && (
            <Card>
              <RejectReport id={r.id} back={`${base}/reports`} />
            </Card>
          )}
          {!open && r.reply && <Card>Told the reader: {r.reply}</Card>}
        </div>
      </div>
    </>
  );
}
