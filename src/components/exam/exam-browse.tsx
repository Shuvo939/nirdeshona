"use client";

import { Bookmark, ChartNoAxesColumn, ChevronDown, Flame, KeyRound, Shuffle } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { usePrefs } from "@/components/account/prefs-provider";
import Link from "@/components/ui/link";
import { Popover } from "@/components/ui/popover";
import { Overlay } from "@/components/ui/sheet";
import { pickQuery } from "@/lib/exam/pick";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

type Summary = { attempts: number; answered: number; correct: number; streak: number };
type TileLabels = { quiz: string; quizText: string; saved: string; savedText: string; progress: string; progressText: string; accuracy: string; streak: string };

/**
 * Three small tiles on /exams: build a quiz, saved questions and my progress. All three are always
 * there (the saved-questions tile used to be swapped out once progress loaded); progress fills in
 * its numbers in the browser, only for members who have taken an exam.
 */
export function ExamQuickTiles({ locale, labels: L }: { locale: Locale; labels: TileLabels }) {
  const { user } = useAccount();
  const [s, setS] = useState<Summary | null>(null);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetch("/api/exams/practice-summary", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ summary: Summary | null }>) : { summary: null }))
      .then((d) => alive && setS(d.summary))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user]);
  const n = (v: number) => formatNumber(v, locale);
  const pct = s?.answered ? Math.round((s.correct / s.answered) * 100) : null;
  const tile = "group flex min-w-0 flex-col gap-2 rounded-2xl bg-card p-3 shadow-soft transition hover:shadow-md sm:flex-row sm:items-center sm:gap-3 sm:p-4";
  const icon = "grid size-9 shrink-0 place-items-center rounded-xl sm:size-11";
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      <Link href={href(locale, "/exams/practice")} className={cn(tile, "bg-primary text-primary-foreground")}>
        <span className={cn(icon, "bg-white/15")}>
          <Shuffle className="size-[18px]" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{L.quiz}</span>
          <span className="block truncate text-xs opacity-75">{L.quizText}</span>
        </span>
      </Link>
      <Link href={href(locale, user ? "/dashboard/saved?tab=questions" : "/login")} className={tile}>
        <span className={cn(icon, "bg-accent-soft text-accent")}>
          <Bookmark className="size-[18px]" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{L.saved}</span>
          <span className="block truncate text-xs text-muted-foreground">{L.savedText}</span>
        </span>
      </Link>
      <Link href={href(locale, user ? "/dashboard/results" : "/login")} className={tile}>
        <span className={cn(icon, "bg-muted text-foreground")}>
          <ChartNoAxesColumn className="size-[18px]" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{L.progress}</span>
          {s && s.attempts > 0 ? (
            <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              <span title={L.accuracy}>{n(pct ?? 0)}%</span>
              <span aria-hidden>·</span>
              <span title={L.streak} className="inline-flex items-center gap-0.5">
                <Flame className="size-3 text-accent" />
                {n(s.streak)}
              </span>
            </span>
          ) : (
            <span className="block truncate text-xs text-muted-foreground">{L.progressText}</span>
          )}
        </span>
      </Link>
    </div>
  );
}

/** "Code" in the exams header: the join-a-quiz form in a small sheet instead of its own page. */
export function JoinCodeButton({ locale, labels: L }: { locale: Locale; labels: { code: string; title: string; text: string; button: string; field: string; hint: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={L.title}
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-semibold shadow-soft transition hover:bg-muted"
      >
        <KeyRound className="size-4" /> {L.code}
      </button>
      <Overlay open={open} onClose={() => setOpen(false)} side="center" title={L.title}>
        <form method="get" action={href(locale, "/exams/join")} className="flex flex-col gap-3 p-5 pt-1">
          <p className="text-sm text-muted-foreground">{L.text}</p>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span className="sr-only">{L.field}</span>
            <input
              name="code"
              required
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={20}
              placeholder="ABC234"
              className="h-14 w-full rounded-2xl border border-border bg-card px-4 text-center font-mono text-2xl font-bold tracking-[0.3em] uppercase outline-none focus:border-foreground"
            />
            <span className="text-xs font-normal text-muted-foreground">{L.hint}</span>
          </label>
          <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground">
            <KeyRound className="size-4" /> {L.button}
          </button>
        </form>
      </Overlay>
    </>
  );
}

/**
 * On the level chooser: a member whose setup names a class that has exams goes straight there
 * (the first time; afterwards the pick cookie lets src/proxy.ts do it before the page loads).
 */
export function ExamAutoPick({ locale, slugs, opening }: { locale: Locale; slugs: string[]; opening: string }) {
  const { ready, level, group } = usePrefs();
  const router = useRouter();
  const go = ready && !!level && slugs.includes(level);
  useEffect(() => {
    if (go && level) router.replace(`/${locale}/exams?${pickQuery({ level, group: (group as "science" | "commerce" | "humanities" | null) ?? null })}`);
  }, [go, level, group, locale, router]);
  if (!go) return null;
  return (
    <p role="status" className="rounded-2xl bg-card px-4 py-3 text-center text-sm text-muted-foreground shadow-soft">
      {opening}
    </p>
  );
}

/** A pill that opens a list of links (class, sub-class); closes on a tap anywhere else. */
export function PickMenu({ label, items, dark = false, icon }: { label: string; dark?: boolean; icon?: React.ReactNode; items: { href: string; label: string; count?: string; active?: boolean; strong?: boolean }[] }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-10 min-w-0 shrink items-center gap-1.5 rounded-full pl-3.5 pr-2.5 text-sm font-semibold transition",
          dark ? "bg-foreground text-background" : "bg-card shadow-soft hover:bg-muted",
        )}
      >
        {icon}
        <span className="min-w-0 truncate">{label}</span>
        <ChevronDown className={cn("size-4 shrink-0 transition", open && "rotate-180")} />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn} width={260} className="max-h-[60dvh] overflow-y-auto p-1.5">
        <div role="menu" className="flex flex-col">
          {items.map((i) => (
            <Link
              key={i.href}
              role="menuitem"
              href={i.href}
              onClick={() => setOpen(false)}
              className={cn("flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-muted", i.active && "bg-muted font-semibold", i.strong && "mt-1 border-t border-border font-semibold")}
            >
              <span className="min-w-0 truncate">{i.label}</span>
              {i.count && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{i.count}</span>}
            </Link>
          ))}
        </div>
      </Popover>
    </>
  );
}

/** A sliding row of chips that opens with the chosen one in view. */
export function ChipRow({ label, active, children }: { label: string; active?: string; children: React.ReactNode }) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>("[aria-current]");
    if (el && on) el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
  }, [active]);
  return (
    <nav ref={row} aria-label={label} className="no-scrollbar relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5">
      {children}
    </nav>
  );
}
