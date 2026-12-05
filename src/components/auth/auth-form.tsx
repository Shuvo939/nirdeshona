"use client";

import { useParams } from "next/navigation";

import { Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { authClient } from "@/lib/auth/client";
import { passwordScore } from "@/lib/auth/password-strength";
import { cn } from "@/lib/utils";
import type { Dict } from "@/lib/i18n/dict";

import { Captcha, type CaptchaHandle } from "./captcha";

type Mode = "login" | "signup";

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(next: string | undefined, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export const fieldClass = "w-full rounded-2xl border border-border bg-background px-4 py-3 focus:border-primary";

type StrengthLabels = { label: string; weak: string; fair: string; good: string; strong: string };

/** Four-step bar under a new password. */
export function StrengthMeter({ value, labels, hint }: { value: string; labels: StrengthLabels; hint: string }) {
  const score = passwordScore(value);
  const names = [labels.weak, labels.fair, labels.good, labels.strong];
  const tone = ["bg-danger", "bg-warning", "bg-primary", "bg-success"][score];
  return (
    <div className="-mt-1 flex flex-col gap-1.5" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", value && i <= score ? tone : "bg-muted")} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {value ? (
          <>
            {labels.label}: <span className="font-semibold text-foreground">{names[score]}</span>
          </>
        ) : (
          hint
        )}
      </p>
    </div>
  );
}

export function PasswordInput({
  name,
  autoComplete,
  label,
  meter,
}: {
  name: string;
  autoComplete: string;
  label: string;
  meter?: { labels: StrengthLabels; hint: string };
}) {
  const [show, setShow] = useState(false);
  const [value, setValue] = useState("");
  const bn = useParams<{ lang?: string }>().lang !== "en";
  const showLabel = bn ? "পাসওয়ার্ড দেখুন" : "Show password";
  const hideLabel = bn ? "পাসওয়ার্ড লুকান" : "Hide password";
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <span className="relative">
        <input
          name={name}
          type={show ? "text" : "password"}
          required
          minLength={8}
          maxLength={128}
          autoComplete={autoComplete}
          onChange={meter ? (e) => setValue(e.target.value) : undefined}
          className={`${fieldClass} pr-12`}
        />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={show ? hideLabel : showLabel} aria-pressed={show}>
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </span>
      {meter && <StrengthMeter value={value} labels={meter.labels} hint={meter.hint} />}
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

/** First-run questions, then on to where the reader was going. */
const welcomeUrl = (locale: string, target: string) => `/${locale}/welcome?next=${encodeURIComponent(target)}`;

/** After signing in: staff sessions confirm an e-mailed code first, everyone else goes on. */
async function afterSignIn(locale: string, target: string) {
  const me = await fetch("/api/me", { cache: "no-store" })
    .then((r) => r.json() as Promise<{ user: { needsCode?: boolean; onboard?: boolean } | null }>)
    .catch(() => ({ user: null }));
  const dest = me.user?.onboard ? welcomeUrl(locale, target) : target;
  window.location.assign(me.user?.needsCode ? `/${locale}/verify-login?next=${encodeURIComponent(dest)}` : dest);
}

const digits = (n: number, locale: string) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-US");

function useCountdown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = window.setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);
  return [left, setLeft] as const;
}

export function CodeInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <input
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9০-৯]{6}"
        maxLength={6}
        required
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\D/g, "").slice(0, 6))}
        className={`${fieldClass} text-center font-mono text-2xl tracking-[0.5em]`}
      />
    </label>
  );
}

/** Sign in with a 6-digit code sent by e-mail (existing accounts). */
function CodeSignIn({ locale, t, target }: { locale: string; t: Dict["auth"]; target: string }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useCountdown();

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" });
    setBusy(false);
    if (error) return setError(error.status === 429 ? t.tooMany : t.error);
    setSent(true);
    setLeft(60);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.emailOtp({ email: email.trim(), otp: code });
    if (!error) return afterSignIn(locale, target);
    setBusy(false);
    setError(error.status === 429 ? t.tooMany : /expired/i.test(error.message ?? "") ? t.codeExpired : /attempt/i.test(error.message ?? "") ? t.codeLocked : t.codeWrong);
  }

  if (!sent) {
    return (
      <form method="post" onSubmit={send} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t.email}
          <input name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
        </label>
        {error && <p className="rounded-2xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
        <button type="submit" disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">
          {busy ? "…" : t.sendCode}
        </button>
      </form>
    );
  }
  return (
    <form method="post" onSubmit={verify} className="flex flex-col gap-4">
      <p className="rounded-2xl bg-secondary p-3 text-sm text-brand-deep">
        {t.codeSent.replace("{email}", email.trim())} <span className="text-muted-foreground">{t.codeNote}</span>
      </p>
      <CodeInput label={t.codeLabel} value={code} onChange={setCode} />
      {error && <p className="rounded-2xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      <button type="submit" disabled={busy || code.length !== 6} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">
        {busy ? "…" : t.verifyCode}
      </button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" onClick={() => (setSent(false), setCode(""))} className="font-medium text-muted-foreground hover:text-foreground">
          {t.otherEmail}
        </button>
        {left > 0 ? (
          <span className="text-muted-foreground">{t.resendIn.replace("{s}", digits(left, locale))}</span>
        ) : (
          <button type="button" onClick={() => send()} className="font-semibold text-primary">
            {t.resendCode}
          </button>
        )}
      </div>
    </form>
  );
}

