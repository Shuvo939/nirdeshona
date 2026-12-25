"use client";

import { Loader2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { applyToTuition, changeTuition, decideTuitionApplication, withdrawFromTuition } from "@/app/actions/tuition";
import { fieldClass } from "@/components/auth/auth-form";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";
import { TextHint } from "@/components/moderation/text-hint";

type L = Dict["tuition"];

function useAct() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<{ ok?: boolean; error?: string } | { ok: true }>) => {
    setBusy(key);
    setError(null);
    const r = await fn().catch(() => ({ error: "error" }) as { error: string });
    setBusy(null);
    if ("ok" in r && r.ok) router.refresh();
    else setError((r as { error?: string }).error ?? "error");
    return "ok" in r && !!r.ok;
  };
  return { busy, error, run };
}

/** A verified tutor applies with a short note and their own mobile number. */
export function ApplyBox({ postId, locale, L, defaultPhone }: { postId: string; locale: Locale; L: L; defaultPhone: string }) {
  const { busy, error, run } = useAct();
  const [message, setMessage] = useState("");
  const [phone, setPhone] = useState(defaultPhone);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run("apply", () => applyToTuition(postId, { message, phone }, locale));
      }}
      className="flex flex-col gap-3"
    >
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {L.applyMsg}
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={600} rows={3} placeholder={L.applyMsgPh} className={cn(fieldClass, "h-auto py-3 font-normal leading-relaxed")} />
        <TextHint text={message} surface="message" className="mt-2" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {L.applyPhone}
        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" className={cn(fieldClass, "font-normal")} />
        <span className="text-xs font-normal text-muted-foreground">{L.applyPhoneHint}</span>
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={!!busy || !phone.trim()} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50">
        {busy && <Loader2 className="size-4 animate-spin" />}
        {L.send}
      </button>
    </form>
  );
}

export function WithdrawButton({ postId, locale, label }: { postId: string; locale: Locale; label: string }) {
  const { busy, run } = useAct();
  return (
    <button type="button" disabled={!!busy} onClick={() => run("w", () => withdrawFromTuition(postId, locale))} className="text-sm font-semibold text-muted-foreground hover:text-danger">
      {label}
    </button>
  );
}

/** The poster's buttons on one applicant. */
export function ApplicantActions({ appId, status, locale, L }: { appId: string; status: string; locale: Locale; L: L }) {
  const { busy, error, run } = useAct();
  const btn = "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition disabled:opacity-50";
  const act = (to: string) => run(to, () => decideTuitionApplication(appId, to, locale));
  if (status === "hired") return null;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        {(status === "sent" || status === "declined") && (
          <button type="button" disabled={!!busy} onClick={() => act("shortlisted")} className={cn(btn, "bg-primary text-primary-foreground")}>
            {busy === "shortlisted" && <Loader2 className="size-3.5 animate-spin" />}
            {L.shortlist}
          </button>
        )}
        {(status === "sent" || status === "shortlisted") && (
          <button type="button" disabled={!!busy} onClick={() => act("hired")} className={cn(btn, status === "shortlisted" ? "bg-success text-white" : "border border-border")}>
            {busy === "hired" && <Loader2 className="size-3.5 animate-spin" />}
            {L.hire}
          </button>
        )}
        {(status === "sent" || status === "shortlisted") && (
          <button type="button" disabled={!!busy} onClick={() => act("declined")} className={cn(btn, "text-muted-foreground hover:text-danger")}>
            {L.decline}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

/** Close, mark filled, re-open or renew the poster's own post. */
export function OwnerControls({ postId, status, expired, locale, L, editHref }: { postId: string; status: string; expired: boolean; locale: Locale; L: L; editHref: string }) {
  const { busy, error, run } = useAct();
  const btn = "inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-muted disabled:opacity-50";
  const act = (a: "close" | "filled" | "reopen" | "renew") => run(a, () => changeTuition(postId, a, locale));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <a href={editHref} className={btn}>
          {L.edit}
        </a>
        {status === "open" && !expired && (
          <>
            <button type="button" disabled={!!busy} onClick={() => act("filled")} className={btn}>
              {L.markFilled}
            </button>
            <button type="button" disabled={!!busy} onClick={() => act("close")} className={btn}>
              {L.close}
            </button>
          </>
        )}
        {(status !== "open" || expired) && (
          <button type="button" disabled={!!busy} onClick={() => act("reopen")} className={cn(btn, "border-primary bg-primary text-primary-foreground")}>
            {L.reopen}
          </button>
        )}
        {status === "open" && !expired && (
          <button type="button" disabled={!!busy} onClick={() => act("renew")} className={btn}>
            {L.renew}
          </button>
        )}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
