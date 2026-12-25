"use client";

import { ArrowDown, ArrowUp, Check, Eye, FileText, ListChecks, Pencil, PlayCircle, Plus, Trash2, X } from "@/components/icons";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addLesson, addModule, deleteLesson, deleteModule, moveLesson, moveModule, renameModule } from "@/app/actions/course-admin";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost, btnPrimary, Card, input } from "@/components/admin/ui";
import type { ActionState } from "@/lib/auth/action";

type Lesson = { id: string; title: string; kind: "text" | "video" | "pdf" | "quiz"; minutes: number; preview: boolean; done: number; examId: string | null };
type Mod = { id: string; title: string; lessons: Lesson[] };

const ICON = { text: FileText, video: PlayCircle, pdf: FileText, quiz: ListChecks };
const iconBtn = "grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30";

export function CurriculumEditor({ courseId, modules, lessonBase }: { courseId: string; modules: Mod[]; lessonBase: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [newModule, setNewModule] = useState("");

  const run = (fn: () => Promise<ActionState>, after?: (r: ActionState) => void) =>
    start(async () => {
      setError(null);
      const r = await fn().catch((e: unknown) => ({ error: e instanceof Error ? e.message : "error" }) as ActionState);
      if (r?.error) setError(r.error);
      else after?.(r);
      router.refresh();
    });

  const total = modules.reduce((n, m) => n + m.lessons.length, 0);
  const minutes = modules.reduce((n, m) => n + m.lessons.reduce((x, l) => x + l.minutes, 0), 0);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-brand-deep">Curriculum</h2>
          <p className="text-sm text-muted-foreground">
            {modules.length} modules · {total} lessons · {minutes} min
          </p>
        </div>
        {pending && <span className="text-xs text-muted-foreground">Saving…</span>}
      </div>
      {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}

      {modules.length === 0 && <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Start with a module, e.g. “Getting started”.</p>}

      <ol className="flex flex-col gap-3">
        {modules.map((m, mi) => (
          <ModuleBlock
            key={m.id}
            m={m}
            index={mi}
            last={mi === modules.length - 1}
            lessonBase={lessonBase}
            pending={pending}
            run={run}
            onAdded={(id) => router.push(`${lessonBase}/${id}`)}
          />
        ))}
      </ol>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = newModule;
          run(() => addModule(courseId, t), () => setNewModule(""));
        }}
      >
        <input value={newModule} onChange={(e) => setNewModule(e.target.value)} placeholder="New module title" className={input} />
        <button className={btnPrimary} disabled={pending || newModule.trim().length < 2}>
          <Plus className="size-4" /> Module
        </button>
      </form>
    </Card>
  );
}

function ModuleBlock({
  m,
  index,
  last,
  lessonBase,
  pending,
  run,
  onAdded,
}: {
  m: Mod;
  index: number;
  last: boolean;
  lessonBase: string;
  pending: boolean;
  run: (fn: () => Promise<ActionState>, after?: (r: ActionState) => void) => void;
  onAdded: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(m.title);
  const [lesson, setLesson] = useState("");

  return (
    <li className="overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center gap-2 bg-muted/50 px-3 py-2">
        <span className="text-xs font-bold text-muted-foreground">{index + 1}</span>
        {editing ? (
          <form
            className="flex flex-1 gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => renameModule(m.id, title), () => setEditing(false));
            }}
          >
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={input} autoFocus />
            <button className={iconBtn} aria-label="Save">
              <Check className="size-4" />
            </button>
            <button type="button" className={iconBtn} aria-label="Cancel" onClick={() => setEditing(false)}>
              <X className="size-4" />
            </button>
          </form>
        ) : (
          <>
            <p className="min-w-0 flex-1 truncate font-semibold">{m.title}</p>
            <button type="button" className={iconBtn} aria-label="Rename" onClick={() => setEditing(true)}>
              <Pencil className="size-4" />
            </button>
          </>
        )}
        <button type="button" className={iconBtn} aria-label="Move up" disabled={pending || index === 0} onClick={() => run(() => moveModule(m.id, -1))}>
          <ArrowUp className="size-4" />
        </button>
        <button type="button" className={iconBtn} aria-label="Move down" disabled={pending || last} onClick={() => run(() => moveModule(m.id, 1))}>
          <ArrowDown className="size-4" />
        </button>
        {m.lessons.length === 0 && (
          <ConfirmButton className={iconBtn} confirmLabel="Delete" onConfirm={async () => run(() => deleteModule(m.id))}>
            <Trash2 className="size-4" />
          </ConfirmButton>
        )}
      </div>
      <ul className="divide-y divide-border">
        {m.lessons.map((l, li) => {
          const I = ICON[l.kind];
          const warn = l.kind === "quiz" && !l.examId;
          return (
            <li key={l.id} className="flex items-center gap-2 px-3 py-2 text-sm">
              <I className="size-4 shrink-0 text-primary" />
              <Link href={`${lessonBase}/${l.id}`} className="min-w-0 flex-1 truncate hover:text-primary">
                {l.title}
              </Link>
              {warn && <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs text-warning">no exam</span>}
              {l.preview && (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs text-primary">
                  <Eye className="size-3" /> preview
                </span>
              )}
              <span className="hidden text-xs text-muted-foreground sm:inline">
                {l.kind} · {l.minutes}m · {l.done} done
              </span>
              <button type="button" className={iconBtn} aria-label="Move up" disabled={pending || li === 0} onClick={() => run(() => moveLesson(l.id, -1))}>
                <ArrowUp className="size-4" />
              </button>
              <button type="button" className={iconBtn} aria-label="Move down" disabled={pending || li === m.lessons.length - 1} onClick={() => run(() => moveLesson(l.id, 1))}>
                <ArrowDown className="size-4" />
              </button>
              <ConfirmButton className={iconBtn} confirmLabel={l.done ? `Delete (${l.done} finished it)` : "Delete"} onConfirm={async () => run(() => deleteLesson(l.id))}>
                <Trash2 className="size-4" />
              </ConfirmButton>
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
        <input value={lesson} onChange={(e) => setLesson(e.target.value)} placeholder="New lesson title" className={input} />
        <button className={btnGhost} disabled={pending || lesson.trim().length < 2}>
          <Plus className="size-4" /> Lesson
        </button>
      </form>
    </li>
  );
}