export function AuthForm({ mode, locale, t, next, google }: { mode: Mode; locale: string; t: Dict["auth"]; next?: string; google: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [unverified, setUnverified] = useState<string | null>(null);
  const [method, setMethod] = useState<"password" | "code">("password");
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
      const { error } = await authClient.signUp.email({ name, email, password, callbackURL: welcomeUrl(locale, target) }, { headers: captcha.current?.headers() });
      setBusy(false);
      if (error) {
        captcha.current?.reset();
        setError(error.code === "CAPTCHA_FAILED" || error.message === "CAPTCHA_FAILED" ? t.captchaWrong : error.status === 429 ? t.tooMany : (error.message ?? t.error));
      } else setDone(t.checkEmail);
      return;
    }

    const rememberMe = form.get("remember") === "on";
    const { error } = await authClient.signIn.email({ email, password, rememberMe, callbackURL: target });
    if (!error) return afterSignIn(locale, target);
    setBusy(false);
    if (error.status === 403) {
      setUnverified(email);
      setDone(t.notVerified);
    } else setError(error.status === 401 ? t.invalid : error.status === 429 ? t.tooMany : (error.message ?? t.error));
  }

  if (done) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-2xl bg-secondary p-5 text-brand-deep">{done}</p>
        {unverified && <ResendVerification email={unverified} locale={locale} target={target} t={t} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {google && (
        <>
          <GoogleButton label={t.google} callbackURL={welcomeUrl(locale, target)} />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> {t.or} <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}
      {mode === "login" && (
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-sm font-semibold">
          {(
            [
              ["password", t.withPassword, KeyRound],
              ["code", t.withCode, Mail],
            ] as const
          ).map(([m, label, Ico]) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={method === m}
              onClick={() => setMethod(m)}
              className={cn("flex h-10 items-center justify-center gap-2 rounded-full transition", method === m ? "bg-card text-primary shadow-soft" : "text-muted-foreground hover:text-foreground")}
            >
              <Ico className="size-4" /> {label}
            </button>
          ))}
        </div>
      )}
      {mode === "login" && method === "code" ? (
        <CodeSignIn locale={locale} t={t} target={target} />
      ) : (
        /* method="post": if JavaScript hasn't loaded yet, the password must never end up in the URL. */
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
          <PasswordInput
            name="password"
            label={t.password}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            meter={mode === "signup" ? { labels: t.strength, hint: t.strengthHint } : undefined}
          />
          {mode === "login" && (
            <div className="-mt-1 flex items-start justify-between gap-3">
              <label className="flex cursor-pointer items-start gap-2 text-sm" title={t.rememberHint}>
                <input type="checkbox" name="remember" defaultChecked className="mt-0.5 size-4 accent-[var(--primary)]" />
                <span>{t.rememberMe}</span>
              </label>
              <Link href={`/${locale}/forgot-password`} className="shrink-0 text-sm font-medium text-primary">
                {t.forgot}
              </Link>
            </div>
          )}
          {mode === "signup" && <Captcha ref={captcha} label={t.captcha} reloadLabel={t.reload} />}
          {error && <p className="rounded-2xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? "…" : mode === "login" ? t.login : t.signup}
          </button>
        </form>
      )}
      <p className="text-center text-sm text-muted-foreground">
        {mode === "login" ? t.noAccount : t.haveAccount}{" "}
        <Link href={`/${locale}/${mode === "login" ? "signup" : "login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-primary">
          {mode === "login" ? t.signup : t.login}
        </Link>
      </p>
    </div>
  );
}

function ResendVerification({ email, locale, target, t }: { email: string; locale: string; target: string; t: Dict["auth"] }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [left, setLeft] = useCountdown();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={state === "busy" || left > 0}
        onClick={async () => {
          setState("busy");
          const { error } = await authClient.sendVerificationEmail({ email, callbackURL: target });
          setState(error ? "error" : "sent");
          if (!error) setLeft(60);
        }}
        className="rounded-full border border-border bg-card px-6 py-3 text-sm font-semibold hover:border-primary/40 disabled:opacity-60"
      >
        {left > 0 ? t.resendIn.replace("{s}", digits(left, locale)) : t.resendVerification}
      </button>
      {state === "sent" && <p className="text-sm text-success">{t.verificationSent}</p>}
      {state === "error" && <p className="text-sm text-danger">{t.tooMany}</p>}
    </div>
  );
}
