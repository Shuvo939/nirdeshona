"use client";

import { ArrowLeft } from "lucide-react";
import Link from "@/components/ui/link";
import { useRef, useState } from "react";

import { authClient } from "@/lib/auth/client";
import type { Dict } from "@/lib/i18n/dict";

import { fieldClass, PasswordInput } from "./auth-form";
import { Captcha, type CaptchaHandle } from "./captcha";

export function ForgotPasswordForm({ locale, t }: { locale: string; t: Dict["auth"] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const captcha = useRef<CaptchaHandle>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: `/${locale}/reset-password` }, { headers: captcha.current?.headers() });
    setBusy(false);
    if (error) {
      captcha.current?.reset();
      setError(error.message === "CAPTCHA_FAILED" || error.code === "CAPTCHA_FAILED" ? t.captchaWrong : t.error);
    } else setSent(true); // same message whether or not the account exists
  }

  if (sent) return <p className="rounded-2xl border border-border bg-muted p-5 leading-relaxed">{t.linkSent}</p>;
  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t.email}
        <input name="email" type="email" required autoComplete="email" className={fieldClass} />
      </label>
      <Captcha ref={captcha} label={t.captcha} title={t.securityCheck} reloadLabel={t.reload} retryLabel={t.captchaRetry} />
      {error && <p className="rounded-xl border border-danger/25 bg-danger-soft px-3 py-2.5 text-sm text-danger">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="flex h-11 w-full items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
      >
        {busy ? "…" : t.sendLink}
      </button>
      <Link href={`/${locale}/login`} className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t.backToLogin}
      </Link>
    </form>
  );
}

export function ResetPasswordForm({ locale, t, token, tokenError }: { locale: string; t: Dict["auth"]; token?: string; tokenError?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (!token || tokenError) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-xl border border-danger/25 bg-danger-soft p-4 text-sm text-danger">{t.badToken}</p>
        <Link href={`/${locale}/forgot-password`} className="text-center text-sm font-semibold hover:underline">
          {t.forgotTitle} →
        </Link>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const newPassword = String(f.get("password") ?? "");
    if (newPassword !== String(f.get("confirm") ?? "")) {
      setError(t.mismatch);
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword, token });
    setBusy(false);
    if (error) setError(t.badToken);
    else setDone(true);
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <p className="rounded-2xl border border-border bg-muted p-5 leading-relaxed">{t.resetDone}</p>
        <Link href={`/${locale}/login`} className="flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground">
          {t.login}
        </Link>
      </div>
    );
  }
  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-4">
      <PasswordInput name="password" label={t.newPassword} autoComplete="new-password" meter={{ labels: t.strength, hint: t.strengthHint }} />
      <PasswordInput name="confirm" label={t.confirmPassword} autoComplete="new-password" />
      {error && <p className="rounded-xl border border-danger/25 bg-danger-soft px-3 py-2.5 text-sm text-danger">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="flex h-11 w-full items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
      >
        {busy ? "…" : t.savePassword}
      </button>
    </form>
  );
}
