"use client";

import { ArrowUpRight, Loader2, Megaphone, MessageCircleQuestion, Minus, NotebookPen, Sparkles, X } from "@/components/icons";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { enrollCourse } from "@/app/actions/courses";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import type { ThreadLabels } from "@/components/community/comment-thread";
import { openSathi } from "@/components/help/open-sathi";
import { useChat } from "@/components/messages/chat-dock";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { hereLesson, openPanel, PANEL_EVENT, useNewsDot, type HereLesson, type PanelKind, type PanelScope } from "./panel-store";

/*
 * The course's Q&A, notes and announcements. Q&A and announcements are popups; the notes are a chat of
 * the site's chat dock (a window on computers, a sheet on phones, a bubble when minimised, merged with
 * the other chats' bubbles). Q&A and notes both have two views, "this lesson" and "whole course".
 * Mounted once per course page; the bodies are downloaded when first opened.
 */

const Wait = () => (
  <p className="grid place-items-center py-14 text-muted-foreground">
    <Loader2 className="size-5 animate-spin" />
  </p>
);
const QaPanel = dynamic(() => import("./panel-qa").then((m) => m.QaPanel), { ssr: false, loading: Wait });
const NotesPanel = dynamic(() => import("./panel-notes").then((m) => m.NotesPanel), { ssr: false, loading: Wait });
const NewsPanel = dynamic(() => import("./panel-news").then((m) => m.NewsPanel), { ssr: false, loading: Wait });

export type PanelCourse = { id: string; slug: string; enrolled: boolean; /** Teachers and staff may read and answer without enrolling. */ staff: boolean };
export type LessonLink = { id: string; key: string | null };

export type PanelProps = {
  course: PanelCourse;
  lesson: HereLesson | null;
  scope: PanelScope;
  setScope: (s: PanelScope) => void;
  locale: Locale;
  lessonHref: (l: LessonLink) => string;
  /** Where the course itself is read (course-wide questions link there). */
  homeHref: string;
  close: () => void;
};

/** The notes' name in the chat dock. */
const NOTES = "notes";

/** Tells the popups which lesson is on screen (rendered by lesson pages). */
export function HereLesson({ id, title, preview = false, module = "", lessonKey = null }: Pick<HereLesson, "id" | "title"> & Partial<HereLesson>) {
  useEffect(() => {
    hereLesson.set({ id, title, preview, module, lessonKey });
    return () => {
      if (hereLesson.get()?.id === id) hereLesson.set(null);
    };
  }, [id, title, preview, module, lessonKey]);
  return null;
}

