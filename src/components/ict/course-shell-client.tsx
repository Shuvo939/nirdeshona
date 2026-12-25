"use client";

import { Check, ChevronDown, Flame, Lock, PlayCircle, Search } from "@/components/icons";
import { QaIcon } from "@/components/ict/course-icons";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { List as ContentsIcon } from "@/components/icons";
import { openCourseNotes } from "@/components/ict/course-notes-sheet";
import { openLessonQa } from "@/components/ict/lesson-extras";
import { useIctMe } from "@/components/ict/me";
import Link from "@/components/ui/link";
import { ScrollToCurrent } from "@/components/ui/scroll-to-current";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { cn } from "@/lib/utils";

export type Outline = { n: number; slug: string; title: string; lessons: { slug: string; title: string; minutes: number; key: string }[] }[];
type NavItem = { href: string; label: string; exact?: boolean };

export const CONTENTS_EVENT = "nd:ict-contents";

/** "৪২% সম্পন্ন" under the course name, with a thin bar; nothing until the learner's progress is known. */
export function CourseProgress({ label, locale }: { label: string; locale: Locale }) {
  const { me } = useIctMe();
  if (!me) return null;
  const total = me.total;
  const done = me.done;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const r = 15.5;
  const c = 2 * Math.PI * r;
  const text = label.replace("{p}", String(pct));
  // A small ring with the percentage inside.
  return (
    <span role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={text} title={text} className="relative grid size-10 shrink-0 place-items-center">
      <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="3" className="stroke-muted" />
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="stroke-success transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="text-[10px] font-bold tabular-nums leading-none">{formatNumber(pct, locale)}%</span>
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
export function CourseContents({ outline, locale, labels: S, base, title }: { outline: Outline; locale: Locale; labels: IctLabels["shell"]; base: string; title: string }) {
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
      <button type="button" onClick={() => setOpen(true)} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-haspopup="dialog" aria-label={S.contents} title={S.contents}>
        <ContentsIcon className="size-[26px]" />
      </button>
      <Overlay open={open} onClose={() => setOpen(false)} side="left" title={title} closeLabel={S.close} className="max-sm:w-full max-sm:max-w-none" bodyClassName="flex flex-col">
        <div className="flex min-h-0 flex-1 flex-col">
          <label className="mx-4 mb-3 mt-3 flex items-center gap-2 rounded-full bg-muted px-3.5">
            <Search className="size-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={S.searchLessons} className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
          <div className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto pb-6">
            {/* Opens at the lesson the learner is on (e.g. chapter 3, lesson 8), not at the top. */}
            <ScrollToCurrent />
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
export function CourseTabBar({ items, icons, more }: { items: NavItem[]; icons: ReactNode[]; more: { label: string; icon: ReactNode } }) {
  const path = usePathname();
  const rest = path.replace(/^\/(bn|en)\/ict\/?/, "").split("/").filter(Boolean);
  if (rest.length === 2 && !TOOL_ROOTS.includes(rest[0])) return null;
  return (
    <nav data-bottom-bar className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden print:hidden" aria-label="HSC ICT">
      <ul className="grid grid-cols-5">
        {[items[0]].map((i, k) => {
          const on = i.exact ? path === i.href : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={on ? "page" : undefined} className="flex h-14 items-center justify-center px-0.5">
                <span className={cn("flex w-full max-w-[4.75rem] flex-col items-center gap-0.5 rounded-2xl py-1 text-[11px] transition", on ? "bg-muted font-bold text-foreground" : "font-semibold text-muted-foreground")}>
                  {icons[k]}
                  <span className="max-w-full truncate px-1">{i.label}</span>
                </span>
              </Link>
            </li>
          );
        })}
        {items.slice(1).map((i, k) => {
          const on = path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={on ? "page" : undefined} className="flex h-14 items-center justify-center px-0.5">
                <span className={cn("flex w-full max-w-[4.75rem] flex-col items-center gap-0.5 rounded-2xl py-1 text-[11px] transition", on ? "bg-muted font-bold text-foreground" : "font-semibold text-muted-foreground")}>
                  {icons[k + 1]}
                  <span className="max-w-full truncate px-1">{i.label}</span>
                </span>
              </Link>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={() => window.dispatchEvent(new Event(MORE_EVENT))} className="flex h-14 w-full items-center justify-center px-0.5">
            <span className="flex w-full max-w-[4.75rem] flex-col items-center gap-0.5 rounded-2xl py-1 text-[11px] font-semibold text-muted-foreground">
              {more.icon}
              <span className="max-w-full truncate px-1">{more.label}</span>
            </span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

export const MORE_EVENT = "nd:ict-more";
/** `notes` opens the lesson's own notes tab on a lesson page, else this course's notes (`href`). `exact` marks the item active only on that very page. */
export type MoreItem = { href?: string; event?: "contents" | "tutor" | "notes"; label: string; icon: ReactNode; need?: "serial"; exact?: boolean; /** Left out on lesson pages, whose own bar already has it. */ notOnLesson?: boolean; /** Only on lesson pages, which have no course tab bar. */ onlyOnLesson?: boolean };

/** Every tool of the course in one sheet (phones' "more", the header's tools button). */
export function CourseMore({ items, title, close, base }: { items: MoreItem[]; title: string; close: string; base: string }) {
  const [open, setOpen] = useState(false);
  const { me, course } = useIctMe();
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(MORE_EVENT, on);
    return () => window.removeEventListener(MORE_EVENT, on);
  }, []);
  const path = usePathname();
  // Lesson pages (/ict/<chapter>/<lesson>) have their own bottom bar.
  const seg = path.replace(/^\/(bn|en)\/ict\/?/, "").split("/").filter(Boolean);
  const onLessonPage = seg.length === 2 && !TOOL_ROOTS.includes(seg[0]);
  const resolve = (h: string) => h.replace("{course}", course?.slug ?? "hsc-ict").replace("{courseId}", course?.id ?? "").replace("{serial}", me?.serial ?? "");
  return (
    <Overlay open={open} onClose={() => setOpen(false)} side="bottom" title={title} closeLabel={close}>
      <ul className="grid grid-cols-4 gap-1.5 p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {items
          .filter((i) => (i.need !== "serial" || me?.serial) && !(i.notOnLesson && onLessonPage) && !(i.onlyOnLesson && !onLessonPage))
          .map((i) => {
            const to = i.href ? resolve(i.href.startsWith("/") ? i.href : `${base}/${i.href}`) : "";
            const page = to.split(/[?#]/)[0];
            const on = !!i.href && !i.event && (i.exact ? path === page : path === page || path.startsWith(`${page}/`));
            const body = (
              <>
                <span className={cn("grid size-11 place-items-center rounded-2xl transition", on ? "bg-foreground text-background" : "bg-muted")}>{i.icon}</span>
                <span className={cn("text-center text-xs leading-tight", on ? "font-bold text-foreground" : "font-semibold")}>{i.label}</span>
              </>
            );
            const cls = cn("flex h-full flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 transition hover:bg-muted/60 active:scale-95", on && "bg-muted/70");
                        return (
              <li key={i.label}>
                {i.href && !i.event ? (
                  <Link href={to} aria-current={on ? "page" : undefined} onClick={() => setOpen(false)} className={cls}>
                    {body}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={cn(cls, "w-full")}
                    onClick={() => {
                      setOpen(false);
                      if (i.event === "contents") window.dispatchEvent(new Event(CONTENTS_EVENT));
                      if (i.event === "tutor") window.dispatchEvent(new CustomEvent("nd:ict-tutor", { detail: {} }));
                      if (i.event === "notes") openCourseNotes();
                    }}
                  >
                    {body}
                  </button>
                )}
              </li>
            );
          })}
      </ul>
    </Overlay>
  );
}

/** A button that opens the course's "more" sheet. */
export function MoreButton({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(MORE_EVENT))} aria-label={label} title={label} className={className}>
      {children}
    </button>
  );
}

/** On a lesson page (computers): jump to the lesson's Q&A. Phones have it in the lesson's bottom bar. */
export function QaHeaderButton({ label }: { label: string }) {
  const path = usePathname();
  const rest = path.replace(/^\/(bn|en)\/ict\/?/, "").split("/").filter(Boolean);
  if (!(rest.length === 2 && !TOOL_ROOTS.includes(rest[0]))) return null;
  return (
    <button type="button" onClick={() => openLessonQa()} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-3 text-sm font-semibold max-sm:hidden">
      <QaIcon className="size-5" /> {label}
    </button>
  );
}

/** Phones: the tests button beside the bell; it shows as the open tab while the learner is on the tests pages. */
export function TestsHeaderLink({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  const path = usePathname();
  const on = path === href || path.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      aria-current={on ? "page" : undefined}
      className={cn("grid size-10 shrink-0 place-items-center rounded-full transition active:scale-95 lg:hidden", on ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}
    >
      {children}
    </Link>
  );
}

/**
 * The learner's day in the header: the streak (days in a row with practice) and today's XP, and on wide
 * screens a "continue" link to the next lesson they should do. Signed-out learners see nothing here.
 */
export function HeaderToday({ locale, base, labels }: { locale: Locale; base: string; labels: { streak: string; xp: string; next: string } }) {
  const { me } = useIctMe();
  const path = usePathname();
  if (!me) return null;
  const streak = me.streak ?? 0;
  const next = me.next && me.next.chapter ? me.next : null;
  const nextHref = next ? `${base}/${next.chapter}/${next.lesson}` : null;
  const streakText = labels.streak.replace("{n}", formatNumber(streak, locale));
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <Link
        href={base}
        title={`${streakText} · ${labels.xp.replace("{n}", formatNumber(me.xp ?? 0, locale))}`}
        aria-label={streakText}
        className={cn("inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-sm font-bold tabular-nums transition", streak > 0 ? "bg-warning-soft text-warning" : "bg-muted text-muted-foreground")}
      >
        <Flame className={cn("size-[18px]", streak > 0 ? "text-warning" : "")} />
        {formatNumber(streak, locale)}
        <span className="font-semibold max-xl:hidden">· {labels.xp.replace("{n}", formatNumber(me.xp ?? 0, locale))}</span>
      </Link>
      {next && nextHref && path !== nextHref && (
        <Link href={nextHref} className="hidden h-9 min-w-0 max-w-[10rem] items-center gap-1.5 rounded-full border border-border px-3 text-sm font-semibold transition hover:bg-muted xl:inline-flex 2xl:max-w-[18rem]" title={next.title}>
          <PlayCircle className="size-[18px] shrink-0 text-success" />
          <span className="shrink-0 text-muted-foreground max-2xl:hidden">{labels.next}</span>
          <span className="truncate">{next.title}</span>
        </Link>
      )}
    </div>
  );
}
