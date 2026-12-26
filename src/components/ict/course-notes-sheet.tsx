"use client";

import { ArrowUpRight, Loader2, NotebookPen, PictureInPicture2, Pin } from "@/components/icons";
import { useCallback, useEffect, useRef, useState } from "react";

import { myCourseNotes } from "@/app/actions/courses";
import { NOTES_CHANGED } from "@/components/course/notes";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";

import { pinBubble } from "./bubbles";
import { lessonPathOf } from "@/lib/ict/lesson-path";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { cn } from "@/lib/utils";

import { useIctMe } from "./me";

export const NOTES_EVENT = "nd:ict-notes";
export const openCourseNotes = () => window.dispatchEvent(new Event(NOTES_EVENT));

type Note = { id: string; body: string; color: "yellow" | "green" | "blue" | "red" | null; pinned: boolean; createdAt: string; lessonId: string | null; lessonKey: string | null; lessonTitle: string; moduleTitle: string };
const EDGE = { yellow: "border-l-warning", green: "border-l-success", blue: "border-l-primary", red: "border-l-danger" } as const;

/**
 * Every note the learner wrote in this course, in a full-width sheet grouped by chapter and lesson.
 * It reloads whenever a note is added, changed or removed anywhere on the page (no refresh needed).
 */
export function CourseNotesSheet({ locale, S, allHref }: { locale: Locale; S: IctLabels["shell"]; allHref: string }) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [busy, setBusy] = useState(false);
  const { me, course } = useIctMe();
  const stale = useRef(true);
  const courseId = course?.id;
  const enrolled = !!me?.enrolled;

  const load = useCallback(async () => {
    if (!courseId || !enrolled) return;
    setBusy(true);
    const r = await myCourseNotes(courseId).catch(() => null);
    setBusy(false);
    if (r && "notes" in r) {
      setNotes(r.notes as Note[]);
      stale.current = false;
    }
  }, [courseId, enrolled]);

  useEffect(() => {
    const show = () => setOpen(true);
    const changed = () => {
      stale.current = true;
    };
    window.addEventListener(NOTES_EVENT, show);
    window.addEventListener(NOTES_CHANGED, changed);
    return () => {
      window.removeEventListener(NOTES_EVENT, show);
      window.removeEventListener(NOTES_CHANGED, changed);
    };
  }, []);
  // Load when opened, and again live while it is open.
  useEffect(() => {
    if (!open) return;
    if (stale.current) queueMicrotask(() => void load());
    const live = () => void load();
    window.addEventListener(NOTES_CHANGED, live);
    return () => window.removeEventListener(NOTES_CHANGED, live);
  }, [open, load]);

  const groups: { module: string; lessons: { id: string | null; key: string | null; title: string; notes: Note[] }[] }[] = [];
  for (const n of notes ?? []) {
    let g = groups.find((x) => x.module === n.moduleTitle);
    if (!g) groups.push((g = { module: n.moduleTitle, lessons: [] }));
    let l = g.lessons.find((x) => x.id === n.lessonId);
    if (!l) g.lessons.push((l = { id: n.lessonId, key: n.lessonKey, title: n.lessonTitle, notes: [] }));
    l.notes.push(n);
  }

  return (
    <Overlay
      open={open}
      onClose={() => setOpen(false)}
      side="full"
      title={
        <span className="flex items-center gap-2">
          <NotebookPen className="size-4" /> {S.courseNotes}
          {notes && notes.length > 0 && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{S.notesCount.replace("{n}", formatNumber(notes.length, locale))}</span>}
          <button type="button" onClick={() => (pinBubble("notes"), setOpen(false))} aria-label={S.bubble} title={S.bubble} className="ml-auto grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
            <PictureInPicture2 className="size-5" />
          </button>
        </span>
      }
      closeLabel={S.close}
      footer={
        enrolled ? (
          <Link href={allHref.replace("{courseId}", courseId ?? "")} onClick={() => setOpen(false)} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-muted text-sm font-semibold">
            {S.allNotes} <ArrowUpRight className="size-4" />
          </Link>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-5 p-4">
        {!enrolled ? (
          <p className="rounded-2xl bg-muted p-4 text-sm text-muted-foreground">{S.notesLogin}</p>
        ) : notes === null ? (
          <p className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
          </p>
        ) : notes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">{S.notesEmpty}</p>
        ) : (
          groups.map((g) => (
            <section key={g.module} className="flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{g.module}</h3>
              {g.lessons.map((l) => (
                <div key={l.id ?? "course"} className="overflow-hidden rounded-2xl border border-border">
                  <Link href={`/${locale}${lessonPathOf(l.key)}`} onClick={() => setOpen(false)} className="flex items-center gap-2 border-b border-border bg-muted/50 px-3.5 py-2.5 text-sm font-semibold hover:bg-muted">
                    <span className="min-w-0 flex-1 truncate">{l.title || S.courseNotes}</span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                  <ul className="divide-y divide-border">
                    {l.notes.map((n) => (
                      <li key={n.id} className={cn("border-l-4 px-3.5 py-3", n.color ? EDGE[n.color] : "border-l-transparent")}>
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{n.body}</p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          {n.pinned && <Pin className="size-3" />}
                          {formatDate(n.createdAt, locale)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))
        )}
        {busy && notes && <Loader2 className="mx-auto size-4 animate-spin text-muted-foreground" />}
      </div>
    </Overlay>
  );
}
