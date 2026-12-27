"use client";

import { ArrowUpRight, ChevronDown, Loader2, Lock, Plus, Search } from "@/components/icons";
import { useEffect, useMemo, useState, useTransition } from "react";

import { addCourseNote, addLessonNote } from "@/app/actions/courses";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import type { Dict } from "@/lib/i18n/dict";
import { PhotoText, addText } from "@/components/photo/photo-text";
import { cn } from "@/lib/utils";

import { ColorPicker, COLORS, DOT, NoteCard, NOTES_CHANGED, serialize, type NoteItem } from "./notes";
import { changeNotes, loadNotes, notesStore, type CourseNote } from "./panel-store";
import type { PanelProps } from "./panels";

type Color = NoteItem["color"];
const byPin = (a: CourseNote, b: CourseNote) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt);

/** The learner's notes: write a new one, the lesson's own notes, or every note of the course by chapter and lesson. */
export function NotesPanel({ course, lesson, scope, locale, lessonHref, close, labels, userId }: PanelProps & { labels: Dict["notes"]; userId: string }) {
  const T = COURSE_PANELS[locale];
  const state = notesStore.use();
  const whole = scope === "course" || !lesson;
  const notes = state.key === `${course.id}:${userId}` ? state.notes : null;
  const [q, setQ] = useState("");
  const [color, setColor] = useState<Color>(null);

  useEffect(() => {
    void loadNotes(course.id, userId);
    // Notes written elsewhere on the page (the old section, another tab of the popup's own lists stay in step by themselves).
    const again = () => void loadNotes(course.id, userId, true);
    window.addEventListener(NOTES_CHANGED, again);
    return () => window.removeEventListener(NOTES_CHANGED, again);
  }, [course.id, userId]);

  const shown = useMemo(() => {
    const words = q.trim().toLowerCase();
    return (notes ?? []).filter((n) => (whole || n.lessonId === lesson?.id) && (!color || n.color === color) && (!words || n.body.toLowerCase().includes(words) || n.lessonTitle.toLowerCase().includes(words)));
  }, [notes, q, color, whole, lesson?.id]);
  const mine = (notes ?? []).filter((n) => whole || n.lessonId === lesson?.id).length;

  const card = (n: CourseNote) => (
    <li key={n.id}>
      <NoteCard note={n} labels={labels} locale={locale} quiet onChange={(next) => changeNotes((all) => all.map((x) => (x.id === next.id ? { ...x, ...next } : x)))} onDelete={() => changeNotes((all) => all.filter((x) => x.id !== n.id))} />
    </li>
  );

  return (
    <div className="flex flex-col gap-4 p-4 pb-10">
      <NewNote key={whole ? "course" : lesson.id} course={course.id} lesson={whole ? null : lesson} locale={locale} labels={labels} />

      {mine > 3 && (
        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-3.5 focus-within:ring-2 focus-within:ring-foreground/15">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.searchNotes} aria-label={T.searchNotes} className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          </label>
          <span className="flex shrink-0 items-center gap-1.5">
            {COLORS.map((c) => (
              <button key={c} type="button" title={labels.colors[c]} aria-label={labels.colors[c]} aria-pressed={color === c} onClick={() => setColor(color === c ? null : c)} className={cn("grid size-7 place-items-center rounded-full", color === c ? "ring-2 ring-foreground" : "opacity-70 hover:opacity-100")}>
                <span className={cn("block size-4 rounded-full", DOT[c])} />
              </button>
            ))}
          </span>
        </div>
      )}

      {state.failed && !notes ? (
        <p className="rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
          {T.loadFailed}{" "}
          <button type="button" onClick={() => void loadNotes(course.id, userId, true)} className="font-semibold text-foreground underline">
            {T.retry}
          </button>
        </p>
      ) : !notes ? (
        <p className="grid place-items-center py-8 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" />
        </p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-5 py-6 text-center text-sm text-muted-foreground">{mine ? T.noMatch : whole ? T.notesEmptyCourse : T.notesEmptyLesson}</p>
      ) : whole ? (
        <Groups notes={shown} here={lesson?.id ?? null} locale={locale} lessonHref={lessonHref} close={close} card={card} openAll={!!q.trim() || !!color} />
      ) : (
        <ul className="flex flex-col gap-2.5">{[...shown].sort(byPin).map(card)}</ul>
      )}
      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="size-3" /> {T.private}
      </p>
    </div>
  );
}

