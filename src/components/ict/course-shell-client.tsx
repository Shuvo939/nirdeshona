"use client";

import { Check, ChevronDown, ListTree, Lock, Search } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { useIctMe } from "@/components/ict/me";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { cn } from "@/lib/utils";

export type Outline = { n: number; slug: string; title: string; lessons: { slug: string; title: string; minutes: number; key: string }[] }[];
type NavItem = { href: string; label: string; exact?: boolean };

export const CONTENTS_EVENT = "nd:ict-contents";

/** "৪২% সম্পন্ন" under the course name, with a thin bar; nothing until the learner's progress is known. */
export function CourseProgress({ label }: { label: string }) {
  const { me } = useIctMe();
  if (!me) return null;
  const total = me.total;
  const done = me.done;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <span className="mt-0.5 flex items-center gap-2">
      <span className="h-1 w-16 overflow-hidden rounded-full bg-muted sm:w-24">
        <span className="block h-full rounded-full bg-success transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </span>
      <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">{label.replace("{p}", String(pct))}</span>
    </span>
  );
}

/** The course's sections as tabs (computers); phones get them inside the contents drawer. */
export function CourseNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="ml-4 hidden items-center gap-0.5 lg:flex" aria-label="HSC ICT">
      {items.map((i) => {
        const on = i.exact ? path === i.href : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cn("rounded-full px-3 py-2 text-sm font-semibold transition", on ? "bg-foreground text-background" : "text-foreground/70 hover:bg-muted hover:text-foreground")}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Every chapter and lesson with done ticks and Pro locks, searchable; the current lesson is marked. */
export function CourseContents({ outline, locale, labels: S, base, nav }: { outline: Outline; locale: Locale; labels: IctLabels["shell"]; base: string; nav: NavItem[] }) {
  const [open, setOpen] = useState(false);
  // Other parts of the player (the phone's bottom bar) open the contents with this event.
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(CONTENTS_EVENT, on);
    return () => window.removeEventListener(CONTENTS_EVENT, on);
  }, []);
  const [q, setQ] = useState("");
  const path = usePathname();
  const { me, lessonLocked } = useIctMe();
  const done = useMemo(() => new Set(Object.entries(me?.lessons ?? {}).filter(([, l]) => l.done).map(([k]) => k)), [me]);
  const current = outline.flatMap((c) => c.lessons.map((l) => ({ c, l }))).find(({ c, l }) => path.endsWith(`/ict/${c.slug}/${l.slug}`));
  const [shut, setShut] = useState<Set<number>>(new Set());
  const query = q.trim().toLowerCase();
  const chapters = outline
    .map((c) => ({ ...c, lessons: query ? c.lessons.filter((l) => l.title.toLowerCase().includes(query)) : c.lessons }))
    .filter((c) => !query || c.lessons.length > 0);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-muted" aria-haspopup="dialog">
        <ListTree className="size-5" /> <span className="max-sm:hidden">{S.contents}</span>
      </button>
      <Overlay open={open} onClose={() => setOpen(false)} side="right" title={S.contentsTitle} closeLabel={S.close} bodyClassName="flex flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="nd-scroll-thin flex gap-1.5 overflow-x-auto px-4 pb-3 pt-3 lg:hidden">
            {nav.map((i) => (
              <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className="inline-flex h-9 shrink-0 items-center rounded-full border border-border px-3.5 text-sm font-semibold hover:bg-muted">
                {i.label}
              </Link>
            ))}
          </div>
          <label className="mx-4 mb-3 mt-1 flex items-center gap-2 rounded-full bg-muted px-3.5 lg:mt-3">
            <Search className="size-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={S.searchLessons} className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
          <div className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto pb-6">
            {chapters.length === 0 && <p className="px-4 text-sm text-muted-foreground">{S.noMatch}</p>}
            {chapters.map((c) => {
              const isShut = !query && shut.has(c.n) && current?.c.n !== c.n;
              const cDone = c.lessons.filter((l) => done.has(l.key)).length;
              return (
                <section key={c.n} className="border-b border-border last:border-0">
                  <button
                    type="button"
                    onClick={() => setShut((s) => { const n = new Set(s); if (n.has(c.n)) n.delete(c.n); else n.add(c.n); return n; })}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50"
                    aria-expanded={!isShut}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-foreground text-sm font-bold text-background">{formatNumber(c.n, locale)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug">{c.title}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatNumber(cDone, locale)}/{formatNumber(c.lessons.length, locale)}
                      </span>
                    </span>
                    <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", !isShut && "rotate-180")} />
                  </button>
                  {!isShut && (
                    <ul className="pb-2">
                      {c.lessons.map((l, i) => {
                        const on = current?.l.key === l.key;
                        const isDone = done.has(l.key);
                        const locked = lessonLocked(l.key);
                        return (
                          <li key={l.key}>
                            <Link
                              href={`${base}/${c.slug}/${l.slug}`}
                              onClick={() => setOpen(false)}
                              aria-current={on ? "page" : undefined}
                              className={cn("flex items-start gap-3 border-l-[3px] py-2 pl-5 pr-4 text-sm transition", on ? "border-foreground bg-muted" : "border-transparent hover:bg-muted/50")}
                            >
                              <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold", isDone ? "border-success bg-success text-white" : "border-border text-muted-foreground")}>
                                {isDone ? <Check className="size-3" /> : locked ? <Lock className="size-2.5" /> : formatNumber(i + 1, locale)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className={cn("block leading-snug", on && "font-semibold")}>{l.title}</span>
                                <span className="text-xs text-muted-foreground">{S.minutesN.replace("{n}", formatNumber(l.minutes, locale))}</span>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      </Overlay>
    </>
  );
}

const TOOL_ROOTS = ["lab", "code", "challenges", "tests"];

/** Phones: the course's own bottom bar (home, labs, playground, challenges, tests); lessons show their own bar instead. */
export function CourseTabBar({ items, icons }: { items: NavItem[]; icons: ReactNode[] }) {
  const path = usePathname();
  const rest = path.replace(/^\/(bn|en)\/ict\/?/, "").split("/").filter(Boolean);
  if (rest.length === 2 && !TOOL_ROOTS.includes(rest[0])) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden print:hidden" aria-label="HSC ICT">
      <ul className="grid grid-cols-5">
        {items.map((i, k) => {
          const on = i.exact ? path === i.href : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={on ? "page" : undefined} className={cn("flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold", on ? "text-foreground" : "text-muted-foreground")}>
                <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", on && "bg-muted")}>{icons[k]}</span>
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
