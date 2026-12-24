import "server-only";

import { completeJson, configuredProviders } from "@/lib/ai";
import { neonBillOf } from "@/lib/admin/bill";
import { cloudflareRecent, type NeonUsage, neonUsage, setHyperdrivePool, startNeonCompute, updateNeonCompute } from "@/lib/admin/usage";
import { opsStore } from "@/lib/ops/store";

import { getKeepAwake, tickKeepAwake } from "@/lib/ops/keep-awake";
import { cleanSettings, decide, examWindow, poolFor, type AutopilotSettings, type Decision, type Signals } from "./decide";
import { readSchedule, refreshExamSchedule } from "./schedule";

/*
 * Database autopilot. Every 10 minutes (wrangler cron → /api/internal/autopilot):
 *   1. read signals — Neon API (compute, hourly CU, bill), Cloudflare analytics (traffic, live-exam
 *      saves), the cached live-exam schedule — none of which wakes the database;
 *   2. the rules (./decide.ts) propose a size inside the owner's limits;
 *   3. when a change is proposed and AI review is on, a model picks between the rule's answer and
 *      safer alternatives, and explains why (aggregate numbers only, no personal data);
 *   4. "auto" applies it through the Neon API, "suggest" waits for the owner's click.
 * Everything is kept in the OpsStore Durable Object, never in Postgres.
 */

export const PROMPT_VERSION = "autopilot-v1";
const SETTINGS = "autopilot.settings";
const STATE = "autopilot.state";
const LOG = "autopilot";

export type Size = { minCu: number; maxCu: number };
export type AutopilotState = {
  lastRunAt?: string;
  lastChangeAt?: string | null;
  holdUntil?: string | null;
  /** Suggest mode: waiting for the owner. */
  pending?: (Size & { at: string; reason: string }) | null;
  /** Cached billing figures (the consumption API is called at most every 30 minutes). */
  bill?: { at: string; cuHourly: number[]; spentUsd: number; projectedUsd: number } | null;
  lastSummary?: string;
  lastError?: string | null;
  /** Hyperdrive's pool as last set (connections), and why it couldn't be set. */
  pool?: number | null;
  poolError?: string | null;
};
export type AiReview = { provider: string; model: string; prompt: string; choice: Size; reason: string; agreed: boolean } | null;
export type LogEntry = {
  trigger: "cron" | "manual" | "apply";
  mode: AutopilotSettings["mode"];
  from: Size | null;
  to: Size | null;
  applied: boolean;
  reasons: string[];
  ai: AiReview;
  signals: Pick<Signals, "cuHourly" | "rpm" | "doRpm" | "projectedUsd" | "spentUsd"> & { exams: number; state: string | null; woke?: boolean };
  error?: string | null;
  /** The Hyperdrive pool, when it changed. */
  pool?: { from: number | null; to: number } | null;
};

/**
 * Resize the database and Hyperdrive's pool together, in the order that never lets the pool ask for
 * more connections than the database allows (Neon sets max_connections by the minimum size):
 * growing → database first, then the pool; shrinking → the pool first, then the database.
 * A pool failure (e.g. no CF_HYPERDRIVE_TOKEN) never blocks the database change.
 */
export async function resize(computeId: string, from: Size, to: Size, suspendSeconds: number) {
  const grow = to.minCu >= from.minCu;
  const pool = () => setHyperdrivePool(poolFor(to.minCu));
  let p: Awaited<ReturnType<typeof setHyperdrivePool>> | null = null;
  if (!grow) p = await pool();
  const db = await updateNeonCompute(computeId, { ...to, suspendSeconds });
  if ("error" in db) return { error: db.error, pool: p };
  if (grow) p = await pool();
  return { ok: true as const, pool: p };
}

/** Keep the pool in step with the size the database has now (first run, or after a manual change). */
async function syncPool(minCu: number) {
  return setHyperdrivePool(poolFor(minCu));
}

