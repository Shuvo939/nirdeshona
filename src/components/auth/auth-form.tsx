"use client";

import { useParams } from "next/navigation";

import { Eye, EyeOff, KeyRound, Loader2, Mail } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useId, useRef, useState, type InputHTMLAttributes } from "react";

import { authClient } from "@/lib/auth/client";
import { safeNextPath } from "@/lib/auth/cookies";
import { passwordScore } from "@/lib/auth/password-strength";
import { normalizePrefs, startPath } from "@/lib/prefs/defs";
import { cn } from "@/lib/utils";
import type { Dict } from "@/lib/i18n/dict";

import { Captcha, type CaptchaHandle } from "./captcha";
import { floatInputClass, floatLabelClass } from "./float-field";
import { GoogleSignIn } from "./google-sign-in";

type Mode = "login" | "signup";

/** Only same-site paths are allowed as a post-login destination (see safeNextPath). */
export function safeNext(next: string | undefined, fallback: string) {
  return safeNextPath(next, fallback);
}

export const fieldClass =
  "h-12 w-full rounded-xl border border-border bg-card px-3.5 text-[15px] outline-none transition placeholder:text-muted-foreground focus:border-transparent focus:ring-2 focus:ring-foreground/25 disabled:opacity-60";

export function FloatInput({ label, className, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className="relative">
      <input id={fid} placeholder=" " {...props} className={cn(floatInputClass, className)} />
      <label htmlFor={fid} className={floatLabelClass}>
        {label}
      </label>
    </div>
  );
}

type StrengthLabels = {
  label: string;
  weak: string;
  fair: string;
  good: string;
  strong: string;
};

/** Four-step bar under a new password. */
export function StrengthMeter({ value, labels, hint }: { value: string; labels: StrengthLabels; hint: string }) {
  const score = passwordScore(value);
  const names = [labels.weak, labels.fair, labels.good, labels.strong];
  const tone = ["bg-danger", "bg-warning", "bg-primary", "bg-success"][score];
  // Nothing until the person starts typing a password.
  if (!value) return null;
  return (
    <div className="-mt-1 flex flex-col gap-1.5" aria-live="polite">
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= score ? tone : "bg-muted")} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {labels.label}: <span className="font-semibold text-foreground">{names[score]}</span>
        {score < 3 && <span className="mt-0.5 block">{hint}</span>}
      </p>
    </div>
  );
}

export function PasswordInput({
  name,
  autoComplete,
  label,
  meter,
  extra,
}: {
  name: string;
  autoComplete: string;
  label: string;
  meter?: { labels: StrengthLabels; hint: string };
  /** Shown at the right of the label row (e.g. "Forgot password?"). */
  extra?: React.ReactNode;
}) {
  const [show, setShow] = useState(false);
  const [value, setValue] = useState("");
  const bn = useParams<{ lang?: string }>().lang !== "en";
  const showLabel = bn ? "পাসওয়ার্ড দেখুন" : "Show password";
  const hideLabel = bn ? "পাসওয়ার্ড লুকান" : "Hide password";
  return (
    <div className="flex flex-col gap-1.5">
      <span className="relative">
        <input
          id={`pw-${name}`}
          name={name}
          type={show ? "text" : "password"}
          required
          minLength={8}
          maxLength={128}
          autoComplete={autoComplete}
          placeholder=" "
          onChange={meter ? (e) => setValue(e.target.value) : undefined}
          className={`${floatInputClass} pr-12`}
        />
        <label htmlFor={`pw-${name}`} className={floatLabelClass}>
          {label}
        </label>
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={show ? hideLabel : showLabel}
          aria-pressed={show}
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </span>
      {extra && <span className="flex justify-end">{extra}</span>}
      {meter && <StrengthMeter value={value} labels={meter.labels} hint={meter.hint} />}
    </div>
  );
}

