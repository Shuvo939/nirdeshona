import { Archive, Database, HardDrive, SlidersHorizontal, Users } from "lucide-react";

import { ArchiveControls } from "@/components/admin/archive-controls";
import { ComputeControls, RefreshPagesButton } from "@/components/admin/compute-controls";
import { neonBillOf } from "@/lib/admin/bill";
import { NEON } from "@/lib/admin/pricing";
import { appUsage, neonUsage } from "@/lib/admin/usage";
import { archiveCounts, getArchiveSettings, lastArchiveRun } from "@/lib/exam/archive";
import { getKeepAwake } from "@/lib/ops/keep-awake";
import { describeDays } from "@/lib/exam/archive-core";

import { Bars, bytes, Card, CostTable, Meter, nf, PLAN_LABEL, Stat, State, usd, when } from "./parts";

/** Database: Neon plan, usage and bill, manual size controls, what's inside Postgres. */
export async function DatabaseTab() {
  const [neon, app, archive, keep] = await Promise.all([
    neonUsage(),
    appUsage(),
    Promise.all([getArchiveSettings(), archiveCounts(), lastArchiveRun()]).catch(() => null),
    getKeepAwake().catch(() => null),
  ]);
  const now = new Date();
  const keepAwake = keep && new Date(keep.until).getTime() > now.getTime() ? { endpointId: keep.endpointId, until: keep.until } : null;
  const day = now.getUTCDate();
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  const neonBill = neon.ok ? neonBillOf(neon.data, now) : null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-3xl border border-border bg-card p-4 sm:p-5 lg:col-span-2">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <SlidersHorizontal className="size-4" /> Size by hand
            </h2>
            <p className="text-xs text-muted-foreground">A change made here pauses the autopilot for two hours. Every change is saved in the activity log.</p>
          </div>
          <RefreshPagesButton />
        </header>
        {neon.ok ? (
          <ComputeControls
            computes={neon.data.computes.map(({ id, branch, minCu, maxCu, suspendSeconds }) => ({ id, branch, minCu, maxCu, suspendSeconds }))}
            cuHourPrice={neon.data.plan.id === "scale" ? NEON.scale.cuHour : NEON.launch.cuHour}
            keepAwake={keepAwake}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Connect Neon (NEON_API_KEY) to change the database size here.</p>
        )}
      </section>
        {/* ---------------------------------------------------------------- Neon */}
        <Card icon={<Database className="size-5" />} title="Neon · database" plan={neon.ok ? PLAN_LABEL[neon.data.plan.id] : undefined} detected link="https://console.neon.tech" source={neon}>
          {(n) => (
            <>
              <p className="text-xs text-muted-foreground">
                Billing period {when(n.period.start, false)} → {when(n.period.end, false)}
                {n.plan.raw && <> · subscription <span className="font-mono">{n.plan.raw}</span></>}
              </p>
              {n.plan.id === "free" ? (
                <>
                  <Meter label="Compute (CU-hours)" used={n.cuHours} limit={NEON.free.cuHours} format={(v) => v.toFixed(1)} projected={(n.cuHours / Math.max(day, 1)) * daysInMonth} note={`Resets ${when(n.period.end)}.`} />
                  <Meter label="Storage" used={n.storageBytes} limit={NEON.free.storageBytes} format={bytes} />
                  <Meter label="Data transfer" used={n.transferBytes} limit={NEON.free.transferBytes} format={bytes} />
                </>
              ) : (
                <>
                  <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                    <Stat k="Compute" v={`${n.cuHours.toFixed(2)} CU-h`} />
                    <Stat k={neonBill?.estimated ? "Estimated so far" : "Billed so far"} v={neonBill ? usd(neonBill.soFar) : "—"} />
                    <Stat k="Projected" v={neonBill ? usd(neonBill.projected) : "—"} />
                  </dl>
                  <p className="text-xs text-muted-foreground">Projected at the last 24 hours&apos; pace until {when(n.period.end, false)}; a quiet or busy day moves it.</p>
                  {n.billed && n.billed.days.length > 0 && (
                    <Bars title="Compute per day (CU-hours)" items={n.billed.days.map((d) => ({ key: d.date, label: d.date.slice(5), value: d.cuHours, tip: `${d.date}: ${d.cuHours.toFixed(2)} CU-h ≈ ${usd(d.cuHours * NEON.launch.cuHour)}` }))} />
                  )}
                  {neonBill && <CostTable lines={neonBill.lines} />}
                  {!n.billed && (
                    <p className="rounded-xl bg-muted px-3 py-2 text-xs">
                      Estimated from the project counters — Neon&apos;s billing API didn&apos;t answer{n.billedError ? `: ${n.billedError.slice(0, 160)}` : "."} An organization API key (Neon → Organization settings → API keys) as NEON_API_KEY gives exact figures.
                    </p>
                  )}
                  <Meter label="Data transfer" used={n.transferBytes} limit={((n.plan.id === "scale" ? NEON.scale.transferIncludedBytes : NEON.launch.transferIncludedBytes) / 1e9) * 1024 ** 3} format={bytes} />
                  <p className="text-sm">
                    Stored now: <b>{bytes(n.storageBytes)}</b> <span className="text-muted-foreground">· $0.35 per GB-month</span>
                  </p>
                </>
              )}
              <ul className="flex flex-col gap-1.5 text-xs">
                {n.computes.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted px-3 py-2">
                    <span className="font-semibold">{c.branch}</span>
                    <span className="flex flex-wrap items-center gap-x-1.5">
                      <State s={c.state} />
                      <span className="text-muted-foreground">
                        {c.minCu}–{c.maxCu} CU · sleeps after {c.suspendSeconds > 0 ? `${Math.round(c.suspendSeconds / 60)} min` : c.suspendSeconds < 0 ? "never" : "5 min"} · last active {when(c.lastActive)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card icon={<HardDrive className="size-5" />} title="Database contents" plan="Postgres" detected source={app}>
          {(a) => (
            <>
              <p className="text-sm">
                Database size <b>{bytes(a.dbBytes)}</b> <span className="text-muted-foreground">(Neon bills the branch size, shown above)</span>
              </p>
              <ul className="grid gap-1 text-sm">
                {a.biggestTables.map((t) => (
                  <li key={t.name} className="flex justify-between border-b border-border pb-1 last:border-0">
                    <span className="font-mono text-xs">{t.name}</span>
                    <span>{bytes(t.bytes)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                Uploaded files: {nf.format(a.media.files)} ({bytes(a.media.bytes)}) — stored in R2, not in the database.
              </p>
            </>
          )}
        </Card>

        <section className="rounded-3xl border border-border bg-card p-4 sm:p-5 lg:col-span-2">
          <header className="mb-3">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Archive className="size-4" /> Attempt archive
            </h2>
            <p className="text-xs text-muted-foreground">
              Answer details of practice attempts older than {archive ? describeDays(archive[0].practiceDays) : "the set time"} and live attempts older than{" "}
              {archive ? describeDays(archive[0].liveDays) : "the set time"} move to the private R2 bucket. Scores stay here. Each file is read back and its checksum matched before any row is removed; results still open normally.
            </p>
          </header>
          {archive ? (
            <>
              <dl className="mb-3 grid grid-cols-3 gap-2 text-center text-sm">
                <Stat k="Status" v={archive[0].enabled ? "On" : "Off"} />
                <Stat k="Waiting" v={nf.format(archive[1].due)} />
                <Stat k="Archived" v={nf.format(archive[1].archived)} />
              </dl>
              {archive[2] && (
                <p className="mb-3 text-xs text-muted-foreground">
                  Last pass {when(archive[2].at)}: {archive[2].archived} archived, {archive[2].skipped} skipped, {archive[2].failed} failed
                  {archive[2].errors[0] ? ` — ${archive[2].errors[0]}` : ""}.
                </p>
              )}
              <ArchiveControls enabled={archive[0].enabled} practiceDays={archive[0].practiceDays} liveDays={archive[0].liveDays} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Couldn&apos;t read the archive state.</p>
          )}
        </section>

        <Card icon={<Users className="size-5" />} title="People" plan="This month" detected source={app}>
          {(a) => (
            <dl className="grid grid-cols-3 gap-2 text-center text-sm">
              <Stat k="Accounts" v={nf.format(a.users.total)} />
              <Stat k="New this month" v={nf.format(a.users.month)} />
              <Stat k="Active (7 days)" v={nf.format(a.users.activeWeek)} />
            </dl>
          )}
        </Card>
    </div>
  );
}
