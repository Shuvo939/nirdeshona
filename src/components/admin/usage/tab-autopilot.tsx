import { Activity, BrainCircuit, CalendarClock, Gauge, History, ListChecks, Settings2, Sparkles } from "@/components/icons";

import { AutopilotButtons, AutopilotSettingsForm } from "@/components/admin/autopilot-controls";
import { NEON } from "@/lib/admin/pricing";
import { neonUsage } from "@/lib/admin/usage";
import { RULES } from "@/lib/autopilot/decide";
import { getAutopilot } from "@/lib/autopilot/run";
import { readSchedule } from "@/lib/autopilot/schedule";
import { cn } from "@/lib/utils";

import { ago, Badge, Kpi, nf, nowMs, Panel, usd, when } from "./parts";

/** The database autopilot: status, what it sees, settings, upcoming exams and its decisions. */
export async function AutopilotTab() {
  const [ap, neon, schedule] = await Promise.all([getAutopilot(), neonUsage({ billed: false }), readSchedule()]);
  const { settings, state, log } = ap;
  const prod = neon.ok ? (neon.data.computes.find((c) => c.branch === "production" || c.branch === "main") ?? neon.data.computes[0]) : null;
  const price = neon.ok && neon.data.plan.id === "scale" ? NEON.scale.cuHour : NEON.launch.cuHour;
  const last = log.find((l) => l.signals);
  const sig = last?.signals;
  const now = nowMs();
  const nextRun = state.lastRunAt ? Math.max(0, 10 - Math.floor((now - new Date(state.lastRunAt).getTime()) / 60_000)) : null;
  const holding = state.holdUntil && new Date(state.holdUntil).getTime() > now;
  const exams = (schedule?.exams ?? []).filter((e) => new Date(e.startsAt).getTime() + e.durationMinutes * 60_000 > now - 3_600_000);

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-3xl bg-foreground p-5 text-background sm:p-7">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(currentColor_1px,transparent_1px)] [background-size:18px_18px]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm opacity-75">
              <Sparkles className="size-4" /> Database autopilot
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", settings.mode === "auto" ? "bg-success text-white" : settings.mode === "suggest" ? "bg-background/20" : "bg-background/10 opacity-70")}>
                {settings.mode === "auto" ? "Automatic" : settings.mode === "suggest" ? "Suggest only" : "Off"}
              </span>
            </p>
            <p className="mt-2 text-4xl font-bold tabular-nums sm:text-5xl">{prod ? `${prod.minCu}–${prod.maxCu} CU` : "—"}</p>
            <p className="mt-1 text-sm opacity-75">
              {prod ? `${prod.state === "active" ? "Awake" : "Sleeping"} now · ` : ""}
              {state.pool ? `pool ${nf.format(state.pool)} connections · ` : ""}
              last check {ago(state.lastRunAt)}
              {settings.mode !== "off" && nextRun != null ? ` · next in about ${nextRun || 1} min` : ""}
            </p>
            {state.pending && (
              <p className="mt-3 max-w-xl rounded-2xl bg-background/10 px-3 py-2 text-sm">
                <b>Suggested: {state.pending.minCu}–{state.pending.maxCu} CU.</b> <span className="opacity-80">{state.pending.reason}</span>
              </p>
            )}
            {holding && <p className="mt-3 text-sm opacity-80">Changed by hand — the autopilot waits until {when(state.holdUntil!)}.</p>}
            {state.lastError && <p className="mt-3 rounded-2xl bg-danger px-3 py-2 text-sm text-white">{state.lastError}</p>}
            {state.poolError && (
              <p className="mt-3 max-w-xl rounded-2xl bg-background/10 px-3 py-2 text-sm">
                <b>Connection pool not managed:</b> <span className="opacity-80">{state.poolError}. The database still resizes; the pool stays as it is.</span>
              </p>
            )}
          </div>
          <AutopilotButtons canAccept={!!state.pending} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
        <Kpi icon={<Gauge className="size-3.5" />} label="Used last hour" value={sig?.cuHourly?.length ? `${sig.cuHourly.at(-1)} CU` : "—"} sub={sig?.cuHourly?.length ? `previous: ${sig.cuHourly.slice(0, -1).join(", ") || "—"}` : "needs the paid-plan billing API"} />
        <Kpi icon={<Activity className="size-3.5" />} label="Requests / min" value={sig?.rpm == null ? "—" : nf.format(Math.round(sig.rpm))} sub={`busy from ${RULES.busyRpm}/min`} />
        <Kpi icon={<ListChecks className="size-3.5" />} label="Exam saves / min" value={sig?.doRpm == null ? "—" : nf.format(Math.round(sig.doRpm))} sub={`live from ${RULES.liveDoRpm}/min`} />
        <Kpi icon={<CalendarClock className="size-3.5" />} label="Live exams ahead" value={nf.format(exams.length)} sub={schedule ? `list updated ${ago(schedule.refreshedAt)}` : "not read yet"} />
        <Kpi
          icon={<Settings2 className="size-3.5" />}
          label="Bill heading for"
          value={sig?.projectedUsd == null ? "—" : usd(sig.projectedUsd)}
          tone={settings.budgetUsd && sig?.projectedUsd && sig.projectedUsd > settings.budgetUsd ? "danger" : undefined}
          sub={settings.budgetUsd ? `budget ${usd(settings.budgetUsd)}` : "no budget set"}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Settings" icon={<Settings2 className="size-4" />}>
          <AutopilotSettingsForm initial={settings} cuHourPrice={price} />
        </Panel>
        <div className="flex flex-col gap-4">
          <Panel title="Live exams it plans for" icon={<CalendarClock className="size-4" />}>
            {exams.length === 0 ? (
              <p className="text-sm text-muted-foreground">No live exam in the next 7 days.</p>
            ) : (
              <ul className="flex flex-col gap-1.5 text-sm">
                {exams.slice(0, 6).map((e) => {
                  const start = new Date(e.startsAt).getTime();
                  const running = start <= now;
                  return (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted px-3 py-2">
                      <span className="font-medium">{when(e.startsAt)}</span>
                      <span className="flex items-center gap-2 text-xs text-muted-foreground">
                        {e.durationMinutes} min{e.expected ? ` · ~${nf.format(e.expected)} students` : ""}
                        {running ? <Badge tone="warn">Running</Badge> : start - now < RULES.examLeadMin * 60_000 ? <Badge tone="warn">Warming up</Badge> : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">Sized up {RULES.examLeadMin} min before the start and kept until {RULES.examTailMin} min after the last attempt can end.</p>
          </Panel>
          <Panel title="How it decides" icon={<BrainCircuit className="size-4" />}>
            <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-sm text-muted-foreground marker:text-foreground">
              <li>Every 10 minutes it reads Neon&apos;s compute and hourly usage, Cloudflare traffic and the live-exam list — without waking the database.</li>
              <li>Rules propose a size: up for live exams, high load or heavy traffic; down one step at a time after an hour of quiet.</li>
              <li>With AI review on, a model chooses between the rule&apos;s answer and safer options and explains why. It can&apos;t go outside your limits.</li>
              <li>Automatic mode applies it through Neon; Suggest waits for your Accept. Changing the size by hand pauses it for two hours.</li>
            </ol>
          </Panel>
        </div>
      </div>

      <Panel title="Decisions" icon={<History className="size-4" />} action={<span className="text-xs text-muted-foreground">Changes, suggestions and an hourly check-in</span>}>
        {log.length === 0 ? (
          <p className="text-sm text-muted-foreground">No runs yet. Press “Check now”, or wait for the next 10-minute run.</p>
        ) : (
          <ol className="relative flex flex-col gap-3 border-l border-border pl-4">
            {log.slice(0, 30).map((l) => (
              <li key={l.id} className="relative">
                <span className={cn("absolute -left-[21.5px] top-1.5 size-2.5 rounded-full ring-4 ring-card", l.applied ? "bg-success" : l.to ? "bg-warning" : l.error ? "bg-danger" : "bg-border")} />
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                  <span className="font-semibold">
                    {l.to ? `${l.from?.minCu}–${l.from?.maxCu} → ${l.to.minCu}–${l.to.maxCu} CU` : `Kept ${l.from ? `${l.from.minCu}–${l.from.maxCu} CU` : ""}`}
                  </span>
                  {l.applied ? <Badge tone="ok">Applied</Badge> : l.to ? <Badge tone="warn">{l.mode === "auto" ? "Not applied" : "Suggested"}</Badge> : null}
                  {l.trigger !== "cron" && <Badge>{l.trigger === "manual" ? "Checked by hand" : "Accepted"}</Badge>}
                  <span className="text-xs text-muted-foreground">{when(l.at)}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{l.reasons.join(" ")}</p>
                {l.ai && (
                  <p className="mt-1 rounded-xl bg-muted px-2.5 py-1.5 text-xs">
                    <BrainCircuit className="mr-1 inline size-3.5" />
                    <b className="capitalize">{l.ai.provider}</b> {l.ai.agreed ? "agreed" : `chose ${l.ai.choice.minCu}–${l.ai.choice.maxCu} CU`}: {l.ai.reason}
                  </p>
                )}
                {l.error && <p className="mt-1 text-xs text-danger">{l.error}</p>}
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