export function CoursePanels({
  course,
  locale,
  community,
  notes,
  lessonHref,
  homeHref,
  onEnrolled,
  hashScope,
  newsHash = true,
}: {
  /** Null while it is still loading. */
  course: PanelCourse | null;
  locale: Locale;
  community: ThreadLabels;
  notes: Dict["notes"];
  lessonHref: PanelProps["lessonHref"];
  homeHref: string;
  onEnrolled: () => void | Promise<void>;
  /** A #comment- link on this page opens the Q&A; off where the old section shows it. */
  hashScope: boolean;
  /** `#news` opens the popup; off where the page has its own announcements tab. */
  newsHash?: boolean;
}) {
  const T = COURSE_PANELS[locale];
  const here = hereLesson.use();
  const [kind, setKind] = useState<PanelKind | null>(null);
  const [scope, setScope] = useState<PanelScope>("course");
  const { status, user } = useAccount();
  const chat = useChat();
  const registerApp = chat?.registerApp;
  useEffect(() => registerApp?.({ id: NOTES, name: T.notes, icon: <NotebookPen className="size-1/2" /> }), [registerApp, T.notes]);
  const openNotes = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    openNotes.current = () => chat?.openApp(NOTES);
  });

  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ kind: PanelKind; scope?: PanelScope }>).detail;
      setScope(d.scope ?? (hereLesson.get() ? "lesson" : "course"));
      if (d.kind === "notes") openNotes.current?.();
      else setKind(d.kind);
    };
    window.addEventListener(PANEL_EVENT, on);
    return () => window.removeEventListener(PANEL_EVENT, on);
  }, []);
  // Links from the bell and e-mails: #comment-<id> opens the Q&A, #news the announcements.
  useEffect(() => {
    const go = () => {
      const h = window.location.hash;
      if (newsHash && h === "#news") openPanel("news");
      else if (hashScope && /^#comment-[0-9a-f-]{36}$/.test(h)) openPanel("qa");
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [hashScope, newsHash]);

  const close = () => {
    setKind(null);
    // Otherwise the next lesson, or opening the popup again, would jump to the same comment.
    if (/^#(comment-|news$)/.test(window.location.hash) && (newsHash || window.location.hash !== "#news")) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  };
  const lesson = here;
  const view: PanelScope = lesson ? scope : "course";
  const member = !!course && (course.enrolled || course.staff);
  const allowed = member || (kind === "qa" && view === "lesson" && !!lesson?.preview);
  const Icon = kind === "news" ? Megaphone : MessageCircleQuestion;
  const props: PanelProps | null = course && { course, lesson, scope: view, setScope, locale, lessonHref, homeHref, close };

  const slot = chat?.slots[NOTES];
  const gate = props && <Gate T={T} locale={locale} signedIn={!!user} courseId={props.course.id} onEnrolled={onEnrolled} />;
  const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";
  const notesChat = chat && slot && (
    <div className="flex h-full min-h-0 flex-col bg-card" onClickCapture={(e) => chat.follow(NOTES, e)}>
      <div className="flex items-center gap-2.5 border-b border-border px-3 py-2.5 sm:px-4">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-muted">
          <NotebookPen className="size-5" />
        </span>
        <p className="min-w-0 flex-1 truncate font-bold">{T.notes}</p>
        <button type="button" onClick={() => chat.minimiseApp(NOTES)} aria-label={T.minimise} title={T.minimise} className={iconBtn}>
          <Minus className="size-[18px]" />
        </button>
        <button type="button" onClick={() => chat.closeApp(NOTES)} aria-label={T.close} title={T.close} className={iconBtn}>
          <X className="size-[18px]" />
        </button>
      </div>
      <div className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto">
        {!props || status !== "ready" ? (
          <Wait />
        ) : (
          <>
            {lesson && <ScopeTabs T={T} scope={view} setScope={setScope} lessonTitle={lesson.title} />}
            {member ? <NotesPanel key={view + (lesson?.id ?? "")} {...props} close={() => {}} labels={notes} userId={user?.id ?? ""} /> : gate}
          </>
        )}
      </div>
      {member && (
        <Link href={`/${locale}/dashboard/notes?course=${course.id}`} className="m-3 mt-0 flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-muted text-sm font-semibold">
          {T.allNotes} <ArrowUpRight className="size-4" />
        </Link>
      )}
    </div>
  );

  return (
    <>
    {slot && createPortal(notesChat, slot)}
    <Overlay
      open={!!kind}
      onClose={close}
      side="full"
      closeLabel={T.close}
      title={
        <span className="flex items-center gap-2">
          <Icon className="size-5" /> {kind ? T[kind] : ""}
        </span>
      }
      bodyClassName="flex flex-col"
    >
      {!kind || !props || status !== "ready" ? (
        <Wait />
      ) : kind === "news" ? (
        <NewsPanel {...props} />
      ) : (
        <>
          {lesson && <ScopeTabs T={T} scope={view} setScope={setScope} lessonTitle={lesson.title} />}
          {!allowed ? gate : <QaPanel key={view + (lesson?.id ?? "")} {...props} labels={community} />}
        </>
      )}
    </Overlay>
    </>
  );
}

/** "This lesson" | "Whole course", with the lesson's name under it. */
function ScopeTabs({ T, scope, setScope, lessonTitle }: { T: (typeof COURSE_PANELS)["bn"]; scope: PanelScope; setScope: (s: PanelScope) => void; lessonTitle: string }) {
  return (
    <div className="sticky top-0 z-20 shrink-0 bg-card px-4 pb-1 pt-3">
      <div role="tablist" aria-label={T.scope} className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
        {(["lesson", "course"] as const).map((s) => (
          <button key={s} type="button" role="tab" aria-selected={scope === s} onClick={() => setScope(s)} className={cn("h-10 rounded-full text-sm font-semibold transition", scope === s ? "bg-card text-foreground shadow-soft dark:bg-foreground dark:text-background" : "text-muted-foreground hover:text-foreground")}>
            {s === "lesson" ? T.thisLesson : T.wholeCourse}
          </button>
        ))}
      </div>
      {scope === "lesson" && <p className="truncate px-1 pt-2 text-sm font-semibold">{lessonTitle}</p>}
    </div>
  );
}

/** Not signed in, or not enrolled yet: what it takes, with the button for it. */
export function Gate({ T, locale, signedIn, courseId, onEnrolled }: { T: (typeof COURSE_PANELS)["bn"]; locale: Locale; signedIn: boolean; courseId: string; onEnrolled: () => void | Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="m-4 flex flex-col items-center gap-4 rounded-3xl bg-muted/60 px-6 py-10 text-center">
      <MessageCircleQuestion className="size-9 text-muted-foreground" />
      <p className="max-w-xs text-[15px] leading-relaxed">{signedIn ? T.gateEnroll : T.gateLogin}</p>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (!signedIn) return openLogin(`/${locale}/login?next=${encodeURIComponent(window.location.pathname)}`);
          setBusy(true);
          const r = await enrollCourse(courseId).catch(() => null);
          if (r?.ok) await onEnrolled();
          else toast(T.enrollFailed);
          setBusy(false);
        }}
        className="inline-flex h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-60"
      >
        {!signedIn ? T.login : busy ? T.enrolling : T.enroll}
      </button>
    </div>
  );
}

/** A button that opens a popup; the announcements one carries a dot while something is unread. */
export function PanelButton({ kind, label, className, children, courseId, newsAt }: { kind: PanelKind; label: string; className?: string; children: ReactNode; courseId?: string; newsAt?: string | null }) {
  const dot = useNewsDot(courseId, newsAt) && kind === "news";
  return (
    <button type="button" onClick={() => openPanel(kind)} aria-label={label} title={label} className={cn("relative", className)}>
      {children}
      {dot && <NewsDot />}
    </button>
  );
}
/** The unread mark on the announcements tab of a course page. */
export function NewsTabDot({ courseId, newsAt }: { courseId: string; newsAt: string | null }) {
  return useNewsDot(courseId, newsAt) ? <NewsDot /> : null;
}
export const NewsDot = () => <span aria-hidden className="absolute right-1 top-1 size-2.5 rounded-full border-2 border-background bg-accent" />;

/** Under a lesson: ask about it, or write a note on it, both one tap away. */
export function LessonPanelButtons({ locale }: { locale: Locale }) {
  const T = COURSE_PANELS[locale];
  const cls = "flex h-14 items-center justify-center gap-2 rounded-2xl bg-card text-[15px] font-semibold shadow-soft transition hover:bg-muted active:scale-[0.98]";
  return (
    <div className="not-prose grid grid-cols-2 gap-3 print:hidden">
      <button type="button" onClick={() => openPanel("qa", "lesson")} className={cls}>
        <MessageCircleQuestion className="size-5" /> {T.askShort}
      </button>
      <button type="button" onClick={() => openPanel("notes", "lesson")} className={cls}>
        <NotebookPen className="size-5" /> {T.writeShort}
      </button>
    </div>
  );
}

/** Right column of the course player: the same popups as tiles, with Disha. */
export function PanelTiles({ locale, title, tutor, courseId, newsAt, news }: { locale: Locale; title: string; tutor: string; courseId: string; newsAt: string | null; /** Only the announcements and Disha (the popups are switched off). */ news?: boolean }) {
  const T = COURSE_PANELS[locale];
  const dot = useNewsDot(courseId, newsAt);
  const cls = "flex w-full min-w-0 flex-col items-center gap-1.5 rounded-2xl px-0.5 py-2.5 text-xs font-semibold transition hover:bg-muted active:scale-95";
  const tiles = [
    ...(news ? [] : [{ label: T.qa, icon: <MessageCircleQuestion className="size-[22px]" />, run: () => openPanel("qa", "lesson") }, { label: T.notes, icon: <NotebookPen className="size-[22px]" />, run: () => openPanel("notes", "lesson") }]),
    { label: T.news, icon: <Megaphone className="size-[22px]" />, run: () => openPanel("news"), dot },
    { label: tutor, icon: <Sparkles className="size-[22px]" />, run: () => openSathi() },
  ];
  return (
    <section>
      <h2 className="mb-2 px-1 font-bold">{title}</h2>
      <ul className="grid grid-cols-4 gap-1 rounded-3xl bg-card p-2 shadow-soft">
        {tiles.map((x) => (
          <li key={x.label}>
            <button type="button" onClick={x.run} className={cls}>
              <span className="relative">
                {x.icon}
                {x.dot && <NewsDot />}
              </span>
              {x.label}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
