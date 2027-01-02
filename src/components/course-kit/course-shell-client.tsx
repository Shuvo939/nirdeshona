"use client";

import { BookmarkCheck, BookOpen, Check, ChevronDown, ListChecks, Lock, PlayCircle, Search } from "@/components/icons";
import { HomeIcon, QaIcon } from "@/components/course-kit/course-icons";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { List as ContentsIcon } from "@/components/icons";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { openSathi } from "@/components/help/open-sathi";
import { useChat } from "@/components/messages/chat-dock";
import { useNewsDot } from "@/components/course/panel-store";
import { NewsDot, PanelButton } from "@/components/course/panels";
import { openTool, type ToolId } from "@/components/course-kit/course-tools";
import { useLeft } from "@/components/course-kit/left";
import { useCourseTalk } from "@/components/course-kit/talk";
import { useCourseMe } from "@/components/course-kit/me";
import { useCoursePrefs } from "@/components/course-kit/prefs";
import Link from "@/components/ui/link";
import { ScrollToCurrent } from "@/components/ui/scroll-to-current";
import { Overlay } from "@/components/ui/sheet";
import { checkKey, CHECK_SLUG } from "@/lib/ict/chapter-check";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Outline } from "@/lib/course-kit/content";
import { insideKit, KIT_ROOTS } from "@/lib/course-kit/kit";
import { NOTES_SLUG } from "@/lib/course-kit/notes";
import type { IctLabels } from "@/lib/i18n/ict";
import { cn } from "@/lib/utils";
import { useKit } from "./kit-context";
import { useUnits } from "./unit-order";

export type { Outline };
type NavItem = { href: string; label: string; exact?: boolean };

export const CONTENTS_EVENT = "nd:ict-contents";

/** "৪২% সম্পন্ন" under the course name, with a thin bar; nothing until the learner's progress is known. */
export function CourseProgress({ label, locale }: { label: string; locale: Locale }) {
  const { me } = useCourseMe();
  if (!me) return null;
  const total = me.total;
  const done = me.done;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const r = 14.8;
  const c = 2 * Math.PI * r;
  const text = label.replace("{p}", String(pct));
  // A small ring with the percentage inside.
  return (
    <span role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={text} title={text} className="relative grid size-11 shrink-0 place-items-center">
      <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="5" className="stroke-foreground/15" />
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="stroke-success transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="text-[10px] font-bold tabular-nums leading-none">{formatNumber(pct, locale)}%</span>
    </span>
  );
}

/** A chapter's own two rows in the contents, around its lessons and set like them: its page above, its check below. */
function ChapterRow({ href, icon, label, on, done, onOpen }: { href: string; icon: ReactNode; label: string; on: boolean; done?: boolean; onOpen: () => void }) {
  return (
    <li>
      <Link href={href} onClick={onOpen} aria-current={on ? "page" : undefined} className={cn("flex min-h-10 items-center gap-3 border-l-[3px] py-2 pl-5 pr-4 text-sm transition", on ? "border-foreground bg-muted" : "border-transparent hover:bg-muted/50")}>
        <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border", done ? "border-success bg-success text-background" : "border-border text-muted-foreground")}>{icon}</span>
        <span className={cn("min-w-0 flex-1 leading-snug", on && "font-semibold")}>{label}</span>
      </Link>
    </li>
  );
}

type ContentsProps = { outline: Outline; locale: Locale; labels: IctLabels["shell"]; left: IctLabels["left"]; chapter: { page: string; check: string; /** A unit without lessons yet. */ soon: string }; base: string };

