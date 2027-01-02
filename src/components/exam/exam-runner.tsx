"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  LayoutGrid,
  Lock,
  Loader2,
  Maximize,
  Minimize,
  Rows3,
  Square,
  WifiOff, XCircle } from "@/components/icons";
import { useAccount } from "@/components/account/account-provider";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import type { AnswerResponse, QuestionDisplay } from "@/lib/db/schema";
import { formatDuration } from "@/lib/exam/format";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { InlineText } from "@/components/content/math";
import { Overlay } from "@/components/ui/sheet";
import { optionLetter, qLang, tfText } from "@/lib/exam/labels";
import { gapCount } from "@/lib/exam/blanks";
import { GapArea, hasGapArea, OrderList } from "./gaps";
import { CancelExam } from "./cancel-exam";
import { useMarkExamRunning } from "./running";
import { cn } from "@/lib/utils";

type Q = {
  id: string;
  type: string;
  /** The Markdown source: tells where the gaps are (the rendered stem is in `stems`). */
  stem: string;
  display: QuestionDisplay | null;
  marks: number;
  partLabel: string | null;
  parentId: string | null;
  options: { id: string; text: string }[];
  choices?: string[];
  response: AnswerResponse | null;
  timeSpentMs: number;
  flagged: boolean;
  /** The question's language: option letters and gap labels follow it. */
  language?: string;
};

type Props = {
  locale: Locale;
  t: Dict["exams"];
  attemptId: string;
  /** A guest attempt (no account): API calls identify by the guest cookie. */
  guest?: boolean;
  title: string;
  live: boolean;
  /** Where the learner goes after calling the exam off. */
  back: string;
  negative: boolean;
  /** Single-answer questions whose answer can't change once given (BCS rules). */
  locked?: string[];
  expiresAt: string;
  serverNow: string;
  questions: Q[];
  stems: Record<string, ReactNode>;
  parents: Record<string, ReactNode>;
};

type Pending = { response?: AnswerResponse | null; timeSpentMs?: number; flagged?: boolean };

const OPTION_TYPES = new Set(["mcq_single", "mcq_multi", "true_false"]);
const LONG_TYPES = new Set(["written", "comprehension", "creative"]);
const VIEW_KEY = "nd-exam-view";

const storageKey = (attemptId: string) => `nd_attempt_${attemptId}`;
const guestHeader = (guest?: boolean): Record<string, string> => (guest ? { "x-exam-guest": "1" } : {});

/*
 * Exam runner. The server's clock decides; this timer only shows it.
 * - Answers, time per question and "review later" flags autosave in small batches and are mirrored
 *   to localStorage, so a dropped connection loses nothing.
 * - Time is counted only while the tab is visible and only for the question on screen.
 * - Question palette, one-at-a-time or all-at-once view, keyboard shortcuts, full screen.
 */
