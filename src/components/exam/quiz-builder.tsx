"use client";

import { Loader2, Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

type Opt = { levelId: string; levelName: string; subjectId: string; subjectName: string; n: number };

const SIZES = [10, 20, 30, 50];
const PACES = [30, 45, 60, 90];

export function QuizBuilder({ options, locale, t }: { options: Opt[]; locale: Locale; t: Dict["exams"] }) {
  const router = useRouter();
  const levels = useMemo(
    () =>
      [...new Map(options.map((o) => [o.levelId, { id: o.levelId, name: o.levelName }])).values()].map((l) => ({
        ...l,
        n: options.filter((o) => o.levelId === l.id).reduce((s, o) => s + o.n, 0),
      })),
    [options],
  );
  const [level, setLevel] = useState<string>(levels[0]?.id ?? "");
  const subjects = options.filter((o) => o.levelId === level);
  const [subject, setSubject] = useState<string>("");
  const available = subject ? (subjects.find((s) => s.subjectId === subject)?.n ?? 0) : subjects.reduce((s, o) => s + o.n, 0);
  const [count, setCount] = useState(10);
  const [pace, setPace] = useState(45);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/exams/custom", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ levelId: level || null, subjectId: subject || null, count, secondsPerQuestion: pace, locale }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && data.attemptId) return router.push(`/${locale}/exams/attempt/${data.attemptId}`);
    setBusy(false);
    setError(data.error === "invalid" ? t.notEnough : data.error === "max_attempts" ? t.quizLimit : data.error === "unauthorized" ? t.loginToStart : t.notOpen);
  };

  const pill = (on: boolean) => cn("rounded-2xl border-2 px-4 py-2.5 text-sm font-semibold transition", on ? "border-primary bg-secondary text-primary" : "border-border bg-card hover:border-primary/40");

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t.quizLevel}</legend>
        <div className="flex flex-wrap gap-2">
          {levels.map((l) => (
            <button key={l.id} type="button" onClick={() => (setLevel(l.id), setSubject(""))} className={pill(level === l.id)}>
              {l.name} <span className="font-normal opacity-60">({formatNumber(l.n, locale)})</span>
            </button>
          ))}
        </div>
      </fieldset>
      {subjects.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{t.quizSubject}</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setSubject("")} className={pill(subject === "")}>
              {t.all}
            </button>
            {subjects.map((s) => (
              <button key={s.subjectId} type="button" onClick={() => setSubject(s.subjectId)} className={pill(subject === s.subjectId)}>
                {s.subjectName} <span className="font-normal opacity-60">({formatNumber(s.n, locale)})</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid gap-6 sm:grid-cols-2">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{t.quizCount}</legend>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((n) => (
              <button key={n} type="button" onClick={() => setCount(n)} disabled={n > available && n !== SIZES[0]} className={cn(pill(count === n), "disabled:opacity-40")}>
                {formatNumber(n, locale)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{t.quizPace}</legend>
          <div className="flex flex-wrap gap-2">
            {PACES.map((s) => (
              <button key={s} type="button" onClick={() => setPace(s)} className={pill(pace === s)}>
                {formatNumber(s, locale)} {t.seconds}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-sm text-muted-foreground">
          {formatNumber(available, locale)} {t.available} · {formatNumber(Math.ceil((Math.min(count, available) * pace) / 60), locale)} {t.minutes}
        </p>
        <button type="button" onClick={start} disabled={busy || available < 5} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-50">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Shuffle className="size-4" />} {busy ? t.starting : t.startQuiz}
        </button>
      </div>
      {error && <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
