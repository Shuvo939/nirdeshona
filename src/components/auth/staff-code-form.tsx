"use client";

import { ShieldCheck } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState } from "react";

import { sendStaffCodeAction, verifyStaffCodeAction } from "@/app/actions/auth";
import type { Dict } from "@/lib/i18n/dict";

import { CodeInput } from "./auth-form";

export function StaffCodeForm({ locale, email, next, t }: { locale: string; email: string; next: string; t: Dict["auth"] }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(0);
  const sentOnce = useRef(false);

  async function send() {
    setError(null);
    const res = await sendStaffCodeAction(locale).catch(() => ({ error: "x" as const }));
    if (res.error === "not_needed") return window.location.replace(next);
    setLeft(60);
    if (res.error && res.error !== "wait") setError(t.error);
  }

  // Send the first code when the page opens (not on the server: prefetches must not send mail).
  useEffect(() => {
    if (sentOnce.current) return;
    sentOnce.current = true;
    void send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (left <= 0) return;
    const id = window.setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left]);

  return (
    <form
      method="post"
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const res: { ok?: boolean; error?: string } = await verifyStaffCodeAction(code).catch(() => ({ error: "wrong" }));
        if (res.ok) return window.location.replace(next);
        setBusy(false);
        setError(res.error === "expired" ? t.codeExpired : res.error === "locked" ? t.codeLocked : t.codeWrong);
      }}
    >
      <div className="flex items-start gap-3 rounded-xl border border-border bg-muted p-4 text-sm">
        <ShieldCheck className="mt-0.5 size-5 shrink-0" />
        <p>
          {t.staffText} {t.codeSent.replace("{email}", email)}
        </p>
      </div>
      <CodeInput label={t.codeLabel} value={code} onChange={setCode} />
      {error && <p className="rounded-xl border border-danger/25 bg-danger-soft px-3 py-2.5 text-sm text-danger">{error}</p>}
      <button type="submit" disabled={busy || code.length !== 6} className="flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60">
        {busy ? "…" : t.verifyCode}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link href={`/${locale}/dashboard`} className="font-medium text-muted-foreground hover:text-foreground">
          {t.staffSkip}
        </Link>
        {left > 0 ? (
          <span className="text-muted-foreground">{t.resendIn.replace("{s}", left.toLocaleString(locale === "bn" ? "bn-BD" : "en-US"))}</span>
        ) : (
          <button type="button" onClick={send} className="font-semibold hover:underline">
            {t.resendCode}
          </button>
        )}
      </div>
    </form>
  );
}
