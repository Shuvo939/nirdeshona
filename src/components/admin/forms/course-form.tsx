"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteCourse, saveCourse } from "@/app/actions/course-admin";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { Card, input, Label } from "@/components/admin/ui";
import { PRO_TOOLS } from "@/lib/courses/access-rules";
import { UploadField } from "@/components/admin/upload-field";

type Course = {
  id: string;
  slug: string;
  locale: string;
  title: string;
  subtitle: string | null;
  description: string;
  coverKey: string | null;
  levelId: string | null;
  subjectId: string | null;
  difficulty: string;
  category: string;
  status: string;
  instructorName: string | null;
  outcomes: string[];
  requirements: string[];
  certificate: boolean;
  featured: boolean;
  sequential: boolean;
  passPercent: number;
  access?: string;
  priceBdt?: number | null;
  compareBdt?: number | null;
  builtin?: string | null;
  proFeatures?: string[];
  freeSets?: number;
};

const TOOL_LABELS: Record<string, string> = {
  labs: "Virtual labs",
  challenges: "Coding challenges",
  playground: "Code studio (saved projects)",
  tests: "Chapter and model tests",
  tutor: "AI tutor",
};
type Level = { id: string; nameEn: string; subjects: { id: string; nameEn: string }[] };

export function CourseForm({ course, levels, base, repo }: { course?: Course; levels: Level[]; base: string; /** A built-in course: can a stranger read the repository its texts are in? */ repo?: "public" | "private" | "unknown" }) {
  const router = useRouter();
  const [access, setAccess] = useState(course?.access ?? "free");
  const [levelId, setLevelId] = useState(course?.levelId ?? "");
  const subjects = levels.find((l) => l.id === levelId)?.subjects ?? [];
  return (
    <ActionForm
      action={saveCourse}
      redirectTo={course ? undefined : `${base}/{id}`}
      submitLabel={course ? "Save course" : "Create course"}
      className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]"
      extraButtons={
        course ? (
          <ConfirmButton
            onConfirm={async () => {
              const r = await deleteCourse(course.id);
              router.push(r?.error ? `${base}?archived=1` : base);
            }}
          >
            Delete
          </ConfirmButton>
        ) : undefined
      }
    >
      {(s) => (
        <>
          <input type="hidden" name="id" value={course?.id ?? ""} />
          <div className="flex min-w-0 flex-col gap-4">
            <Card className="grid gap-3 sm:grid-cols-2">
              <Label text="Title" error={s?.fieldErrors?.title} className="sm:col-span-2">
                <input name="title" required defaultValue={course?.title} className={input} />
              </Label>
              <Label text="Subtitle" hint="One line under the title" className="sm:col-span-2">
                <input name="subtitle" defaultValue={course?.subtitle ?? ""} className={input} />
              </Label>
              <Label text="Slug" hint={course?.builtin ? "Fixed for a built-in course" : "English, used in the link. Empty = from the title."} error={s?.fieldErrors?.slug}>
                <input name="slug" defaultValue={course?.slug} readOnly={!!course?.builtin} className={input} />
              </Label>
              <Label text="Language">
                <select name="locale" defaultValue={course?.locale ?? "bn"} className={input}>
                  <option value="bn">বাংলা</option>
                  <option value="en">English</option>
                </select>
              </Label>
              <Label text="Instructor name" hint="Empty = your account name">
                <input name="instructorName" defaultValue={course?.instructorName ?? ""} className={input} />
              </Label>
            </Card>
            <Card className="flex flex-col gap-2">
              <p className="text-sm font-medium">About the course</p>
              <MarkdownEditor name="description" defaultValue={course?.description ?? ""} folder="courses" rows={10} />
            </Card>
            <Card className="grid gap-3 sm:grid-cols-2">
              <Label text="What students will learn" hint="One per line">
                <textarea name="outcomes" rows={6} defaultValue={course?.outcomes.join("\n")} className={input} />
              </Label>
              <Label text="Requirements" hint="One per line">
                <textarea name="requirements" rows={6} defaultValue={course?.requirements.join("\n")} className={input} />
              </Label>
            </Card>
          </div>
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3">
              <Label text="Status" hint="Publishing needs at least one lesson">
                <select name="status" defaultValue={course?.status ?? "draft"} className={input}>
                  {["draft", "published", "archived"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Label>
              <Label text="Shelf (catalog category)">
                <select name="category" defaultValue={course?.category ?? "basic"} className={input}>
                  {[
                    ["basic", "Basic (Bangla, English, technology)"],
                    ["school", "SSC · Class 9–10"],
                    ["hsc", "HSC · Class 11–12"],
                    ["admission", "Admission"],
                    ["jobs", "Job preparation"],
                    ["skills", "Skills"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Difficulty">
                <select name="difficulty" defaultValue={course?.difficulty ?? "beginner"} className={input}>
                  {["beginner", "intermediate", "advanced"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Label>
              <Label text="Level">
                <select name="levelId" value={levelId} onChange={(e) => setLevelId(e.target.value)} className={input}>
                  <option value="">— any —</option>
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nameEn}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Subject">
                <select name="subjectId" key={levelId} defaultValue={course?.levelId === levelId ? (course?.subjectId ?? "") : ""} className={input}>
                  <option value="">— none —</option>
                  {subjects.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nameEn}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Quiz pass mark (%)" error={s?.fieldErrors?.passPercent}>
                <input name="passPercent" type="number" min={0} max={100} defaultValue={course?.passPercent ?? 60} className={input} />
              </Label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="certificate" defaultChecked={course?.certificate ?? true} /> Certificate on completion
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="featured" defaultChecked={course?.featured ?? false} /> Featured
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="sequential" defaultChecked={course?.sequential ?? false} className="mt-1" />
                <span>
                  Lessons open in order
                  <span className="block text-xs text-muted-foreground">Each lesson unlocks when the ones before it are finished. Free previews stay open.</span>
                </span>
              </label>
            </Card>
            <Card className="flex flex-col gap-3">
              <p className="text-sm font-medium">Access and price</p>
              <Label text="Who can open it" hint="Mixed: free lessons with Pro ones (tick Pro on a lesson). Free previews always open.">
                <select name="access" value={access} onChange={(e) => setAccess(e.target.value)} className={input}>
                  <option value="free">Free — everyone</option>
                  <option value="mixed">Mixed — some lessons and tools Pro</option>
                  <option value="pro">Pro — the whole course</option>
                </select>
              </Label>
              {access !== "free" && (repo === "public" || repo === "unknown") && (
                <p role="alert" data-repo-open={repo} className="rounded-2xl border border-warning/40 bg-warning/10 px-3.5 py-3 text-sm">
                  {repo === "public" ? (
                    <>
                      <b>The GitHub repository is public.</b> Anyone can read this course&apos;s lessons and answers there, paid or not. Make it private first: GitHub → Settings → General → Danger Zone → Change visibility.
                    </>
                  ) : (
                    <>
                      <b>Is the GitHub repository private?</b> It could not be checked now. This course&apos;s lessons and answers are in it, so look before you sell it.
                    </>
                  )}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Label text="Price (৳)" hint="Paid once; empty = not sold alone" error={s?.fieldErrors?.priceBdt}>
                  <input name="priceBdt" type="number" min={0} defaultValue={course?.priceBdt ?? ""} className={input} />
                </Label>
                <Label text="Was (৳)" hint="Struck through" error={s?.fieldErrors?.compareBdt}>
                  <input name="compareBdt" type="number" min={0} defaultValue={course?.compareBdt ?? ""} className={input} />
                </Label>
              </div>
              {course?.builtin && (
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="mb-1 text-sm font-medium">Pro tools (in a mixed course)</legend>
                  {PRO_TOOLS.map((k) => (
                    <label key={k} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="proTools" value={k} defaultChecked={course.proFeatures?.includes(k)} /> {TOOL_LABELS[k]}
                    </label>
                  ))}
                  <Label text="Free practice sets" hint="When its tests are Pro: this many sets of each question open to everyone. All are open in a free course." error={s?.fieldErrors?.freeSets}>
                    <input name="freeSets" type="number" min={0} max={100} required defaultValue={course.freeSets ?? 2} className={input} />
                  </Label>
                </fieldset>
              )}
              <p className="text-xs text-muted-foreground">A learner opens it by buying the course or a package it is in, or when you give it to them below. How long it stays open is set in Packages &amp; courses.</p>
            </Card>
            <Card className="flex flex-col gap-2">
              <p className="text-sm font-medium">Cover image</p>
              <p className="text-xs text-muted-foreground">Optional — a designed cover is drawn when empty.</p>
              <UploadField name="coverKey" folder="courses" kind="image" defaultKey={course?.coverKey} />
              {s?.fieldErrors?.coverKey && <p className="text-xs text-danger">{s.fieldErrors.coverKey}</p>}
            </Card>
          </div>
        </>
      )}
    </ActionForm>
  );
}
