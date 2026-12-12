"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { controlGeneration, queueStarter } from "@/app/actions/qgen";

import { ConfirmButton } from "./confirm-button";
import { btnGhost, btnPrimary } from "./ui";

/** Stop or resume one factory job. */
export function QgenControl({ id, what }: { id: string; what: "stop" | "resume" }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={btnGhost}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await controlGeneration(id, what);
          router.refresh();
        })
      }
    >
      {pending ? "…" : what === "stop" ? "Stop" : "Resume"}
    </button>
  );
}

/** While a job runs, refresh the page every few seconds (only while the tab is visible). */
export function QgenAutoRefresh({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 6000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}

/** Queue the starter bank's next batch, after a confirm (it spends the AI budget). */
export function StarterQueue({ label, disabled }: { label: string; disabled?: string }) {
  const router = useRouter();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  if (disabled) return <p className="text-sm text-muted-foreground">{disabled}</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ConfirmButton
        className={btnPrimary}
        confirmLabel="Yes, queue it"
        onConfirm={async () => {
          const r = await queueStarter();
          setNote(r.ok ? { ok: true, text: `Queued ${r.jobs} jobs (${r.questions} questions).` } : { ok: false, text: r.error });
          router.refresh();
        }}
      >
        {label}
      </ConfirmButton>
      {note && <p className={note.ok ? "text-sm text-muted-foreground" : "text-sm text-danger"}>{note.text}</p>}
    </div>
  );
}
