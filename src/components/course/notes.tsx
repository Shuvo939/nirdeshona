"use client";

import type { ToolCredits } from "@/components/credits/credit-line";
import { useConfirm } from "@/components/ui/confirm";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { Check, Copy, Download, ExternalLink, FileDown, FileText, FileType, Hash, Lock, NotebookPen, Pencil, Pin, PinOff, Plus, Search, Trash2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { toast } from "@/components/community/toast";
import { NotesSummaryButton, type SavedSummary } from "@/components/course/notes-summary";
import { PdfDocument, PdfShell } from "@/components/pdf/pdf";
import { exportNotes, fileName, groupNotes, MIME, type Format } from "@/lib/notes/export";

import { addLessonNote, editLessonNote, removeLessonNote } from "@/app/actions/courses";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { PhotoText, addText } from "@/components/photo/photo-text";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

type Color = "yellow" | "green" | "blue" | "red";
export const COLORS: Color[] = ["yellow", "green", "blue", "red"];
// Colour tags use the theme's status tokens (no raw brand hex).
export const DOT: Record<Color, string> = { yellow: "bg-warning", green: "bg-success", blue: "bg-primary", red: "bg-danger" };
const EDGE: Record<Color, string> = { yellow: "border-l-warning", green: "border-l-success", blue: "border-l-primary", red: "border-l-danger" };

/** Fired after a note is added, changed or removed, so open note lists refresh without a reload. */
export const NOTES_CHANGED = "nd:notes-changed";
const changed = () => window.dispatchEvent(new Event(NOTES_CHANGED));

export type NoteItem = { id: string; body: string; color: Color | null; pinned: boolean; createdAt: string; updatedAt: string };
export type PlacedNote = NoteItem & { /** null: a note on the whole course. */ lessonId: string | null; lessonTitle: string; moduleTitle: string; courseId: string; courseTitle: string; courseSlug: string };
type L = Dict["notes"];

const sortNotes = (a: NoteItem, b: NoteItem) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt);
const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/* ------------------------------------------------------------------ lesson page */

/** Notes on one lesson: several per lesson, colour tags, pin, edit, delete, copy. */
export function LessonNotes({ lessonId, initial, labels, locale, allHref }: { lessonId: string; initial: NoteItem[]; labels: L; locale: Locale; allHref: string }) {
  const [notes, setNotes] = useState(initial);
  const [draft, setDraft] = useState("");
  const [color, setColor] = useState<Color | null>(null);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  const add = () => {
    const body = draft.trim();
    if (!body) return;
    start(async () => {
      const r = await addLessonNote(lessonId, body, color);
      if (!r.note) return setError(true);
      setError(false);
      setDraft("");
      setNotes((n) => [...n, serialize(r.note!)].sort(sortNotes));
      changed();
    });
  };

  return (
    <section className="rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold">
          <NotebookPen className="size-4" /> {labels.title}
          {notes.length > 0 && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">{formatNumber(notes.length, locale)}</span>}
        </p>
        <Link href={allHref} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          {labels.allNotes} <ExternalLink className="size-3.5" />
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-background focus-within:border-foreground/40">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              add();
            }
          }}
          rows={3}
          maxLength={10_000}
          placeholder={labels.placeholder}
          className="block w-full resize-y rounded-t-2xl bg-transparent px-4 py-3 text-sm leading-relaxed outline-none"
        />
        <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
          <ColorPicker value={color} onChange={setColor} labels={labels} />
          <span className="flex items-center gap-2">
            <PhotoText compact hand lang={locale} onText={(x) => setDraft(addText(draft, x, 10_000))} />
            {draft && <span className="text-xs text-muted-foreground">{formatNumber(wordCount(draft), locale)} {labels.words}</span>}
            <button type="button" onClick={add} disabled={!draft.trim() || pending} className="inline-flex h-8 items-center gap-1 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background disabled:opacity-40">
              <Plus className="size-4" /> {labels.add}
            </button>
          </span>
        </div>
      </div>
      {error && <p className="mt-2 text-sm text-danger">{labels.error}</p>}

      {notes.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{labels.noneHint}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2.5">
          {notes.map((n) => (
            <li key={n.id}>
              <NoteCard
                note={n}
                labels={labels}
                locale={locale}
                onChange={(next) => setNotes((all) => all.map((x) => (x.id === next.id ? next : x)).sort(sortNotes))}
                onDelete={() => setNotes((all) => all.filter((x) => x.id !== n.id))}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="size-3" /> {labels.private}
      </p>
    </section>
  );
}

export function serialize(n: { id: string; body: string; color: string | null; pinned: boolean; createdAt: Date | string; updatedAt: Date | string }): NoteItem {
  return { ...n, color: n.color as Color | null, createdAt: new Date(n.createdAt).toISOString(), updatedAt: new Date(n.updatedAt).toISOString() };
}

export function ColorPicker({ value, onChange, labels }: { value: Color | null; onChange: (c: Color | null) => void; labels: L }) {
  return (
    <span className="flex items-center gap-1.5">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          title={labels.colors[c]}
          aria-label={labels.colors[c]}
          aria-pressed={value === c}
          onClick={() => onChange(value === c ? null : c)}
          className={cn("size-5 rounded-full ring-offset-2 ring-offset-background transition", DOT[c], value === c ? "ring-2 ring-foreground" : "opacity-60 hover:opacity-100")}
        />
      ))}
    </span>
  );
}