export function ExamRunner(p: Props) {
  useMarkExamRunning();
  const { t, locale } = p;
  const bn = locale === "bn";
  const deadline = new Date(p.expiresAt).getTime();
  const me = useAccount().user?.id ?? null;
  // Disha's own store on this device closes too, without waiting for the server's word.
  useEffect(() => {
    if (me) void import("@/lib/browser/disha-local").then((m) => m.examRuns(me, deadline)).catch(() => {});
  }, [me, deadline]);
  const skew = useRef(0);
  const [now, setNow] = useState(() => new Date(p.serverNow).getTime());

  const lockedIds = useMemo(() => new Set(p.locked ?? []), [p.locked]);
  const answersRef = useRef<Record<string, AnswerResponse | null>>({});
  const [answers, setAnswers] = useState<Record<string, AnswerResponse | null>>(() => Object.fromEntries(p.questions.map((q) => [q.id, q.response])));
  const [flags, setFlags] = useState<Record<string, boolean>>(() => Object.fromEntries(p.questions.map((q) => [q.id, q.flagged])));
  const times = useRef<Record<string, number>>(Object.fromEntries(p.questions.map((q) => [q.id, q.timeSpentMs])));
  const pending = useRef<Record<string, Pending>>({});
  const [pendingCount, setPendingCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

  const [current, setCurrent] = useState(0);
  const [mode, setMode] = useState<"one" | "all">("one");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  const [confirming, setConfirming] = useState(false);
  const closeConfirm = useCallback(() => setConfirming(false), []);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const submittedRef = useRef(false);
  const warned = useRef<{ five: boolean; one: boolean }>({ five: false, one: false });
  const activeQ = useRef<string | null>(p.questions[0]?.id ?? null);
  const lastTick = useRef<number>(0);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const q = p.questions[current];
  const total = p.questions.length;

  /* ---------------------------------------------------------------- persistence */

  const persistLocal = useCallback(() => {
    try {
      localStorage.setItem(storageKey(p.attemptId), JSON.stringify(pending.current));
    } catch {
      /* storage unavailable */
    }
  }, [p.attemptId]);

  const queue = useCallback(
    (id: string, patch: Pending) => {
      pending.current[id] = { ...pending.current[id], ...patch };
      setPendingCount(Object.keys(pending.current).length);
      persistLocal();
    },
    [persistLocal],
  );

  const flush = useCallback(async () => {
    const entries = Object.entries(pending.current);
    if (entries.length === 0 || !navigator.onLine) return true;
    setSaving(true);
    const items = entries.map(([questionId, v]) => ({ questionId, ...v }));
    const res = await fetch(`/api/attempts/${p.attemptId}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json", ...guestHeader(p.guest) },
      body: JSON.stringify({ items }),
    }).catch(() => null);
    setSaving(false);
    if (!res?.ok) return false;
    // Drop only what was sent; newer edits made during the request stay queued.
    for (const [id, v] of entries) if (pending.current[id] === v) delete pending.current[id];
    setPendingCount(Object.keys(pending.current).length);
    persistLocal();
    return true;
  }, [p.attemptId, p.guest, persistLocal]);

  // Restore unsynced local work (after hydration — the server can't see it).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(p.attemptId)) ?? "null") as Record<string, Pending> | null;
      if (saved && typeof saved === "object") {
        pending.current = saved;
        const restoredAnswers: Record<string, AnswerResponse | null> = {};
        const restoredFlags: Record<string, boolean> = {};
        for (const [id, v] of Object.entries(saved)) {
          if (v.response !== undefined) restoredAnswers[id] = v.response;
          if (typeof v.flagged === "boolean") restoredFlags[id] = v.flagged;
          if (typeof v.timeSpentMs === "number") times.current[id] = Math.max(times.current[id] ?? 0, v.timeSpentMs);
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAnswers((a) => ({ ...a, ...restoredAnswers }));
        setFlags((f) => ({ ...f, ...restoredFlags }));
        setPendingCount(Object.keys(saved).length);
      }
      const v = localStorage.getItem(VIEW_KEY);
      if (v === "all" || v === "one") setMode(v);
    } catch {
      /* storage unavailable */
    }
  }, [p.attemptId]);

  /* ---------------------------------------------------------------- submit */

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    await flush();
    await fetch(`/api/attempts/${p.attemptId}/submit`, { method: "POST", headers: guestHeader(p.guest) }).catch(() => null);
    try {
      localStorage.removeItem(storageKey(p.attemptId));
    } catch {
      /* ignore */
    }
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    window.location.reload();
  }, [flush, p.attemptId, p.guest]);

  // Called off (never a live exam; the server says so too).
  const cancel = !p.live && (
    <CancelExam
      locale={locale}
      send={() => fetch(`/api/attempts/${p.attemptId}/cancel`, { method: "POST", headers: guestHeader(p.guest) }).catch(() => null)}
      done={() => {
        submittedRef.current = true;
        pending.current = {};
        try {
          localStorage.removeItem(storageKey(p.attemptId));
        } catch {
          /* ignore */
        }
        window.location.assign(p.back);
      }}
    />
  );

  /* ---------------------------------------------------------------- clock, time per question */

  useEffect(() => {
    skew.current = new Date(p.serverNow).getTime() - Date.now();
    lastTick.current = Date.now();
    const id = setInterval(() => {
      const nowMs = Date.now();
      // Count time for the question on screen while the tab is visible.
      if (!document.hidden && activeQ.current) {
        const qid = activeQ.current;
        times.current[qid] = (times.current[qid] ?? 0) + (nowMs - lastTick.current);
      }
      lastTick.current = nowMs;
      setNow(nowMs + skew.current);
    }, 1000);
    return () => clearInterval(id);
  }, [p.serverNow]);

  // Every 15 s, queue the time counters that changed.
  useEffect(() => {
    const id = setInterval(() => {
      for (const qq of p.questions) {
        const ms = Math.round(times.current[qq.id] ?? 0);
        if (ms > (qq.timeSpentMs ?? 0) && ms !== pending.current[qq.id]?.timeSpentMs) queue(qq.id, { timeSpentMs: ms });
      }
      void flush();
    }, 15_000);
    return () => clearInterval(id);
  }, [p.questions, queue, flush]);

  useEffect(() => {
    const left = deadline - now;
    if (left <= 0) {
      void submit();
      return;
    }
    if (left <= 60_000 && !warned.current.one) {
      warned.current.one = true;
      setToast(t.oneMinLeft);
    } else if (left <= 5 * 60_000 && left > 60_000 && !warned.current.five && deadline - new Date(p.serverNow).getTime() > 6 * 60_000) {
      warned.current.five = true;
      setToast(t.fiveMinLeft);
    }
  }, [now, deadline, submit, t, p.serverNow]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(id);
  }, [toast]);

  // Focus mode: the site's phone tab bar hides while the exam runs, so it can't cover the exam's own bottom bar.
  useEffect(() => {
    document.documentElement.dataset.focus = "exam";
    return () => {
      if (document.documentElement.dataset.focus === "exam") delete document.documentElement.dataset.focus;
    };
  }, []);

  // Debounced autosave of answers and flags. Every edit is already mirrored to localStorage, so
  // syncing every 2.5 s (or when the tab is hidden) loses nothing and keeps a live exam with
  // thousands of students from flooding the server with one request per click.
  useEffect(() => {
    if (pendingCount === 0) return;
    const id = setTimeout(() => void flush(), 2500);
    return () => clearTimeout(id);
  }, [pendingCount, answers, flags, flush]);
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [flush]);

  // Online again → sync. Live exams log tab switches.
  useEffect(() => {
    const log = (type: string) =>
      p.live &&
      fetch(`/api/attempts/${p.attemptId}/event`, { method: "POST", headers: { "content-type": "application/json", ...guestHeader(p.guest) }, body: JSON.stringify({ type }) }).catch(() => {});
    const on = () => {
      log("online");
      void flush();
    };
    const vis = () => {
      lastTick.current = Date.now();
      log(document.hidden ? "tab_hidden" : "tab_visible");
    };
    window.addEventListener("online", on);
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("online", on);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [flush, p.attemptId, p.guest, p.live]);

  // Ask before leaving with unsaved work.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (Object.keys(pending.current).length > 0 && !submittedRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  useEffect(() => {
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  /* ---------------------------------------------------------------- navigation */

  const go = useCallback(
    (i: number) => {
      const n = Math.max(0, Math.min(total - 1, i));
      setCurrent(n);
      activeQ.current = p.questions[n]?.id ?? null;
      setPaletteOpen(false);
      if (mode === "all") cardRefs.current[p.questions[n].id]?.scrollIntoView({ behavior: "smooth", block: "start" });
      else window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [mode, p.questions, total],
  );

  // In all-at-once view, the question nearest the top of the screen is the one being timed.
  useEffect(() => {
    if (mode !== "all") return;
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!top) return;
        const id = (top.target as HTMLElement).dataset.qid!;
        activeQ.current = id;
        setCurrent(p.questions.findIndex((x) => x.id === id));
      },
      { rootMargin: "-120px 0px -55% 0px" },
    );
    Object.values(cardRefs.current).forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [mode, p.questions]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);
  const setAnswer = useCallback(
    (id: string, response: AnswerResponse | null) => {
      // A locked answer stays as first given (the server keeps it too).
      if (lockedIds.has(id) && hasAnswer(answersRef.current[id])) return;
      setAnswers((a) => ({ ...a, [id]: response }));
      queue(id, { response, timeSpentMs: Math.round(times.current[id] ?? 0) });
    },
    [queue, lockedIds],
  );
  const toggleFlag = useCallback(
    (id: string) => {
      const next = !flags[id];
      setFlags((f) => ({ ...f, [id]: next }));
      queue(id, { flagged: next });
    },
    [flags, queue],
  );

  // Keyboard: 1–8 / A–H choose, ← → move, F flag (ignored while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      // An option that was just clicked has the focus: that is no writing, the keys go on working.
      const option = el instanceof HTMLInputElement && /^(radio|checkbox)$/.test(el.type);
      if (el.isContentEditable || (!option && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (confirming) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        // Without this the browser would move the choice to the next option (up and down still do).
        if (option) e.preventDefault();
        return go(current + (e.key === "ArrowRight" ? 1 : -1));
      }
      if (e.key.toLowerCase() === "f") return toggleFlag(q.id);
      if (!OPTION_TYPES.has(q.type)) return;
      const idx = /^[1-8]$/.test(e.key) ? Number(e.key) - 1 : "ABCDEFGH".indexOf(e.key.toUpperCase());
      const opt = q.options[idx];
      if (!opt) return;
      const chosen = answers[q.id] && "optionIds" in answers[q.id]! ? (answers[q.id] as { optionIds: string[] }).optionIds : [];
      const multi = q.type === "mcq_multi";
      setAnswer(q.id, { optionIds: multi ? (chosen.includes(opt.id) ? chosen.filter((x) => x !== opt.id) : [...chosen, opt.id]) : [opt.id] });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, q, answers, go, toggleFlag, setAnswer, confirming]);

  /* ---------------------------------------------------------------- derived */

  const left = Math.max(0, Math.floor((deadline - now) / 1000));
  const clock = formatNumber(formatDuration(left * 1000), locale);
  // A question with several blanks counts as answered only when every blank is filled; partly filled ones are shown apart.
  const fill = useMemo(() => new Map(p.questions.map((x) => [x.id, filled(x, answers[x.id])])), [p.questions, answers]);
  const answeredIds = useMemo(() => new Set(p.questions.filter((x) => fill.get(x.id) === "all").map((x) => x.id)), [p.questions, fill]);
  const partIds = p.questions.filter((x) => fill.get(x.id) === "part").map((x) => x.id);
  const flaggedIds = p.questions.filter((x) => flags[x.id]).map((x) => x.id);
  const unanswered = p.questions.map((x, i) => (answeredIds.has(x.id) ? -1 : i)).filter((i) => i >= 0);
  const progress = Math.round((answeredIds.size / Math.max(total, 1)) * 100);
  const danger = left < 60;
  const warn = !danger && left < 5 * 60;
  const firstOfParent = p.questions.map((x, i) => !!x.parentId && x.parentId !== p.questions[i - 1]?.parentId);
  const label = (x: Q, i: number) => (x.partLabel ? `${formatNumber(i + 1, locale)} (${x.partLabel})` : formatNumber(i + 1, locale));

  const toggleFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* not allowed */
    }
  };
  const switchMode = (m: "one" | "all") => {
    setMode(m);
    try {
      localStorage.setItem(VIEW_KEY, m);
    } catch {
      /* ignore */
    }
    if (m === "all") setTimeout(() => cardRefs.current[p.questions[current].id]?.scrollIntoView({ block: "start" }), 50);
  };

  const card = (x: Q, i: number) => (
    <section
      key={x.id}
      data-qid={x.id}
      ref={(el) => {
        cardRefs.current[x.id] = el;
      }}
      className="flex scroll-mt-36 flex-col gap-3"
      aria-label={`${t.question} ${label(x, i)}`}
    >
      {(mode === "one" ? !!x.parentId : firstOfParent[i]) && x.parentId && (
        <div className="rounded-3xl border border-accent/40 bg-accent-soft p-5">{p.parents[x.parentId]}</div>
      )}
      <div className={cn("rounded-3xl border bg-card p-5 shadow-soft sm:p-6", flags[x.id] ? "border-warning/60" : "border-border")}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="inline-flex items-center gap-2">
            <span className="grid h-8 min-w-8 place-items-center rounded-xl bg-primary px-2 font-semibold text-primary-foreground">{label(x, i)}</span>
            <span className="text-muted-foreground">
              {formatNumber(x.marks, locale)} {t.marks}
            </span>
          </span>
          <button
            type="button"
            onClick={() => toggleFlag(x.id)}
            aria-pressed={!!flags[x.id]}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition",
              flags[x.id] ? "border-warning bg-warning-soft text-warning" : "border-border text-muted-foreground hover:text-warning",
            )}
          >
            <Flag className="size-3.5" /> {flags[x.id] ? t.flagged : t.flag}
          </button>
        </div>
        {hasGapArea(x) ? (
          <div className="text-[1.05rem]">
            <GapArea q={x} stem={p.stems[x.id]} value={answers[x.id]} onChange={(r) => setAnswer(x.id, r)} bn={qLang(x.language, locale) === "bn"} t={t.gaps} disabled={lockedIds.has(x.id) && hasAnswer(answers[x.id])} />
          </div>
        ) : (
          <>
            <div className="text-[1.05rem]">{p.stems[x.id]}</div>
            <div className="mt-5">
              {x.type === "matching" && x.display?.kind === "order" ? (
                <OrderList options={x.options} value={answers[x.id]} onChange={(r) => setAnswer(x.id, r)} t={t.gaps} disabled={lockedIds.has(x.id) && hasAnswer(answers[x.id])} />
              ) : (
                <AnswerInput q={x} value={answers[x.id]} onChange={(r) => setAnswer(x.id, r)} t={t} bn={bn} disabled={lockedIds.has(x.id) && hasAnswer(answers[x.id])} />
              )}
            </div>
          </>
        )}
        {lockedIds.has(x.id) && hasAnswer(answers[x.id]) ? (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Lock className="size-3.5" /> {t.answerLocked}
          </p>
        ) : hasAnswer(answers[x.id]) && (
          <button type="button" onClick={() => setAnswer(x.id, null)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-danger">
            <Eraser className="size-3.5" /> {t.clear}
          </button>
        )}
      </div>
    </section>
  );

  const barCell = "flex h-[calc(3.75rem+env(safe-area-inset-bottom))] min-w-0 flex-col items-center justify-center gap-0.5 pb-[env(safe-area-inset-bottom)] text-[12px] font-semibold transition";
  const palette = (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
        {p.questions.map((x, i) => {
          const done = answeredIds.has(x.id);
          const part = fill.get(x.id) === "part";
          const flagged = !!flags[x.id];
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`${t.question} ${label(x, i)}`}
              aria-current={i === current ? "step" : undefined}
              className={cn(
                "relative grid h-10 place-items-center rounded-xl border text-sm font-semibold tabular-nums transition",
                done ? "border-primary bg-primary text-primary-foreground" : part ? "border-primary bg-[linear-gradient(135deg,var(--primary)_50%,var(--card)_50%)] text-foreground" : "border-border bg-card",
                i === current && "ring-2 ring-accent ring-offset-2 ring-offset-card",
              )}
            >
              {x.partLabel ?? formatNumber(i + 1, locale)}
              {flagged && <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-card bg-warning" />}
            </button>
          );
        })}
      </div>
      <ul className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded bg-primary" /> {t.answeredLabel} ({formatNumber(answeredIds.size, locale)})
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-border bg-card" /> {t.notAnswered} ({formatNumber(total - answeredIds.size - partIds.length, locale)})
        </li>
        {partIds.length > 0 && (
          <li className="flex items-center gap-1.5">
            <span className="size-3 rounded border border-primary bg-[linear-gradient(135deg,var(--primary)_50%,var(--card)_50%)]" /> {t.partlyAnswered} ({formatNumber(partIds.length, locale)})
          </li>
        )}
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-full bg-warning" /> {t.flagged} ({formatNumber(flaggedIds.length, locale)})
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded ring-2 ring-accent" /> {t.current}
        </li>
      </ul>
      <p className="hidden text-xs leading-relaxed text-muted-foreground lg:block">{t.shortcuts}</p>
    </div>
  );

  return (
    <div className="min-h-dvh bg-surface pb-28">
      {/* -------- top bar */}
      <div className="sticky top-(--header-h) z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base text-brand-deep sm:text-lg">{p.title}</p>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
              </div>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {formatNumber(answeredIds.size, locale)}/{formatNumber(total, locale)}
              </span>
            </div>
          </div>
          <span className="hidden items-center gap-1 text-xs text-muted-foreground md:inline-flex">
            {!online ? (
              <>
                <WifiOff className="size-4 text-warning" /> {t.offline}
              </>
            ) : saving || pendingCount > 0 ? (
              <>
                <Loader2 className="size-3.5 animate-spin" /> {t.saving}
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4 text-success" /> {t.saved}
              </>
            )}
          </span>
          {!online && <WifiOff className="size-5 text-warning md:hidden" aria-label={t.offline} />}
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold tabular-nums transition",
              danger ? "animate-pulse bg-danger text-white" : warn ? "bg-warning-soft text-warning" : "bg-secondary text-primary",
            )}
            aria-label={t.timeLeft}
            role="timer"
          >
            <Clock className="size-4" /> {clock}
          </span>
          <button type="button" onClick={toggleFull} className="hidden size-9 place-items-center rounded-xl text-muted-foreground hover:bg-muted sm:grid" aria-label={full ? t.exitFullscreen : t.fullscreen} title={full ? t.exitFullscreen : t.fullscreen}>
            {full ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
          </button>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-3 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
            <div className="inline-flex rounded-xl border border-border bg-card p-0.5 text-[13px] font-medium max-lg:flex-1 max-lg:[&>button]:h-9 max-lg:[&>button]:flex-1 max-lg:[&>button]:justify-center" role="group">
              <button type="button" onClick={() => switchMode("one")} aria-pressed={mode === "one"} className={cn("inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5", mode === "one" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
                <Square className="size-3.5" /> {t.oneByOne}
              </button>
              <button type="button" onClick={() => switchMode("all")} aria-pressed={mode === "all"} className={cn("inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5", mode === "all" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
                <Rows3 className="size-3.5" /> {t.allAtOnce}
              </button>
            </div>
            <span className="ml-auto shrink-0 text-sm font-semibold tabular-nums text-muted-foreground">
              {formatNumber(current + 1, locale)} / {formatNumber(total, locale)}
            </span>
            {p.negative && (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2.5 py-1 text-xs font-medium text-danger">
                <AlertTriangle className="size-3.5" /> {t.negativeMarking}
              </span>
            )}
          </div>

          {mode === "one" ? (
            <>
              {card(q, current)}
              {/* Phones have these two in the bar at the bottom. */}
              <div className="mt-5 hidden items-center justify-between gap-3 lg:flex">
                <button type="button" onClick={() => go(current - 1)} disabled={current === 0} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold disabled:opacity-40">
                  <ChevronLeft className="size-4" /> {t.prev}
                </button>
                <button type="button" onClick={() => go(current + 1)} disabled={current >= total - 1} className="inline-flex items-center gap-1.5 rounded-full bg-go px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
                  {t.next} <ChevronRight className="size-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-5">{p.questions.map((x, i) => card(x, i))}</div>
          )}
          {cancel && <div className="mt-6 flex justify-center lg:hidden">{cancel}</div>}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-36 rounded-3xl border border-border bg-card p-4 shadow-soft">
            <p className="mb-3 font-semibold">{t.palette}</p>
            {palette}
            <button type="button" onClick={() => setConfirming(true)} className="mt-4 w-full rounded-full bg-warning py-2.5 font-semibold text-background">
              {t.submit}
            </button>
            {cancel && <div className="mt-2 flex justify-center">{cancel}</div>}
          </div>
        </aside>
      </div>

      {/* -------- bottom bar (phones/tablets) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur lg:hidden">
        {/* Like the site's other bottom bars: equal cells, each the bar's full height. On the last question submit takes the place of "next". */}
        <div className={cn("mx-auto grid max-w-3xl", mode === "one" ? "grid-cols-4" : "grid-cols-2")}>
          {mode === "one" && (
            <button type="button" onClick={() => go(current - 1)} disabled={current === 0} className={cn(barCell, "text-foreground active:bg-muted disabled:text-muted-foreground/50")}>
              <ChevronLeft className="size-6" /> {t.prev}
            </button>
          )}
          <button type="button" onClick={() => setPaletteOpen(true)} className={cn(barCell, "border-x border-border text-foreground active:bg-muted", mode === "all" && "border-l-0")}>
            <span className="relative">
              <LayoutGrid className="size-6" />
              {flaggedIds.length > 0 && <span className="absolute -right-3 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-warning px-1 text-[11px] text-background">{formatNumber(flaggedIds.length, locale)}</span>}
            </span>
            <span className="max-w-full truncate px-1">{t.palette}</span>
          </button>
          <button type="button" onClick={() => setConfirming(true)} className={cn(barCell, "bg-warning text-background active:opacity-90", mode === "one" && current >= total - 1 && "col-span-2")}>
            <CheckCircle2 className="size-6" /> {t.submit}
          </button>
          {mode === "one" && current < total - 1 && (
            <button type="button" onClick={() => go(current + 1)} className={cn(barCell, "bg-go text-white active:opacity-90")}>
              <ChevronRight className="size-6" /> {t.next}
            </button>
          )}
        </div>
      </div>

      <Overlay open={paletteOpen} onClose={closePalette} side="bottom" title={t.palette} closeLabel={t.keepGoing} hideFrom="lg" bodyClassName="p-5">
        {palette}
      </Overlay>

      <Overlay open={confirming} onClose={closeConfirm} side="center" closeLabel={t.keepGoing} z={70} bodyClassName="p-6">
            <h2 className="text-2xl text-brand-deep">{t.submitSummary}</h2>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-secondary p-3">
                <p className="font-display text-2xl text-primary">{formatNumber(answeredIds.size, locale)}</p>
                <p className="text-xs text-muted-foreground">{t.answeredLabel}</p>
              </div>
              <div className="rounded-2xl bg-muted p-3">
                <p className="font-display text-2xl">{formatNumber(unanswered.length, locale)}</p>
                <p className="text-xs text-muted-foreground">{t.notAnswered}</p>
              </div>
              <div className="rounded-2xl bg-warning-soft p-3">
                <p className="font-display text-2xl text-warning">{formatNumber(flaggedIds.length, locale)}</p>
                <p className="text-xs text-muted-foreground">{t.flagged}</p>
              </div>
            </div>
            {unanswered.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-muted-foreground">
                  {formatNumber(unanswered.length, locale)} {t.unansweredWarn}:
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {unanswered.slice(0, 30).map((i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setConfirming(false);
                        go(i);
                      }}
                      className="grid h-8 min-w-8 place-items-center rounded-lg border border-border px-2 text-sm font-semibold"
                    >
                      {formatNumber(i + 1, locale)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <p className="mt-4 text-sm text-muted-foreground">{t.confirmSubmit}</p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirming(false)} className="flex-1 rounded-full border border-border py-2.5 font-semibold">
                {t.keepGoing}
              </button>
              <button type="button" onClick={submit} disabled={submitting} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-warning py-2.5 font-semibold text-background disabled:opacity-60">
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {submitting ? t.submitting : t.submit}
              </button>
            </div>
      </Overlay>

      {toast && (
        // Above the bottom bar (phones) or at the bottom (computers): never over the timer at the top.
        <div role="status" className="animate-menu-in fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[65] mx-auto max-w-sm rounded-2xl bg-foreground px-4 py-3 text-center text-sm font-semibold text-background shadow-float lg:bottom-6">
          {toast}
        </div>
      )}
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

/** "all", "part" (some blanks filled) or "none". */
function filled(q: Q, r: AnswerResponse | null | undefined): "all" | "part" | "none" {
  if (!hasAnswer(r)) return "none";
  if (r && "blanks" in r) {
    const need = Math.max(1, gapCount(q.stem, q.display));
    const got = r.blanks.slice(0, need).filter((b) => b.trim() !== "").length;
    return got >= need ? "all" : "part";
  }
  return "all";
}

function hasAnswer(r: AnswerResponse | null | undefined): boolean {
  if (!r) return false;
  if ("optionIds" in r) return r.optionIds.length > 0;
  if ("text" in r) return r.text.trim() !== "";
  if ("value" in r) return r.value.trim() !== "";
  if ("blanks" in r) return r.blanks.some((b) => b.trim() !== "");
  return Object.keys(r.pairs).length > 0;
}

function AnswerInput({ q, value, onChange, t, bn, disabled }: { q: Q; value: AnswerResponse | null | undefined; onChange: (r: AnswerResponse) => void; t: Dict["exams"]; bn: boolean; disabled?: boolean }) {
  if (q.type === "matching") {
    const pairs = value && "pairs" in value ? value.pairs : {};
    return (
      <div className="flex flex-col gap-2">
        {q.options.map((o) => (
          <label key={o.id} className="flex flex-col gap-1.5 rounded-2xl border border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <span><InlineText text={o.text} /></span>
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

  if (q.type === "true_false") {
    // True / false: two large buttons side by side, in the question's language.
    const chosen = value && "optionIds" in value ? value.optionIds : [];
    return (
      <div className="grid grid-cols-2 gap-3" role="radiogroup">
        {q.options.map((o) => {
          const on = chosen.includes(o.id);
          const yes = o.text === "true";
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => onChange({ optionIds: [o.id] })}
              className={cn(
                "flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-3xl border-2 text-lg font-bold transition active:scale-[0.98]",
                on ? (yes ? "border-success bg-success-soft text-success" : "border-danger bg-danger-soft text-danger") : "border-border hover:bg-muted/50",
                disabled && "opacity-60",
              )}
            >
              {yes ? <CheckCircle2 className="size-6" /> : <XCircle className="size-6" />}
              {tfText(o.text, q.language, bn ? "bn" : "en")}
            </button>
          );
        })}
      </div>
    );
  }

  if (OPTION_TYPES.has(q.type)) {
    const chosen = value && "optionIds" in value ? value.optionIds : [];
    const multi = q.type === "mcq_multi";
    return (
      <div className="flex flex-col gap-2.5" role={multi ? "group" : "radiogroup"}>
        {multi && <p className="text-sm font-medium text-muted-foreground">{t.multiHint}</p>}
        {q.options.map((o, i) => {
          const on = chosen.includes(o.id);
          const text = o.text;
          return (
            <label
              key={o.id}
              className={cn(
                "group flex items-center gap-3 rounded-2xl border-2 px-3 py-3 transition",
                disabled ? "cursor-default" : "cursor-pointer active:scale-[0.99]",
                on ? "border-primary bg-secondary" : disabled ? "border-border opacity-60" : "border-border hover:bg-muted/50",
              )}
            >
              <input
                type={multi ? "checkbox" : "radio"}
                name={q.id}
                checked={on}
                disabled={disabled}
                onChange={() => onChange({ optionIds: multi ? (on ? chosen.filter((x) => x !== o.id) : [...chosen, o.id]) : [o.id] })}
                className="sr-only"
              />
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-xl border text-sm font-bold transition",
                  on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground",
                )}
                aria-hidden
              >
                {optionLetter(i, q.language, bn ? "bn" : "en")}
              </span>
              <span className="flex-1"><InlineText text={text} /></span>
              {on && <CheckCircle2 className="size-5 shrink-0 text-primary" />}
            </label>
          );
        })}
      </div>
    );
  }

  const text = value && "text" in value ? value.text : value && "value" in value ? value.value : "";
  if (q.type === "numeric") {
    return (
      <input
        inputMode="decimal"
        value={text}
        onChange={(e) => onChange({ value: e.target.value })}
        className="w-full rounded-2xl border-2 sm:max-w-xs border-border bg-background px-4 py-3 text-lg tabular-nums focus:border-primary"
        aria-label={t.yourAnswer}
        placeholder="০"
      />
    );
  }
  const long = LONG_TYPES.has(q.type);
  return (
    <textarea
      value={text}
      onChange={(e) => onChange({ text: e.target.value })}
      rows={long ? 8 : 2}
      placeholder={t.yourAnswer}
      className="w-full rounded-2xl border-2 border-border bg-background px-4 py-3 leading-relaxed focus:border-primary"
    />
  );
}
