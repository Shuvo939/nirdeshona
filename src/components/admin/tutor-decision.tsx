"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { moderateTuition } from "@/app/actions/tuition";
import { decideTutor, moderateTutorReview } from "@/app/actions/tutors";
import { canMove, needsReason, type TutorStatus } from "@/lib/tutors/rules";

import { btnDanger, btnGhost, btnPrimary, input } from "./ui";

const LABEL: Record<TutorStatus, string> = { verified: "Verify", rejected: "Reject", suspended: "Suspend", pending: "Back to review" };

/** Verify / reject / suspend a tutor. Rejecting and suspending need a reason the tutor will read. */
export function TutorDecision({ userId, status }: { userId: string; status: TutorStatus }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<TutorStatus | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const moves = (["verified", "rejected", "suspended", "pending"] as const).filter((to) => canMove(status, to));

  async function go(to: TutorStatus) {
    setBusy(to);
    setMsg(null);
    const r = await decideTutor({ userId, from: status, to, reason }).catch(() => ({ error: "failed" }));
    setBusy(null);
    if ("ok" in r && r.ok) {
      setReason("");
      router.refresh();
    } else setMsg((r as { error: string }).error);
  }

  return (
    <div className="flex flex-col gap-3">
      {moves.some(needsReason) && (
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} placeholder="Reason (shown to the tutor when rejecting or suspending)" className={input} />
      )}
      <div className="flex flex-wrap gap-2">
        {moves.map((to) => (
          <button
            key={to}
            type="button"
            disabled={!!busy || (needsReason(to) && !reason.trim())}
            onClick={() => go(to)}
            className={to === "verified" ? btnPrimary : to === "pending" ? btnGhost : btnDanger}
          >
            {busy === to ? "…" : LABEL[to]}
          </button>
        ))}
      </div>
      {msg && <p className="text-sm text-danger">{msg}</p>}
    </div>
  );
}

export function ReviewToggle({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await moderateTutorReview(id, status === "hidden" ? "visible" : "hidden").catch(() => null);
        setBusy(false);
        router.refresh();
      }}
      className={btnGhost}
    >
      {status === "hidden" ? "Show" : "Hide"}
    </button>
  );
}

/** Hide a tuition post (with a reason the poster reads) or bring it back as closed. */
export function TuitionHide({ id, hidden }: { id: string; hidden: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const go = async (hide: boolean) => {
    setBusy(true);
    await moderateTuition(id, hide, reason).catch(() => null);
    setBusy(false);
    setAsking(false);
    router.refresh();
  };
  if (hidden)
    return (
      <button type="button" disabled={busy} onClick={() => go(false)} className={btnGhost}>
        Unhide
      </button>
    );
  return asking ? (
    <div className="flex w-56 flex-col gap-2">
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for the poster" className={input} />
      <div className="flex gap-2">
        <button type="button" disabled={busy || !reason.trim()} onClick={() => go(true)} className={btnDanger}>
          Hide
        </button>
        <button type="button" onClick={() => setAsking(false)} className={btnGhost}>
          Cancel
        </button>
      </div>
    </div>
  ) : (
    <button type="button" onClick={() => setAsking(true)} className={btnGhost}>
      Hide…
    </button>
  );
}
