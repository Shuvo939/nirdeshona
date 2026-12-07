"use client";

import { Archive, Loader2, Play, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { restoreArchivedAttempt, runAttemptArchiveNow, setAttemptArchive } from "@/app/actions/usage";

import { ConfirmButton } from "./confirm-button";
import { btnGhost, btnPrimary, input } from "./ui";

type Msg = { ok: boolean; text: string } | null;

/** On/off, "run now" and restore-by-id for the attempt archive (Usage → Database). */
export function ArchiveControls({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [id, setId] = useState("");

  const done = (r: { ok?: boolean; error?: string } | null, okText: string) => {
    setMsg(r?.ok ? { ok: true, text: okText } : { ok: false, text: r?.error ?? "Failed." });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-3">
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
