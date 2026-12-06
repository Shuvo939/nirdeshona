"use client";

import { Check, Copy, Download, ExternalLink, Lock, NotebookPen, Pencil, Pin, PinOff, Plus, Printer, Search, Trash2, X } from "lucide-react";
import Link from "@/components/ui/link";
import { useMemo, useState, useTransition } from "react";

import { addLessonNote, editLessonNote, removeLessonNote } from "@/app/actions/courses";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

type Color = "yellow" | "green" | "blue" | "red";
const COLORS: Color[] = ["yellow", "green", "blue", "red"];
// Colour tags use the theme's status tokens (no raw brand hex).
const DOT: Record<Color, string> = { yellow: "bg-warning", green: "bg-success", blue: "bg-primary", red: "bg-danger" };
const EDGE: Record<Color, string> = { yellow: "border-l-warning", green: "border-l-success", blue: "border-l-primary", red: "border-l-danger" };

export type NoteItem = { id: string; body: string; color: Color | null; pinned: boolean; createdAt: string; updatedAt: string };
export type PlacedNote = NoteItem & { lessonId: string; lessonTitle: string; moduleTitle: string; courseId: string; courseTitle: string; courseSlug: string };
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

function serialize(n: { id: string; body: string; color: string | null; pinned: boolean; createdAt: Date | string; updatedAt: Date | string }): NoteItem {
  return { ...n, color: n.color as Color | null, createdAt: new Date(n.createdAt).toISOString(), updatedAt: new Date(n.updatedAt).toISOString() };
}

