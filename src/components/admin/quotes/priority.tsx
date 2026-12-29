"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { quotePriorityAction } from "@/app/actions/quotes-admin";
import { AdminWindow } from "@/components/admin/admin-window";
import { btnPrimary, input } from "@/components/admin/ui";
import { toast } from "@/components/community/toast";
import { ArrowDown, ArrowUp, ChartNoAxesColumn } from "@/components/icons";
import { whyMoved } from "@/lib/feed/priority-rules";
import type { QuotePriority } from "@/lib/quotes/admin";
import { cn } from "@/lib/utils";

const PINS = [
  { to: "top", label: "Always first" },
  { to: null, label: "By the rules" },
  { to: "bottom", label: "Always last" },
] as const;

/** A quote's priority on its card: tap to see why it is what it is, and to change it. */
export function PriorityPill({ id, text, p }: { id: string; text: string; p: QuotePriority }) {
  const [open, setOpen] = useState(false);
  // What was just chosen, until the server's list has it.
  const [mine, setMine] = useState<Partial<QuotePriority>>({});
  const now = { ...p, ...mine };
  const [start, setStart] = useState(String(p.start));
  const [busy, go] = useTransition();
  const router = useRouter();
  const step = Math.round(now.score - now.start);

  const save = (c: { start: number } | { pin: "top" | "bottom" | null }) =>
    go(async () => {
      const was = mine;
      setMine((m) => ({ ...m, ...("pin" in c ? c : { start: c.start, score: Math.min(100, Math.max(1, now.score + c.start - now.start)), byStaff: true, reasons: { "Chosen by staff": c.start } }) }));
      const ok = await quotePriorityAction(id, c).catch(() => false);
      if (!ok) setMine(was);
      toast(ok ? "Saved. Lists follow within a few minutes." : "That didn't work. Try again.");
      if (ok) router.refresh();
    });

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} title="Why this place, and change it" className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-semibold transition hover:bg-foreground/10">
        <ChartNoAxesColumn className="size-3" />
        {now.pin ? (now.pin === "top" ? "Always first" : "Always last") : <>Priority {Math.round(now.score)}</>}
        {!now.pin && step !== 0 && (
          <span className={cn("inline-flex items-center", step > 0 ? "text-success" : "text-danger")}>
            {step > 0 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}
            {Math.abs(step)}
          </span>
        )}
      </button>
      <AdminWindow open={open} onClose={() => setOpen(false)} title="Priority">
        <div className="flex flex-col gap-6 text-sm">
          <p className="line-clamp-3 text-base font-medium leading-relaxed">“{text}”</p>
          <div>
            <p className="font-display text-4xl font-bold tabular-nums">{Math.round(now.score)}</p>
            <p className="mt-1 text-muted-foreground">{now.people > 0 ? whyMoved(now) : "Not shown to enough people yet to move from its start."}</p>
          </div>
          <div>
            <h3 className="mb-1 font-semibold">Where it started: {now.start}</h3>
            <dl className="divide-y divide-border">
              {Object.entries(now.reasons).map(([why, n]) => (
                <div key={why} className="flex justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">{why}</dt>
                  <dd className="font-semibold tabular-nums">{n > 0 && Object.keys(now.reasons).length > 1 ? `+${n}` : n}</dd>
                </div>
              ))}
            </dl>
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Math.round(Number(start));
              if (n >= 1 && n <= 100) save({ start: n });
            }}
          >
            <label className="flex-1">
              <span className="mb-1.5 block font-medium">Another start (1–100)</span>
              <input type="number" min={1} max={100} required value={start} onChange={(e) => setStart(e.target.value)} className={input} />
            </label>
            <button type="submit" disabled={busy || Number(start) === now.start} className={btnPrimary}>
              Save
            </button>
          </form>
          <div role="radiogroup" aria-label="Its place in every list" className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1">
            {PINS.map((x) => (
              <button key={x.label} type="button" role="radio" aria-checked={(now.pin ?? null) === x.to} disabled={busy} onClick={() => (now.pin ?? null) !== x.to && save({ pin: x.to })} className={cn("h-10 rounded-full px-2 font-semibold transition", (now.pin ?? null) === x.to ? "bg-card shadow-soft" : "text-muted-foreground hover:text-foreground")}>
                {x.label}
              </button>
            ))}
          </div>
        </div>
      </AdminWindow>
    </>
  );
}
