"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { CancelExam } from "@/components/exam/cancel-exam";
import { useMarkExamRunning } from "@/components/exam/running";
import { ArrowLeft, ArrowRight, Bookmark, Check, CircleCheck, Clock, Loader2, RotateCcw, Share2 } from "@/components/icons";
import { PdfButton } from "@/components/pdf/pdf";
import { confirmNow } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { shareLink } from "@/components/ui/share-link";
import type { PaperMark } from "@/lib/db/schema";
import type { LearnerState } from "@/lib/course-kit/learner";
import type { PaperPart, PaperView } from "@/lib/course-kit/papers";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { CENTRE } from "@/lib/i18n/exam-centre";
import { HALL } from "@/lib/i18n/hall";
import { PARTS_TEXT } from "@/lib/i18n/parts";
import { cn } from "@/lib/utils";

import { checkChapter } from "@/lib/ict/chapter-check";

import { titleIn, useStartPaper } from "./board-check";
import { useKit } from "./kit-context";
import { useCourseMe } from "./me";
import { PartFields, PartResult, PrintPart, totalOf, touched } from "./paper-part";

type Given = Record<string, string[]>;
const btn = "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition active:scale-95 disabled:opacity-50";
const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-5";
const post = (url: string, method: string, body: unknown) => fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
const nowMs = () => Date.now();

/** The exam hall of a course: a paper of the learner's own (lib/course-kit/papers.ts), being written or with its result. The address says which one. */
export function Hall({ name, locale }: { /** The paper's name on its head. */ name: string; locale: Locale }) {
  const t = HALL[locale];
  const kit = useKit();
  const id = useSearchParams().get("id") ?? "";
  const { status, user } = useAccount();
  const [view, setView] = useState<PaperView | null>(null);
  const [state, setState] = useState<"loading" | "none" | "net">("loading");
  const load = useCallback(async () => {
    const r = await fetch(`${kit.api}/papers/${encodeURIComponent(id)}`, { cache: "no-store" }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as { paper: PaperView } | null) : null;
    if (j) setView(j.paper);
    else setState(r?.status === 404 ? "none" : "net");
  }, [kit, id]);
  useEffect(() => {
    if (status === "ready" && user) queueMicrotask(() => void (setView(null), setState("loading"), load()));
  }, [status, user, load]);

  if (view && view.id === id)
    return view.submittedAt ? <Result key={view.id} view={view} onView={setView} name={name} locale={locale} /> : <Sitting key={view.id} view={view} onView={setView} reload={load} name={name} locale={locale} />;
  if (status === "ready" && !user)
    return (
      <Note text={t.login}>
        <button type="button" onClick={() => openLogin()} className={cn(btn, "bg-foreground text-background")}>{t.loginGo}</button>
      </Note>
    );
  if (state === "none" || !id) return <Note text={t.none}><Back label={t.back} locale={locale} /></Note>;
  if (state === "net") return <Note text={t.net}><button type="button" onClick={() => (setState("loading"), void load())} className={cn(btn, "bg-foreground text-background")}>{t.retry}</button></Note>;
  return <p className={cn(card, "p-10 text-center text-muted-foreground")}><Loader2 className="mx-auto mb-2 size-6 animate-spin" />{t.loading}</p>;
}

const Note = ({ text, children }: { text: string; children: ReactNode }) => (
  <section className={cn(card, "flex flex-col items-center gap-4 p-10 text-center")}>
    <p className="text-lg font-semibold">{text}</p>
    {children}
  </section>
);

function Back({ label, locale, view }: { label: string; locale: Locale; view?: PaperView }) {
  const kit = useKit();
  // A unit's check goes back to it; everything else to the course's exams.
  const to = view?.home ? `${view.home}/test` : "tests";
  return <Link href={`/${locale}${kit.path}/${to}`} className={cn(btn, "bg-muted")}><ArrowLeft className="size-4" /> {label}</Link>;
}

/** What the paper is out of: where only some of its written questions are to be answered, those. */
function fullMarks(view: PaperView) {
  const own = view.parts.filter((p) => p.item.parts);
  const skip = view.choose && own.length > view.choose ? (own.length - view.choose) * own[0].marks : 0;
  return view.parts.reduce((s, p) => s + p.marks, 0) - skip;
}

