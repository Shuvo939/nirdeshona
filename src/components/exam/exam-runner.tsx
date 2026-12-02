"use client";

import { CheckCircle2, Clock, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import type { AnswerResponse } from "@/lib/db/schema";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

type Q = {
  id: string;
  type: string;
  marks: number;
  partLabel: string | null;
  parentId: string | null;
  options: { id: string; text: string }[];
  choices?: string[];
  response: AnswerResponse | null;
};

type Props = {
  locale: Locale;
  t: Dict["exams"];
  attemptId: string;
  title: string;
  live: boolean;
  expiresAt: string;
  serverNow: string;
  questions: Q[];
  stems: Record<string, ReactNode>;
  parents: Record<string, ReactNode>;
};

const OPTION_TYPES = new Set(["mcq_single", "mcq_multi", "true_false"]);
const LONG_TYPES = new Set(["written", "comprehension", "creative"]);

function storageKey(attemptId: string) {
  return `nd_attempt_${attemptId}`;
}

/*
 * Exam runner: the server's clock decides; this timer only shows it.
 * Answers autosave (debounced) and are mirrored to localStorage so a dropped
 * connection loses nothing; they sync again when the browser is back online.
 */
export function ExamRunner(p: Props) {
  const { t, locale } = p;
  const skew = useRef(0); // server clock − browser clock, measured on mount
  const deadline = new Date(p.expiresAt).getTime();
  const [now, setNow] = useState(() => new Date(p.serverNow).getTime());
  const [answers, setAnswers] = useState<Record<string, AnswerResponse | null>>(() => Object.fromEntries(p.questions.map((q) => [q.id, q.response])));
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittedRef = useRef(false);

  // Restore unsynced local answers.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(p.attemptId)) ?? "null") as Record<string, AnswerResponse> | null;
      if (saved) {
        // Restoring from storage after hydration is intentional (the server can't see it).
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAnswers((a) => ({ ...a, ...saved }));
        setDirty(new Set(Object.keys(saved)));
      }
    } catch {
      /* storage unavailable */
    }
  }, [p.attemptId]);

  const flush = useCallback(async () => {
    if (dirty.size === 0 || !navigator.onLine) return true;
    setSaving(true);
    const ids = [...dirty];
    let ok = true;
    for (const id of ids) {
      const response = answers[id];
      if (!response) continue;
      const res = await fetch(`/api/attempts/${p.attemptId}/answer`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ questionId: id, response }),
      }).catch(() => null);
      if (res?.ok) {
        setDirty((d) => {
          const n = new Set(d);
          n.delete(id);
          return n;
        });
      } else ok = false;
    }
    setSaving(false);
    if (ok) {
      try {
        localStorage.removeItem(storageKey(p.attemptId));
      } catch {}
    }
    return ok;
  }, [answers, dirty, p.attemptId]);

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    await flush();
    await fetch(`/api/attempts/${p.attemptId}/submit`, { method: "POST" }).catch(() => null);
    try {
      localStorage.removeItem(storageKey(p.attemptId));
    } catch {}
    window.location.reload();
  }, [flush, p.attemptId]);

  // Clock + auto-submit at zero.
  useEffect(() => {
    skew.current = new Date(p.serverNow).getTime() - Date.now();
    const id = setInterval(() => setNow(Date.now() + skew.current), 1000);
    return () => clearInterval(id);
  }, [p.serverNow]);
  useEffect(() => {
    if (now >= deadline) void submit();
  }, [now, deadline, submit]);

  // Debounced autosave.
  useEffect(() => {
    if (dirty.size === 0) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 900);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [dirty, answers, flush]);

  // Online/offline + live-exam activity log.
  useEffect(() => {
    const log = (type: string) =>
      p.live &&
      fetch(`/api/attempts/${p.attemptId}/event`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type }) }).catch(() => {});
    const on = () => {
      log("online");
      void flush();
    };
    const vis = () => log(document.hidden ? "tab_hidden" : "tab_visible");
    window.addEventListener("online", on);
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("online", on);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [flush, p.attemptId, p.live]);

  function setAnswer(id: string, response: AnswerResponse) {
    setAnswers((a) => {
      const next = { ...a, [id]: response };
      try {
        const pending = Object.fromEntries([...dirty, id].map((k) => [k, next[k]]));
        localStorage.setItem(storageKey(p.attemptId), JSON.stringify(pending));
      } catch {}
      return next;
    });
    setDirty((d) => new Set(d).add(id));
  }

  const left = Math.max(0, Math.floor((deadline - now) / 1000));
  const mm = formatNumber(String(Math.floor(left / 60)).padStart(2, "0"), locale);
  const ss = formatNumber(String(left % 60).padStart(2, "0"), locale);
  const answered = p.questions.filter((q) => hasAnswer(answers[q.id])).length;
  const firstOfParent = p.questions.map((q, i) => !!q.parentId && q.parentId !== p.questions[i - 1]?.parentId);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-28 pt-6">
      <div className="sticky top-16 z-30 -mx-4 mb-6 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
        <h1 className="truncate text-lg font-bold">{p.title}</h1>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          {!online ? (
            <span className="inline-flex items-center gap-1 text-warning">
              <WifiOff className="size-4" />
              <span className="hidden sm:inline">{t.offline}</span>
            </span>
          ) : (
            <span className="hidden items-center gap-1 text-muted-foreground sm:inline-flex">
              {saving || dirty.size > 0 ? t.saving : <><CheckCircle2 className="size-4 text-success" /> {t.saved}</>}
            </span>
          )}
          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold tabular-nums ${left < 60 ? "bg-danger-soft text-danger" : "bg-secondary text-primary"}`} aria-label={t.timeLeft}>
            <Clock className="size-4" /> {mm}:{ss}
          </span>
        </div>
      </div>

      <ol className="flex flex-col gap-5">
        {p.questions.map((q, i) => {
          const showParent = firstOfParent[i];
          return (
            <li key={q.id} className="flex flex-col gap-3">
              {showParent && <div className="rounded-3xl border border-accent/40 bg-accent-soft p-5">{p.parents[q.parentId!]}</div>}
              <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-2 flex items-start justify-between gap-3 text-sm text-muted-foreground">
                  <span className="font-semibold text-primary">{q.partLabel ? `${q.partLabel})` : `${formatNumber(i + 1, locale)}.`}</span>
                  <span>
                    {formatNumber(q.marks, locale)} {t.marks}
                  </span>
                </div>
                {p.stems[q.id]}
                <div className="mt-4">
                  <AnswerInput q={q} value={answers[q.id]} onChange={(r) => setAnswer(q.id, r)} t={t} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <span className="text-sm text-muted-foreground">
            {formatNumber(answered, locale)}/{formatNumber(p.questions.length, locale)}
          </span>
          {confirming ? (
            <div className="flex items-center gap-2">
              <span className="hidden text-sm sm:inline">{t.confirmSubmit}</span>
              <button type="button" onClick={() => setConfirming(false)} className="rounded-full border border-border px-4 py-2 text-sm">
                ✕
              </button>
              <button type="button" onClick={submit} disabled={submitting} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
                {submitting ? t.submitting : t.submit}
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground">
              {t.submit}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

function hasAnswer(r: AnswerResponse | null | undefined): boolean {
  if (!r) return false;
  if ("optionIds" in r) return r.optionIds.length > 0;
  if ("text" in r) return r.text.trim() !== "";
  if ("value" in r) return r.value.trim() !== "";
  if ("blanks" in r) return r.blanks.some((b) => b.trim() !== "");
  return Object.keys(r.pairs).length > 0;
}

function AnswerInput({ q, value, onChange, t }: { q: Q; value: AnswerResponse | null | undefined; onChange: (r: AnswerResponse) => void; t: Dict["exams"] }) {
  if (q.type === "matching") {
    const pairs = value && "pairs" in value ? value.pairs : {};
    return (
      <div className="flex flex-col gap-2">
        {q.options.map((o) => (
          <label key={o.id} className="flex flex-col gap-1.5 rounded-2xl border border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span>{o.text}</span>
            <select
              value={pairs[o.id] ?? ""}
              onChange={(e) => onChange({ pairs: { ...pairs, [o.id]: e.target.value } })}
              className="rounded-xl border border-border bg-background px-3 py-2 sm:w-56"
            >
              <option value="">—</option>
              {(q.choices ?? []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    );
  }

  if (OPTION_TYPES.has(q.type)) {
    const chosen = value && "optionIds" in value ? value.optionIds : [];
    const multi = q.type === "mcq_multi";
    return (
      <div className="flex flex-col gap-2" role={multi ? "group" : "radiogroup"}>
        {q.options.map((o) => {
          const on = chosen.includes(o.id);
          return (
            <label key={o.id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition ${on ? "border-primary bg-secondary" : "border-border hover:bg-muted"}`}>
              <input
                type={multi ? "checkbox" : "radio"}
                name={q.id}
                checked={on}
                onChange={() => onChange({ optionIds: multi ? (on ? chosen.filter((x) => x !== o.id) : [...chosen, o.id]) : [o.id] })}
                className="mt-1.5 accent-[var(--primary)]"
              />
              <span>{q.type === "true_false" ? (o.text === "true" ? t.true : o.text === "false" ? t.false : o.text) : o.text}</span>
            </label>
          );
        })}
      </div>
    );
  }

  const text = value && "text" in value ? value.text : value && "value" in value ? value.value : "";
  if (q.type === "numeric") {
    return <input inputMode="decimal" value={text} onChange={(e) => onChange({ value: e.target.value })} className="w-48 rounded-2xl border border-border bg-background px-4 py-2.5" aria-label={t.yourAnswer} />;
  }
  const long = LONG_TYPES.has(q.type);
  return (
    <textarea
      value={text}
      onChange={(e) => onChange({ text: e.target.value })}
      rows={long ? 8 : 2}
      placeholder={t.yourAnswer}
      className="w-full rounded-2xl border border-border bg-background px-4 py-3 leading-relaxed"
    />
  );
}