export async function getAutopilot() {
  const store = opsStore();
  const [settings, state, log] = await Promise.all([store.get<Partial<AutopilotSettings>>(SETTINGS), store.get<AutopilotState>(STATE), store.recent<LogEntry>(LOG, 60)]);
  return { settings: cleanSettings(settings), state: state ?? {}, log };
}

export async function saveAutopilotSettings(v: Partial<AutopilotSettings>): Promise<AutopilotSettings> {
  const s = cleanSettings(v);
  await opsStore().put(SETTINGS, s);
  return s;
}

/** A manual size change: the autopilot leaves the database alone for two hours. */
export async function holdAutopilot(hours = 2) {
  const store = opsStore();
  const state = (await store.get<AutopilotState>(STATE)) ?? {};
  const now = Date.now();
  await store.put(STATE, { ...state, holdUntil: new Date(now + hours * 3_600_000).toISOString(), lastChangeAt: new Date(now).toISOString(), pending: null });
}

function productionCompute(n: NeonUsage) {
  return n.computes.find((c) => c.branch === "production" || c.branch === "main") ?? n.computes[0] ?? null;
}

async function aiReview(signals: Signals, d: Decision, settings: AutopilotSettings): Promise<AiReview> {
  if (!settings.useAi || !configuredProviders().length || d.options.length < 2) return null;
  const now = new Date(signals.at);
  const payload = {
    now_dhaka: new Date(now.getTime() + 6 * 3_600_000).toISOString().slice(0, 16).replace("T", " "),
    current: signals.compute ? { minCu: signals.compute.minCu, maxCu: signals.compute.maxCu, state: signals.compute.state } : null,
    cu_used_last_hours: signals.cuHourly,
    requests_per_min: signals.rpm == null ? null : Math.round(signals.rpm),
    exam_saves_per_min: signals.doRpm == null ? null : Math.round(signals.doRpm),
    live_exams: signals.exams.slice(0, 5).map((e) => ({ starts_in_min: Math.round((new Date(e.startsAt).getTime() - now.getTime()) / 60_000), duration_min: e.durationMinutes, expected_students: e.expected })),
    bill_usd: { so_far: signals.spentUsd, projected: signals.projectedUsd, budget: settings.budgetUsd },
    limits: { floor: settings.floorCu, everyday_max: settings.baseMaxCu, ceiling: settings.ceilingCu },
    rule_reasons: d.reasons,
    options: d.options.map((o, i) => ({ option: i, ...o })),
  };
  try {
    const res = await completeJson({
      system: [
        "You are the capacity planner for a Postgres database (Neon) behind an exam and learning website in Bangladesh.",
        "1 CU = 1 vCPU and 4 GB RAM and costs about $0.11 an hour while awake. The database sleeps when idle.",
        "A rule engine proposed option 0. You may pick any listed option, nothing else.",
        "Priorities: never let a live exam be slow; otherwise keep the bill low; avoid flapping (changing back and forth).",
        'Answer JSON only: {"option": <number>, "reason": "<one or two short sentences for the site owner>"}',
      ].join(" "),
      user: JSON.stringify(payload),
      maxOutputTokens: 200,
      temperature: 0,
      feature: "autopilot",
      // The log lives in the OpsStore: writing ai_calls would wake the database.
      log: false,
    });
    const out = JSON.parse(res.text.replace(/^```(?:json)?|```$/g, "").trim()) as { option?: unknown; reason?: unknown };
    const i = Number(out.option);
    const choice = Number.isInteger(i) && i >= 0 && i < d.options.length ? d.options[i] : d.options[0];
    return { provider: res.provider, model: res.model, prompt: PROMPT_VERSION, choice, reason: String(out.reason ?? "").slice(0, 400), agreed: choice === d.options[0] };
  } catch (err) {
    console.warn("[autopilot] AI review failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function runAutopilot(trigger: "cron" | "manual"): Promise<{ ok: boolean; summary: string; entry?: LogEntry }> {
  const store = opsStore();
  const settings = cleanSettings(await store.get<Partial<AutopilotSettings>>(SETTINGS));
  const state: AutopilotState = (await store.get<AutopilotState>(STATE)) ?? {};
  const nowIso = new Date().toISOString();
  if (settings.mode === "off" && trigger === "cron") {
    // "Keep awake" works even with the autopilot off: end it on time, wake a sleeping compute.
    if (await getKeepAwake()) {
      const n = await neonUsage({ billed: false });
      const done = await tickKeepAwake(n.ok ? productionCompute(n.data) : null).catch(() => "none" as const);
      return { ok: true, summary: `off (keep awake: ${done})` };
    }
    return { ok: true, summary: "off" };
  }

  const billFresh = state.bill && Date.now() - new Date(state.bill.at).getTime() < 30 * 60_000;
  const [neon, cf] = await Promise.all([neonUsage({ billed: !billFresh }), cloudflareRecent(15)]);
  if (!neon.ok) {
    const err = neon.missing ? `Neon not connected (${neon.missing.join(", ")})` : `Neon: ${neon.error}`;
    await store.put(STATE, { ...state, lastRunAt: nowIso, lastError: err });
    return { ok: false, summary: err };
  }
  const compute = productionCompute(neon.data);

  // The schedule: refreshed from Postgres only when the compute is awake anyway.
  let schedule = await readSchedule();
  const stale = !schedule || Date.now() - new Date(schedule.refreshedAt).getTime() > 30 * 60_000;
  if (stale && compute?.state === "active") schedule = await refreshExamSchedule().catch(() => schedule);

  let bill = billFresh ? state.bill! : null;
  if (!bill && neon.data.billed) {
    const b = neonBillOf(neon.data, new Date());
    // Production's own hours when Neon can give them (a load-test branch is in the same project).
    const full = (neon.data.billed.prodHours ?? neon.data.billed.hours).filter((h) => new Date(h.at).getTime() + 3_600_000 <= Date.now());
    bill = { at: nowIso, cuHourly: full.slice(-3).map((h) => Math.round(h.cuHours * 1000) / 1000), spentUsd: b.soFar, projectedUsd: b.projected };
  }

  const signals: Signals = {
    at: nowIso,
    compute,
    cuHourly: bill?.cuHourly.length ? bill.cuHourly : null,
    rpm: cf.rpm,
    doRpm: cf.doRpm,
    exams: schedule?.exams ?? [],
    spentUsd: bill?.spentUsd ?? null,
    projectedUsd: bill?.projectedUsd ?? null,
    lastChangeAt: state.lastChangeAt ?? null,
    holdUntil: state.holdUntil ?? null,
  };
  const d = decide(signals, settings);

  // Warm start: during a scheduled live exam's window (from 45 minutes before), wake a sleeping database
  // through the Neon API, so the first students and the result burst don't wait for a cold start.
  // Students' autosaves don't touch Postgres, so the database could otherwise fall asleep mid-exam.
  const keep = await tickKeepAwake(compute).catch(() => "none" as const);
  let woke = keep === "woke";
  if (!woke && compute && compute.state !== "active" && examWindow(signals.exams, new Date(nowIso))) {
    const res = await startNeonCompute(compute.id);
    woke = "ok" in res;
    if (!woke) console.warn("[autopilot] wake failed", "error" in res ? res.error : "");
  }
  const ai = d.change ? await aiReview(signals, d, settings) : null;
  const target = ai?.choice ?? { minCu: d.minCu, maxCu: d.maxCu };
  const from = compute ? { minCu: compute.minCu, maxCu: compute.maxCu } : null;
  const differs = !!from && (target.minCu !== from.minCu || target.maxCu !== from.maxCu);

  let applied = false;
  let error: string | null = null;
  let poolRes: Awaited<ReturnType<typeof setHyperdrivePool>> | null = null;
  let poolTo = compute ? poolFor(compute.minCu) : null;
  const next: AutopilotState = { ...state, lastRunAt: nowIso, bill, lastError: null };
  if (differs && compute) {
    if (settings.mode === "auto") {
      const res = await resize(compute.id, from!, target, compute.suspendSeconds);
      poolRes = res.pool;
      if ("error" in res) error = res.error ?? "resize failed";
      else {
        applied = true;
        poolTo = poolFor(target.minCu);
        next.lastChangeAt = nowIso;
        next.pending = null;
      }
    } else {
      next.pending = { ...target, at: nowIso, reason: ai?.reason || d.reasons.join(" ") };
    }
  } else next.pending = null;
  // No size change (or suggest mode): the pool still follows the database as it is now.
  if (!applied && compute && poolTo !== null) poolRes = await syncPool(compute.minCu);
  const poolChanged = !!poolRes && "ok" in poolRes && poolRes.changed;
  if (poolRes && "error" in poolRes) next.poolError = poolRes.error;
  else if (poolRes) {
    next.poolError = null;
    next.pool = poolTo;
  }

  const summary = differs
    ? `${applied ? "Changed" : settings.mode === "auto" ? "Couldn't change" : "Suggests"} ${from!.minCu}–${from!.maxCu} → ${target.minCu}–${target.maxCu} CU`
    : `Kept ${from ? `${from.minCu}–${from.maxCu} CU` : "as is"}`;
  next.lastSummary = summary;
  next.lastError = error;
  await store.put(STATE, next);

  const entry: LogEntry = {
    trigger,
    mode: settings.mode,
    from,
    to: differs ? target : null,
    applied,
    reasons: d.reasons,
    ai,
    signals: { cuHourly: signals.cuHourly, rpm: signals.rpm, doRpm: signals.doRpm, projectedUsd: signals.projectedUsd, spentUsd: signals.spentUsd, exams: signals.exams.length, state: compute?.state ?? null, woke },
    error,
    pool: poolChanged && poolTo !== null ? { from: poolRes && "ok" in poolRes ? poolRes.from : null, to: poolTo } : null,
  };
  // Log every change or suggestion, every manual run, errors, and otherwise one entry an hour.
  const hourly = !state.lastRunAt || new Date(state.lastRunAt).getUTCHours() !== new Date(nowIso).getUTCHours();
  if (differs || poolChanged || trigger === "manual" || error || hourly || woke) await store.append(LOG, entry);
  return { ok: !error, summary, entry };
}

/** Suggest mode: the owner accepts the pending size. */
export async function applyPending(): Promise<{ ok: true; size: Size } | { error: string }> {
  const store = opsStore();
  const state = (await store.get<AutopilotState>(STATE)) ?? {};
  if (!state.pending) return { error: "Nothing is waiting." };
  const neon = await neonUsage({ billed: false });
  if (!neon.ok) return { error: neon.error ?? "Neon not connected" };
  const compute = productionCompute(neon.data);
  if (!compute) return { error: "No database compute found." };
  const size = { minCu: state.pending.minCu, maxCu: state.pending.maxCu };
  const res = await resize(compute.id, { minCu: compute.minCu, maxCu: compute.maxCu }, size, compute.suspendSeconds);
  if ("error" in res) return { error: res.error ?? "resize failed" };
  const now = new Date().toISOString();
  const pool = res.pool && "ok" in res.pool ? { pool: poolFor(size.minCu), poolError: null } : res.pool ? { poolError: res.pool.error } : {};
  await store.put(STATE, { ...state, ...pool, pending: null, lastChangeAt: now, lastSummary: `Applied ${size.minCu}–${size.maxCu} CU` });
  await store.append(LOG, {
    trigger: "apply",
    mode: "suggest",
    from: { minCu: compute.minCu, maxCu: compute.maxCu },
    to: size,
    applied: true,
    reasons: [state.pending.reason],
    ai: null,
    signals: { cuHourly: null, rpm: null, doRpm: null, projectedUsd: null, spentUsd: null, exams: 0, state: compute.state },
  } satisfies LogEntry);
  return { ok: true, size };
}
