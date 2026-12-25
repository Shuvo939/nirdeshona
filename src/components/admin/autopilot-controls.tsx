"use client";

import { Check, Loader2, Play } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { acceptAutopilot, runAutopilotNow, saveAutopilot } from "@/app/actions/usage";
import type { AutopilotSettings } from "@/lib/autopilot/decide";
import { cn } from "@/lib/utils";

import { input } from "./ui";

const CU = [0.25, 0.5, 1, 2, 3, 4, 6, 8, 10, 12, 16];
const MODES: { v: AutopilotSettings["mode"]; title: string; text: string }[] = [
  { v: "off", title: "Off", text: "You size the database by hand." },
  { v: "suggest", title: "Suggest", text: "It proposes; you press Accept." },
  { v: "auto", title: "Automatic", text: "It changes the size itself." },
];

/** Owner settings for the database autopilot. */
export function AutopilotSettingsForm({ initial, cuHourPrice }: { initial: AutopilotSettings; cuHourPrice: number }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof AutopilotSettings>(k: K, v: AutopilotSettings[K]) => setS((p) => ({ ...p, [k]: v }));
  const changed = JSON.stringify(s) !== JSON.stringify(initial);
  const invalid = !(s.floorCu <= s.baseMaxCu && s.baseMaxCu <= s.ceilingCu) || s.examMinCu > s.ceilingCu;

  const save = () =>
    start(async () => {
      setMsg(null);
      const r = await saveAutopilot(s);
      if (r?.ok) {
        setMsg({ ok: true, text: "Saved. The next run (within 10 minutes) uses these settings." });
        router.refresh();
      } else setMsg({ ok: false, text: r?.error ?? "Couldn't save." });
    });

  const cu = (k: "floorCu" | "baseMaxCu" | "ceilingCu" | "examMinCu", label: string, hint: string) => (
    <label className="flex flex-col gap-1 text-xs font-medium">
      {label}
      <select value={s[k]} onChange={(e) => set(k, Number(e.target.value))} className={cn(input, "h-10")}>
        {CU.map((v) => (
          <option key={v} value={v}>
            {v} CU
          </option>
        ))}
      </select>
      <span className="font-normal text-muted-foreground">{hint}</span>
    </label>
  );
  const toggle = (k: "examProtection" | "useAi" | "quietHours", label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-3">
      <input type="checkbox" checked={s[k]} onChange={(e) => set(k, e.target.checked)} className="mt-0.5 size-4 accent-[var(--foreground)]" />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Mode" className="grid grid-cols-3 gap-1.5 rounded-2xl bg-muted p-1">
        {MODES.map((m) => (
          <button
            key={m.v}
            type="button"
            role="radio"
            aria-checked={s.mode === m.v}
            onClick={() => set("mode", m.v)}
            className={cn("rounded-xl px-2 py-2 text-left transition", s.mode === m.v ? "bg-card shadow-soft" : "opacity-70 hover:opacity-100")}
          >
            <span className="block text-sm font-semibold">{m.title}</span>
            <span className="block text-[11px] leading-snug text-muted-foreground">{m.text}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cu("floorCu", "Smallest size", "At any time")}
        {cu("baseMaxCu", "Everyday maximum", "Ordinary days")}
        {cu("ceilingCu", "Ceiling", "Never above this")}
        {cu("examMinCu", "Live-exam minimum", "While an exam runs")}
      </div>
      <label className="flex flex-col gap-1 text-xs font-medium sm:max-w-xs">
        Monthly database budget (USD)
        <input
          type="number"
          inputMode="numeric"
          min={1}
          placeholder="No budget"
          value={s.budgetUsd ?? ""}
          onChange={(e) => set("budgetUsd", e.target.value === "" ? null : Math.max(1, Math.round(Number(e.target.value))))}
          className={cn(input, "h-10")}
        />
        <span className="font-normal text-muted-foreground">Above the budget it stays at the everyday maximum.</span>
      </label>
      <div className="grid gap-2 md:grid-cols-3">
        {toggle("examProtection", "Exams before budget", "A live exam may go over the budget.")}
        {toggle("useAi", "AI review", "A model checks each change and explains it. Rules decide if it can't.")}
        {toggle("quietHours", "Quiet hours", "01:00–07:00 Dhaka: back to the everyday size.")}
      </div>
      <p className={cn("text-xs", invalid ? "text-danger" : "text-muted-foreground")}>
        {invalid
          ? "Keep smallest ≤ everyday maximum ≤ ceiling, and the live-exam minimum at or below the ceiling."
          : `Worst case at the ceiling: about $${(s.ceilingCu * cuHourPrice).toFixed(2)} an hour while awake. Asleep costs nothing.`}
      </p>
      {msg && <p className={cn("rounded-xl px-3 py-2 text-xs", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}
      <div>
        <button
          type="button"
          disabled={!changed || invalid || pending}
          onClick={save}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          {pending && <Loader2 className="size-4 animate-spin" />} Save settings
        </button>
      </div>
    </div>
  );
}

/** "Run now" and, in suggest mode, "Accept". */
export function AutopilotButtons({ canAccept }: { canAccept: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [which, setWhich] = useState<"run" | "accept" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const go = (kind: "run" | "accept") =>
    start(async () => {
      setWhich(kind);
      setMsg(null);
      const r = kind === "run" ? await runAutopilotNow() : await acceptAutopilot();
      setMsg(r?.ok ? { ok: true, text: kind === "run" ? "Checked just now." : "Applied. Neon takes about a minute." } : { ok: false, text: r?.error ?? "Failed." });
      router.refresh();
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canAccept && (
        <button type="button" disabled={pending} onClick={() => go("accept")} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-background px-4 text-sm font-semibold text-foreground disabled:opacity-50">
          {pending && which === "accept" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Accept
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => go("run")}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-background/30 px-4 text-sm font-semibold disabled:opacity-50"
      >
        {pending && which === "run" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Check now
      </button>
      {msg && <span className={cn("text-xs", msg.ok ? "opacity-80" : "text-danger")}>{msg.text}</span>}
    </div>
  );
}
