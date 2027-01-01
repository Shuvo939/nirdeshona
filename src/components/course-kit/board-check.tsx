"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { AppList, AppRow } from "@/components/course-kit/app-list";
import { ArrowRight, BookOpen, Clock, Loader2 } from "@/components/icons";
import Link from "@/components/ui/link";
import type { PaperRow } from "@/lib/course-kit/papers";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { HALL } from "@/lib/i18n/hall";
import { cn } from "@/lib/utils";

import { useKit } from "./kit-context";

/** Asks the server for a paper and goes to it. `state`: what went wrong, in the learner's words. */
export function useStartPaper(locale: Locale) {
  const kit = useKit();
  const router = useRouter();
  const t = HALL[locale];
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const start = async (id: string, body: unknown) => {
    if (busy) return;
    setBusy(id);
    setErr(null);
    const r = await fetch(`${kit.api}/papers`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as { id?: string } | null) : null;
    if (j?.id) return router.push(`/${locale}${kit.path}/tests/hall?id=${j.id}`);
    setBusy(null);
    setErr(r?.status === 429 ? t.slow : t.net);
  };
  return { start, busy, err };
}

/**
 * A unit's check made of whole questions of the paper (lib/course-kit/papers.ts): without a clock, with every result at once, or as in
 * the exam hall. Each time another of the questions kept for it.
 */
export function BoardCheck({ unit, keyOf, name, marks, minutes, write, rounds, locale }: { unit: number; /** Where its results are kept. */ keyOf: string; name: string; marks: number; minutes: number; write: boolean; rounds: number; locale: Locale }) {
  const t = HALL[locale];
  const kit = useKit();
  const n = (x: number) => formatNumber(x, locale);
  const { start, busy, err } = useStartPaper(locale);
  const [rows, setRows] = useState<PaperRow[]>([]);
  useEffect(() => {
    void fetch(`${kit.api}/papers?ref=${encodeURIComponent(keyOf)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ papers: PaperRow[] }>) : null))
      .then((j) => j && setRows(j.papers))
      .catch(() => {});
  }, [kit, keyOf]);
  const open = rows.find((r) => r.open);
  const done = rows.filter((r) => !r.open).slice(0, 5);
  const hall = (id: string) => `/${locale}${kit.path}/tests/hall?id=${id}`;
  const modes = [
    { id: "practice", timed: false, icon: <BookOpen className="size-6" />, title: t.practice, text: t.practiceText },
    { id: "hall", timed: true, icon: <Clock className="size-6" />, title: t.hall, text: t.hallText.replace("{n}", n(minutes)) },
  ];
  return (
    <div data-board-check className="flex flex-col gap-5">
      <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span lang="en" className="text-lg font-bold">{name}</span>
          <span className="text-sm text-muted-foreground">{t.marksN.replace("{n}", n(marks))}</span>
        </p>
        <p className="mt-1 text-[15px] leading-relaxed">{write ? t.checkWrite : t.checkText}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.rounds.replace("{n}", n(rounds))}</p>
        {open && (
          <Link href={hall(open.id)} className="mt-4 flex min-h-14 items-center gap-3 rounded-2xl bg-warning-soft px-4 py-3">
            <span className="min-w-0 flex-1 font-semibold">{t.open}</span>
            <span className="inline-flex shrink-0 items-center gap-1 font-bold">{t.goOn} <ArrowRight className="size-4" /></span>
          </Link>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {modes.map((m) => (
            <button key={m.id} type="button" disabled={!!busy} onClick={() => void start(m.id, { check: unit, timed: m.timed })} className="flex min-h-24 items-start gap-3 rounded-2xl border border-border p-4 text-left transition hover:border-foreground/40 active:scale-[0.98] disabled:opacity-60">
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", m.timed ? "bg-foreground text-background" : "bg-muted")}>{busy === m.id ? <Loader2 className="size-5 animate-spin" /> : m.icon}</span>
              <span className="min-w-0">
                <span className="block text-[17px] font-bold">{m.title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{busy === m.id ? t.starting : m.text}</span>
              </span>
            </button>
          ))}
        </div>
        {err && <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
      </section>
      {done.length > 0 && <PaperRows title={t.past} rows={done} locale={locale} />}
    </div>
  );
}

/** A paper's name in the reader's language. */
export const titleIn = (p: { title: string; titleEn?: string }, locale: Locale) => (locale === "en" && p.titleEn) || p.title;

/** Papers handed in, each with its marks. */
export function PaperRows({ title, rows, locale }: { title: string; rows: PaperRow[]; locale: Locale }) {
  const kit = useKit();
  const n = (x: number) => formatNumber(x, locale);
  return (
    <section>
      <h2 className="mb-2 px-1 font-bold">{title}</h2>
      <AppList>
        {rows.map((r) => (
          <AppRow
            key={r.id}
            href={`/${locale}${kit.path}/tests/hall?id=${r.id}`}
            title={titleIn(r, locale) || HALL[locale].result}
            sub={formatDate(r.at, locale, true)}
            trail={r.marks ? <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums", r.score / r.marks >= 0.6 ? "bg-success-soft text-success" : "bg-warning-soft")}>{n(r.score)}/{n(r.marks)}</span> : null}
          />
        ))}
      </AppList>
    </section>
  );
}
