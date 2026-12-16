import "server-only";

import { startNeonCompute, updateNeonCompute } from "@/lib/admin/usage";
import { opsStore } from "@/lib/ops/store";

/*
 * "Keep the database awake for N minutes" (Admin → Usage → Database). Neon sleeps after a short
 * idle time; for a planned event (a live class, a big exam not in the schedule, a demo) the owner
 * keeps it awake for a set time. While on, the compute's sleep delay is the whole period, so it
 * doesn't sleep between requests; the 10-minute autopilot cron wakes it if it slept anyway and
 * puts the old sleep delay back when the time is up. Settings live in OpsStore, not Postgres.
 */

const KEY = "db.keepAwake";
/** Neon's longest sleep delay (7 days). */
export const MAX_SUSPEND_SECONDS = 604_800;
export const KEEP_AWAKE_MAX_MINUTES = 7 * 24 * 60;

export type KeepAwake = { endpointId: string; until: string; restoreSuspend: number; minCu: number; maxCu: number; setAt: string };

export async function getKeepAwake(): Promise<KeepAwake | null> {
  return opsStore().get<KeepAwake>(KEY);
}

export async function startKeepAwake(c: { endpointId: string; minCu: number; maxCu: number; suspendSeconds: number }, minutes: number) {
  const mins = Math.min(KEEP_AWAKE_MAX_MINUTES, Math.max(5, Math.round(minutes)));
  const prev = await getKeepAwake();
  // Extending an existing period keeps the original sleep delay to restore.
  const restoreSuspend = prev && prev.endpointId === c.endpointId ? prev.restoreSuspend : c.suspendSeconds;
  const res = await updateNeonCompute(c.endpointId, { minCu: c.minCu, maxCu: c.maxCu, suspendSeconds: Math.min(MAX_SUSPEND_SECONDS, mins * 60) });
  if ("error" in res) return res;
  await startNeonCompute(c.endpointId).catch(() => null);
  const rec: KeepAwake = { endpointId: c.endpointId, until: new Date(Date.now() + mins * 60_000).toISOString(), restoreSuspend, minCu: c.minCu, maxCu: c.maxCu, setAt: new Date().toISOString() };
  await opsStore().put(KEY, rec);
  return { ok: true as const, until: rec.until };
}

/** End now (button) or when the time is up (cron): the old sleep delay comes back. */
export async function endKeepAwake(current?: { minCu: number; maxCu: number }) {
  const rec = await getKeepAwake();
  if (!rec) return { ok: true as const };
  const res = await updateNeonCompute(rec.endpointId, { minCu: current?.minCu ?? rec.minCu, maxCu: current?.maxCu ?? rec.maxCu, suspendSeconds: rec.restoreSuspend });
  if ("error" in res) return res;
  await opsStore().put(KEY, null);
  return { ok: true as const };
}

/**
 * Autopilot tick: past the end → restore; still on and the compute asleep → wake it.
 * Returns what it did, for the autopilot log.
 */
export async function tickKeepAwake(compute: { id: string; state: string; minCu: number; maxCu: number } | null): Promise<"none" | "ended" | "woke" | "on"> {
  const rec = await getKeepAwake();
  if (!rec) return "none";
  if (Date.now() >= new Date(rec.until).getTime()) {
    await endKeepAwake(compute ? { minCu: compute.minCu, maxCu: compute.maxCu } : undefined);
    return "ended";
  }
  if (compute && compute.id === rec.endpointId && compute.state !== "active") {
    await startNeonCompute(rec.endpointId).catch(() => null);
    return "woke";
  }
  return "on";
}