/** One note: read view with actions, or an inline editor. */
export function NoteCard({ note, labels, locale, onChange, onDelete, download, quiet }: { note: NoteItem; labels: L; locale: Locale; onChange: (n: NoteItem) => void; onDelete: () => void; download?: ReactNode; /** The caller keeps its own list in step: no "notes changed" event. */ quiet?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(note.body);
  const [confirm, dialog] = useConfirm(locale);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const patch = (p: { body?: string; color?: Color | null; pinned?: boolean }) =>
    start(async () => {
      const r = await editLessonNote(note.id, p);
      if (r.note) onChange(serialize(r.note));
      if (!quiet) changed();
    });

  const icon = "grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";
  return (
    <article className={cn("rounded-2xl border border-border border-l-4 bg-background p-3.5", note.color ? EDGE[note.color] : "border-l-border", pending && "opacity-70")}>
      {dialog}
      {editing ? (
        <>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={10_000} autoFocus className="block w-full resize-y rounded-xl border border-border bg-card px-3 py-2 text-sm leading-relaxed" />
          <div className="mt-2 flex items-center justify-between gap-2">
            <ColorPicker value={note.color} onChange={(c) => patch({ color: c })} labels={labels} />
            <span className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setBody(note.body);
                  setEditing(false);
                }}
                className="h-8 rounded-full border border-border px-3 text-sm"
              >
                {labels.cancel}
              </button>
              <button
                type="button"
                disabled={!body.trim()}
                onClick={() => {
                  patch({ body });
                  setEditing(false);
                }}
                className="h-8 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background disabled:opacity-40"
              >
                {labels.save}
              </button>
            </span>
          </div>
        </>
      ) : (
        <>
          <p className="whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed">{note.body}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground" suppressHydrationWarning>
              {note.pinned && (
                <span className="inline-flex items-center gap-0.5 font-semibold text-foreground">
                  <Pin className="size-3" /> {labels.pinned} ·
                </span>
              )}
              {formatDate(note.updatedAt, locale, true)}
            </span>
            <span className="flex items-center print:hidden">
              <button type="button" className={icon} title={note.pinned ? labels.unpin : labels.pin} aria-label={note.pinned ? labels.unpin : labels.pin} onClick={() => patch({ pinned: !note.pinned })}>
                {note.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
              </button>
              <button
                type="button"
                className={icon}
                title={labels.copy}
                aria-label={labels.copy}
                onClick={() =>
                  void navigator.clipboard?.writeText(note.body).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1400);
                  })
                }
              >
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              </button>
              {download}
              <button type="button" className={icon} title={labels.edit} aria-label={labels.edit} onClick={() => setEditing(true)}>
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                className={icon}
                title={labels.delete}
                aria-label={labels.delete}
                onClick={async () => {
                  if (!(await confirm({ title: DELETE_UI[locale].noteTitle }))) return;
                  start(async () => {
                    await removeLessonNote(note.id);
                    onDelete();
                    if (!quiet) changed();
                  });
                }}
              >
                <Trash2 className="size-4" />
              </button>
            </span>
          </div>
        </>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ dashboard */

/** Labels for the dashboard extras (stats, sort, downloads). */
export type NotesExtraLabels = Dict["dash"]["notes"];

type Saveable = { body: string; pinned: boolean; updatedAt: string; lessonTitle: string; moduleTitle: string; courseTitle: string };

/** A small menu: PDF (print sheet), Word, Text, Markdown. */
function DownloadMenu({ notes, title, locale, x, className, label, iconOnly }: { notes: Saveable[]; title: string; locale: Locale; x: NotesExtraLabels; className: string; label: string; iconOnly?: boolean }) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [pdf, setPdf] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    const onDown = (e: PointerEvent) => !btn.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node) && close();
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [pos]);
  const toggle = () => {
    if (pos) return setPos(null);
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const w = 220;
    const below = window.innerHeight - r.bottom > 230;
    setPos({ top: below ? r.bottom + 6 : r.top - 6 - 4 * 44 - 12, left: Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) });
  };
  const L = { title: x.docTitle, course: x.course, lesson: x.lesson, updated: x.updated, pinned: x.pinned };
  const date = (iso: string) => formatDate(iso, locale, true);
  const generated = `nirdeshona.com · ${formatDate(new Date().toISOString(), locale)}`;
  const save = (f: Format) => {
    setPos(null);
    const blob = new Blob([f === "txt" ? "\ufeff" : "", exportNotes(notes, f, L, date, generated)], { type: MIME[f] });
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: fileName(title, f) }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(x.exported);
  };
  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-muted";
  return (
    <>
      <button ref={btn} type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={!!pos} title={label} aria-label={label} className={className}>
        <Download className="size-4" />
        {!iconOnly && label}
      </button>
      {pos &&
        createPortal(
          <div ref={menu} role="menu" style={{ top: pos.top, left: pos.left }} className="animate-menu-in fixed z-[70] w-[220px] rounded-2xl border border-border bg-card p-1.5 shadow-float">
            <button type="button" role="menuitem" className={item} onClick={() => (setPos(null), setPdf(true))}>
              <FileDown className="size-4 text-danger" /> {x.pdf}
            </button>
            <button type="button" role="menuitem" className={item} onClick={() => save("doc")}>
              <FileText className="size-4 text-primary" /> {x.word}
            </button>
            <button type="button" role="menuitem" className={item} onClick={() => save("txt")}>
              <FileType className="size-4 text-muted-foreground" /> {x.text}
            </button>
            <button type="button" role="menuitem" className={item} onClick={() => save("md")}>
              <Hash className="size-4 text-muted-foreground" /> {x.markdown}
            </button>
          </div>,
          document.body,
        )}
      {pdf && (
        <PdfDocument filename={title} onDone={() => setPdf(false)}>
          <PdfShell kind={x.docTitle} footer={<span>{generated}</span>}>
            <h1>{title}</h1>
            {groupNotes(notes).map((g) => (
              <section key={g.course}>
                <h2 className="pdf-notes-course">{g.course}</h2>
                {g.lessons.map((l) => (
                  <div key={l.lesson + l.module}>
                    <h3 className="pdf-notes-lesson">{l.lesson}</h3>
                    {l.module && <p className="pdf-meta">{l.module}</p>}
                    {l.notes.map((n, i) => (
                      <div key={i} className="pdf-note">
                        <p>
                          {n.pinned && <b>📌 {x.pinned} · </b>}
                          {n.body}
                        </p>
                        <p className="pdf-meta">
                          {x.updated}: {date(n.updatedAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </PdfShell>
        </PdfDocument>
      )}
    </>
  );
}

type NoteSort = "new" | "old" | "course";

/** Every note, searchable and filterable, grouped by course and lesson; numbers on top; download one course or one note (PDF, Word, Text, Markdown). */
export function NotesBrowser({
  initial,
  labels,
  extra,
  locale,
  initialCourse,
  summaries = {},
  credits = null,
}: {
  initial: PlacedNote[];
  labels: L;
  extra: NotesExtraLabels;
  locale: Locale;
  initialCourse?: string;
  /** Saved AI summaries by course id (this language). */
  summaries?: Record<string, SavedSummary>;
  credits?: ToolCredits | null;
}) {
  const [notes, setNotes] = useState(initial);
  const [q, setQ] = useState("");
  const [course, setCourse] = useState(initialCourse && initial.some((n) => n.courseId === initialCourse) ? initialCourse : "");
  const [color, setColor] = useState<Color | "">("");
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sort, setSort] = useState<NoteSort>("course");
  const n = (v: number) => formatNumber(v, locale);

  const courses = useMemo(() => [...new Map(notes.map((x) => [x.courseId, x.courseTitle])).entries()], [notes]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = notes.filter(
      (x) =>
        (!course || x.courseId === course) &&
        (!color || x.color === color) &&
        (!pinnedOnly || x.pinned) &&
        (!needle || x.body.toLowerCase().includes(needle) || x.lessonTitle.toLowerCase().includes(needle) || x.courseTitle.toLowerCase().includes(needle)),
    );
    if (sort === "new") rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    else if (sort === "old") rows.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
    return rows;
  }, [notes, q, course, color, pinnedOnly, sort]);

  const stats = useMemo(
    () => ({ notes: notes.length, courses: new Set(notes.map((x) => x.courseId)).size, lessons: new Set(notes.map((x) => x.lessonId).filter(Boolean)).size, pinned: notes.filter((x) => x.pinned).length }),
    [notes],
  );

  // course → lesson → notes ("By course" keeps the server's order; the others list lessons by their newest/oldest note).
  const groups = useMemo(() => {
    const out: { courseId: string; courseTitle: string; courseSlug: string; lessons: { lessonId: string | null; lessonTitle: string; moduleTitle: string; notes: PlacedNote[] }[] }[] = [];
    for (const x of shown) {
      let g = out.find((y) => y.courseId === x.courseId);
      if (!g) out.push((g = { courseId: x.courseId, courseTitle: x.courseTitle, courseSlug: x.courseSlug, lessons: [] }));
      let l = g.lessons.find((y) => y.lessonId === x.lessonId);
      if (!l) g.lessons.push((l = { lessonId: x.lessonId, lessonTitle: x.lessonTitle, moduleTitle: x.moduleTitle, notes: [] }));
      l.notes.push(x);
    }
    return out;
  }, [shown]);

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
        <span className="grid size-14 place-items-center rounded-full bg-muted">
          <NotebookPen className="size-6" />
        </span>
        <p className="mt-3 font-semibold">{labels.none}</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{labels.noneHint}</p>
      </div>
    );
  }

  const field = "h-11 rounded-2xl bg-card px-3 text-sm shadow-soft outline-none focus:ring-2 focus:ring-foreground/15";
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-4 gap-2 print:hidden">
        {(
          [
            [extra.notes, stats.notes],
            [extra.courses, stats.courses],
            [extra.lessons, stats.lessons],
            [extra.pinned, stats.pinned],
          ] as const
        ).map(([label, v]) => (
          <div key={label} className="rounded-2xl bg-card px-2 py-3 text-center shadow-soft">
            <dd className="text-xl font-bold leading-tight tabular-nums">{n(v)}</dd>
            <dt className="truncate text-xs text-muted-foreground">{label}</dt>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2 print:hidden">
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className={cn(field, "pr-11 w-full pl-10 text-[15px]")} />
            <VoiceButton onText={setQ} className="absolute right-0.5 top-1/2 -translate-y-1/2" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label={labels.allCourses} className={cn(field, "min-w-0")}>
            <option value="">{labels.allCourses}</option>
            {courses.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as NoteSort)} aria-label={extra.sortCourse} className={cn(field, "min-w-0")}>
            <option value="course">{extra.sortCourse}</option>
            <option value="new">{extra.sortNew}</option>
            <option value="old">{extra.sortOld}</option>
          </select>
          <div className={cn(field, "flex items-center justify-between gap-1 px-2.5")}>
            {(["", ...COLORS] as const).map((c) => (
              <button
                key={c || "all"}
                type="button"
                title={c ? labels.colors[c] : labels.allColors}
                aria-label={c ? labels.colors[c] : labels.allColors}
                aria-pressed={color === c}
                onClick={() => setColor(c)}
                className={cn("grid size-7 place-items-center rounded-full transition", color === c ? "ring-2 ring-foreground ring-offset-1 ring-offset-card" : "opacity-70 hover:opacity-100")}
              >
                <span className={cn("block size-4 rounded-full", c ? DOT[c] : "border-2 border-dashed border-muted-foreground")} />
              </button>
            ))}
          </div>
          <label className={cn(field, "inline-flex cursor-pointer items-center gap-2")}>
            <input type="checkbox" checked={pinnedOnly} onChange={(e) => setPinnedOnly(e.target.checked)} className="size-4 accent-[var(--foreground)]" />
            <Pin className="size-3.5" /> {labels.pinnedOnly}
          </label>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {n(shown.length)} {labels.count}
      </p>

      {groups.length === 0 ? (
        <p className="rounded-3xl bg-card px-5 py-8 text-center text-sm text-muted-foreground shadow-soft">{labels.noMatch}</p>
      ) : (
        groups.map((g) => (
          <section key={g.courseId} className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{g.courseTitle}</h2>
              <NotesSummaryButton courseId={g.courseId} courseTitle={g.courseTitle} saved={summaries[g.courseId] ?? null} credits={credits} L={extra.ai} locale={locale} />
              <DownloadMenu
                notes={g.lessons.flatMap((l) => l.notes)}
                title={`${extra.docTitle} — ${g.courseTitle}`}
                locale={locale}
                x={extra}
                label={extra.download}
                iconOnly
                className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground print:hidden"
              />
            </div>
            <div className="mt-3 flex flex-col gap-5">
              {g.lessons.map((l) => (
                <div key={l.lessonId ?? "course"}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{l.lessonTitle}</p>
                      <p className="truncate text-xs text-muted-foreground">{l.moduleTitle}</p>
                    </div>
                    <Link href={l.lessonId ? `/${locale}/courses/${g.courseSlug}/learn/${l.lessonId}` : `/${locale}/courses/${g.courseSlug}`} className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground print:hidden">
                      {l.lessonId ? labels.openLesson : extra.course} <ExternalLink className="size-3.5" />
                    </Link>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {l.notes.map((x) => (
                      <li key={x.id}>
                        <NoteCard
                          note={x}
                          labels={labels}
                          locale={locale}
                          download={
                            <DownloadMenu
                              notes={[x]}
                              title={`${l.lessonTitle} — ${extra.docTitle}`}
                              locale={locale}
                              x={extra}
                              label={extra.download}
                              iconOnly
                              className="grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                            />
                          }
                          onChange={(next) => setNotes((all) => all.map((y) => (y.id === next.id ? { ...y, ...next } : y)))}
                          onDelete={() => setNotes((all) => all.filter((y) => y.id !== x.id))}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
