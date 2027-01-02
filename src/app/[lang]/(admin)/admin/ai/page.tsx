import { notFound } from "next/navigation";

import { AiTaskForm, AiTaskUndo, ModelCheck, OwnModelForm } from "@/components/admin/forms/ai-tasks";
import { AdminHeader, Badge, Card } from "@/components/admin/ui";
import { TriangleAlert } from "@/components/icons";
import Link from "@/components/ui/link";
import { taskOverview, type TaskRow } from "@/lib/admin/ai-tasks";
import { suggested } from "@/lib/ai/own";
import { OWN, SUGGESTED, SUGGESTED_KEYS, type OwnProvider, type Suggested } from "@/lib/ai/own-rules";
import { SAMPLES, TASK_OF } from "@/lib/ai/samples";
import { TASKS, type Step } from "@/lib/ai/tasks";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "AI tasks" };

const PROVIDER = { gemini: "Gemini", "workers-ai": "Workers AI" } as const;
const said = (s: Step) => `${PROVIDER[s.provider]}, ${s.model?.replace(/^@cf\/[^/]+\//, "") ?? "the site's model"}`;
const ownLabel = (k: Suggested) => {
  const [p, kind] = k.split(":");
  return `${OWN[p as OwnProvider].name}${kind ? `, ${kind}` : ""}`;
};
const nf = new Intl.NumberFormat("en");

function Job({ r }: { r: TaskRow }) {
  const t = TASKS[r.id];
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-muted/60">
        <span className="min-w-0 flex-1 basis-64">
          <span className="block font-semibold">{t.label}</span>
          <span className="block text-sm text-muted-foreground">
            {said(r.chain[0])}
            {r.chain.length > 1 && <>; if it fails, {r.chain.slice(1).map(said).join(", then ")}</>}
          </span>
        </span>
        {r.chosen && <Badge value="scheduled">Changed</Badge>}
        {r.retired && <Badge value="needs_review">Model switched off</Badge>}
        <span className="text-sm tabular-nums text-muted-foreground">
          {r.today.calls ? `${nf.format(r.today.calls)} today` : "Not used today"}
          {r.today.failed > 0 && <span className="text-danger">, {nf.format(r.today.failed)} failed</span>}
        </span>
        <span className="text-sm font-semibold underline underline-offset-4 group-open:hidden">Change</span>
      </summary>
      <div className="grid gap-5 bg-muted/40 px-5 py-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <AiTaskForm key={`${r.chain[0].provider}${r.chain[0].model}`} task={r.id} step={r.chain[0]} allowed={[...t.allowed]} />
          <AiTaskUndo task={r.id} back={r.back === undefined ? null : r.back ? said(r.back) : "the usual model"} changed={!!r.chosen} />
          {r.at && (
            <p className="text-xs text-muted-foreground">
              Last changed {formatDate(r.at, "en", true)}
              {r.by && `, ${r.by}`}
            </p>
          )}
        </div>
        <dl className="grid content-start gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Today</dt>
            <dd className="tabular-nums">
              {nf.format(r.today.calls)} calls{r.today.neurons > 0 && `, ${nf.format(Math.round(r.today.neurons))} neurons`}, about ${r.today.usd.toFixed(3)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Limits for one call</dt>
            <dd>
              {t.timeoutMs / 1000} seconds, {nf.format(t.maxInputChars)} characters in, {nf.format(t.maxOutputTokens)} tokens out
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">When nothing answers</dt>
            <dd>{t.after}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Last failure (7 days)</dt>
            <dd>
              {r.failure ? (
                <>
                  {formatDate(r.failure.at, "en", true)}, {r.failure.model}
                  <span className="mt-0.5 line-clamp-3 break-words text-xs text-muted-foreground">{r.failure.error}</span>
                </>
              ) : (
                "None"
              )}
            </dd>
          </div>
        </dl>
      </div>
    </details>
  );
}

/** Which model does which job; changed by the owner without a deploy. */
export default async function AiTasksPage({ params }: PageProps<"/[lang]/admin/ai">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [rows, own] = await Promise.all([taskOverview(), suggested()]);
  const off = rows.filter((r) => r.retired);
  const tested = rows.filter((r) => "tested" in TASKS[r.id]);
  return (
    <>
      <AdminHeader title="AI tasks" text="Which model does which job, and what answers when it fails. A change works within a minute and is tried once before it is saved." />
      <div className="flex flex-col gap-4">
        {off.length > 0 && (
          <p className="flex items-start gap-2 rounded-2xl bg-warning-soft px-4 py-3 text-sm">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
            <span>
              Switched off by its maker: {[...new Set(off.map((r) => r.retired))].join(", ")}. The next model answers meanwhile. Choose another for: {off.map((r) => TASKS[r.id].label).join("; ")}.
            </span>
          </p>
        )}
        <Card className="divide-y divide-border overflow-hidden p-0">
          {rows.map((r) => (
            <Job key={r.id} r={r} />
          ))}
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Quality check</h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            Runs our own written samples through a model. It passes when 95% get through the checks and 9 of 10 answers take 6 seconds or less. Read the answers too: the checks can&apos;t catch every wrong fact. One full run costs about a cent.
          </p>
          <ModelCheck jobs={tested.map((r) => ({ id: r.id, label: TASKS[r.id].label, allowed: [...TASKS[r.id].allowed], step: r.chain[0], samples: SAMPLES.filter((s) => TASK_OF[s.job] === r.id).map((s) => ({ id: s.id, q: s.job === "translate" ? s.text : s.q })) }))} />
        </Card>
        <Card>
          <h2 className="text-lg font-semibold">Members&apos; own AI accounts</h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            The model suggested to a member who connects their own account. They pay for it, and can choose another. Who may connect is in{" "}
            <Link href={`/${lang}/admin/settings`} className="font-semibold underline">
              Settings
            </Link>
            .
          </p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {SUGGESTED_KEYS.map((k) => (
              <OwnModelForm key={`${k}${own[k]}`} id={k} label={ownLabel(k)} model={own[k]} usual={SUGGESTED[k]} />
            ))}
          </div>
        </Card>
        <p className="text-sm text-muted-foreground">
          How many free answers and translations one person gets in a day is in{" "}
          <Link href={`/${lang}/admin/settings`} className="font-semibold underline">
            Settings, Free AI use
          </Link>
          . Marking exam answers always stays with Gemini.
        </p>
      </div>
    </>
  );
}
