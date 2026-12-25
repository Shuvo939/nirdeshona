"use client";

import { CheckCircle2, Loader2, Send } from "@/components/icons";
import { useRef, useState } from "react";

import { Captcha, type CaptchaHandle } from "@/components/auth/captcha";
import { cn } from "@/lib/utils";

export type ApplyLabels = {
  area: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  message: string;
  messagePh: string;
  link: string;
  linkHint: string;
  consent: string;
  send: string;
  sending: string;
  sent: string;
  another: string;
  rateLimited: string;
  closed: string;
  areas: Record<string, string>;
  captcha: string;
  captchaWrong: string;
  reload: string;
  securityCheck: string;
  captchaRetry: string;
  error: string;
};

const field = "w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/20";

/** The "work with us" application: for one opening (`openingId`) or a general one with a choice of area. */
export function ApplyForm({ labels, openingId, defaults }: { labels: ApplyLabels; openingId?: string; defaults: { name?: string; email?: string; area?: string } }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const captcha = useRef<CaptchaHandle>(null);
  const form = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setError(null);
    setErrors({});
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/work/apply", {
      method: "POST",
      headers: { "content-type": "application/json", ...(captcha.current?.headers() ?? {}) },
      body: JSON.stringify(data),
    }).catch(() => null);
    const body = (res ? await res.json().catch(() => ({})) : {}) as { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };
    if (res?.ok && body.ok) {
      setState("sent");
      form.current?.reset();
      return;
    }
    setState("idle");
    captcha.current?.reset();
    if (body.fieldErrors) setErrors(body.fieldErrors);
    setError(
      body.error === "captcha" ? labels.captchaWrong : body.error === "rate_limited" ? labels.rateLimited : body.error === "closed" ? labels.closed : body.error === "invalid" ? null : labels.error,
    );
  }

  if (state === "sent") {
    return (
      <div className="flex flex-col items-center gap-4 py-10 text-center" role="status">
        <span className="grid size-16 place-items-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="size-8" />
        </span>
        <p className="max-w-sm text-lg font-medium">{labels.sent}</p>
        {!openingId && (
          <button type="button" onClick={() => setState("idle")} className="rounded-full border border-border px-5 py-2 text-sm font-semibold hover:text-primary">
            {labels.another}
          </button>
        )}
      </div>
    );
  }

  const err = (k: string) => errors[k] && <p className="mt-1.5 text-sm text-danger">{errors[k]}</p>;
  const label = "mb-2 block text-sm font-semibold";

  return (
    <form ref={form} onSubmit={onSubmit} method="post" className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="openingId" value={openingId ?? ""} />
      {!openingId && (
        <label className="block">
          <span className={label}>{labels.area}</span>
          <select name="area" defaultValue={defaults.area && defaults.area in labels.areas ? defaults.area : "content"} className={field}>
            {Object.entries(labels.areas).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className={label}>{labels.name}</span>
          <input name="name" required maxLength={80} autoComplete="name" defaultValue={defaults.name} className={field} aria-invalid={!!errors.name} />
          {err("name")}
        </label>
        <label className="block">
          <span className={label}>{labels.email}</span>
          <input name="email" type="email" required maxLength={160} autoComplete="email" defaultValue={defaults.email} className={field} aria-invalid={!!errors.email} />
          {err("email")}
        </label>
        <label className="block">
          <span className={label}>{labels.phone}</span>
          <input name="phone" type="tel" maxLength={20} autoComplete="tel" className={field} aria-invalid={!!errors.phone} />
          {err("phone")}
        </label>
        <label className="block">
          <span className={label}>{labels.city}</span>
          <input name="city" maxLength={60} autoComplete="address-level2" className={field} />
        </label>
      </div>
      <label className="block">
        <span className={label}>{labels.message}</span>
        <textarea name="message" required rows={6} maxLength={3000} placeholder={labels.messagePh} className={cn(field, "resize-y")} aria-invalid={!!errors.message} />
        {err("message")}
      </label>
      <label className="block">
        <span className={label}>{labels.link}</span>
        <input name="link" type="url" maxLength={300} placeholder="https://" className={field} aria-invalid={!!errors.link} />
        <span className="mt-1.5 block text-xs text-muted-foreground">{labels.linkHint}</span>
        {err("link")}
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0" aria-invalid={!!errors.consent} />
        <span>{labels.consent}</span>
      </label>
      {err("consent")}

      {/* Honeypot: hidden from people, tempting for bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Captcha ref={captcha} label={labels.captcha} title={labels.securityCheck} reloadLabel={labels.reload} retryLabel={labels.captchaRetry} />

      {error && <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}

      <button
        type="submit"
        disabled={state === "sending"}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft transition hover:bg-brand-deep hover:shadow-hover disabled:opacity-60 sm:w-fit dark:hover:bg-primary/85"
      >
        {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {state === "sending" ? labels.sending : labels.send}
      </button>
    </form>
  );
}