/** Names in English are read as English; ICT's own are Bangla. */
const Name = ({ part, paper }: { part: PaperPart; /** Its title, which a real paper's questions would all repeat. */ paper: string }) => (
  <span lang={part.item.parts || part.item.mcq ? undefined : "en"}>{part.item.parts && part.res ? (part.title.startsWith(`${paper}: `) ? part.title.slice(paper.length + 2) : part.title) : part.name}</span>
);

/** The top of a paper, as a question paper has it: course, title, time and marks. */
function Head({ view, name, locale }: { view: PaperView; name: string; locale: Locale }) {
  const t = HALL[locale];
  const n = (x: number) => formatNumber(x, locale);
  const marks = fullMarks(view);
  const minutes = view.expiresAt ? Math.round((Date.parse(view.expiresAt) - Date.parse(view.startedAt)) / 60_000) : null;
  return (
    <header className="text-center">
      <p className="text-sm text-muted-foreground">{name}</p>
      <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">{titleIn(view, locale) || (view.kind === "own" ? CENTRE[locale].ownTitle : t.hall)}</h1>
      <p className="mx-auto mt-3 flex max-w-xl justify-between gap-4 border-y border-border py-2 text-[15px] font-semibold">
        <span>{minutes === null ? t.noTime : `${t.time}: ${t.minutesN.replace("{n}", n(minutes))}`}</span>
        <span>{t.full}: {n(marks)}</span>
      </p>
      {view.choose && <p className="mt-2 text-[15px] font-semibold">{PARTS_TEXT[locale].choose.replaceAll("{n}", n(view.choose))}</p>}
      {(view.asked === "first" || view.asked === "last") && <p className="mt-2 text-[15px] font-semibold">{PARTS_TEXT[locale].asked[view.asked]}</p>}
    </header>
  );
}

