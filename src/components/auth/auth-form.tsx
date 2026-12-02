"use client";

import { useParams } from "next/navigation";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { authClient } from "@/lib/auth/client";
import type { Dict } from "@/lib/i18n/dict";

import { Captcha, type CaptchaHandle } from "./captcha";

type Mode = "login" | "signup";

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(next: string | undefined, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export const fieldClass = "w-full rounded-2xl border border-border bg-background px-4 py-3 focus:border-primary";

export function PasswordInput({ name, autoComplete, label }: { name: string; autoComplete: string; label: string }) {
  const [show, setShow] = useState(false);
  const bn = useParams<{ lang?: string }>().lang !== "en";
  const showLabel = bn ? "পাসওয়ার্ড দেখুন" : "Show password";
  const hideLabel = bn ? "পাসওয়ার্ড লুকান" : "Hide password";
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <span className="relative">
        <input name={name} type={show ? "text" : "password"} required minLength={8} maxLength={128} autoComplete={autoComplete} className={`${fieldClass} pr-12`} />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={show ? hideLabel : showLabel} aria-pressed={show}>
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </span>
    </label>
  );
}

export function GoogleButton({ label, callbackURL }: { label: string; callbackURL: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await authClient.signIn.social({ provider: "google", callbackURL });
        setBusy(false);
      }}
      className="flex items-center justify-center gap-3 rounded-full border border-border bg-card px-6 py-3 font-semibold hover:bg-muted disabled:opacity-60"
    >
      <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {label}
    </button>
  );
}

export function AuthForm({ mode, locale, t, next, google }: { mode: Mode; locale: string; t: Dict["auth"]; next?: string; google: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const captcha = useRef<CaptchaHandle>(null);
  const target = safeNext(next, `/${locale}/dashboard`);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError(null);

    if (mode === "signup") {
      const name = String(form.get("name") ?? "").trim();
      const { error } = await authClient.signUp.email({ name, email, password, callbackURL: target }, { headers: captcha.current?.headers() });
      setBusy(false);
      if (error) {
        captcha.current?.reset();
        setError(error.code === "CAPTCHA_FAILED" || error.message === "CAPTCHA_FAILED" ? t.captchaWrong : (error.message ?? t.error));
      } else setDone(t.checkEmail);
      return;
    }

    const { error } = await authClient.signIn.email({ email, password, callbackURL: target });
    setBusy(false);
    if (!error) window.location.assign(target);
    else if (error.status === 403) setDone(t.notVerified);
    else setError(error.status === 401 ? t.invalid : (error.message ?? t.error));
  }

  if (done) return <p className="rounded-2xl bg-secondary p-5 text-brand-deep">{done}</p>;

  return (
    <div className="flex flex-col gap-5">
      {google && (
        <>
          <GoogleButton label={t.google} callbackURL={target} />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> {t.or} <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}
      {/* method="post": if JavaScript hasn't loaded yet, the password must never end up in the URL. */}
      <form method="post" onSubmit={onSubmit} className="flex flex-col gap-4">
        {mode === "signup" && (
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t.name}
            <input name="name" required minLength={2} maxLength={80} autoComplete="name" className={fieldClass} />
          </label>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t.email}
          <input name="email" type="email" required autoComplete="email" className={fieldClass} />
        </label>
        <PasswordInput name="password" label={t.password} autoComplete={mode === "login" ? "current-password" : "new-password"} />
        {mode === "login" && (
          <Link href={`/${locale}/forgot-password`} className="-mt-2 self-end text-sm font-medium text-primary">
            {t.forgot}
          </Link>
        )}
        {mode === "signup" && <Captcha ref={captcha} label={t.captcha} reloadLabel={t.reload} />}
        {error && <p className="rounded-2xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
        <button type="submit" disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">
          {busy ? "…" : mode === "login" ? t.login : t.signup}
        </button>
        <p className="text-center text-sm text-muted-foreground">
          {mode === "login" ? t.noAccount : t.haveAccount}{" "}
          <Link href={`/${locale}/${mode === "login" ? "signup" : "login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-primary">
            {mode === "login" ? t.signup : t.login}
          </Link>
        </p>
      </form>
    </div>
  );
}
