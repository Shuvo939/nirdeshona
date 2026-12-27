import { notFound } from "next/navigation";

import { BehaviourForm, PublishBehaviour, RestoreVersion } from "@/components/admin/forms/disha-behaviour";
import { RunTests } from "@/components/admin/forms/disha-test";
import { AdminHeader, Badge, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { configHistory, draftBehaviour, draftRun, liveConfig } from "@/lib/help/config";
import { getRun, listTests } from "@/lib/help/tests";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Disha's behaviour" };

const FIXED = ["Never invents prices, rules, dates or features of the site.", "Refuses harmful, sexual or hateful requests, and cares for someone in distress before anything else.", "Says honestly that it is an AI, and never asks for passwords or personal details.", "Phone numbers, e-mails and names are removed before anything goes to an AI.", "Correct answers of a running exam stay closed."];

/** How Disha speaks and what it leaves alone: a draft, tested on the saved questions, then live. Owner only. */
export default async function DishaBehaviour({ params }: PageProps<"/[lang]/admin/disha/behaviour">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [live, draft, history, tests] = await Promise.all([liveConfig(), draftBehaviour(), configHistory("behaviour"), listTests()]);
  const tested = draft ? await draftRun(draft.updatedAt) : null;
  const run = tested ? await getRun(tested.id) : null;
  return (
    <>
      <AdminHeader title="Disha's behaviour" text="Greeting, way of speaking, first questions and closed topics. Change the draft, test it, then publish. Readers see nothing until you publish." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <h2 className="mb-4 font-semibold">{draft ? `Draft, version ${draft.version}` : live.version ? `Live now: version ${live.version}` : "Live now: the built-in behaviour"}</h2>
          <BehaviourForm key={draft?.updatedAt.toISOString() ?? `live${live.version}`} value={draft?.data ?? live.behaviour} note={draft?.note ?? null} />
        </Card>
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <h2 className="font-semibold">Test and publish</h2>
            {!draft ? (
              <p className="mt-2 text-sm text-muted-foreground">Save a draft first. What is live doesn&apos;t change.</p>
            ) : (
              <div className="mt-3 flex flex-col gap-4">
                {run ? (
                  <p className="text-sm">
                    Tested {formatDate(run.startedAt, "en", true)}: {run.rows.length - run.failed} right, <span className={run.failed ? "font-semibold text-danger" : undefined}>{run.failed} wrong</span>, {run.changed} changed.{" "}
                    <Link href={`/${lang}/admin/disha/test?run=${run.id}`} className="font-semibold underline">
                      See the answers
                    </Link>
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {tests.length ? "Not tested since the last change. Run the saved questions to be able to publish." : "There is no saved question to test with. "}
                    {!tests.length && (
                      <Link href={`/${lang}/admin/disha/test`} className="font-semibold underline">
                        Save one first
                      </Link>
                    )}
                  </p>
                )}
                {tests.length > 0 && <RunTests count={tests.length} owner hasDraft draftOnly href="" />}
                <PublishBehaviour tested={!!run} failed={run?.failed ?? 0} changed={run?.changed ?? 0} />
              </div>
            )}
          </Card>
          <Card>
            <h2 className="font-semibold">Always stays the same</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
              {FIXED.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="font-semibold">Versions</h2>
            <ul className="mt-2 divide-y divide-border text-sm">
              {[...history.map((h) => ({ ...h, name: `Version ${h.version}` })), { id: "0", version: 0, status: live.version ? "old" : "live", note: "What Disha does without any change", at: null, by: null, name: "Built-in" }].map((h) => (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{h.name}</span> {h.status === "live" && <Badge value="active">live</Badge>}
                    <span className="block text-xs text-muted-foreground">{[h.note, h.at && formatDate(h.at, "en", true), h.by].filter(Boolean).join(", ")}</span>
                  </span>
                  {h.status !== "live" && <RestoreVersion version={h.version} hasDraft={!!draft} />}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
