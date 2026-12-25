"use client";

import { AlarmClock, Gauge, Loader2, RefreshCcw } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { keepDatabaseAwake, refreshPublicPages, setDatabaseCompute, stopKeepAwake } from "@/app/actions/usage";
import { cn } from "@/lib/utils";

import { input } from "./ui";

const CU = [0.25, 0.5, 1, 2, 3, 4, 6, 8, 10, 12, 16];
const SLEEP = [
  { v: 0, label: "5 min" },
  { v: 900, label: "15 min" },
  { v: 3600, label: "1 hour" },
];
const PRESETS = [
  { name: "Normal", min: 0.25, max: 1, note: "Everyday traffic" },
  { name: "Busy", min: 0.25, max: 2, note: "A busy day" },
  { name: "Live exam", min: 0.5, max: 4, note: "Big exam today" },
  { name: "Very big exam", min: 8, max: 16, note: "20,000+ students at once (Neon allows a range of 8 CU, so the minimum rises too)" },
];

type Compute = { id: string; branch: string; minCu: number; maxCu: number; suspendSeconds: number };
export type KeepAwakeState = { endpointId: string; until: string } | null;

/** "1 h 30 min" / "2 days" from minutes. */
function span(min: number): string {
  if (min >= 1440 && min % 1440 === 0) return `${min / 1440} day${min === 1440 ? "" : "s"}`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ") || "0 min";
}

/** Owner controls for the database computes, so sizes change here instead of in Neon's console. */
export function ComputeControls({ computes, cuHourPrice, keepAwake = null }: { computes: Compute[]; cuHourPrice: number; keepAwake?: KeepAwakeState }) {
  return (
    <div className="flex flex-col gap-3">
      {computes.map((c) => (
        <div key={c.id} className="flex flex-col gap-3">
          <ComputeForm c={c} cuHourPrice={cuHourPrice} />
          <KeepAwakeForm c={c} cuHourPrice={cuHourPrice} active={keepAwake?.endpointId === c.id ? keepAwake : null} />
        </div>
      ))}
    </div>
  );
}

const AWAKE = [30, 60, 180, 360, 720, 1440];

/** Keep this compute awake for a set time (it won't sleep between requests); the old sleep delay comes back after. */
function KeepAwakeForm({ c, cuHourPrice, active }: { c: Compute; cuHourPrice: number; active: { until: string } | null }) {
  const router = useRouter();
  const [hours, setHours] = useState("1");
  const [mins, setMins] = useState("0");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const total = (Number(hours) || 0) * 60 + (Number(mins) || 0);
  const valid = Number.isFinite(total) && total >= 5 && total <= 7 * 1440;
  const pick = (m: number) => {
    setHours(String(Math.floor(m / 60)));
    setMins(String(m % 60));
  };
  const run = (fn: () => Promise<{ ok?: boolean; error?: string } | null | undefined>, ok: string) =>
    start(async () => {
      setMsg(null);
      const r = await fn();
      setMsg(r?.ok ? { ok: true, text: ok } : { ok: false, text: r?.error ?? "Couldn't save." });
      router.refresh();
    });

  return (
    <div className="rounded-2xl border border-border p-3">
      <p className="mb-1 flex items-center gap-2 text-sm font-semibold">
        <AlarmClock className="size-4" /> Keep awake for a set time
      </p>
      <p className="mb-3 text-xs text-muted-foreground">
        For a planned event: the database won&apos;t sleep until the time is up, so nobody waits for a cold start. Scheduled live exams are woken
        automatically.
      </p>
      {active && (
        <p className="mb-3 rounded-xl bg-success-soft px-3 py-2 text-xs text-success">
          Awake until {new Date(active.until).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}.
        </p>
      )}
      <div className="mb-2 flex flex-wrap gap-1.5">
        {AWAKE.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => pick(m)}
            className={cn("rounded-full border px-2.5 py-1 text-xs", total === m ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}
          >
            {span(m)}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-2 text-xs">
        <label className="flex flex-col gap-1 font-medium">
          Hours
          <input type="number" min={0} max={168} inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value)} className={cn(input, "h-10 w-20")} />
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Minutes
          <input type="number" min={0} max={59} inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value)} className={cn(input, "h-10 w-20")} />
        </label>
        <button
          type="button"
          disabled={!valid || pending}
          onClick={() =>
            run(
              () => keepDatabaseAwake({ endpointId: c.id, minCu: c.minCu, maxCu: c.maxCu, suspendSeconds: c.suspendSeconds, minutes: total }),
              `Awake for ${span(total)}.`,
            )
          }
          className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          {pending && <Loader2 className="size-4 animate-spin" />} {active ? "Change" : "Keep awake"}
        </button>
        {active && (
          <button type="button" disabled={pending} onClick={() => run(() => stopKeepAwake(), "Back to the normal sleep delay.")} className="inline-flex h-10 items-center rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted">
            End now
          </button>
        )}
      </div>
      <p className={cn("mt-2 text-xs", valid ? "text-muted-foreground" : "text-danger")}>
        {valid ? `At least ${fmt(c.minCu * cuHourPrice * (total / 60))} for ${span(total)} at the ${c.minCu} CU minimum.` : "Pick 5 minutes to 7 days."}
      </p>
      {msg && <p className={cn("mt-2 rounded-xl px-3 py-2 text-xs", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}
    </div>
  );
}