/** Every chapter and lesson with done ticks and Pro locks, searchable; the current lesson is marked. In the drawer, and (`side`) in the sidebar of computers. */
function ContentsList({ outline, locale, labels: S, left: LT, chapter: C, base, side, onPick = () => {} }: ContentsProps & { side?: boolean; onPick?: () => void }) {
  const kit = useKit();
  const units = useUnits();
  const [q, setQ] = useState("");
  const path = usePathname();
  const { me, lessonLocked } = useCourseMe();
  const { marks } = useCoursePrefs();
  const skipped = useLeft();
  const leftOf = useMemo(() => new Map(skipped.groups.flatMap((g) => g.items.map((x) => [x.key, x] as const))), [skipped]);
  const done = useMemo(() => new Set(Object.entries(me?.lessons ?? {}).filter(([, l]) => l.done).map(([k]) => k)), [me]);
  const current = outline.flatMap((c) => c.lessons.map((l) => ({ c, l }))).find(({ c, l }) => path === `${base}/${c.slug}/${l.slug}`);
  // The chapter on screen: one of its lessons, its own page or its check.
  const here = outline.find((c) => path === `${base}/${c.slug}` || path.startsWith(`${base}/${c.slug}/`))?.n ?? null;
  // Long lists: only the chapter being read starts open (the first one elsewhere); the others are one tap away.
  const [picked, setPicked] = useState<Record<number, boolean>>({});
  const query = q.trim().toLowerCase();
  // Part by part, in the order of the learner's book.
  const groups = units.groups(outline);
  const chapters = groups
    .flatMap((g) => g.units)
    .filter((c) => !c.soon)
    .map((c) => ({ ...c, lessons: query ? c.lessons.filter((l) => l.title.toLowerCase().includes(query)) : c.lessons }))
    .filter((c) => !query || c.lessons.length > 0);
  return (
    <div className={side ? undefined : "flex min-h-0 flex-1 flex-col"}>
      {/* The sidebar has no search: the header beside it has one. */}
      {!side && (
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          {/* The course home beside the search, only as wide as its name, so the search keeps the room. */}
          <Link href={base} onClick={onPick} aria-current={path === base ? "page" : undefined} className={cn("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition active:scale-[0.98]", path === base ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
            <HomeIcon className="size-4 shrink-0" /> {S.home}
          </Link>
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-3.5">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={S.searchLessons} className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none" />
          </label>
        </div>
      )}
      <div className={side ? "-mx-3 -mt-4" : "nd-scroll-thin min-h-0 flex-1 overflow-y-auto pb-6"}>
        {/* Opens at the lesson the learner is on (e.g. chapter 3, lesson 8), not at the top. */}
        <ScrollToCurrent watch={side ? path : undefined} />
        {chapters.length === 0 && <p className="px-4 text-sm text-muted-foreground">{S.noMatch}</p>}
        {groups.map((g) => (
          <Fragment key={g.part?.id ?? "all"}>
        {g.part && chapters.some((c) => g.units.some((x) => x.n === c.n)) && <h3 className="border-b border-border bg-muted/40 px-4 py-2 text-xs font-bold text-muted-foreground">{g.part[locale].title}</h3>}
        {chapters.filter((c) => g.units.some((x) => x.n === c.n)).map((c) => {
          const isShut = !query && !(picked[c.n] ?? c.n === (here ?? chapters[0].n));
          const cDone = c.lessons.filter((l) => done.has(l.key)).length;
          return (
            <section key={c.n} className="border-b border-border last:border-0">
              <button
                type="button"
                onClick={() => setPicked((s) => ({ ...s, [c.n]: isShut }))}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50"
                aria-expanded={!isShut}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground text-sm font-bold text-background">{formatNumber(units.no(c.n), locale)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-5">{c.title}</span>
                  <span className="block text-xs leading-4 tabular-nums text-muted-foreground">
                    {formatNumber(cDone, locale)}/{formatNumber(c.lessons.length, locale)}
                  </span>
                </span>
                <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", !isShut && "rotate-180")} />
              </button>
              {!isShut && (
                <ul className="pb-2">
                  {!query && <ChapterRow href={`${base}/${c.slug}`} icon={<BookOpen className="size-3" />} label={C.page} on={path === `${base}/${c.slug}`} onOpen={onPick} />}
                  {c.lessons.map((l, i) => {
                    const on = current?.l.key === l.key;
                    const isDone = done.has(l.key);
                    const locked = lessonLocked(l.key);
                    return (
                      <li key={l.key}>
                        <Link
                          href={`${base}/${c.slug}/${l.slug}`}
                          onClick={onPick}
                          aria-current={on ? "page" : undefined}
                          className={cn("flex items-start gap-3 border-l-[3px] py-2 pl-5 pr-4 text-sm transition", on ? "border-foreground bg-muted" : "border-transparent hover:bg-muted/50")}
                        >
                          <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold", isDone ? "border-success bg-success text-background" : "border-border text-muted-foreground")}>
                            {isDone ? <Check className="size-3" /> : locked ? <Lock className="size-2.5" /> : formatNumber(i + 1, locale)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cn("block leading-snug", on && "font-semibold")}>{l.title}</span>
                            <span className="text-xs text-muted-foreground">{S.minutesN.replace("{n}", formatNumber(l.minutes, locale))}
                              {leftOf.has(l.key) && <span className="font-semibold text-warning">, {leftOf.get(l.key)!.jumped ? LT.jumped : LT.leftN.replace("{n}", formatNumber(leftOf.get(l.key)!.parts.length, locale))}</span>}
                            </span>
                          </span>
                          {marks[l.key] && <BookmarkCheck className="mt-0.5 size-4 shrink-0" />}
                        </Link>
                      </li>
                    );
                  })}
                  {!query && (
                    <ChapterRow
                      href={`${base}/${c.slug}/${CHECK_SLUG}`}
                      icon={done.has(checkKey(c.n, kit.unit)) ? <Check className="size-3" /> : <ListChecks className="size-3" />}
                      done={done.has(checkKey(c.n, kit.unit))}
                      label={C.check.replace("{n}", formatNumber(units.no(c.n), locale))}
                      on={path === `${base}/${c.slug}/${CHECK_SLUG}`}
                      onOpen={onPick}
                    />
                  )}
                </ul>
              )}
            </section>
          );
        })}
        {/* Not written yet: named, so the whole course is seen, with nothing to open. */}
        {!query && g.units.filter((c) => c.soon).map((c) => (
          <p key={c.n} className="flex items-center gap-3 border-b border-border px-4 py-3 text-muted-foreground last:border-0">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-sm font-bold">{formatNumber(units.no(c.n), locale)}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold leading-5">{c.title}</span>
              <span className="block text-xs leading-4">{C.soon}</span>
            </span>
          </p>
        ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

/** Phones and tablets: the contents in a drawer. */
export function CourseContents({ title, ...list }: ContentsProps & { title: string }) {
  const S = list.labels;
  const [open, setOpen] = useState(false);
  // Other parts of the player (the phone's bottom bar) open the contents with this event.
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(CONTENTS_EVENT, on);
    return () => window.removeEventListener(CONTENTS_EVENT, on);
  }, []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground lg:hidden" aria-haspopup="dialog" aria-label={S.contents} title={S.contents}>
        <ContentsIcon className="size-[26px]" />
      </button>
      <Overlay open={open} onClose={() => setOpen(false)} side="left" title={title} closeLabel={S.close} className="max-sm:w-full max-sm:max-w-none" bodyClassName="flex flex-col">
        <ContentsList {...list} onPick={() => setOpen(false)} />
      </Overlay>
    </>
  );
}

/** Computers: the left sidebar of every course page. The course's sections as tiles, then its chapters and lessons. */
export function CourseSide(list: ContentsProps) {
  return <ContentsList {...list} side />;
}

const TOOL_ROOTS = KIT_ROOTS;
/** A chapter's page, its lessons and its check have the lesson bar at the bottom (LessonBar), not the tab bar. */
const hasLessonBar = (seg: string[]) => (seg.length === 1 || seg.length === 2) && !TOOL_ROOTS.includes(seg[0]);

/** Phones: the course's own bottom bar (home, labs, playground, challenges, search, more); chapters and lessons show their own bar instead. */
export function CourseTabBar({ label, items, icons, search, more }: { /** The course's name. */ label: string; items: NavItem[]; icons: ReactNode[]; search: { label: string; icon: ReactNode }; more: { label: string; icon: ReactNode } }) {
  const kit = useKit();
  const path = usePathname();
  const { course } = useCourseMe();
  const newsDot = useNewsDot(course?.id, course?.newsAt);
  const rest = insideKit(kit, path) ?? [];
  if (hasLessonBar(rest)) return null;
  return (
    <nav data-bottom-bar className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md sm:hidden print:hidden" aria-label={label}>
      <ul className="grid grid-cols-6">
        {[items[0]].map((i, k) => {
          const on = i.exact ? path === i.href : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={on ? "page" : undefined} className={cn("flex h-[calc(3.75rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] items-center justify-center transition active:bg-muted", on && "bg-muted")}>
                <span className={cn("flex w-full min-w-0 flex-col items-center gap-0.5 text-[11px]", on ? "font-bold text-foreground" : "font-semibold text-muted-foreground")}>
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
              <Link href={i.href} aria-current={on ? "page" : undefined} className={cn("flex h-[calc(3.75rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] items-center justify-center transition active:bg-muted", on && "bg-muted")}>
                <span className={cn("flex w-full min-w-0 flex-col items-center gap-0.5 text-[11px]", on ? "font-bold text-foreground" : "font-semibold text-muted-foreground")}>
                  {icons[k + 1]}
                  <span className="max-w-full truncate px-1">{i.label}</span>
                </span>
              </Link>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={() => openTool("search")} aria-haspopup="dialog" className="flex h-[calc(3.75rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] w-full items-center justify-center transition active:bg-muted">
            <span className="flex w-full min-w-0 flex-col items-center gap-0.5 text-[11px] font-semibold text-muted-foreground">
              {search.icon}
              <span className="max-w-full truncate px-1">{search.label}</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" onClick={() => window.dispatchEvent(new Event(MORE_EVENT))} className="flex h-[calc(3.75rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] w-full items-center justify-center transition active:bg-muted">
            <span className="flex w-full min-w-0 flex-col items-center gap-0.5 text-[11px] font-semibold text-muted-foreground">
              <span className="relative">
                {more.icon}
                {newsDot && <NewsDot />}
              </span>
              <span className="max-w-full truncate px-1">{more.label}</span>
            </span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

export const MORE_EVENT = "nd:ict-more";
/** `qa`, `notes` and `news` open the course's popups. `exact` marks the item active only on that very page. */
export type MoreItem = { href?: string; event?: "contents" | "tutor" | "chat" | "notes" | "qa" | "news" | ToolId; label: string; icon: ReactNode; need?: "serial"; exact?: boolean; /** Left out on chapter and lesson pages, whose own bar already has it. */ notOnLesson?: boolean; /** Only on chapter and lesson pages, which have no course tab bar. */ onlyOnLesson?: boolean };

/** Every tool of the course in one sheet (phones' "more", the header's tools button). */
export function CourseMore({ items, title, close, base, locale }: { locale: Locale; items: MoreItem[]; title: string; close: string; base: string }) {
  const kit = useKit();
  const [open, setOpen] = useState(false);
  const { me, course } = useCourseMe();
  const talk = useCourseTalk();
  const chat = useChat();
  const { user } = useAccount();
  const skipped = useLeft();
  const newsDot = useNewsDot(course?.id, course?.newsAt);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(MORE_EVENT, on);
    return () => window.removeEventListener(MORE_EVENT, on);
  }, []);
  const path = usePathname();
  // Chapters and lessons have their own bottom bar.
  const seg = insideKit(kit, path) ?? [];
  const onLessonPage = hasLessonBar(seg);
  const resolve = (h: string) => h.replace("{course}", course?.slug ?? kit.slug).replace("{courseId}", course?.id ?? "").replace("{serial}", me?.serial ?? "");
  return (
    <Overlay open={open} onClose={() => setOpen(false)} side="bottom" title={title} closeLabel={close}>
      <ul className="grid grid-cols-4 gap-1.5 p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {items
          // The old way has the lesson's Q&A only under the lesson.
          .filter((i) => !(i.event === "qa" && talk.old))
          .filter((i) => (i.need !== "serial" || me?.serial) && !(i.notOnLesson && onLessonPage) && !(i.onlyOnLesson && !onLessonPage))
          .map((i) => {
            const to = i.href ? resolve(i.href.startsWith("/") ? i.href : `${base}/${i.href}`) : "";
            const page = to.split(/[?#]/)[0];
            const on = !!i.href && !i.event && (i.exact ? path === page : path === page || path.startsWith(`${page}/`));
            const body = (
              <>
                <span className={cn("relative grid size-11 place-items-center rounded-2xl transition", on ? "bg-foreground text-background" : "bg-muted")}>
                  {i.icon}
                  {i.event === "news" && newsDot && <NewsDot />}
                  {i.event === "left" && skipped.count.all > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-warning px-1 text-[11px] font-bold tabular-nums text-background">{formatNumber(Math.min(99, skipped.count.all), locale)}</span>}
                </span>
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
                      if (i.event === "tutor") openSathi();
                      if (i.event === "chat") return void (user ? chat?.openList() : openLogin(`/${locale}/login?next=${encodeURIComponent(path)}`));
                      if (i.event === "notes" || i.event === "qa" || i.event === "news") talk.open(i.event);
                      if (i.event === "search" || i.event === "marks" || i.event === "study" || i.event === "settings" || i.event === "tour" || i.event === "left") openTool(i.event);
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

/** Computers: the Q&A popup, on every course page (phones: the lesson's bottom bar and the "more" sheet). */
export function QaHeaderButton({ label }: { label: string }) {
  const kit = useKit();
  const path = usePathname();
  const rest = insideKit(kit, path) ?? [];
  const talk = useCourseTalk();
  if (talk.old && !(rest.length === 2 && !TOOL_ROOTS.includes(rest[0]))) return null;
  return (
    <button type="button" onClick={() => talk.open("qa")} aria-label={label} title={label} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground/[0.07] px-2.5 text-sm font-semibold text-muted-foreground transition hover:text-foreground max-sm:hidden lg:px-3">
      <QaIcon className="size-5" /> <span className="max-[1400px]:hidden">{label}</span>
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
      className={cn("grid size-9 shrink-0 place-items-center rounded-full transition active:scale-95 lg:hidden", on ? "bg-foreground text-background" : "bg-foreground/[0.07] text-muted-foreground hover:bg-foreground/[0.12] hover:text-foreground")}
    >
      {children}
    </Link>
  );
}

/** Wide screens: a "continue" link to the next lesson the learner should do. */
export function HeaderNext({ base, label }: { base: string; label: string }) {
  const { me } = useCourseMe();
  const path = usePathname();
  const next = me?.next?.chapter ? me.next : null;
  const nextHref = next ? `${base}/${next.chapter}/${next.lesson}` : null;
  if (!next || !nextHref || path === nextHref) return null;
  return (
    <Link href={nextHref} className="hidden h-9 min-w-0 max-w-[10rem] items-center gap-1.5 rounded-full border border-border px-3 text-sm font-semibold transition hover:bg-muted min-[1400px]:inline-flex 2xl:max-w-[18rem]" title={next.title}>
      <PlayCircle className="size-[18px] shrink-0 text-success" />
      <span className="shrink-0 text-muted-foreground max-2xl:hidden">{label}</span>
      <span className="truncate">{next.title}</span>
    </Link>
  );
}

/** On a lesson: a hairline along the header's bottom edge for how far the page is scrolled. */
export function LessonScroll({ base }: { base: string }) {
  const seg = usePathname().slice(base.length + 1).split("/");
  const lesson = seg.length === 2 && !TOOL_ROOTS.includes(seg[0]) && seg[1] !== CHECK_SLUG && seg[1] !== NOTES_SLUG ? seg.join("/") : null;
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!lesson) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const p = total > 1 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    // The page grows as pictures and a Pro lesson's body arrive.
    const ro = new ResizeObserver(on);
    ro.observe(document.body);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [lesson]);
  if (!lesson) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5">
      <div ref={bar} data-lesson-scroll className="h-full origin-left bg-go" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}

/** The course notes, one tap away in the header (they open in a sheet over the lesson). */
export function NotesHeaderButton({ label, children }: { label: string; children: ReactNode }) {
  const talk = useCourseTalk();
  return (
    <button type="button" onClick={() => talk.open("notes")} aria-label={label} title={label} className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground/[0.07] text-muted-foreground transition lg:size-10 hover:bg-foreground/[0.12] hover:text-foreground active:scale-95">
      {children}
    </button>
  );
}

/** Computers: the announcements, with a dot while a new one is unread (phones: in the "more" sheet). */
export function NewsHeaderButton({ label, children }: { label: string; children: ReactNode }) {
  const { course } = useCourseMe();
  return (
    <PanelButton kind="news" label={label} courseId={course?.id} newsAt={course?.newsAt} className="grid size-9 shrink-0 lg:size-10 place-items-center rounded-full bg-foreground/[0.07] text-muted-foreground transition hover:bg-foreground/[0.12] hover:text-foreground active:scale-95 max-sm:hidden">
      {children}
    </PanelButton>
  );
}
