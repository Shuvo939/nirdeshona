import { notFound } from "next/navigation";

import { RunTests, SaveTestForm, TrashTest, TryDisha } from "@/components/admin/forms/disha-test";
import { AdminHeader, Badge, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { sp } from "@/lib/admin/params";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { draftBehaviour } from "@/lib/help/config";
import { isSource, SOURCES, sourceName } from "@/lib/help/disha-admin";
import { getRun, listRuns, listTests, TEST_AS } from "@/lib/help/tests";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Test Disha" };

const UUID = /^[0-9a-f-]{36}$/;

/** Ask Disha as someone else, and run the saved questions before a change goes live. */
export default async function DishaTestPage({ params, searchParams }: PageProps<"/[lang]/admin/disha/test">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "editor");
  const owner = roleAtLeast(me.role, "super_admin");
  const id = sp(await searchParams, "run");
  const [tests, run, runs, draft] = await Promise.all([listTests(), getRun(id && UUID.test(id) ? id : undefined), listRuns(), owner ? draftBehaviour() : null]);
  const base = `/${lang}/admin/disha/test`;
  const sources = Object.fromEntries(Object.entries(SOURCES).map(([k, v]) => [k, v.label]));
  const last = new Map(run?.rows.map((r) => [r.test, r]));
  return (
    <>
      <AdminHeader title="Test Disha" text="Ask as a guest or a member, and see which source answered and why. Saved questions run again before every change." />
      <Card>
        <h2 className="mb-3 font-semibold">Ask a question</h2>
        <TryDisha owner={owner} hasDraft={!!draft} sources={sources} lang={lang} />
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <h2 className="font-semibold">Last run</h2>
            {!run ? (
              <p className="mt-2 text-sm text-muted-foreground">Nothing has been run yet.</p>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted-foreground" data-run={run.finishedAt ? "done" : "open"}>
                  {formatDate(run.startedAt, "en", true)}
                  {run.by && `, by ${run.by}`}. {run.draft ? `Draft ${run.version}` : "Live behaviour"}, {run.withAi ? "AI asked" : "AI not asked"}.{" "}
                  <span className="font-semibold text-foreground">
                    {run.rows.length - run.failed} right, {run.failed} wrong, {run.changed} changed
                  </span>
                  {owner && run.usd > 0 && `. About $${run.usd.toFixed(4)}`}
                </p>
                <ul className="mt-3 divide-y divide-border">
                  {run.rows.map((r) => (
                    <li key={r.test}>
                      <details className="group py-2.5">
                        <summary className="flex cursor-pointer list-none items-start gap-2 text-sm">
                          <span className="min-w-0 flex-1">
                            <span className="font-medium">{r.question}</span>
                            <span className="block text-xs text-muted-foreground">{r.why ?? `${sourceName(r.source)}, ${(r.ms / 1000).toFixed(1)} s`}</span>
                          </span>
                          {r.since === "changed" && <Badge value="pending">changed</Badge>}
                          <Badge value={r.ok ? "done" : "failed"}>{r.ok ? "right" : "wrong"}</Badge>
                        </summary>
                        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                          <div className="min-w-0 rounded-2xl bg-muted/60 p-3">
                            <p className="text-xs font-semibold text-muted-foreground">Now, from {sourceName(r.source).toLowerCase()}</p>
                            <p className="mt-1 whitespace-pre-wrap break-words">{r.answer || "(no text)"}</p>
                          </div>
                          <div className="min-w-0 rounded-2xl bg-muted/60 p-3">
                            <p className="text-xs font-semibold text-muted-foreground">{r.before ? `Before, from ${sourceName(r.before.source).toLowerCase()}` : "Before"}</p>
                            <p className="mt-1 whitespace-pre-wrap break-words">{r.before ? r.before.answer || "(no text)" : "Not in the run before."}</p>
                          </div>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
          <Card>
            <h2 className="font-semibold">Saved questions, {tests.length}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">A corrected report adds its question here by itself, so the same mistake is noticed if it ever comes back.</p>
            {!tests.length ? (
              <div className="mt-3">
                <Empty>No saved question yet. Add the ones Disha must always get right.</Empty>
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {tests.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{t.question}</span>
                      <span className="block text-xs text-muted-foreground">
                        {TEST_AS[t.as]}, on {t.path}
                        {t.expectId ? ", from the corrected answer" : isSource(t.expectSource ?? undefined) ? `, from ${sources[t.expectSource!].toLowerCase()}` : ""}
                        {t.includes.length > 0 && `, with “${t.includes.join("”, “")}”`}
                      </span>
                    </span>
                    {last.has(t.id) && <Badge value={last.get(t.id)!.ok ? "done" : "failed"}>{last.get(t.id)!.ok ? "right" : "wrong"}</Badge>}
                    <TrashTest id={t.id} question={t.question} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <h2 className="mb-3 font-semibold">Run them all</h2>
            <RunTests count={tests.length} owner={owner} hasDraft={!!draft} href={base} />
          </Card>
          <Card>
            <h2 className="mb-3 font-semibold">Save a question</h2>
            <SaveTestForm sources={sources} />
          </Card>
          {runs.length > 1 && (
            <Card>
              <h2 className="font-semibold">Earlier runs</h2>
              <ul className="mt-2 divide-y divide-border text-sm">
                {runs.map((r) => (
                  <li key={r.id}>
                    <Link href={`${base}?run=${r.id}`} className="flex items-center gap-2 py-2.5 hover:underline">
                      <span className="flex-1">
                        {formatDate(r.at, "en", true)}
                        <span className="block text-xs text-muted-foreground">
                          {r.draft ? `Draft ${r.version}` : "Live"}, {r.total} questions{r.done ? "" : ", not finished"}
                        </span>
                      </span>
                      <span className={r.failed ? "text-danger" : "text-muted-foreground"}>{r.failed} wrong</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