function ColorPicker({ value, onChange, labels }: { value: Color | null; onChange: (c: Color | null) => void; labels: L }) {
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
function NoteCard({ note, labels, locale, onChange, onDelete }: { note: NoteItem; labels: L; locale: Locale; onChange: (n: NoteItem) => void; onDelete: () => void }) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(note.body);
  const [asking, setAsking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const patch = (p: { body?: string; color?: Color | null; pinned?: boolean }) =>
    start(async () => {
      const r = await editLessonNote(note.id, p);
      if (r.note) onChange(serialize(r.note));
    });

  const icon = "grid size-8 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";
  return (
    <article className={cn("rounded-2xl border border-border border-l-4 bg-background p-3.5", note.color ? EDGE[note.color] : "border-l-border", pending && "opacity-70")}>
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
              <button type="button" className={icon} title={labels.edit} aria-label={labels.edit} onClick={() => setEditing(true)}>
                <Pencil className="size-4" />
              </button>
              {asking ? (
                <span className="ml-1 inline-flex items-center gap-1">
                  <button
                    type="button"
                    className="h-8 rounded-full bg-danger px-3 text-xs font-semibold text-white"
                    onClick={() =>
                      start(async () => {
                        await removeLessonNote(note.id);
                        onDelete();
                      })
                    }
                  >
                    {labels.delete}
                  </button>
                  <button type="button" className={icon} aria-label={labels.cancel} onClick={() => setAsking(false)}>
                    <X className="size-4" />
                  </button>
                </span>
              ) : (
                <button type="button" className={icon} title={labels.delete} aria-label={labels.delete} onClick={() => setAsking(true)}>
                  <Trash2 className="size-4" />
                </button>
              )}
            </span>
          </div>
        </>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ dashboard */

/** Every note, searchable and filterable, grouped by course and lesson; download as Markdown or print. */
export function NotesBrowser({ initial, labels, locale, initialCourse }: { initial: PlacedNote[]; labels: L; locale: Locale; initialCourse?: string }) {
  const [notes, setNotes] = useState(initial);
  const [q, setQ] = useState("");
  const [course, setCourse] = useState(initialCourse && initial.some((n) => n.courseId === initialCourse) ? initialCourse : "");
  const [color, setColor] = useState<Color | "">("");
  const [pinnedOnly, setPinnedOnly] = useState(false);

  const courses = useMemo(() => [...new Map(notes.map((n) => [n.courseId, n.courseTitle])).entries()], [notes]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return notes.filter(
      (n) =>
        (!course || n.courseId === course) &&
        (!color || n.color === color) &&
        (!pinnedOnly || n.pinned) &&
        (!needle || n.body.toLowerCase().includes(needle) || n.lessonTitle.toLowerCase().includes(needle) || n.courseTitle.toLowerCase().includes(needle)),
    );
  }, [notes, q, course, color, pinnedOnly]);

  // course → lesson → notes, keeping the server's course order.
  const groups = useMemo(() => {
    const out: { courseId: string; courseTitle: string; courseSlug: string; lessons: { lessonId: string; lessonTitle: string; moduleTitle: string; notes: PlacedNote[] }[] }[] = [];
    for (const n of shown) {
      let g = out.find((x) => x.courseId === n.courseId);
      if (!g) out.push((g = { courseId: n.courseId, courseTitle: n.courseTitle, courseSlug: n.courseSlug, lessons: [] }));
      let l = g.lessons.find((x) => x.lessonId === n.lessonId);
      if (!l) g.lessons.push((l = { lessonId: n.lessonId, lessonTitle: n.lessonTitle, moduleTitle: n.moduleTitle, notes: [] }));
      l.notes.push(n);
    }
    return out;
  }, [shown]);

  const download = () => {
    const md = groups
      .map(
        (g) =>
          `# ${g.courseTitle}\n\n` +
          g.lessons.map((l) => `## ${l.lessonTitle}\n_${l.moduleTitle}_\n\n` + l.notes.map((n) => `${n.pinned ? "📌 " : ""}${n.body}\n\n— ${formatDate(n.updatedAt, locale, true)}`).join("\n\n---\n\n")).join("\n\n"),
      )
      .join("\n\n");
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `nirdeshona-notes-${new Date().toISOString().slice(0, 10)}.md` });
    a.click();
    URL.revokeObjectURL(url);
  };

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-border px-6 py-12 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-muted">
          <NotebookPen className="size-6" />
        </span>
        <p className="mt-3 font-semibold">{labels.none}</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{labels.noneHint}</p>
      </div>
    );
  }

  const field = "h-10 rounded-xl border border-border bg-card px-3 text-sm";
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center print:hidden">
        <label className="relative col-span-2 sm:min-w-60 sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className={cn(field, "w-full pl-9")} />
        </label>
        <select value={course} onChange={(e) => setCourse(e.target.value)} className={cn(field, "min-w-0 sm:max-w-56")}>
          <option value="">{labels.allCourses}</option>
          {courses.map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
        <select value={color} onChange={(e) => setColor(e.target.value as Color | "")} className={field}>
          <option value="">{labels.allColors}</option>
          {COLORS.map((c) => (
            <option key={c} value={c}>
              {labels.colors[c]}
            </option>
          ))}
        </select>
        <label className={cn(field, "inline-flex items-center gap-2")}>
          <input type="checkbox" checked={pinnedOnly} onChange={(e) => setPinnedOnly(e.target.checked)} className="size-4 accent-[var(--primary)]" /> {labels.pinnedOnly}
        </label>
        <span className="col-span-2 flex gap-2 sm:col-span-1 sm:ml-auto">
          <button type="button" onClick={download} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold sm:flex-none">
            <Download className="size-4" /> {labels.export}
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold sm:flex-none">
            <Printer className="size-4" /> {labels.print}
          </button>
        </span>
      </div>

      <p className="text-sm text-muted-foreground">
        {formatNumber(shown.length, locale)} {labels.count}
      </p>

      {groups.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">{labels.noMatch}</p>
      ) : (
        groups.map((g) => (
          <section key={g.courseId} className="rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5">
            <h2 className="text-lg font-semibold">{g.courseTitle}</h2>
            <div className="mt-3 flex flex-col gap-5">
              {g.lessons.map((l) => (
                <div key={l.lessonId}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{l.lessonTitle}</p>
                      <p className="truncate text-xs text-muted-foreground">{l.moduleTitle}</p>
                    </div>
                    <Link href={`/${locale}/courses/${g.courseSlug}/learn/${l.lessonId}`} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground print:hidden">
                      {labels.openLesson} <ExternalLink className="size-3.5" />
                    </Link>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {l.notes.map((n) => (
                      <li key={n.id}>
                        <NoteCard
                          note={n}
                          labels={labels}
                          locale={locale}
                          onChange={(next) => setNotes((all) => all.map((x) => (x.id === next.id ? { ...x, ...next } : x)))}
                          onDelete={() => setNotes((all) => all.filter((x) => x.id !== n.id))}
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
