"use client";

import { ArrowDown, ArrowUp, Check, Eye, FileText, ListChecks, Pencil, PlayCircle, Plus, Trash2, X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { addLesson, addModule, deleteCourse, deleteLesson, deleteModule, moveLesson, moveModule, renameModule, saveCourse, saveLesson } from "@/app/actions/course-admin";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { ResourcesEditor } from "@/components/admin/resources-editor";
import { UploadField } from "@/components/admin/upload-field";
import Link from "@/components/ui/link";
import type { ActionState } from "@/lib/auth/action";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { field } from "./exam-editor";

export type StudioCs = Dict["studio"]["cs"];
type Level = { id: string; name: string; subjects: { id: string; name: string }[] };

/** The console's English errors, in the reader's words. */
export function courseError(e: string | undefined, E: StudioCs["errors"]) {
  if (!e) return E.other;
  if (/own work|not yours/i.test(e)) return E.notYours;
  if (/at least one lesson/i.test(e)) return E.needLesson;
  if (/Save as draft first/i.test(e)) return E.draftFirst;
  if (/lessons first/i.test(e)) return E.moduleHasLessons;
  if (/too short/i.test(e)) return E.short;
  if (/archived instead/i.test(e)) return E.archived;
  return E.other;
}

/* ------------------------------------------------------------------ course details */

export type StudioCourseValues = {
  id: string; slug: string; locale: string; title: string; subtitle: string | null; description: string; coverKey: string | null;
  levelId: string | null; subjectId: string | null; difficulty: string; category: string; status: string; instructorName: string | null;
  outcomes: string[]; requirements: string[]; certificate: boolean; featured: boolean; sequential: boolean; passPercent: number;
};

/** Course details: the console's fields (same action, same names), in plain words, one column on phones. */
export function StudioCourseForm({ L, levels, course, base, locale }: { L: StudioCs; levels: Level[]; course?: StudioCourseValues; base: string; locale: Locale }) {
  const router = useRouter();
  const [levelId, setLevelId] = useState(course?.levelId ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [ask, setAsk] = useState(false);
  const [pending, start] = useTransition();
  const subjects = levels.find((l) => l.id === levelId)?.subjects ?? [];

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r: ActionState = await saveCourse(null, fd).catch(() => ({ error: "error" }));
          setErrors(r?.fieldErrors ?? {});
          if (r?.ok) {
            setMsg({ ok: true, text: L.saved });
            if (!course) router.push(`${base}/${r.id}`);
            else router.refresh();
          } else setMsg({ ok: false, text: r?.fieldErrors ? (r.fieldErrors.slug ? L.errors.slug : L.fix) : courseError(r?.error, L.errors) });
        });
      }}
    >
      <input type="hidden" name="id" value={course?.id ?? ""} />
      <input type="hidden" name="slug" value={course?.slug ?? ""} />
      {/* Featured is the team's choice: keep whatever it is. */}
      {course?.featured && <input type="hidden" name="featured" value="on" />}

      <Box>
        <F label={L.name} error={errors.title}>
          <input name="title" required minLength={3} maxLength={200} defaultValue={course?.title} className={field} />
        </F>
        <F label={L.subtitle}>
          <input name="subtitle" maxLength={300} defaultValue={course?.subtitle ?? ""} className={field} />
        </F>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <F label={L.language}>
            <select name="locale" defaultValue={course?.locale ?? locale} className={field}>
              <option value="bn">বাংলা</option>
              <option value="en">English</option>
            </select>
          </F>
          <F label={L.instructor} hint={L.instructorHint}>
            <input name="instructorName" maxLength={120} defaultValue={course?.instructorName ?? ""} className={field} />
          </F>
        </div>
      </Box>

      <Box title={L.about}>
        <MarkdownEditor name="description" defaultValue={course?.description ?? ""} folder="courses" rows={8} locale={locale} exercises={false} />
      </Box>

      <Box>
        <F label={L.outcomes} hint={L.outcomesHint}>
          <textarea name="outcomes" rows={5} defaultValue={course?.outcomes.join("\n")} className={cn(field, "h-auto py-3")} />
        </F>
        <F label={L.requirements} hint={L.requirementsHint}>
          <textarea name="requirements" rows={4} defaultValue={course?.requirements.join("\n")} className={cn(field, "h-auto py-3")} />
        </F>
      </Box>

      <Box>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <F label={L.statusLabel} hint={L.statusHint}>
            <select name="status" defaultValue={course?.status ?? "draft"} className={field}>
              {(["draft", "published", "archived"] as const).map((x) => (
                <option key={x} value={x}>
                  {L.status[x]}
                </option>
              ))}
            </select>
          </F>
          <F label={L.category}>
            <select name="category" defaultValue={course?.category ?? "basic"} className={field}>
              {(Object.keys(L.categories) as (keyof StudioCs["categories"])[]).map((k) => (
                <option key={k} value={k}>
                  {L.categories[k]}
                </option>
              ))}
            </select>
          </F>
          <F label={L.difficulty}>
            <select name="difficulty" defaultValue={course?.difficulty ?? "beginner"} className={field}>
              {(Object.keys(L.difficulties) as (keyof StudioCs["difficulties"])[]).map((k) => (
                <option key={k} value={k}>
                  {L.difficulties[k]}
                </option>
              ))}
            </select>
          </F>
          <F label={L.pass} error={errors.passPercent}>
            <input name="passPercent" type="number" inputMode="numeric" min={0} max={100} defaultValue={course?.passPercent ?? 60} className={field} />
          </F>
          <F label={L.level}>
            <select name="levelId" value={levelId} onChange={(e) => setLevelId(e.target.value)} className={field}>
              <option value="">{L.any}</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </F>
          <F label={L.subject}>
            <select name="subjectId" key={levelId} defaultValue={course?.levelId === levelId ? (course?.subjectId ?? "") : ""} className={field}>
              <option value="">{L.none2}</option>
              {subjects.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </F>
        </div>
        <Tick name="certificate" defaultChecked={course?.certificate ?? true}>
          {L.certificate}
        </Tick>
        <Tick name="sequential" defaultChecked={course?.sequential ?? false} hint={L.sequentialHint}>
          {L.sequential}
        </Tick>
      </Box>

      <Box title={L.cover}>
        <p className="-mt-1 text-xs text-muted-foreground">{L.coverHint}</p>
        <UploadField bn={locale === "bn"} name="coverKey" folder="courses" kind="image" defaultKey={course?.coverKey} />
      </Box>

      {course && (
        <div className="flex flex-wrap items-center gap-2">
          {ask ? (
            <span className="flex flex-wrap items-center gap-1 rounded-2xl bg-danger-soft py-1 pl-3 pr-1 text-sm text-danger">
              {L.removeAsk}
              <button
                type="button"
                onClick={() =>
                  start(async () => {
                    const r = await deleteCourse(course.id).catch(() => ({ error: "error" }) as ActionState);
                    if (r?.error && !r.ok) setMsg({ ok: false, text: courseError(r.error, L.errors) });
                    else router.push(base);
                  })
                }
                className="h-9 rounded-full bg-danger px-3 font-semibold text-white"
              >
                {L.yes}
              </button>
              <button type="button" onClick={() => setAsk(false)} className="h-9 rounded-full bg-card px-3 font-semibold text-foreground">
                {L.no}
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setAsk(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-danger hover:bg-danger-soft">
              <Trash2 className="size-4" /> {L.remove}
            </button>
          )}
        </div>
      )}

      {msg && <p className={cn("rounded-2xl px-4 py-3 text-sm", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}
      <SaveBar pending={pending} label={course ? L.save : L.create} saving={L.saving} cancel={L.cancel} onCancel={() => router.push(base)} />
    </form>
  );
}

/* ------------------------------------------------------------------ curriculum */

type Lesson = { id: string; title: string; kind: "text" | "video" | "pdf" | "quiz"; minutes: number; preview: boolean; done: number; examId: string | null };
type Mod = { id: string; title: string; lessons: Lesson[] };
const ICON = { text: FileText, video: PlayCircle, pdf: FileText, quiz: ListChecks };
const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-30";

/** Modules and lessons: add, rename, reorder and delete in place; a new lesson opens its editor. */
export function StudioCurriculum({ L, courseId, modules, lessonBase, locale }: { L: StudioCs; courseId: string; modules: Mod[]; lessonBase: string; locale: Locale }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [newModule, setNewModule] = useState("");
  const n = (v: number) => formatNumber(v, locale);

  const run = (fn: () => Promise<ActionState>, after?: (r: ActionState) => void) =>
    start(async () => {
      setError(null);
      const r = await fn().catch((e: unknown) => ({ error: e instanceof Error ? e.message : "error" }) as ActionState);
      if (r?.error) setError(courseError(r.error, L.errors));
      else after?.(r);
      router.refresh();
    });

  const total = modules.reduce((a, m) => a + m.lessons.length, 0);
  const minutes = modules.reduce((a, m) => a + m.lessons.reduce((x, l) => x + l.minutes, 0), 0);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {n(modules.length)} {L.modules} · {n(total)} {L.lessons} · {n(minutes)} {L.minutes}
        {pending && ` · ${L.saving}`}
      </p>
      {error && <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
      {modules.length === 0 && <p className="sheet rounded-3xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">{L.empty}</p>}

      <ol className="flex flex-col gap-3">
        {modules.map((m, mi) => (
          <ModuleBlock key={m.id} L={L} m={m} index={mi} last={mi === modules.length - 1} lessonBase={lessonBase} pending={pending} run={run} n={n} onAdded={(id) => router.push(`${lessonBase}/${id}`)} />
        ))}
      </ol>

      <form
        className="sheet flex gap-2 rounded-3xl bg-card p-2 shadow-soft"
        onSubmit={(e) => {
          e.preventDefault();
          const t = newModule;
          run(() => addModule(courseId, t), () => setNewModule(""));
        }}
      >
        <input value={newModule} onChange={(e) => setNewModule(e.target.value)} placeholder={L.newModule} maxLength={200} className={cn(field, "h-11")} />
        <button disabled={pending || newModule.trim().length < 2} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
          <Plus className="size-4" /> {L.addModule}
        </button>
      </form>
    </div>
  );
}

function ModuleBlock({ L, m, index, last, lessonBase, pending, run, n, onAdded }: {
  L: StudioCs;
  m: Mod;
  index: number;
  last: boolean;
  lessonBase: string;
  pending: boolean;
  run: (fn: () => Promise<ActionState>, after?: (r: ActionState) => void) => void;
  n: (v: number) => string;
  onAdded: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(m.title);
  const [lesson, setLesson] = useState("");
  const [asking, setAsking] = useState<string | null>(null);

  return (
    <li className="sheet overflow-hidden rounded-3xl bg-card shadow-soft">
      <div className="flex items-center gap-1 border-b border-border px-3 py-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-xs font-bold text-background">{n(index + 1)}</span>
        {editing ? (
          <form
            className="flex min-w-0 flex-1 gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => renameModule(m.id, title), () => setEditing(false));
            }}
          >
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={cn(field, "h-10")} autoFocus />
            <button className={iconBtn} aria-label={L.save}>
              <Check className="size-4" />
            </button>
            <button type="button" className={iconBtn} aria-label={L.cancel} onClick={() => setEditing(false)}>
              <X className="size-4" />
            </button>
          </form>
        ) : (
          <>
            <p className="min-w-0 flex-1 truncate px-1 font-semibold">{m.title}</p>
            <button type="button" className={iconBtn} aria-label={L.rename} title={L.rename} onClick={() => setEditing(true)}>
              <Pencil className="size-4" />
            </button>
          </>
        )}
        <button type="button" className={iconBtn} aria-label={L.up} disabled={pending || index === 0} onClick={() => run(() => moveModule(m.id, -1))}>
          <ArrowUp className="size-4" />
        </button>
        <button type="button" className={iconBtn} aria-label={L.down} disabled={pending || last} onClick={() => run(() => moveModule(m.id, 1))}>
          <ArrowDown className="size-4" />
        </button>
        {m.lessons.length === 0 && (
          <button type="button" className={cn(iconBtn, "hover:text-danger")} aria-label={L.del} onClick={() => run(() => deleteModule(m.id))}>
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
      <ul className="divide-y divide-border">
        {m.lessons.map((l, li) => {
          const I = ICON[l.kind];
          return (
            <li key={l.id} className="flex items-center gap-1 py-1.5 pl-3 pr-2 text-sm">
              <I className="size-4 shrink-0 text-primary" />
              <Link href={`${lessonBase}/${l.id}`} className="min-w-0 flex-1 px-1.5 py-1 hover:text-primary">
                <span className="block truncate font-medium">{l.title}</span>
                <span className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                  <span>
                    {L.kinds[l.kind]} · {n(l.minutes)} {L.minutes}
                  </span>
                  {l.done > 0 && <span>{L.done.replace("{n}", n(l.done))}</span>}
                  {l.kind === "quiz" && !l.examId && <span className="font-semibold text-warning">{L.noExam}</span>}
                  {l.preview && (
                    <span className="inline-flex items-center gap-0.5 text-primary">
                      <Eye className="size-3" /> {L.freePreview}
                    </span>
                  )}
                </span>
              </Link>
              <button type="button" className={iconBtn} aria-label={L.up} disabled={pending || li === 0} onClick={() => run(() => moveLesson(l.id, -1))}>
                <ArrowUp className="size-4" />
              </button>
              <button type="button" className={iconBtn} aria-label={L.down} disabled={pending || li === m.lessons.length - 1} onClick={() => run(() => moveLesson(l.id, 1))}>
                <ArrowDown className="size-4" />
              </button>
              {asking === l.id ? (
                <span className="flex items-center gap-1">
                  <button type="button" onClick={() => run(() => deleteLesson(l.id), () => setAsking(null))} className="h-8 rounded-full bg-danger px-2.5 text-xs font-semibold text-white">
                    {L.del}
                  </button>
                  <button type="button" className={iconBtn} aria-label={L.cancel} onClick={() => setAsking(null)}>
                    <X className="size-4" />
                  </button>
                </span>
              ) : (
                <button type="button" className={cn(iconBtn, "hover:text-danger")} aria-label={L.del} onClick={() => setAsking(l.id)}>
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <form
        className="flex gap-2 border-t border-border p-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = lesson;
          run(
            () => addLesson(m.id, t),
            (r) => {
              setLesson("");
              if (r?.id) onAdded(r.id);
            },
          );
        }}
      >
        <input value={lesson} onChange={(e) => setLesson(e.target.value)} placeholder={L.newLesson} maxLength={200} className={cn(field, "h-10")} />
        <button disabled={pending || lesson.trim().length < 2} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-muted px-3.5 text-sm font-semibold hover:bg-foreground/10 disabled:opacity-50">
          <Plus className="size-4" /> {L.addLesson}
        </button>
      </form>
    </li>
  );
}

/* ------------------------------------------------------------------ lesson */

export type StudioLessonValues = {
  id: string; moduleId: string; title: string; kind: string; body: string; videoUrl: string | null; fileKey: string | null; examId: string | null;
  minutes: number; preview: boolean; resources: { title: string; key?: string; url?: string }[]; requireExercises: boolean;
};

/** One lesson: its kind (reading, video, PDF, quiz), the text in the full editor, and its settings. */
export function StudioLessonForm({ L, lesson, modules, exams, back, locale }: { L: StudioCs; lesson: StudioLessonValues; modules: { id: string; title: string }[]; exams: { id: string; title: string; status: string }[]; back: string; locale: Locale }) {
  const router = useRouter();
  const [kind, setKind] = useState(lesson.kind as keyof StudioCs["kinds"]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r: ActionState = await saveLesson(null, fd).catch(() => ({ error: "error" }));
          setErrors(r?.fieldErrors ?? {});
          if (r?.ok) {
            setMsg({ ok: true, text: L.saved });
            router.refresh();
          } else setMsg({ ok: false, text: r?.fieldErrors ? L.fix : courseError(r?.error, L.errors) });
        });
      }}
    >
      <input type="hidden" name="id" value={lesson.id} />
      <Box>
        <F label={L.lessonTitle} error={errors.title}>
          <input name="title" required minLength={2} maxLength={200} defaultValue={lesson.title} className={field} />
        </F>
        <div role="radiogroup" className="grid grid-cols-4 gap-1 rounded-full bg-muted p-1">
          {(Object.keys(L.kinds) as (keyof StudioCs["kinds"])[]).map((k) => (
            <label key={k} className={cn("flex h-10 cursor-pointer items-center justify-center rounded-full text-sm font-semibold transition", kind === k ? "bg-card shadow-soft" : "text-muted-foreground")}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
              {L.kinds[k]}
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{L.kindHints[kind]}</p>
        {kind === "video" && (
          <F label={L.video} error={errors.videoUrl}>
            <input name="videoUrl" type="url" inputMode="url" defaultValue={lesson.videoUrl ?? ""} placeholder="https://www.youtube.com/watch?v=…" className={field} />
          </F>
        )}
        {kind === "pdf" && (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">{L.pdfFile}</span>
            <UploadField bn={locale === "bn"} name="fileKey" folder="courses" kind="file" defaultKey={lesson.fileKey} />
            {errors.fileKey && <p className="text-xs text-danger">{errors.fileKey}</p>}
          </div>
        )}
        {kind === "quiz" && (
          <F label={L.exam} hint={L.examHint} error={errors.examId}>
            <select name="examId" defaultValue={lesson.examId ?? ""} className={field}>
              <option value="">{L.pickExam}</option>
              {exams.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </F>
        )}
      </Box>

      <Box title={kind === "text" ? L.body : L.notes}>
        <MarkdownEditor name="body" defaultValue={lesson.body} folder="courses" rows={14} locale={locale} />
        {errors.body && <p className="text-xs text-danger">{errors.body}</p>}
      </Box>

      <Box>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <F label={L.module} error={errors.moduleId}>
            <select name="moduleId" defaultValue={lesson.moduleId} className={field}>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </F>
          <F label={L.length} error={errors.minutes}>
            <input name="minutes" type="number" inputMode="numeric" min={1} max={600} defaultValue={lesson.minutes} className={field} />
          </F>
        </div>
        <Tick name="preview" defaultChecked={lesson.preview}>
          {L.previewLabel}
        </Tick>
        <Tick name="requireExercises" defaultChecked={lesson.requireExercises}>
          {L.requireEx}
        </Tick>
      </Box>

      <Box title={L.resources}>
        <ResourcesEditor bn={locale === "bn"} name="resources" initial={lesson.resources} />
      </Box>

      {msg && <p className={cn("rounded-2xl px-4 py-3 text-sm", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}
      <SaveBar pending={pending} label={L.saveLesson} saving={L.saving} cancel={L.back} onCancel={() => router.push(back)} />
    </form>
  );
}

/* ------------------------------------------------------------------ bits */

function SaveBar({ pending, label, saving, cancel, onCancel }: { pending: boolean; label: string; saving: string; cancel: string; onCancel: () => void }) {
  return (
    <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex items-center gap-2 rounded-full bg-(--canvas)/80 p-1 backdrop-blur md:static md:bg-transparent md:p-0">
      <button type="submit" disabled={pending} className="h-12 flex-1 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-soft disabled:opacity-60 md:flex-none">
        {pending ? saving : label}
      </button>
      <button type="button" onClick={onCancel} className="h-12 rounded-full bg-card px-5 text-sm font-semibold shadow-soft ring-1 ring-border">
        {cancel}
      </button>
    </div>
  );
}

function Box({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="sheet flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      {title && <h2 className="font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

function F({ label, hint, error, className, children }: { label: string; hint?: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      <span className={cn("rounded-2xl", error && "ring-2 ring-danger")}>{children}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

function Tick({ name, defaultChecked, hint, children }: { name: string; defaultChecked: boolean; hint?: string; children: ReactNode }) {
  return (
    <label className="flex items-start gap-3 text-[15px]">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 size-5 shrink-0 accent-current" />
      <span>
        {children}
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}
