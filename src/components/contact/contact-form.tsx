"use client";

import { CheckCircle2, Loader2, Send } from "lucide-react";
import { useRef, useState } from "react";

import { Captcha, type CaptchaHandle } from "@/components/auth/captcha";
import { cn } from "@/lib/utils";

type Labels = {
  topic: string;
  topics: Record<string, string>;
  name: string;
  email: string;
  message: string;
  messagePh: string;
  page: string;
  send: string;
  sending: string;
  sent: string;
  another: string;
  rateLimited: string;
  captcha: string;
  captchaWrong: string;
  reload: string;
  securityCheck: string;
  captchaRetry: string;
  error: string;
};

const field = "w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/20";

export function ContactForm({ labels, defaults }: { labels: Labels; defaults: { topic?: string; page?: string; message?: string; name?: string; email?: string } }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [topic, setTopic] = useState(defaults.topic && defaults.topic in labels.topics ? defaults.topic : "general");
  const captcha = useRef<CaptchaHandle>(null);
  const form = useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    setError(null);
    setErrors({});
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/contact", {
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
    setError(body.error === "captcha" ? labels.captchaWrong : body.error === "rate_limited" ? labels.rateLimited : body.error === "invalid" ? null : labels.error);
  }

  if (state === "sent") {
    return (
      <div className="flex flex-col items-center gap-4 py-10 text-center" role="status">
        <span className="grid size-16 place-items-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="size-8" />
        </span>
        <p className="max-w-sm text-lg font-medium">{labels.sent}</p>
        <button type="button" onClick={() => setState("idle")} className="rounded-full border border-border px-5 py-2 text-sm font-semibold hover:border-primary hover:text-primary">
          {labels.another}
        </button>
      </div>
    );
  }

  const err = (k: string) => errors[k] && <p className="mt-1.5 text-sm text-danger">{errors[k]}</p>;

  return (
    <form ref={form} onSubmit={onSubmit} method="post" className="flex flex-col gap-5" noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{labels.topic}</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(labels.topics).map(([k, v]) => (
            <label
              key={k}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                topic === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary/40",
              )}
            >
              <input type="radio" name="topic" value={k} checked={topic === k} onChange={() => setTopic(k)} className="sr-only" />
              {v}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">{labels.name}</span>
          <input name="name" required maxLength={80} autoComplete="name" defaultValue={defaults.name} className={field} aria-invalid={!!errors.name} />
          {err("name")}
        </label>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">{labels.email}</span>
          <input name="email" type="email" required maxLength={160} autoComplete="email" defaultValue={defaults.email} className={field} aria-invalid={!!errors.email} />
          {err("email")}
        </label>
      </div>

      {(topic === "report" || defaults.page) && (
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">{labels.page}</span>
          <input name="pageUrl" defaultValue={defaults.page} maxLength={300} placeholder="/bn/…" className={field} />
          {err("pageUrl")}
        </label>
      )}

      <label className="block">
        <span className="mb-2 block text-sm font-semibold">{labels.message}</span>
        <textarea name="message" required rows={6} defaultValue={defaults.message} maxLength={4000} placeholder={labels.messagePh} className={cn(field, "resize-y")} aria-invalid={!!errors.message} />
        {err("message")}
      </label>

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
        className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft transition hover:bg-brand-deep disabled:opacity-60 sm:w-fit dark:hover:bg-primary/85"
      >
        {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {state === "sending" ? labels.sending : labels.send}
      </button>
    </form>
  );
}
