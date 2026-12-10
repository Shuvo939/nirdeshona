"use client";

import { useState } from "react";

import { saveExam } from "@/app/actions/exams";
import { ActionForm } from "@/components/admin/action-form";
import { Card, input, Label } from "@/components/admin/ui";

type Level = { id: string; nameEn: string; subjects: { id: string; nameEn: string }[] };
type Exam = {
  id: string; title: string; slug: string; description: string | null; locale: string; mode: string; status: string;
  levelId: string | null; subjectId: string | null; durationMinutes: number; startsAt: Date | null; endsAt: Date | null; resultPublishAt: Date | null;
  passMarks: number | null; maxAttempts: number | null; shuffleQuestions: boolean; shuffleOptions: boolean; guestAccess?: boolean;
  preset?: string; negativePerWrong?: number | null; lockAnswers?: boolean; drawCount?: number | null; attemptsPerDay?: number | null;
};

/** Date → "YYYY-MM-DDTHH:mm" in Dhaka time for datetime-local inputs. */
function dhaka(d: Date | null) {
  if (!d) return "";
  return new Date(new Date(d).getTime() + 6 * 3600_000).toISOString().slice(0, 16);
}

export function ExamForm({ levels, exam, base }: { levels: Level[]; exam?: Exam; base: string }) {
  const [mode, setMode] = useState(exam?.mode ?? "practice");
  const [levelId, setLevelId] = useState(exam?.levelId ?? "");
  const level = levels.find((l) => l.id === levelId);
  const [preset, setPreset] = useState(exam?.preset ?? "normal");
  const [negative, setNegative] = useState(exam?.negativePerWrong == null ? "" : String(exam.negativePerWrong));
  const [lock, setLock] = useState(!!exam?.lockAnswers);
  const pickPreset = (v: string) => {
    setPreset(v);
    // BCS: ½ mark off for each wrong answer, answers lock once given.
    if (v === "bcs") {
      setNegative("0.5");
      setLock(true);
    }
  };
  return (
    <ActionForm action={saveExam} redirectTo={`${base}/{id}`} submitLabel={exam ? "Save exam" : "Create exam"} className="flex flex-col gap-4">
      {(s) => (
        <Card className="grid gap-3 md:grid-cols-3">
          <input type="hidden" name="id" value={exam?.id ?? ""} />
          <Label text="Title" error={s?.fieldErrors?.title} className="md:col-span-2"><input name="title" required defaultValue={exam?.title} className={input} /></Label>
          <Label text="Slug" error={s?.fieldErrors?.slug}><input name="slug" defaultValue={exam?.slug} className={input} /></Label>
          <Label text="Description" className="md:col-span-3"><textarea name="description" rows={2} defaultValue={exam?.description ?? ""} className={input} /></Label>
          <Label text="Mode">
            <select name="mode" value={mode} onChange={(e) => setMode(e.target.value)} className={input}>
              <option value="practice">Practice (any time)</option>
              <option value="live">Live (fixed window)</option>
            </select>
          </Label>
          <Label text="Status">
            <select name="status" defaultValue={exam?.status ?? "draft"} className={input}>
              <option value="draft">draft</option><option value="scheduled">scheduled</option><option value="open">open</option><option value="closed">closed</option><option value="archived">archived</option>
            </select>
          </Label>
          <Label text="Language"><select name="locale" defaultValue={exam?.locale ?? "bn"} className={input}><option value="bn">bn</option><option value="en">en</option></select></Label>
          <Label text="Level">
            <select name="levelId" value={levelId} onChange={(e) => setLevelId(e.target.value)} className={input}>
              <option value="">—</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.nameEn}</option>)}
            </select>
          </Label>
          <Label text="Subject">
            <select name="subjectId" defaultValue={exam?.subjectId ?? ""} key={levelId} className={input}>
              <option value="">—</option>{level?.subjects.map((x) => <option key={x.id} value={x.id}>{x.nameEn}</option>)}
            </select>
          </Label>
          <Label text="Duration (minutes)" error={s?.fieldErrors?.durationMinutes}><input name="durationMinutes" type="number" min={1} max={600} defaultValue={exam?.durationMinutes ?? 30} className={input} /></Label>
          {mode === "live" && (
            <>
              <Label text="Starts (Dhaka time)" error={s?.fieldErrors?.startsAt}><input name="startsAt" type="datetime-local" defaultValue={dhaka(exam?.startsAt ?? null)} className={input} /></Label>
              <Label text="Ends (Dhaka time)" error={s?.fieldErrors?.endsAt}><input name="endsAt" type="datetime-local" defaultValue={dhaka(exam?.endsAt ?? null)} className={input} /></Label>
              <Label text="Publish results at" hint="Empty = right after grading"><input name="resultPublishAt" type="datetime-local" defaultValue={dhaka(exam?.resultPublishAt ?? null)} className={input} /></Label>
            </>
          )}
          <Label text="Pass marks"><input name="passMarks" type="number" min={0} step={0.5} defaultValue={exam?.passMarks ?? ""} className={input} /></Label>
          <Label text="Max attempts" hint="Empty = unlimited"><input name="maxAttempts" type="number" min={1} defaultValue={exam?.maxAttempts ?? (mode === "live" ? 1 : "")} className={input} /></Label>
          <div className="flex flex-col justify-end gap-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="shuffleQuestions" defaultChecked={exam?.shuffleQuestions ?? true} /> Shuffle questions</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="shuffleOptions" defaultChecked={exam?.shuffleOptions ?? true} /> Shuffle options</label>
          </div>
          <fieldset className="col-span-full grid gap-3 rounded-2xl border border-border p-3 text-sm md:grid-cols-3">
            <legend className="px-1 font-semibold">Exam rules</legend>
            <Label text="Preset" hint="BCS fills in the usual BCS rules; you can still change them.">
              <select name="preset" value={preset} onChange={(e) => pickPreset(e.target.value)} className={input}>
                <option value="normal">Normal</option>
                <option value="bcs">BCS (−0.5 per wrong, answers lock, result next day)</option>
              </select>
            </Label>
            <Label text="Marks off per wrong answer" hint="Empty = each question's own setting">
              <input name="negativePerWrong" type="number" min={0} max={10} step={0.05} value={negative} onChange={(e) => setNegative(e.target.value)} className={input} />
            </Label>
            <label className="flex items-start gap-2 self-end pb-2">
              <input type="checkbox" name="lockAnswers" checked={lock} onChange={(e) => setLock(e.target.checked)} className="mt-1" />
              <span><b>Lock answers</b> — an answer can’t be changed once given (skipping is still allowed).</span>
            </label>
            {preset === "bcs" && mode === "live" && <p className="text-muted-foreground md:col-span-3">With “Publish results at” empty, results appear 24 hours after the exam ends.</p>}
          </fieldset>
          {mode === "practice" && (
            <fieldset className="col-span-full grid gap-3 rounded-2xl border border-border p-3 text-sm md:grid-cols-2">
              <legend className="px-1 font-semibold">Random mode</legend>
              <Label text="Questions per attempt" hint="Each attempt draws this many questions from the list at random. Empty = every question." error={s?.fieldErrors?.drawCount}>
                <input name="drawCount" type="number" min={1} max={300} defaultValue={exam?.drawCount ?? ""} className={input} />
              </Label>
              <Label text="Attempts per day" hint="Per student, reset at midnight (Dhaka). Empty = no daily limit." error={s?.fieldErrors?.attemptsPerDay}>
                <input name="attemptsPerDay" type="number" min={1} max={100} defaultValue={exam?.attemptsPerDay ?? ""} className={input} />
              </Label>
              <p className="text-muted-foreground md:col-span-2">Add a large pool of questions (e.g. 200) and draw 25: every attempt is a fresh paper, good for daily practice.</p>
            </fieldset>
          )}
          <fieldset className="col-span-full rounded-2xl border border-border p-3 text-sm">
            <legend className="px-1 font-semibold">Who can take it</legend>
            {mode === "live" ? (
              <p className="text-muted-foreground">Live exams always need an account (ranking and one result per student).</p>
            ) : (
              <div className="flex flex-col gap-2">
                <label className="flex items-start gap-2">
                  <input type="radio" name="guestAccess" value="" defaultChecked={!exam?.guestAccess} className="mt-1" />
                  <span><b>Login required</b> — only signed-in students can start.</span>
                </label>
                <label className="flex items-start gap-2">
                  <input type="radio" name="guestAccess" value="on" defaultChecked={!!exam?.guestAccess} className="mt-1" />
                  <span><b>Anyone, login optional</b> — guests can take it and see their result; it is saved only if they log in and press “Save” (unsaved guest results are deleted after 7 days; written answers are graded after saving).</span>
                </label>
              </div>
            )}
          </fieldset>
        </Card>
      )}
    </ActionForm>
  );
}
