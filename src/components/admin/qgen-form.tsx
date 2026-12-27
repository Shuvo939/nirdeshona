"use client";

import { useState } from "react";

import { startGeneration } from "@/app/actions/qgen";

import { ActionForm } from "./action-form";
import { input, Label } from "./ui";

type Level = { id: string; nameEn: string; subjects: { id: string; nameEn: string; chapters: { id: string; label: string; hidden: boolean }[] }[] };

const TYPES = [
  { value: "mcq_single", label: "MCQ (one answer)" },
  { value: "true_false", label: "True / False" },
];

/** The factory's request form: syllabus node, count, types, difficulty mix and language. */
export function QgenForm({ levels, max, perQuestion }: { levels: Level[]; max: number; /** What one saved question has cost so far (US$). */ perQuestion: number | null }) {
  const [count, setCount] = useState(20);
  const [subjectId, setSubjectId] = useState("");
  const subject = levels.flatMap((l) => l.subjects).find((s) => s.id === subjectId);
  return (
    <ActionForm action={startGeneration} submitLabel="Start generating">
      {(state) => (
        <>
          <div className="grid gap-3">
            <Label text="Subject" error={state?.fieldErrors?.subjectId}>
              <select name="subjectId" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={input} required>
                <option value="">Pick a subject</option>
                {levels.map((l) =>
                  l.subjects.length ? (
                    <optgroup key={l.id} label={l.nameEn}>
                      {l.subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nameEn}
                        </option>
                      ))}
                    </optgroup>
                  ) : null,
                )}
              </select>
            </Label>
            <Label text="Syllabus part" hint="Empty = spread over the whole subject.">
              <select name="chapterId" key={subjectId} defaultValue="" className={input} disabled={!subject}>
                <option value="">Whole subject</option>
                {subject?.chapters.filter((c) => !c.hidden).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Label text="How many" hint={perQuestion === null ? `Up to ${max} in one job.` : `About $${(count * perQuestion).toFixed(2)} at the cost so far. Up to ${max} in one job.`} error={state?.fieldErrors?.count}>
              <input name="count" type="number" min={1} max={max} value={count || ""} onChange={(e) => setCount(Number(e.target.value))} className={input} />
            </Label>
            <Label text="Language">
              <select name="language" defaultValue="bn" className={input}>
                <option value="bn">Bangla</option>
                <option value="en">English</option>
              </select>
            </Label>
          </div>
          <fieldset className="flex flex-col gap-1 text-sm font-medium">
            <legend className="mb-1">Types</legend>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <label key={t.value} className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-2 font-normal">
                  <input type="checkbox" name="types" value={t.value} defaultChecked={t.value === "mcq_single"} className="size-4 accent-primary" />
                  {t.label}
                </label>
              ))}
            </div>
            {state?.fieldErrors?.types && <span className="text-xs font-normal text-danger">{state.fieldErrors.types}</span>}
          </fieldset>
          <fieldset className="flex flex-col gap-1 text-sm font-medium">
            <legend className="mb-1">Difficulty mix (%)</legend>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["easy", 30],
                ["medium", 50],
                ["hard", 20],
              ].map(([k, v]) => (
                <label key={k} className="flex flex-col gap-1 text-xs font-normal text-muted-foreground">
                  {k}
                  <input name={String(k)} type="number" min={0} max={100} defaultValue={v} className={input} />
                </label>
              ))}
            </div>
            {state?.fieldErrors?.easy && <span className="text-xs font-normal text-danger">{state.fieldErrors.easy}</span>}
          </fieldset>
          <Label text="Note for the AI (optional)" hint="E.g. “board-exam style”, “focus on definitions”, “numbers from the textbook's examples”.">
            <textarea name="instructions" rows={2} maxLength={500} className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}
