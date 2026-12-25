"use client";

import { Check, ThumbsDown, ThumbsUp } from "@/components/icons";
import { useEffect, useState } from "react";

import type { Dict } from "@/lib/i18n/dict";

type L = Pick<Dict["help"], "helpful" | "yes" | "no" | "thanks" | "whatMissing" | "send" | "skip" | "fbWhy">;
const KEY = "nd.helpfb";

function answered(id: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).includes(id);
  } catch {
    return false;
  }
}

/** "Was this helpful?" — yes, or no with an optional one-line note. Once per article per browser. */
export function HelpFeedback({ id, labels: L }: { id: string; labels: L }) {
  const [step, setStep] = useState<"ask" | "note" | "done">("ask");
  // Already answered in this browser: show the thanks (after hydration, so the HTML matches).
  useEffect(() => {
    if (answered(id)) queueMicrotask(() => setStep("done"));
  }, [id]);
  const [note, setNote] = useState("");

  const send = async (helpful: boolean, text?: string) => {
    setStep("done");
    try {
      const seen = JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
      localStorage.setItem(KEY, JSON.stringify([...seen.slice(-200), id]));
    } catch {
      /* storage blocked */
    }
    await fetch("/api/help/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, helpful, note: text || undefined }) }).catch(() => {});
  };

  if (step === "done")
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-success/10 px-4 py-3 text-sm font-medium text-success">
        <Check className="size-4" /> {L.thanks}
      </p>
    );
  if (step === "note")
    return (
      <form
        className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void send(false, note.trim());
        }}
      >
        <label htmlFor="help-note" className="text-sm font-semibold">
          {L.whatMissing}
        </label>
        <input id="help-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="h-10 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
        <p className="text-xs text-muted-foreground">{L.fbWhy}</p>
        <div className="flex gap-2">
          <button type="submit" className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground">
            {L.send}
          </button>
          <button type="button" onClick={() => void send(false)} className="rounded-full px-4 py-1.5 text-sm font-semibold hover:bg-muted">
            {L.skip}
          </button>
        </div>
      </form>
    );
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-muted/60 px-4 py-3">
      <span className="text-sm font-semibold">{L.helpful}</span>
      <span className="flex gap-2">
        <button type="button" onClick={() => void send(true)} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold transition hover:bg-muted">
          <ThumbsUp className="size-4" /> {L.yes}
        </button>
        <button type="button" onClick={() => setStep("note")} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-semibold transition hover:bg-muted">
          <ThumbsDown className="size-4" /> {L.no}
        </button>
      </span>
    </div>
  );
}
