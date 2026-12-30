"use client";

import { useEffect, useMemo, useState } from "react";

import { ArrowRight, BookOpen, ClipboardList, Briefcase, Building2, FileText, GraduationCap, Landmark, Mail, PenLine, Search, X, type LucideIcon } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import type { LetterText } from "@/lib/i18n/letter-studio";
import { findTools } from "@/lib/tools/find";
import { findLetter, GROUPS, letterPath, LETTERS, WANTED, type LetterGroup, type LetterInfo } from "@/lib/tools/letters";
import { lettersKept, readLetters } from "@/lib/tools/letters/build";
import { taskPath } from "@/lib/tools/studios";
import { cn, href } from "@/lib/utils";

const ICON: Record<LetterGroup, LucideIcon> = { school: GraduationCap, job: Briefcase, citizen: Building2, bank: Landmark, letter: Mail, other: FileText };

/** Every ready letter: found by a word, or by who it is for. */
export function LettersHome({ locale, T }: { locale: Locale; T: LetterText }) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<LetterGroup | null>(null);
  const [going, setGoing] = useState<LetterInfo[]>([]);
  const items = useMemo(() => LETTERS.map((l) => ({ ...l, name: `${l.bn} ${l.en}`, text: "" })), []);
  const num = (n: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(n);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        setGoing(lettersKept(readLetters((k) => localStorage.getItem(k))).flatMap((x) => findLetter(x.key) ?? []).slice(0, 4));
      } catch {
        /* storage blocked */
      }
    });
  }, []);

  const asked = q.trim() !== "";
  const found = asked ? findTools(q, items, 30) : [];
  const row = (l: LetterInfo) => {
    const I = ICON[l.group];
    return (
      <li key={l.key}>
        <Link href={href(locale, letterPath(l.key))} className="flex h-full min-h-14 items-center gap-3 rounded-2xl border border-border bg-card p-3 text-sm font-semibold leading-snug shadow-soft transition hover:shadow-hover">
          <span className="tint-violet grid size-9 shrink-0 place-items-center rounded-xl"><I className="size-[18px]" /></span>
          <span className="min-w-0 flex-1">{l[locale]}</span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </li>
    );
  };
  const grid = "grid gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3";
  const h2 = "mb-2.5 flex items-baseline gap-2 text-lg font-bold";
  const shown = GROUPS.filter((g) => !group || g === group);

  return (
    <div className="flex flex-col gap-6" data-letters-home>
      <div className="flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">{T.search}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${T.search} ${T.searchHint}`} className="h-13 w-full rounded-2xl border border-border bg-card pl-12 pr-12 text-base shadow-soft outline-none focus:ring-2 focus:ring-foreground/20 [&::-webkit-search-cancel-button]:hidden" />
          {q && <button type="button" onClick={() => setQ("")} aria-label={T.clear} className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full hover:bg-foreground/[0.06]"><X className="size-4" /></button>}
        </label>
        {!asked && (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 lg:mx-0 lg:flex-wrap lg:px-0">
            {([null, ...GROUPS] as const).map((g) => (
              <button key={g ?? "all"} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className="inline-flex h-10 shrink-0 items-center rounded-full bg-card px-4 text-sm font-semibold shadow-soft transition hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background">
                {g ? T.groups[g] : T.all}
              </button>
            ))}
          </div>
        )}
      </div>

      {asked ? (
        <section aria-live="polite">
          {found.length ? <ul className={grid}>{found.map(row)}</ul> : <p className="py-4 text-muted-foreground">{T.none}</p>}
        </section>
      ) : (
        <>
          {!group && (
            <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
              {([[letterPath("blank"), T.own, PenLine], [taskPath("letters/cover"), T.cover, BookOpen], [taskPath("letters/pack"), T.pack, ClipboardList]] as const).map(([to, name, I]) => (
                <li key={to} className={to.endsWith("/pack") ? "max-lg:col-span-2" : undefined}>
                  <Link href={href(locale, to)} className="tint-violet flex h-full min-h-20 items-center gap-3 rounded-2xl p-3.5 transition hover:-translate-y-0.5 sm:p-4">
                    <I className="size-6 shrink-0" />
                    <span className="font-bold leading-snug text-foreground">{name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!group && going.length > 0 && (
            <section aria-label={T.going}>
              <h2 className={h2}>{T.going}</h2>
              <ul className={grid}>{going.map(row)}</ul>
            </section>
          )}
          {!group && (
            <section aria-label={T.wanted}>
              <h2 className={h2}>{T.wanted}</h2>
              <ul className={cn(grid, "2xl:grid-cols-4")}>{WANTED.map((k) => row(findLetter(k)!))}</ul>
            </section>
          )}
          {shown.map((g) => {
            const own = LETTERS.filter((l) => l.group === g && l.key !== "blank");
            return (
              <section key={g} aria-label={T.groups[g]}>
                <h2 className={h2}>{T.groups[g]} <span className="text-sm font-normal text-muted-foreground">{T.count.replace("{n}", num(own.length))}</span></h2>
                <ul className={grid}>{own.map(row)}</ul>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
