"use client";

import { Check, Flag, Loader2 } from "@/components/icons";
import { useEffect, useState } from "react";

import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { Overlay } from "@/components/ui/sheet";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

type Labels = Dict["report"];
type Type = keyof Labels["titles"];
type Reason = keyof Labels["reasons"];
type Target = { type: Type; id: string; signedIn?: boolean };

const OPEN_EVENT = "nd:report";

/** Which reasons make sense for each kind of thing. */
const REASONS: Record<Type, Reason[]> = {
  article: ["misinformation", "broken", "copyright", "abuse", "spam", "other"],
  comment: ["spam", "abuse", "misinformation", "personal_info", "other"],
  lesson: ["misinformation", "broken", "copyright", "other"],
  course: ["misinformation", "broken", "copyright", "spam", "other"],
  exam: ["wrong_answer", "misinformation", "broken", "other"],
  question: ["wrong_answer", "misinformation", "broken", "other"],
  document: ["broken", "misinformation", "copyright", "other"],
  user: ["spam", "abuse", "personal_info", "other"],
  thread: ["spam", "abuse", "misinformation", "personal_info", "other"],
  message: ["spam", "abuse", "personal_info", "other"],
  quote: ["wrong_text", "wrong_author", "wrong_source", "copyright", "abuse", "other"],
  code: ["abuse", "personal_info", "spam", "copyright", "other"],
};

/**
 * Open the report popup for anything on the site. Pass `signedIn: false` when the page already knows the
 * reader isn't logged in (the login popup opens instead); otherwise the server decides.
 */
export function openReport(target: Target) {
  if (target.signedIn === false) return openLogin();
  window.dispatchEvent(new CustomEvent<Target>(OPEN_EVENT, { detail: target }));
}

/** The one report popup (mounted in the layout): a reason list, an optional note, then a thank-you. */
export function ReportDialog({ labels: L }: { labels: Labels }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const on = (e: Event) => {
      setTarget((e as CustomEvent<Target>).detail);
      setReason(null);
      setNote("");
      setError(null);
      setDone(false);
    };
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, []);

  const close = () => setTarget(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!target || !reason) return;
    setBusy(true);
    setError(null);
    const path = window.location.pathname.replace(/^\/(bn|en)(?=\/|$)/, "") + window.location.hash;
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: target.type, id: target.id, reason, note, path: path.startsWith("/") && path.length > 1 ? path : undefined }),
    }).catch(() => null);
    setBusy(false);
    if (res?.status === 401) {
      close();
      return openLogin();
    }
    if (res?.ok) {
      setDone(true);
      toast(L.sent);
      return;
    }
    setError(res?.status === 429 ? L.rateLimited : res?.status === 404 ? L.notFound : L.error);
  }

  const reasons = target ? REASONS[target.type] : [];

  return (
    <Overlay open={!!target} onClose={close} side="center" closeLabel={L.close} z={90} className="sm:max-w-[28rem]">
      {target && done ? (
        <div className="flex flex-col items-center px-6 pb-6 pt-8 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-success-soft text-success">
            <Check className="size-7" />
          </span>
          <p className="mt-4 font-semibold">{L.sent}</p>
          <button type="button" onClick={close} className="mt-6 h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground">
            {L.close}
          </button>
        </div>
      ) : (
        target && (
          <form onSubmit={send} className="flex flex-col p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-danger-soft text-danger">
                <Flag className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-bold leading-tight">{L.titles[target.type]}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{L.subtitle}</p>
              </div>
            </div>
            <p className="mb-2 mt-5 text-xs font-semibold text-muted-foreground">{L.why}</p>
            <div role="radiogroup" className="flex flex-col gap-1.5">
              {reasons.map((r) => (
                <label
                  key={r}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-sm transition",
                    reason === r ? "border-foreground bg-muted font-semibold" : "border-border hover:bg-muted/60",
                  )}
                >
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="size-4 accent-[var(--primary)]" />
                  {L.reasons[r]}
                </label>
              ))}
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder={L.note}
              className="mt-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm outline-none transition focus:border-foreground focus:ring-2 focus:ring-foreground/10"
            />
            {error && <p className="mt-3 rounded-xl border border-danger/25 bg-danger-soft px-3 py-2.5 text-sm text-danger">{error}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={close} className="h-11 rounded-full border border-border text-sm font-semibold transition hover:bg-muted">
                {L.cancel}
              </button>
              <button type="submit" disabled={!reason || busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-danger text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
                {busy && <Loader2 className="size-4 animate-spin" />}
                {L.send}
              </button>
            </div>
          </form>
        )
      )}
    </Overlay>
  );
}