function Sitting({ view, onView, reload, name, locale }: { view: PaperView; onView: (v: PaperView) => void; reload: () => Promise<void>; name: string; locale: Locale }) {
  const t = HALL[locale];
  const kit = useKit();
  const { take } = useCourseMe();
  const router = useRouter();
  const n = (x: number) => formatNumber(x, locale);
  const url = `${kit.api}/papers/${view.id}`;
  const store = `${kit.store}.paper.${view.id}`;
  const [parts, setParts] = useState(view.parts);
  const [given, setGiven] = useState<Given>(view.given);
  const [marks, setMarks] = useState<Record<string, PaperMark>>(view.result ?? {});
  const [flags, setFlags] = useState(view.flags);
  const [at, setAt] = useState(() => Math.max(0, view.parts.findIndex((p) => !p.res)));
  const [saving, setSaving] = useState<"" | "saving" | "saved" | "offline">("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [left, setLeft] = useState<number | null>(view.expiresAt ? Math.round((Date.parse(view.expiresAt) - Date.parse(view.now)) / 1000) : null);
  const top = useRef<HTMLDivElement>(null);
  // What the server hasn't got yet, by question; also kept on this device until it has.
  const waiting = useRef<{ given: Given; flags?: string[] }>({ given: {} });
  const timer = useRef(0);
  const over = useRef(false);
  useMarkExamRunning();
  // A paper begins at its head, wherever the page before it was left.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const keepHere = useCallback(() => {
    try {
      if (Object.keys(waiting.current.given).length || waiting.current.flags) localStorage.setItem(store, JSON.stringify(waiting.current));
      else localStorage.removeItem(store);
    } catch {}
  }, [store]);
  const save = useCallback(async () => {
    window.clearTimeout(timer.current);
    const sent = waiting.current;
    if (over.current || (!Object.keys(sent.given).length && !sent.flags)) return;
    setSaving("saving");
    const r = await post(url, "PATCH", sent);
    if (over.current) return;
    if (r?.status === 409) return void reload();
    if (!r?.ok) {
      setSaving("offline");
      timer.current = window.setTimeout(() => window.dispatchEvent(new Event("nd-paper-save")), 15_000);
      return;
    }
    // Only what is still as it was sent.
    const now = waiting.current;
    waiting.current = { given: Object.fromEntries(Object.entries(now.given).filter(([k, v]) => sent.given[k] !== v)), ...(now.flags !== sent.flags ? { flags: now.flags } : {}) };
    keepHere();
    setSaving("saved");
  }, [url, reload, keepHere]);
  const soon = (ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void save(), ms);
    keepHere();
  };

  // Written while the net was away, or just before the page closed: it comes back, and goes to the server.
  useEffect(() => {
    try {
      const had = JSON.parse(localStorage.getItem(store) ?? "null") as { given?: Given; flags?: string[] } | null;
      if (had?.given) {
        waiting.current = { given: had.given, ...(had.flags ? { flags: had.flags } : {}) };
        queueMicrotask(() => (setGiven((g) => ({ ...g, ...had.given })), had.flags && setFlags(had.flags), void save()));
      }
    } catch {}
    const go = () => void save();
    const hide = () => document.visibilityState === "hidden" && void save();
    window.addEventListener("online", go);
    window.addEventListener("nd-paper-save", go);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("online", go);
      window.removeEventListener("nd-paper-save", go);
      document.removeEventListener("visibilitychange", hide);
      void save();
    };
  }, [store, save]);

  const write = (slug: string, g: string[]) => {
    setGiven((x) => ({ ...x, [slug]: g }));
    setErr(null);
    waiting.current = { ...waiting.current, given: { ...waiting.current.given, [slug]: g } };
    soon(2500);
  };
  const flag = (slug: string) => {
    const f = flags.includes(slug) ? flags.filter((x) => x !== slug) : [...flags, slug];
    setFlags(f);
    waiting.current = { ...waiting.current, flags: f };
    soon(1000);
  };

  const handIn = useCallback(
    async (sure: boolean, empty = 0) => {
      if (over.current) return;
      if (!sure && !(await confirmNow({ title: t.handTitle, text: empty ? t.handEmpty.replace("{n}", formatNumber(empty, locale)) : t.handText, confirmLabel: t.hand, icon: <Check className="size-5" /> }, locale))) return;
      over.current = true;
      setBusy(true);
      setErr(null);
      const r = await post(url, "POST", { given: waiting.current.given });
      const j = r?.ok ? ((await r.json().catch(() => null)) as { paper: PaperView; me: LearnerState | null } | null) : null;
      if (!j?.paper) {
        over.current = false;
        setBusy(false);
        return setErr(r?.status === 429 ? t.slow : t.handFail);
      }
      try {
        localStorage.removeItem(store);
      } catch {}
      take(j.me);
      onView(j.paper);
      window.scrollTo({ top: 0 });
    },
    [t, url, store, take, onView, locale],
  );

  // The server's clock, counted on here. At the end the paper goes in by itself; tried again until it has.
  const end = useRef(0);
  useEffect(() => {
    if (!view.expiresAt) return;
    end.current ||= nowMs() + (Date.parse(view.expiresAt) - Date.parse(view.now));
    const id = window.setInterval(() => {
      const s = Math.round((end.current - nowMs()) / 1000);
      setLeft(s);
      if (s <= 0 && s % 5 === 0) void handIn(true);
    }, 1000);
    return () => window.clearInterval(id);
  }, [view.expiresAt, view.now, handIn]);

  const part = parts[at];
  const wrote = (p: PaperPart) => touched(p, given[p.slug], view.asked);
  const written = parts.filter(wrote).length;
  const last = at === parts.length - 1;
  const go = (i: number) => {
    setAt(i);
    setErr(null);
    void save();
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
  };
  const each = view.show === "each";
  const checkOne = async () => {
    if (busy) return;
    if (!wrote(part)) return setErr(t.empty);
    setBusy(true);
    const r = await post(url, "POST", { one: part.slug, given: { [part.slug]: given[part.slug] } });
    const j = r?.ok ? ((await r.json().catch(() => null)) as { res: unknown; mark: PaperMark; rules?: PaperPart["rules"] } | null) : null;
    setBusy(false);
    if (r?.status === 409) return void reload();
    if (!j) return setErr(r?.status === 429 ? t.slow : t.handFail);
    delete waiting.current.given[part.slug];
    keepHere();
    setMarks((m) => ({ ...m, [part.slug]: j.mark }));
    setParts((ps) => ps.map((p) => (p.slug === part.slug ? { ...p, res: j.res, rules: j.rules } : p)));
    // The last one with its result: the paper is done.
    if (parts.length === 1) return void handIn(true);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  // A question in parts is marked by the learner as soon as its model answer is there.
  const tick = (slug: string, ticks: string[], self: number) => {
    setMarks((m) => ({ ...m, [slug]: { ...m[slug], ticks, self } }));
    void post(url, "PATCH", { ticks: { [slug]: ticks } });
  };
  const clock = left === null ? null : `${n(Math.floor(Math.max(0, left) / 60))}:${String(Math.max(0, left) % 60).padStart(2, "0").replace(/\d/g, (d) => n(Number(d)))}`;
  const warn = left !== null && left > 0 && left <= Math.min(600, Math.round((Date.parse(view.expiresAt!) - Date.parse(view.startedAt)) / 5000));

  const jump = parts.length > 1 && (
    <nav aria-label={t.questions} className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible">
      {parts.map((p, i) => (
        <button
          key={p.slug}
          type="button"
          onClick={() => go(i)}
          aria-current={i === at ? "step" : undefined}
          aria-label={`${t.question} ${n(i + 1)}: ${p.name}${flags.includes(p.slug) ? `, ${t.flagged}` : ""}`}
          className={cn("relative grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold tabular-nums transition", i === at ? "bg-foreground text-background" : p.res ? "bg-success-soft text-success" : wrote(p) ? "bg-info-soft" : "bg-muted")}
        >
          {n(i + 1)}
          {flags.includes(p.slug) && <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-card bg-warning" />}
        </button>
      ))}
    </nav>
  );

  return (
    <div data-hall="open" className="flex flex-col gap-5">
      <Head view={view} name={name} locale={locale} />
      {/* One question without a clock needs no bar. */}
      {(clock !== null || parts.length > 1) && <div className="sticky top-(--header-h) z-20 -mx-4 bg-canvas/95 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0">
        <div className={cn(card, "flex flex-col gap-2.5 !p-3")}>
          <div className="flex items-center gap-2">
            {clock !== null && <p role="timer" className={cn("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3 font-bold tabular-nums", warn && "bg-danger-soft text-danger")}><Clock className="size-4" /> {clock}</p>}
            <p className="mr-auto min-w-0 text-xs leading-tight text-muted-foreground sm:text-sm" aria-live="polite">
              {parts.length > 1 && <span className="block">{t.answered.replace("{a}", n(written)).replace("{b}", n(parts.length))}</span>}
              <span className={cn("block", saving === "offline" && "font-semibold text-danger")}>{saving ? t[saving] : ""}</span>
            </p>
            {(parts.length > 1 || !each) && <button type="button" disabled={busy} onClick={() => void handIn(false, parts.length - written)} className={cn(btn, "h-10 bg-foreground px-4 text-background")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {each ? t.see : t.hand}</button>}
          </div>
          {jump}
        </div>
      </div>}
      {warn && <p role="status" className="rounded-2xl bg-warning-soft px-4 py-3 text-[15px] font-semibold">{t.soonOver.replace("{n}", n(Math.ceil(left! / 60)))}</p>}
      {left !== null && left <= 0 && <p role="status" className="rounded-2xl bg-warning-soft px-4 py-3 text-[15px] font-semibold">{t.timeUp}</p>}

      <div ref={top} className="scroll-mt-52">
        <div className="mb-3 flex items-center gap-3">
          <h2 className="min-w-0 flex-1 text-lg font-bold">{parts.length > 1 && `${n(at + 1)}. `}<Name part={part} paper={view.title} /></h2>
          <span className="shrink-0 text-sm font-semibold text-muted-foreground">{t.marksN.replace("{n}", n(part.marks))}</span>
          {parts.length > 1 && !part.res && <button type="button" aria-pressed={flags.includes(part.slug)} onClick={() => flag(part.slug)} className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold", flags.includes(part.slug) ? "bg-warning-soft" : "bg-muted")}><Bookmark className="size-4" /> {t.flag}</button>}
        </div>
        {part.res ? (
          <PartResult key={part.slug} part={part} given={given[part.slug] ?? []} mark={marks[part.slug]} base={`/${locale}${kit.path}`} asked={view.asked} id={view.id} onTicks={(ticks, self) => tick(part.slug, ticks, self)} locale={locale} />
        ) : (
          <section className={cn(card, "sm:p-6")}>
            {part.item.ask && <p lang="en" className="mb-2 text-[17px] font-semibold leading-relaxed">{part.item.ask}</p>}
            <PartFields key={part.slug} part={part} given={given[part.slug] ?? []} onGiven={(g) => write(part.slug, g)} asked={view.asked} id={view.id} locale={locale} />
          </section>
        )}
        {err && <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-4 py-3 text-[15px]">{err}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {at > 0 && <button type="button" onClick={() => go(at - 1)} className={cn(btn, "bg-muted")}><ArrowLeft className="size-4" /> {t.prev}</button>}
          {each && !part.res && <button type="button" disabled={busy} onClick={() => void checkOne()} className={cn(btn, "bg-go text-white")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {t.check}</button>}
          {clock === null && parts.length === 1 && saving && <span className={cn("text-sm text-muted-foreground", saving === "offline" && "font-semibold text-danger")} aria-live="polite">{t[saving]}</span>}
          {!last && <button type="button" onClick={() => go(at + 1)} className={cn(btn, "ml-auto", each && !part.res ? "bg-muted" : "bg-go text-white")}>{t.next} <ArrowRight className="size-4" /></button>}
          {last && (!each || (!!part.res && parts.length > 1)) && <button type="button" disabled={busy} onClick={() => void handIn(false, parts.length - written)} className={cn(btn, "ml-auto bg-go text-white")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {each ? t.see : t.hand}</button>}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <PrintPaper view={view} name={name} locale={locale} />
          <CancelExam
            locale={locale}
            send={() => fetch(url, { method: "DELETE" }).catch(() => null)}
            done={() => {
              over.current = true;
              window.clearTimeout(timer.current);
              try {
                localStorage.removeItem(store);
              } catch {}
              router.replace(`/${locale}${kit.path}/${view.home ? `${view.home}/test` : "tests"}`);
            }}
          />
        </div>
      </div>
    </div>
  );
}

/** The questions alone, to be written on paper: no answers, before handing in or after. */
function PrintPaper({ view, name, locale }: { view: PaperView; name: string; locale: Locale }) {
  const n = (x: number) => formatNumber(x, locale);
  return (
    <PdfButton filename={titleIn(view, locale) || name} label={HALL[locale].printPaper} className={cn(btn, "bg-muted")}>
      <div className="pdf-doc course-ui pdf-paper">
        <Head view={view} name={name} locale={locale} />
        {view.parts.map((p, i) => (
          <section key={p.slug} className="mt-5">
            <h2 className="mb-2 flex justify-between gap-4 text-lg font-bold"><span>{n(i + 1)}. <Name part={p} paper={view.title} /></span><span>{n(p.marks)}</span></h2>
            <PrintPart part={p} asked={view.asked} locale={locale} />
          </section>
        ))}
      </div>
    </PdfButton>
  );
}

function Result({ view, onView, name, locale }: { view: PaperView; onView: (v: PaperView) => void; name: string; locale: Locale }) {
  const t = HALL[locale];
  const kit = useKit();
  const n = (x: number) => formatNumber(x, locale);
  const base = `/${locale}${kit.path}`;
  const { start, busy, err } = useStartPaper(locale);
  const { score, marks, waiting } = totalOf(view);
  const good = marks > 0 && score / marks >= 0.6;
  const many = view.parts.length > 1;
  // While the learner still has marks to give there is no verdict, and no nought before the first of them.
  const shown = marks > 0 && !(waiting > 0 && !score);
  const self = (slug: string, m: number) => {
    onView({ ...view, result: { ...view.result, [slug]: { ...view.result![slug], self: m } } });
    void post(`${kit.api}/papers/${view.id}`, "PATCH", { self: { [slug]: m } });
  };
  const tick = (slug: string, ticks: string[], m: number) => {
    onView({ ...view, result: { ...view.result, [slug]: { ...view.result![slug], self: m, ticks } } });
    void post(`${kit.api}/papers/${view.id}`, "PATCH", { ticks: { [slug]: ticks } });
  };
  // One question at a time: the one after it in its chapter.
  const after = !many ? view.parts[0]?.next : undefined;
  const nextUp = after && (
    <button type="button" data-next-question disabled={!!busy} onClick={() => void start("next", { same: [after], minutes: null, show: "each", ...(view.asked ? { asked: view.asked } : {}) })} className={cn(btn, "bg-go text-white")}>
      {t.nextQuestion} {busy === "next" ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
    </button>
  );
  return (
    <div data-hall="result" className="flex flex-col gap-5">
      <Head view={view} name={name} locale={locale} />
      <section className={card} role="status">
        <div className="flex items-center gap-4">
          <p className={cn("grid size-20 shrink-0 place-items-center rounded-full text-xl font-bold tabular-nums", !shown || waiting > 0 ? "bg-muted" : good ? "bg-success-soft text-success" : "bg-warning-soft")}>{shown ? `${n(score)}/${n(marks)}` : <CircleCheck className="size-8" />}</p>
          <div className="min-w-0 text-[15px]">
            {marks > 0 && !waiting && <p className="text-lg font-bold">{good ? t.pass : t.notYet}</p>}
            {waiting > 0 && <p>{t.selfFirst}</p>}
            {view.before && view.before.marks > 0 && <p className="text-muted-foreground">{t.better.replace("{a}", n(view.before.score)).replace("{b}", n(view.before.marks))}</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          {nextUp}
          {view.kind === "check" && <button type="button" disabled={!!busy} onClick={() => void start("again", { check: checkChapter(view.ref ?? ""), timed: !!view.expiresAt })} className={cn(btn, "bg-go text-white")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />} {t.another}</button>}
          {many && view.parts.some((p) => ((m) => !!m && (m.score ?? m.self ?? 0) < m.marks)(view.result?.[p.slug])) && <button type="button" disabled={!!busy} onClick={() => void start("wrong", { wrong: view.id })} className={cn(btn, "bg-go text-white")}>{busy === "wrong" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />} {CENTRE[locale].wrongAgain}</button>}
          {view.kind === "own" && <button type="button" onClick={() => shareLink({ url: `${base}/tests/own?same=${view.parts.map((p) => p.slug).join(",")}&t=${view.expiresAt ? Math.round((Date.parse(view.expiresAt) - Date.parse(view.startedAt)) / 60_000) : 0}&r=${view.show}${view.asked ? `&a=${view.asked}` : ""}`, text: `${titleIn(view, locale) || CENTRE[locale].ownTitle}, ${name}`, note: CENTRE[locale].sameNote }, locale)} className={cn(btn, "bg-muted")}><Share2 className="size-4" /> {CENTRE[locale].sameLink}</button>}
          <Back label={t.back} locale={locale} view={view} />
          <PrintPaper view={view} name={name} locale={locale} />
          <PdfButton filename={titleIn(view, locale) || name} label={t.printAll} className={cn(btn, "bg-muted")}>
            <div className="pdf-doc course-ui pdf-paper">
              <Head view={view} name={name} locale={locale} />
              {view.parts.map((p, i) => (
                <section key={p.slug} className="mt-5">
                  <h2 className="mb-2 text-lg font-bold">{n(i + 1)}. <Name part={p} paper={view.title} /></h2>
                  <PartResult part={p} given={view.given[p.slug] ?? []} mark={view.result?.[p.slug]} base={base} asked={view.asked} id={view.id} locale={locale} />
                </section>
              ))}
            </div>
          </PdfButton>
        </div>
        {err && <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
      </section>
      {many && (
        <section className={card}>
          <h2 className="font-bold">{t.byQuestion}</h2>
          <ul className="mt-1">
            {view.parts.map((p, i) => {
              const m = view.result?.[p.slug];
              const got = m?.score ?? m?.self;
              return (
                <li key={p.slug} className="border-t border-border first:border-t-0">
                  <a href={`#q${i + 1}`} className="flex min-h-11 items-center gap-3 py-2 text-[15px]">
                    <span className="w-6 shrink-0 text-muted-foreground">{n(i + 1)}</span>
                    <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug"><Name part={p} paper={view.title} /></span>{view.past[p.item.id]?.marks > 0 && <span className="block text-[13px] text-muted-foreground">{t.usual.replace("{a}", `${n(Math.round((view.past[p.item.id].score / view.past[p.item.id].marks) * p.marks * 2) / 2)}/${n(p.marks)}`)}</span>}</span>
                    <span className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-muted sm:block"><span className={cn("block h-full rounded-full", (got ?? 0) / p.marks >= 0.6 ? "bg-success" : "bg-warning")} style={{ width: `${((got ?? 0) / p.marks) * 100}%` }} /></span>
                    <span className="w-14 shrink-0 text-right font-bold tabular-nums">{got === undefined ? "–" : n(got)}/{n(p.marks)}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {view.parts.map((p, i) => (
        <section key={p.slug} id={`q${i + 1}`} className="scroll-mt-24">
          {many && <h2 className="mb-2 px-1 text-lg font-bold">{n(i + 1)}. <Name part={p} paper={view.title} /></h2>}
          <PartResult part={p} given={view.given[p.slug] ?? []} mark={view.result?.[p.slug]} base={base} onSelf={(m) => self(p.slug, m)} onTicks={(list, m) => tick(p.slug, list, m)} asked={view.asked} id={view.id} locale={locale} />
        </section>
      ))}
      {nextUp && <div className="flex justify-end print:hidden">{nextUp}</div>}
    </div>
  );
}