/** The whole course's notes: the course's own first, then chapter by chapter, each lesson a fold. */
function Groups({ notes, here, locale, lessonHref, close, card, openAll }: { notes: CourseNote[]; here: string | null; locale: Locale; lessonHref: PanelProps["lessonHref"]; close: () => void; card: (n: CourseNote) => React.ReactNode; openAll: boolean }) {
  const T = COURSE_PANELS[locale];
  const modules: { title: string; lessons: { id: string | null; key: string | null; title: string; notes: CourseNote[] }[] }[] = [];
  for (const n of notes) {
    let m = modules.find((x) => x.title === n.moduleTitle);
    if (!m) modules.push((m = { title: n.moduleTitle, lessons: [] }));
    let l = m.lessons.find((x) => x.id === n.lessonId);
    if (!l) m.lessons.push((l = { id: n.lessonId, key: n.lessonKey, title: n.lessonTitle, notes: [] }));
    l.notes.push(n);
  }
  // Few notes: everything open. Many: only the lesson on screen and the course's own.
  const few = notes.length <= 8;
  return (
    <div className="flex flex-col gap-5">
      {modules.map((m) => (
        <section key={m.title || "course"} className="flex flex-col gap-2.5">
          {m.title && <h3 className="px-1 text-sm font-bold text-muted-foreground">{m.title}</h3>}
          {m.lessons.map((l) => (
            <details key={`${l.id ?? "course"}${openAll}`} open={openAll || few || !l.id || l.id === here} className="group rounded-2xl border border-border">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1 truncate">{l.id ? l.title : T.courseNote}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">{formatNumber(l.notes.length, locale)}</span>
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition group-open:rotate-180" />
              </summary>
              <div className="flex flex-col gap-2.5 px-2.5 pb-2.5">
                <ul className="flex flex-col gap-2.5">{[...l.notes].sort(byPin).map(card)}</ul>
                {l.id && l.id !== here && (
                  <Link href={lessonHref({ id: l.id, key: l.key })} onClick={close} className="inline-flex h-9 w-fit items-center gap-1 rounded-full bg-muted px-3.5 text-[13px] font-semibold">
                    {l.title.length > 28 ? `${l.title.slice(0, 27)}…` : l.title} <ArrowUpRight className="size-4" />
                  </Link>
                )}
              </div>
            </details>
          ))}
        </section>
      ))}
    </div>
  );
}

/** The writing box: colour, voice, Ctrl+Enter; what is typed survives a closed popup or a reload. */
function NewNote({ course, lesson, locale, labels }: { course: string; lesson: PanelProps["lesson"]; locale: Locale; labels: Dict["notes"] }) {
  const T = COURSE_PANELS[locale];
  const key = `nd.note.draft.${lesson?.id ?? course}`;
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  });
  const [color, setColor] = useState<Color>(null);
  const [failed, setFailed] = useState(false);
  const [busy, start] = useTransition();
  useEffect(() => {
    try {
      if (text.trim()) localStorage.setItem(key, text);
      else localStorage.removeItem(key);
    } catch {}
  }, [key, text]);

  const save = () => {
    const body = text.trim();
    if (!body || busy) return;
    start(async () => {
      const r = await (lesson ? addLessonNote(lesson.id, body, color) : addCourseNote(course, body, color)).catch(() => null);
      if (!r?.note) return setFailed(true);
      setFailed(false);
      setText("");
      setColor(null);
      changeNotes((all) => [{ ...serialize(r.note!), lessonId: lesson?.id ?? null, lessonKey: lesson?.lessonKey ?? null, lessonTitle: lesson?.title ?? "", moduleTitle: lesson?.module ?? "" }, ...all]);
    });
  };

  return (
    <section aria-label={T.newNote} className="rounded-2xl border border-border bg-background focus-within:border-foreground/40">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            save();
          }
        }}
        rows={3}
        maxLength={10_000}
        aria-label={T.newNote}
        placeholder={lesson ? T.noteLesson : T.noteCourse}
        className="block max-h-[40vh] w-full resize-none rounded-t-2xl bg-transparent px-4 py-3 text-[15px] leading-relaxed outline-none [field-sizing:content] min-h-24"
      />
      <div className="flex items-center justify-between gap-2 border-t border-border py-2 pl-3 pr-2">
        <ColorPicker value={color} onChange={setColor} labels={labels} />
        <PhotoText compact hand lang={locale} onText={(x) => setText(addText(text, x, 10_000))} className="ml-auto" />
        <button type="button" onClick={save} disabled={!text.trim() || busy} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-40">
          <Plus className="size-4" /> {busy ? T.saving : T.saveNote}
        </button>
      </div>
      {failed && <p className="px-4 pb-3 text-sm text-danger">{T.noteFailed}</p>}
    </section>
  );
}