function ComputeForm({ c, cuHourPrice }: { c: Compute; cuHourPrice: number }) {
  const router = useRouter();
  const [min, setMin] = useState(c.minCu);
  const [max, setMax] = useState(c.maxCu);
  const [sleep, setSleep] = useState(c.suspendSeconds);
  const custom = !SLEEP.some((s) => s.v === sleep);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const changed = min !== c.minCu || max !== c.maxCu || sleep !== c.suspendSeconds;
  const sleepOk = sleep === 0 || (Number.isInteger(sleep) && sleep >= 60 && sleep <= 604_800);
  const invalid = min > max || max - min > 8 || !sleepOk;

  const save = () =>
    start(async () => {
      setMsg(null);
      const res = await setDatabaseCompute({ endpointId: c.id, minCu: min, maxCu: max, suspendSeconds: sleep });
      if (res?.ok) {
        setMsg({ ok: true, text: `Saved: ${min}–${max} CU. Takes effect within a minute.` });
        router.refresh();
      } else setMsg({ ok: false, text: res?.error ?? "Couldn't save." });
    });

  return (
    <div className="rounded-2xl border border-border p-3">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Gauge className="size-4" /> {c.branch} compute
      </p>
      <div className="mb-3 grid grid-cols-3 gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => {
              setMin(p.min);
              setMax(p.max);
            }}
            className={cn(
              "rounded-xl border px-2 py-2 text-left text-xs transition",
              min === p.min && max === p.max ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted",
            )}
          >
            <span className="block font-semibold">{p.name}</span>
            <span className="opacity-75">
              {p.min}–{p.max} CU
            </span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <label className="flex flex-col gap-1 font-medium">
          Min CU
          <select value={min} onChange={(e) => setMin(Number(e.target.value))} className={cn(input, "h-10")}>
            {CU.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Max CU
          <select value={max} onChange={(e) => setMax(Number(e.target.value))} className={cn(input, "h-10")}>
            {CU.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-medium">
          Sleep after
          <select
            value={custom ? "custom" : sleep}
            onChange={(e) => setSleep(e.target.value === "custom" ? (custom ? sleep : 1800) : Number(e.target.value))}
            className={cn(input, "h-10")}
          >
            {SLEEP.map((s) => (
              <option key={s.v} value={s.v}>
                {s.label}
              </option>
            ))}
            <option value="custom">Custom…</option>
          </select>
        </label>
        {custom && (
          <label className="col-span-3 flex flex-wrap items-center gap-2 font-medium">
            Sleep after
            <input
              type="number"
              min={1}
              max={10080}
              inputMode="numeric"
              value={Math.round(sleep / 60)}
              onChange={(e) => setSleep(Math.round(Number(e.target.value) || 0) * 60)}
              className={cn(input, "h-10 w-24")}
            />
            minutes idle <span className="font-normal text-muted-foreground">(1 minute to 7 days)</span>
          </label>
        )}
      </div>
      <p className={cn("mt-2 text-xs", invalid ? "text-danger" : "text-muted-foreground")}>
        {invalid
          ? min > max
            ? "The minimum can't be above the maximum."
            : max - min > 8
              ? "Neon allows a range of at most 8 CU: raise the minimum."
              : "Sleep after: 1 minute to 7 days."
          : `Costs ${fmt(min * cuHourPrice)}–${fmt(max * cuHourPrice)} an hour while awake; nothing while asleep. Each CU ≈ 4 GB RAM.`}
      </p>
      {msg && <p className={cn("mt-2 rounded-xl px-3 py-2 text-xs", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}
      <button
        type="button"
        disabled={!changed || invalid || pending}
        onClick={save}
        className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
      >
        {pending && <Loader2 className="size-4 animate-spin" />} Save
      </button>
    </div>
  );
}

const fmt = (n: number) => `$${n.toFixed(n < 0.1 ? 3 : 2)}`;

/** Re-render all public pages on their next visit. */
export function RefreshPagesButton() {
  const [state, setState] = useState<"idle" | "done" | "error">("idle");
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await refreshPublicPages().catch(() => null);
          setState(r?.ok ? "done" : "error");
        })
      }
      className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCcw className="size-4" />}
      {state === "done" ? "Public pages refresh within 3 minutes" : state === "error" ? "Couldn't refresh — try again" : "Refresh public pages"}
    </button>
  );
}