/** First-run questions, then on to where the reader was going. */
const welcomeUrl = (locale: string, target: string) => `/${locale}/welcome?next=${encodeURIComponent(target)}`;

/** After signing in: staff sessions confirm an e-mailed code first, everyone else goes on. */
async function afterSignIn(locale: string, target: string) {

  const me = await fetch("/api/me", { cache: "no-store" })
    .then(
      (r) =>
        r.json() as Promise<{
          user: { needsCode?: boolean; onboard?: boolean } | null;
        }>,
    )
    .catch(() => ({ user: null }));
  // No particular destination (the plain home): the member's chosen first page (Customise).
  if (me.user && !me.user.onboard && (target === `/${locale}` || target === `/${locale}/`)) {
    const p = await fetch("/api/me/prefs", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ prefs?: { startPage?: string } }>)
      .catch(() => null);
    if (p?.prefs?.startPage) target = `/${locale}${startPath(normalizePrefs(p.prefs).startPage)}`;
  }
  const dest = me.user?.onboard ? welcomeUrl(locale, target) : target;
  const url = me.user?.needsCode ? `/${locale}/verify-login?next=${encodeURIComponent(dest)}` : dest;
  // Signing in from the popup returns to the same page: reload it (a hash-only change wouldn't).
  const u = new URL(url, window.location.href);
  if (u.pathname + u.search === window.location.pathname + window.location.search) {
    window.history.replaceState(null, "", u.hash || window.location.pathname + window.location.search);
    window.location.reload();
  } else window.location.assign(url);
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
        onChange={(e) =>
          onChange(
            e.target.value
              .replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
              .replace(/\D/g, "")
              .slice(0, 6),
          )
        }
        className={`${fieldClass} text-center font-mono text-2xl tracking-[0.5em]`}
      />
    </label>
  );
}

type T = Dict["auth"];

const errorBox = "rounded-xl border border-danger/25 bg-danger-soft px-3 py-2.5 text-sm leading-5 text-danger";
const submitClass =
  "flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";

function Submit({ busy, label, disabled }: { busy: boolean; label: string; disabled?: boolean }) {
  return (
    <button type="submit" disabled={busy || disabled} className={submitClass}>
      {busy && <Loader2 className="size-4 animate-spin" />}
      {busy ? "…" : label}
    </button>
  );
}

const isCaptchaError = (e: { code?: string; message?: string }) => e.code === "CAPTCHA_FAILED" || e.message === "CAPTCHA_FAILED";

function CaptchaField({ t, refObj }: { t: T; refObj: React.RefObject<CaptchaHandle | null> }) {
  return <Captcha ref={refObj} label={t.captcha} title={t.securityCheck} reloadLabel={t.reload} retryLabel={t.captchaRetry} />;
}

/** Sign in with a 6-digit code sent by e-mail (existing accounts). */
function CodeSignIn({ locale, t, onSignedIn }: { locale: string; t: T; onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useCountdown();
  const captcha = useRef<CaptchaHandle>(null);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" }, { headers: captcha.current?.headers() });
    setBusy(false);
    captcha.current?.reset();
    if (error) return setError(isCaptchaError(error) ? t.captchaWrong : error.code === "ACCOUNT_BLOCKED" || error.message === "ACCOUNT_BLOCKED" ? t.blocked : error.status === 429 ? t.tooMany : t.error);
    setSent(true);
    setLeft(60);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.emailOtp({
      email: email.trim(),
      otp: code,
    });
    if (!error) return onSignedIn();
    setBusy(false);
    setError(error.status === 429 ? t.tooMany : /expired/i.test(error.message ?? "") ? t.codeExpired : /attempt/i.test(error.message ?? "") ? t.codeLocked : t.codeWrong);
  }

  if (!sent) {
    return (
      <form method="post" onSubmit={send} className="flex flex-col gap-4">
        <FloatInput label={t.email} name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <CaptchaField t={t} refObj={captcha} />
        {error && (
          <p role="alert" className={errorBox}>
            {error}
          </p>
        )}
        <Submit busy={busy} label={t.sendCode} />
      </form>
    );
  }
  return (
    <form method="post" onSubmit={verify} className="flex flex-col gap-4">
      <p className="rounded-xl border border-border bg-muted p-3 text-sm">
        {t.codeSent.replace("{email}", email.trim())} <span className="text-muted-foreground">{t.codeNote}</span>
      </p>
      <CodeInput label={t.codeLabel} value={code} onChange={setCode} />
      {error && (
        <p role="alert" className={errorBox}>
          {error}
        </p>
      )}
      <Submit busy={busy} label={t.verifyCode} disabled={code.length !== 6} />
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" onClick={() => (setSent(false), setCode(""))} className="font-medium text-muted-foreground hover:text-foreground">
          {t.otherEmail}
        </button>
        {left > 0 ? (
          <span className="text-muted-foreground">{t.resendIn.replace("{s}", digits(left, locale))}</span>
        ) : (
          <button type="button" onClick={() => send()} className="font-semibold hover:underline">
            {t.resendCode}
          </button>
        )}
      </div>
    </form>
  );
}

