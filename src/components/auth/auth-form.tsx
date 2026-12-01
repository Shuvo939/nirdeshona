"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { authClient } from "@/lib/auth/client";
import type { Dict } from "@/lib/i18n/dict";

type Mode = "login" | "signup";

/** Only same-site paths are allowed as a post-login destination. */
function safeNext(next: string | undefined, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export function AuthForm({ mode, locale, t, next }: { mode: Mode; locale: string; t: Dict["auth"]; next?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError(null);
    const target = safeNext(next, `/${locale}/dashboard`);

    if (mode === "signup") {
      const name = String(form.get("name") ?? "").trim();
      const { error } = await authClient.signUp.email({ name, email, password, callbackURL: target });
      setBusy(false);
      if (error) setError(error.message ?? t.error);
      else setDone(true);
      return;
    }

    const { error } = await authClient.signIn.email({ email, password, callbackURL: target });
    setBusy(false);
    if (error) setError(error.status === 401 ? t.invalid : (error.message ?? t.error));
    else window.location.assign(target);
  }

  if (done) return <p className="rounded-2xl bg-secondary p-5 text-brand-deep">{t.checkEmail}</p>;

  const field = "w-full rounded-2xl border border-border bg-background px-4 py-3 focus:border-primary";
  return (
    // method="post": if JavaScript hasn't loaded yet, the password must never end up in the URL.
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-4">
      {mode === "signup" && (
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t.name}
          <input name="name" required minLength={2} maxLength={80} autoComplete="name" className={field} />
        </label>
      )}
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t.email}
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t.password}
        <span className="relative">
          <input name="password" type={show ? "text" : "password"} required minLength={8} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} className={`${field} pr-12`} />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-3 grid place-items-center text-muted-foreground" aria-label="show password">
            {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        </span>
      </label>
      {error && <p className="rounded-2xl bg-red-50 p-3 text-sm text-danger">{error}</p>}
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
  );
}
