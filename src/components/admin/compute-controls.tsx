"use client";

import { Gauge, Loader2, RefreshCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { refreshPublicPages, setDatabaseCompute } from "@/app/actions/usage";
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

/** Owner controls for the database computes, so sizes change here instead of in Neon's console. */
export function ComputeControls({ computes, cuHourPrice }: { computes: Compute[]; cuHourPrice: number }) {
  return (
    <div className="flex flex-col gap-3">
      {computes.map((c) => (
        <ComputeForm key={c.id} c={c} cuHourPrice={cuHourPrice} />
      ))}
    </div>
  );
}

function ComputeForm({ c, cuHourPrice }: { c: Compute; cuHourPrice: number }) {
  const router = useRouter();
  const [min, setMin] = useState(c.minCu);
  const [max, setMax] = useState(c.maxCu);
  const [sleep, setSleep] = useState(SLEEP.some((s) => s.v === c.suspendSeconds) ? c.suspendSeconds : 0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const changed = min !== c.minCu || max !== c.maxCu || sleep !== c.suspendSeconds;
  const invalid = min > max;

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
          <select value={sleep} onChange={(e) => setSleep(Number(e.target.value))} className={cn(input, "h-10")}>
            {SLEEP.map((s) => (
              <option key={s.v} value={s.v}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className={cn("mt-2 text-xs", invalid ? "text-danger" : "text-muted-foreground")}>
        {invalid
          ? "The minimum can't be above the maximum."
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