/**
 * Log-in and sign-up forms, shared by the /login and /signup pages and the login popup:
 * Google, then e-mail (password or e-mailed code for log-in), a "solve the sum" check, remember me.
 * `onNavigate` runs when a link inside is followed (the popup closes).
 */
export function AuthForm({
  mode,
  locale,
  t,
  next,
  google,
  googleClientId = null,
  onNavigate,
}: {
  mode: Mode;
  locale: string;
  t: T;
  next?: string;
  google: boolean;
  googleClientId?: string | null;
  onNavigate?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [unverified, setUnverified] = useState<string | null>(null);
  const [method, setMethod] = useState<"password" | "code">("password");
  const captcha = useRef<CaptchaHandle>(null);
  const target = safeNext(next, `/${locale}/dashboard`);
  const signedIn = () => void afterSignIn(locale, target);
  const q = next ? `?next=${encodeURIComponent(next)}` : "";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setError(null);

    if (mode === "signup") {
      if (password !== String(form.get("confirm") ?? "")) return setError(t.mismatch);
      setBusy(true);
      const name = String(form.get("name") ?? "").trim();
      const { error } = await authClient.signUp.email({ name, email, password, callbackURL: welcomeUrl(locale, target) }, { headers: captcha.current?.headers() });
      setBusy(false);
      captcha.current?.reset();
      if (error) setError(isCaptchaError(error) ? t.captchaWrong : error.status === 429 ? t.tooMany : (error.message ?? t.error));
      else setDone(t.checkEmail);
      return;
    }

    setBusy(true);
    const rememberMe = form.get("remember") === "on";
    const { error } = await authClient.signIn.email({ email, password, rememberMe, callbackURL: target }, { headers: captcha.current?.headers() });
    if (!error) return signedIn();
    setBusy(false);
    captcha.current?.reset(); // each challenge works once
    if (error.code === "ACCOUNT_BLOCKED" || error.message === "ACCOUNT_BLOCKED") return setError(t.blocked);
    if (error.status === 403) {
      setUnverified(email);
      setDone(t.notVerified);
    } else setError(isCaptchaError(error) ? t.captchaWrong : error.status === 401 ? t.invalid : error.status === 429 ? t.tooMany : (error.message ?? t.error));
  }

  if (done) {
    return (
      <div className="flex flex-col gap-3">
        <p className="rounded-2xl border border-border bg-muted p-5 leading-relaxed">{done}</p>
        {unverified && <ResendVerification email={unverified} locale={locale} target={target} t={t} />}
      </div>
    );
  }

  const [termsA, termsB] = t.termsNote.split("{terms}");
  const [privA, privB] = (termsB ?? "").split("{privacy}");

  return (
    <div className="flex flex-col gap-5">
      {google && (
        <>
          <GoogleSignIn clientId={googleClientId} locale={locale} mode={mode === "signup" ? "signup" : "signin"} callbackURL={welcomeUrl(locale, target)} onSignedIn={signedIn} labels={t} />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> {t.orEmail} <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}
      {mode === "login" && (
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full border border-border bg-muted p-1 text-sm font-semibold">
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
              className={cn("flex h-9 items-center justify-center gap-2 rounded-full transition", method === m ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
            >
              <Ico className="size-4" /> {label}
            </button>
          ))}
        </div>
      )}
      {mode === "login" && method === "code" ? (
        <CodeSignIn locale={locale} t={t} onSignedIn={signedIn} />
      ) : (
        /* method="post": if JavaScript hasn't loaded yet, the password must never end up in the URL. */
        <form method="post" onSubmit={onSubmit} className="flex flex-col gap-4">
          {mode === "signup" && (
            <FloatInput label={t.name} name="name" required minLength={2} maxLength={80} autoComplete="name" />
          )}
          <FloatInput label={t.email} name="email" type="email" required autoComplete="email" />
          <PasswordInput
            name="password"
            label={t.password}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            meter={mode === "signup" ? { labels: t.strength, hint: t.strengthHint } : undefined}
          />
          {mode === "signup" && <PasswordInput name="confirm" label={t.confirmPassword} autoComplete="new-password" />}
          <CaptchaField t={t} refObj={captcha} />
          {mode === "login" && (
            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm" title={t.rememberHint}>
                <input type="checkbox" name="remember" defaultChecked className="size-4 accent-[var(--primary)]" />
                {t.rememberMe}
              </label>
              <Link href={`/${locale}/forgot-password`} onClick={onNavigate} className="text-sm font-medium text-muted-foreground hover:text-foreground hover:underline">
                {t.forgot}
              </Link>
            </div>
          )}
          {error && (
            <p role="alert" className={errorBox}>
              {error}
            </p>
          )}
          <Submit busy={busy} label={mode === "login" ? t.login : t.signup} />
          {mode === "signup" && (
            <p className="text-center text-[11.5px] leading-relaxed text-muted-foreground sm:text-xs">
              {termsA}
              <Link href={`/${locale}/terms`} onClick={onNavigate} className="font-medium text-foreground underline-offset-2 hover:underline">
                {t.terms}
              </Link>
              {privA}
              <Link href={`/${locale}/privacy`} onClick={onNavigate} className="font-medium text-foreground underline-offset-2 hover:underline">
                {t.privacy}
              </Link>
              {privB}
            </p>
          )}
        </form>
      )}
      <p className="text-center text-sm text-muted-foreground">
        {mode === "login" ? t.noAccount : t.haveAccount}{" "}
        <Link href={`/${locale}/${mode === "login" ? "signup" : "login"}${q}`} onClick={onNavigate} data-no-login-dialog className="font-semibold text-foreground hover:underline">
          {mode === "login" ? t.signup : t.login}
        </Link>
      </p>
    </div>
  );
}

function ResendVerification({ email, locale, target, t }: { email: string; locale: string; target: string; t: T }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [left, setLeft] = useCountdown();
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={state === "busy" || left > 0}
        onClick={async () => {
          setState("busy");
          const { error } = await authClient.sendVerificationEmail({
            email,
            callbackURL: target,
          });
          setState(error ? "error" : "sent");
          if (!error) setLeft(60);
        }}
        className="h-11 rounded-full border border-border bg-card px-6 text-sm font-semibold hover:bg-muted disabled:opacity-60"
      >
        {left > 0 ? t.resendIn.replace("{s}", digits(left, locale)) : t.resendVerification}
      </button>
      {state === "sent" && <p className="text-sm text-success">{t.verificationSent}</p>}
      {state === "error" && <p className="text-sm text-danger">{t.tooMany}</p>}
    </div>
  );
}
