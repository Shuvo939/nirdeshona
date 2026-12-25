"use client";

import { Archive, Loader2, Play, RotateCcw } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { restoreArchivedAttempt, runAttemptArchiveNow, setAttemptArchive, setAttemptRetention } from "@/app/actions/usage";
import { describeDays, RETENTION_MAX_DAYS, RETENTION_MIN_DAYS } from "@/lib/exam/archive-core";

import { ConfirmButton } from "./confirm-button";
import { btnGhost, btnPrimary, input } from "./ui";

type Msg = { ok: boolean; text: string } | null;

/** Days in common periods, for the quick picks beside each field. */
const PRESETS = [
  { label: "3 months", days: 90 },
  { label: "6 months", days: 180 },
  { label: "1 year", days: 365 },
  { label: "2 years", days: 730 },
];

/** Retention, on/off, "run now" and restore-by-id for the attempt archive (Usage → Database). */
export function ArchiveControls({ enabled, practiceDays, liveDays }: { enabled: boolean; practiceDays: number; liveDays: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [id, setId] = useState("");
  const [practice, setPractice] = useState(String(practiceDays));
  const [live, setLive] = useState(String(liveDays));
  const p = Number(practice);
  const l = Number(live);
  const valid = (n: number) => Number.isInteger(n) && n >= RETENTION_MIN_DAYS && n <= RETENTION_MAX_DAYS;
  const changed = p !== practiceDays || l !== liveDays;

  const done = (r: { ok?: boolean; error?: string } | null, okText: string) => {
    setMsg(r?.ok ? { ok: true, text: okText } : { ok: false, text: r?.error ?? "Failed." });
    router.refresh();
  };

  const field = (key: string, label: string, help: string, value: string, set: (v: string) => void) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={key} className="text-sm font-medium">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={key}
          type="number"
          inputMode="numeric"
          min={RETENTION_MIN_DAYS}
          max={RETENTION_MAX_DAYS}
          className={`${input} max-w-28`}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
        <span className="text-xs text-muted-foreground">days{valid(Number(value)) ? ` (${describeDays(Number(value))})` : ""}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((pr) => (
          <button
            key={pr.days}
            type="button"
            className={`rounded-full border px-2.5 py-0.5 text-xs ${Number(value) === pr.days ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground"}`}
            onClick={() => set(String(pr.days))}
          >
            {pr.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{help}</p>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <form
        className="grid gap-4 rounded-2xl border border-border p-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => done(await setAttemptRetention({ practiceDays: p, liveDays: l }), "Saved. The next archive pass uses the new periods."));
        }}
      >
        {field("retention-practice", "Practice attempts stay in the database for", "After this, answer details move to R2. Results still open as before.", practice, setPractice)}
        {field("retention-live", "Live exam attempts stay in the database for", "Merit lists and scores always stay in the database.", live, setLive)}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="submit" className={btnPrimary} disabled={pending || !changed || !valid(p) || !valid(l)}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} Save periods
          </button>
          <span className="text-xs text-muted-foreground">
            From {RETENTION_MIN_DAYS} days to {describeDays(RETENTION_MAX_DAYS)}. A shorter period moves more attempts at the next pass; a longer one only stops new moves (archived attempts stay in R2 until restored).
          </span>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {enabled ? (
          <ConfirmButton className={btnGhost} confirmLabel="Turn off" onConfirm={async () => done(await setAttemptArchive(false), "Archive turned off.")}>
            <Archive className="size-4" /> Turn archive off
          </ConfirmButton>
        ) : (
          <ConfirmButton className={btnPrimary} confirmLabel="Yes, turn on" onConfirm={async () => done(await setAttemptArchive(true), "Archive on: the 3-hourly maintenance run moves old attempts.")}>
            <Archive className="size-4" /> Turn archive on
          </ConfirmButton>
        )}
        <button
          type="button"
          className={btnGhost}
          disabled={pending}
          onClick={() => start(async () => done(await runAttemptArchiveNow(), "Archive pass finished."))}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Run once now
        </button>
      </div>

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => done(await restoreArchivedAttempt(id.trim()), "Restored: the answers are back in the database."));
        }}
      >
        <label className="sr-only" htmlFor="restore-attempt">
          Attempt id to restore
        </label>
        <input id="restore-attempt" className={`${input} max-w-xs font-mono text-xs`} placeholder="Attempt id to restore" value={id} onChange={(e) => setId(e.target.value)} />
        <button type="submit" className={btnGhost} disabled={pending || id.trim().length < 36}>
          <RotateCcw className="size-4" /> Restore
        </button>
      </form>

      {msg && <p className={msg.ok ? "text-xs text-success" : "text-xs text-danger"}>{msg.text}</p>}
    </div>
  );
}
