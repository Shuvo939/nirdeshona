"use client";

import { CheckCircle2, Loader2, Send } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import { Captcha, type CaptchaHandle } from "@/components/auth/captcha";
import type { QuestionResult, SurveyAnswer, SurveyQuestion } from "@/lib/surveys/rules";
import { RATING_MAX, TEXT_MAX } from "@/lib/surveys/rules";
import { cn } from "@/lib/utils";

import { SurveyResults, type ResultLabels } from "./survey-results";

export type SurveyFormLabels = ResultLabels & {
  required: string;
  optional: string;
  pickMany: string;
  ratingLow: string;
  ratingHigh: string;
  typeHere: string;
  errRequired: string;
  errInvalid: string;
  fixErrors: string;
  submit: string;
  sending: string;
  thanks: string;
  already: string;
  closed: string;
  signIn: string;
  rateLimited: string;
  captcha: string;
  captchaWrong: string;
  reload: string;
  securityCheck: string;
  captchaRetry: string;
  error: string;
};

const field = "w-full rounded-2xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/20";
const doneKey = (id: string) => `nd.survey.${id}`;

/** Answers one survey. Guests solve a captcha; after sending, the totals appear if the survey shares them. */
export function SurveyForm({ surveyId, questions, guest, lang, labels }: { surveyId: string; questions: SurveyQuestion[]; guest: boolean; lang: "bn" | "en"; labels: SurveyFormLabels }) {
  const [answers, setAnswers] = useState<Record<string, SurveyAnswer>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "already">("idle");
  const [results, setResults] = useState<{ total: number; results: QuestionResult[] } | null>(null);
  const captcha = useRef<CaptchaHandle>(null);
  const say = (x: { bn: string; en: string }) => (lang === "en" && x.en ? x.en : x.bn);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a guest who answered on this device sees a thank-you, not the form
    if (guest && localStorage.getItem(doneKey(surveyId))) setState("already");
  }, [guest, surveyId]);

  const set = (id: string, v: SurveyAnswer) => {
    setAnswers((a) => ({ ...a, [id]: v }));
    setError(null);
    setErrors((e) => {
      if (!e[id]) return e;
      const rest = { ...e };
      delete rest[id];
      return rest;
    });
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const missing: Record<string, string> = {};
    for (const q of questions) {
      const v = answers[q.id];
      if (q.required && (v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "string" && !v.trim()))) missing[q.id] = "required";
    }
    if (Object.keys(missing).length) {
      setErrors(missing);
      setError(labels.fixErrors);
      document.getElementById(`q-${Object.keys(missing)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setState("sending");
    setError(null);
    const website = (new FormData(e.currentTarget).get("website") as string) || undefined;
    const res = await fetch("/api/surveys/respond", {
      method: "POST",
      headers: { "content-type": "application/json", ...(guest ? (captcha.current?.headers() ?? {}) : {}) },
      body: JSON.stringify({ surveyId, answers, website }),
    }).catch(() => null);
    const body = (res ? await res.json().catch(() => ({})) : {}) as { ok?: boolean; duplicate?: boolean; error?: string; fieldErrors?: Record<string, string>; results?: { total: number; results: QuestionResult[] } };
    if (res?.ok && body.ok) {
      if (guest) localStorage.setItem(doneKey(surveyId), "1");
      setResults(body.results ?? null);
      setState(body.duplicate ? "already" : "sent");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setState("idle");
    captcha.current?.reset();
    if (body.fieldErrors) setErrors(body.fieldErrors);
    setError(
      body.error === "captcha"
        ? labels.captchaWrong
        : body.error === "rate_limited"
          ? labels.rateLimited
          : body.error === "closed"
            ? labels.closed
            : body.error === "sign_in"
              ? labels.signIn
              : body.error === "invalid" && body.fieldErrors
                ? labels.fixErrors
                : labels.error,
    );
  }

  if (state === "sent" || state === "already") {
    return (
      <div className="flex flex-col gap-8">
        <div className="flex flex-col items-center gap-4 py-6 text-center" role="status">
          <span className="grid size-16 place-items-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="size-8" />
          </span>
          <p className="max-w-sm text-lg font-medium">{state === "sent" ? labels.thanks : labels.already}</p>
        </div>
        {results && (
          <div className="border-t border-border pt-6">
            <h2 className="mb-4 font-display text-2xl text-brand-deep">{labels.resultsTitle}</h2>
            <SurveyResults questions={questions} results={results.results} total={results.total} lang={lang} labels={labels} />
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-7" noValidate>
      {questions.map((q, i) => {
        const err = errors[q.id];
        const v = answers[q.id];
        return (
          <fieldset key={q.id} id={`q-${q.id}`} className={cn("scroll-mt-28 rounded-2xl", err && "ring-2 ring-danger/40 ring-offset-4 ring-offset-card")} aria-invalid={!!err}>
            <legend className="mb-3 font-semibold leading-snug">
              {(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}. {say(q)}{" "}
              <span className="text-xs font-normal text-muted-foreground">({q.required ? labels.required : labels.optional})</span>
            </legend>
            {q.kind === "multi" && <p className="-mt-2 mb-3 text-xs text-muted-foreground">{labels.pickMany}</p>}
            {(q.kind === "single" || q.kind === "multi") && (
              <div className="flex flex-col gap-2">
                {q.options.map((o) => {
                  const on = q.kind === "single" ? v === o.id : Array.isArray(v) && v.includes(o.id);
                  return (
                    <label key={o.id} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition", on ? "border-foreground bg-muted/60" : "border-border hover:bg-muted/40")}>
                      <input
                        type={q.kind === "single" ? "radio" : "checkbox"}
                        name={q.id}
                        checked={on}
                        onChange={() => {
                          if (q.kind === "single") set(q.id, o.id);
                          else {
                            const list = Array.isArray(v) ? v : [];
                            set(q.id, on ? list.filter((x) => x !== o.id) : [...list, o.id]);
                          }
                        }}
                        className="size-4 shrink-0 accent-current"
                      />
                      <span>{say(o)}</span>
                    </label>
                  );
                })}
              </div>
            )}
            {q.kind === "rating" && (
              <div>
                <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={say(q)}>
                  {Array.from({ length: RATING_MAX }, (_, k) => k + 1).map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={v === n}
                      onClick={() => set(q.id, n)}
                      className={cn("h-12 rounded-2xl border text-lg font-semibold tabular-nums transition", v === n ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted/50")}
                    >
                      {n.toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}
                    </button>
                  ))}
                </div>
                <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                  <span>{labels.ratingLow}</span>
                  <span>{labels.ratingHigh}</span>
                </div>
              </div>
            )}
            {q.kind === "short" && <input value={(v as string) ?? ""} onChange={(e) => set(q.id, e.target.value)} maxLength={TEXT_MAX.short} placeholder={labels.typeHere} className={field} aria-label={say(q)} />}
            {q.kind === "long" && <textarea value={(v as string) ?? ""} onChange={(e) => set(q.id, e.target.value)} maxLength={TEXT_MAX.long} rows={4} placeholder={labels.typeHere} className={cn(field, "resize-y")} aria-label={say(q)} />}
            {err && <p className="mt-2 text-sm text-danger">{err === "required" ? labels.errRequired : labels.errInvalid}</p>}
          </fieldset>
        );
      })}

      {/* Honeypot: hidden from people, tempting for bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {guest && <Captcha ref={captcha} label={labels.captcha} title={labels.securityCheck} reloadLabel={labels.reload} retryLabel={labels.captchaRetry} />}

      {error && <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}

      <button
        type="submit"
        disabled={state === "sending"}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft transition hover:bg-brand-deep hover:shadow-hover disabled:opacity-60 sm:w-fit dark:hover:bg-primary/85"
      >
        {state === "sending" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {state === "sending" ? labels.sending : labels.submit}
      </button>
    </form>
  );
}
