import { notFound } from "next/navigation";

import { StarterQueue } from "@/components/admin/qgen-controls";
import { AdminHeader, btnGhost, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { starterOverview, type UnitRow } from "@/lib/qgen/starter";
import { callsFor, PILOT_MIN_DECIDED, STARTER_ORDER } from "@/lib/qgen/starter-plan";

export const metadata = { title: "Starter bank" };

const usd = (v: number | null) => (v === null ? "—" : v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(2)}`);
const n = (v: number) => (Number.isFinite(v) ? v.toLocaleString("en-US") : "no cap");
const LEVEL_NAME: Record<(typeof STARTER_ORDER)[number], string> = { ssc: "SSC", hsc: "HSC", admission: "Admission", job: "Job exams" };

function Bar({ u }: { u: Pick<UnitRow, "active" | "waiting" | "pending" | "target"> }) {
  const w = (v: number) => `${Math.min(100, (v / Math.max(1, u.target)) * 100)}%`;
  return (
    <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
      <div className="h-full bg-primary" style={{ width: w(u.active) }} />
      <div className="h-full bg-primary/45" style={{ width: w(u.waiting) }} />
      <div className="h-full bg-primary/20" style={{ width: w(u.pending) }} />
    </div>
  );
}

/** Starter bank (docs/QUESTION_BANK.md P7): coverage against targets, and the next batch for the factory. */
export default async function StarterBank({ params }: PageProps<"/[lang]/admin/questions/starter">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const o = await starterOverview();
  const base = `/${lang}/admin`;
  const name = new Map(o.units.map((u) => [`${u.subjectId}:${u.chapterId ?? ""}`, `${u.sublevel ?? LEVEL_NAME[STARTER_ORDER[u.rank]]} · ${u.subject}${u.chapter ? ` · ${u.chapter}` : ""}`]));
  const nextQuestions = o.next.reduce((s, j) => s + j.count, 0);
  const blocked = !o.configured
    ? "No AI provider is configured."
    : !o.pilotDone
      ? `Finish the pilot first: ${o.decided} of ${PILOT_MIN_DECIDED} factory questions published or rejected in review.`
      : !o.next.length
        ? o.room === 0
          ? "Review is full — publish or reject waiting questions first."
          : o.callsLeft < callsFor(5)
            ? "The daily cap you set for the question factory is reached (Settings → AI budget)."
            : "Every target is met."
        : undefined;
  const groups = STARTER_ORDER.map((slug, rank) => ({ slug, units: o.units.filter((u) => u.rank === rank) })).filter((g) => g.units.length);

  return (
    <>
      <AdminHeader
        title="Starter bank"
        text="Fill the bank subject by subject — SSC, HSC, admission, then job exams — with the AI question factory. Each batch goes to the emptiest chapters first, and nothing more is queued while review is full: growth follows review, not generation. Everything waits in review until a person publishes it."
        action={
          <div className="flex flex-wrap gap-2">
            <Link className={btnGhost} href={`${base}/questions/factory`}>Factory</Link>
            <Link className={btnGhost} href={`${base}/settings`}>Targets</Link>
          </div>
        }
      />

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="font-display text-2xl tabular-nums">{n(o.gap)}</p>
          <p className="text-xs text-muted-foreground sm:text-sm">questions still to make · about {usd(o.estimate)} at the pilot&rsquo;s cost per published question</p>
        </Card>
        <Card className="p-4">
          <p className="font-display text-2xl tabular-nums">
            {n(o.waiting + o.pending)} / {n(o.reviewCap)}
          </p>
          <p className="text-xs text-muted-foreground sm:text-sm">waiting review or being made · room for {n(o.room)}</p>
        </Card>
        <Card className="p-4">
          <p className="font-display text-2xl tabular-nums">{usd(o.report.costPerSaved === null ? null : nextQuestions * o.report.costPerSaved)}</p>
          <p className="text-xs text-muted-foreground sm:text-sm">
            estimated cost of the next batch ({n(nextQuestions)} questions){Number.isFinite(o.callsLeft) ? ` · ${n(o.callsLeft)} AI calls left today by the cap you set` : ""}
          </p>
        </Card>
        <Card className="p-4">
          <p className="font-display text-2xl tabular-nums">{o.keepRate === null ? "—" : `${Math.round(o.keepRate * 100)}%`}</p>
          <p className="text-xs text-muted-foreground sm:text-sm">
            of reviewed factory questions published · {o.decided} decided{o.pilotDone ? "" : ` (pilot needs ${PILOT_MIN_DECIDED})`}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="order-2 flex flex-col gap-4 lg:order-1">
          <h2 className="text-base font-semibold">Coverage</h2>
          <p className="-mt-2 text-xs text-muted-foreground">
            <span className="mr-1 inline-block size-2 rounded-full bg-primary" />published · <span className="mx-1 inline-block size-2 rounded-full bg-primary/45" />waiting review · <span className="mx-1 inline-block size-2 rounded-full bg-primary/20" />being made. Subjects with
            chapters in the syllabus are filled per chapter; the others as a whole.
          </p>
          {groups.length === 0 && <Empty>No visible SSC, HSC, admission or job subjects.</Empty>}
          {groups.map((g, gi) => {
            const bySubject = [...new Map(g.units.map((u) => [u.subjectId, g.units.filter((x) => x.subjectId === u.subjectId)])).values()];
            const sum = (k: "active" | "waiting" | "pending" | "target" | "gap") => g.units.reduce((s, u) => s + u[k], 0);
            return (
              <details key={g.slug} open={gi === 0} className="group">
                <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-1 py-2">
                  <span className="font-semibold">{LEVEL_NAME[g.slug]}</span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {n(sum("active"))} published · {n(sum("waiting"))} waiting · {n(sum("gap"))} to go
                  </span>
                </summary>
                <div className="mt-2 grid gap-3 xl:grid-cols-2">
                  {bySubject.map((units) => {
                    const s = units[0];
                    const tot = { active: 0, waiting: 0, pending: 0, target: 0, gap: 0 };
                    for (const u of units) for (const k of Object.keys(tot) as (keyof typeof tot)[]) tot[k] += u[k];
                    return (
                      <Card key={s.subjectId} className="flex flex-col gap-2 p-4">
                        <div className="flex items-baseline gap-2">
                          <p className="min-w-0 flex-1 truncate font-semibold">{s.subject}</p>
                          <p className="shrink-0 text-xs text-muted-foreground tabular-nums">{s.sublevel ? `${s.sublevel} · ` : ""}{tot.active}/{tot.target}</p>
                        </div>
                        <Bar u={tot} />
                        {units.length > 1 || units[0].chapterId ? (
                          <ul className="mt-1 flex flex-col gap-1.5">
                            {units.map((u) => (
                              <li key={u.chapterId} className="grid grid-cols-[minmax(0,1fr)_4.5rem_3.5rem] items-center gap-2 text-xs">
                                <span className="truncate">{u.chapter}</span>
                                <Bar u={u} />
                                <span className="text-right text-muted-foreground tabular-nums">{u.gap ? `−${u.gap}` : "done"}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            No chapters yet · {tot.waiting} waiting · {tot.gap ? `${tot.gap} to go` : "done"}
                          </p>
                        )}
                      </Card>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </section>

        <aside className="order-1 lg:order-2">
          <Card className="flex flex-col gap-3 lg:sticky lg:top-24">
            <h2 className="text-base font-semibold">Next batch</h2>
            {o.next.length > 0 ? (
              <ul className="flex flex-col gap-1.5 text-sm">
                {o.next.map((j) => (
                  <li key={`${j.subjectId}:${j.chapterId}`} className="flex gap-2">
                    <span className="min-w-0 flex-1 truncate">{name.get(`${j.subjectId}:${j.chapterId ?? ""}`)}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{j.count}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <StarterQueue label={`Queue ${o.next.length} jobs · ${nextQuestions} questions`} disabled={blocked} />
            <p className="text-xs text-muted-foreground">
              MCQ, 30/50/20 easy/medium/hard, Bangla (English for English subjects); about {o.nextCalls} AI calls. Up to {o.batch} questions per job and 10 jobs
              per batch. Targets, the review limit and the job size are under Settings → Starter bank.
            </p>
          </Card>
        </aside>
      </div>
    </>
  );
}
