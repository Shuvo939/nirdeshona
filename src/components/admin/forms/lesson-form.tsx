"use client";

import { useState } from "react";

import { saveLesson } from "@/app/actions/course-admin";
import { ActionForm } from "@/components/admin/action-form";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Card, input, Label } from "@/components/admin/ui";
import { ResourcesEditor } from "@/components/admin/resources-editor";
import { UploadField } from "@/components/admin/upload-field";

type Lesson = { id: string; moduleId: string; title: string; kind: string; body: string; videoUrl: string | null; fileKey: string | null; examId: string | null; minutes: number; preview: boolean; pro?: boolean; builtinKey?: string | null; resources: { title: string; key?: string; url?: string }[]; requireExercises: boolean };

const KINDS: { value: string; label: string; hint: string }[] = [
  { value: "text", label: "Reading", hint: "A written lesson (Markdown)." },
  { value: "video", label: "Video", hint: "YouTube or Vimeo link (or a direct video URL), with optional notes below." },
  { value: "pdf", label: "PDF", hint: "Upload a PDF; students can read it here or download it." },
  { value: "quiz", label: "Quiz", hint: "Links an exam. The lesson counts as done when the student reaches the course pass mark." },
];

export function LessonForm({ lesson, modules, exams, back }: { lesson: Lesson; modules: { id: string; title: string }[]; exams: { id: string; title: string; status: string }[]; back: string }) {
  const [kind, setKind] = useState(lesson.kind);
  return (
    <ActionForm action={saveLesson} redirectTo={back} submitLabel="Save lesson" className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      {(s) => (
        <>
          <input type="hidden" name="id" value={lesson.id} />
          <div className="flex min-w-0 flex-col gap-4">
            <Card className="flex flex-col gap-3">
              <Label text="Lesson title" error={s?.fieldErrors?.title}>
                <input name="title" required defaultValue={lesson.title} className={input} />
              </Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {KINDS.map((k) => (
                  <label key={k.value} className={`cursor-pointer rounded-2xl border px-3 py-2 text-center text-sm font-semibold ${kind === k.value ? "border-primary bg-secondary text-primary" : "border-border"}`}>
                    <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="sr-only" />
                    {k.label}
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{KINDS.find((k) => k.value === kind)?.hint}</p>

              {kind === "video" && (
                <Label text="Video link" error={s?.fieldErrors?.videoUrl}>
                  <input name="videoUrl" type="url" defaultValue={lesson.videoUrl ?? ""} placeholder="https://www.youtube.com/watch?v=…" className={input} />
                </Label>
              )}
              {kind === "pdf" && (
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium">PDF file</p>
                  <UploadField name="fileKey" folder="courses" kind="file" defaultKey={lesson.fileKey} />
                  {s?.fieldErrors?.fileKey && <p className="text-xs text-danger">{s.fieldErrors.fileKey}</p>}
                </div>
              )}
              {kind === "quiz" && (
                <Label text="Exam" error={s?.fieldErrors?.examId} hint="Build the exam first under Exams; it should be open so students can take it.">
                  <select name="examId" defaultValue={lesson.examId ?? ""} className={input}>
                    <option value="">— pick an exam —</option>
                    {exams.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.title}
                        {e.status !== "open" ? ` (${e.status})` : ""}
                      </option>
                    ))}
                  </select>
                </Label>
              )}
            </Card>
            <Card className="flex flex-col gap-2">
              <p className="text-sm font-medium">{kind === "text" ? "Lesson" : "Notes for this lesson (optional)"}</p>
              <MarkdownEditor name="body" defaultValue={lesson.body} folder="courses" rows={16} />
              {s?.fieldErrors?.body && <p className="text-xs text-danger">{s.fieldErrors.body}</p>}
            </Card>
          </div>
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3">
              <Label text="Module" error={s?.fieldErrors?.moduleId}>
                <select name="moduleId" defaultValue={lesson.moduleId} className={input}>
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Length (minutes)" error={s?.fieldErrors?.minutes}>
                <input name="minutes" type="number" min={1} max={600} defaultValue={lesson.minutes} className={input} />
              </Label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="preview" defaultChecked={lesson.preview} /> Free preview (visible without enrolling)
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="pro" defaultChecked={lesson.pro ?? false} className="mt-1" />
                <span>Pro lesson<span className="block text-xs text-muted-foreground">In a mixed course only Pro learners open it.</span></span>
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="requireExercises" defaultChecked={lesson.requireExercises} className="mt-1" />
                <span>Require passing the exercises in this lesson to complete it (signed-in learners; uses each exercise&rsquo;s pass mark)</span>
              </label>
            </Card>
            <Card className="flex flex-col gap-3">
              <p className="text-sm font-semibold">Resources (files &amp; links)</p>
              <ResourcesEditor name="resources" initial={lesson.resources} />
            </Card>
          </div>
        </>
      )}
    </ActionForm>
  );
}

/** A lesson of a built-in course (HSC ICT): its text is in the code; who may open it and its video are set here. */
export function BuiltinLessonForm({ lesson, back }: { lesson: Lesson; back: string }) {
  return (
    <ActionForm action={saveLesson} redirectTo={back} submitLabel="Save" className="flex max-w-xl flex-col gap-4">
      {(s) => (
        <Card className="flex flex-col gap-3">
          <input type="hidden" name="id" value={lesson.id} />
          <p className="text-sm text-muted-foreground">
            The text, labs and questions of this lesson come from the code ({lesson.builtinKey}) and follow every update. Here you set who may open it, and a video for it.
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="preview" defaultChecked={lesson.preview} /> Free preview (opens for everyone, even in a Pro course)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="pro" defaultChecked={lesson.pro ?? false} /> Pro lesson (in a mixed course)
          </label>
          <Label text="Video (optional)" error={s?.fieldErrors?.videoUrl} hint="A YouTube or Vimeo link. It is shown at the top of the lesson, only to those who may open the lesson. Empty it to take the video away.">
            <input name="videoUrl" type="url" defaultValue={lesson.videoUrl ?? ""} placeholder="https://www.youtube.com/watch?v=…" className={input} />
          </Label>
        </Card>
      )}
    </ActionForm>
  );
}
