"use client";

import { Check, Copy, Flag } from "@/components/icons";
import { useState } from "react";

import { openReport } from "@/components/report/report-dialog";

/** The tutor code with a copy button, and a quiet "report" link for others. */
export function TutorCode({ code, labels }: { code: string; labels: { copy: string; copied: string } }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(code).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1800);
        });
      }}
      className="inline-flex items-center gap-2 rounded-full bg-muted px-4 py-2 font-mono text-base font-bold tracking-wider transition hover:bg-foreground/10"
      aria-label={`${labels.copy}: ${code}`}
    >
      {code}
      <span className="flex items-center gap-1 font-sans text-xs font-semibold tracking-normal text-muted-foreground">
        {done ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
        {done ? labels.copied : labels.copy}
      </span>
    </button>
  );
}

export function ReportTutor({ userId, signedIn, label }: { userId: string; signedIn: boolean; label: string }) {
  return (
    <button type="button" onClick={() => openReport({ type: "user", id: userId, signedIn })} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-danger">
      <Flag className="size-4" />
      {label}
    </button>
  );
}

/** Report any reportable thing (a quiet link with a flag). */
export function ReportLink({ type, id, signedIn, label }: { type: "user" | "tuition"; id: string; signedIn: boolean; label: string }) {
  return (
    <button type="button" onClick={() => openReport({ type, id, signedIn })} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-danger">
      <Flag className="size-4" />
      {label}
    </button>
  );
}
