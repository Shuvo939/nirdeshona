"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { saveExam } from "@/app/actions/exams";
import type { ActionState } from "@/lib/auth/action";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

export type StudioEd = Dict["studio"]["ed"];
type Level = { id: string; name: string; subjects: { id: string; name: string }[] };
export type StudioExamValues = {
  id: string; title: string; slug: string; description: string | null; locale: string; mode: string; status: string;
  levelId: string | null; subjectId: string | null; durationMinutes: number; startsAt: Date | null; endsAt: Date | null; resultPublishAt: Date | null;
  passMarks: number | null; maxAttempts: number | null; shuffleQuestions: boolean; shuffleOptions: boolean; guestAccess: boolean;
  preset: string; negativePerWrong: number | null; lockAnswers: boolean; drawCount: number | null; attemptsPerDay: number | null;
};

export const field = "h-12 w-full rounded-2xl bg-muted px-4 text-[15px] outline-none ring-1 ring-transparent transition focus:bg-card focus:ring-foreground/20";

/** The console's English errors, in the reader's words. */
export function studioError(e: string | undefined, E: StudioEd["errors"]) {
  if (!e) return E.other;
  if (/own work/i.test(e)) return E.notYours;
  if (/Add questions before/i.test(e)) return E.needQuestions;
  if (/already taken|locked/i.test(e)) return E.locked;
  if (/archived instead/i.test(e)) return E.archived;
  if (/practice exams only/i.test(e)) return E.capLive;
  if (/your role allows/i.test(e)) return E.capLimit;
  if (/your role can't/i.test(e)) return E.capNo;
  return E.other;
}

function dhaka(d: Date | null) {
  return d ? new Date(new Date(d).getTime() + 6 * 3600_000).toISOString().slice(0, 16) : "";
}

/**
 * Studio's exam form: the console's fields (same action, same names), in plain words and one
 * column on phones. Live-only extras (slots, competitions) stay in the console.
 */
export function StudioExamForm({ L, levels, exam, base, locale }: { L: StudioEd; levels: Level[]; exam?: StudioExamValues; base: string; locale: string }) {
  const router = useRouter();
  const [mode, setMode] = useState(exam?.mode ?? "practice");
  const [levelId, setLevelId] = useState(exam?.levelId ?? "");
  const [preset, setPreset] = useState(exam?.preset ?? "normal");
  const [negative, setNegative] = useState(exam?.negativePerWrong == null ? "" : String(exam.negativePerWrong));
  const [lock, setLock] = useState(!!exam?.lockAnswers);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const level = levels.find((l) => l.id === levelId);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r: ActionState = await saveExam(null, fd).catch(() => ({ error: "error" }));
          setErrors(r?.fieldErrors ?? {});
          if (r?.ok) {
            setMsg({ ok: true, text: L.saved });
            if (!exam) router.push(`${base}/${r.id}?tab=questions`);
            else router.refresh();
          } else setMsg({ ok: false, text: r?.fieldErrors ? (r.fieldErrors.slug ? L.errors.slug : L.fix) : studioError(r?.error, L.errors) });
        });
      }}
    >
      <input type="hidden" name="id" value={exam?.id ?? ""} />
      <input type="hidden" name="slug" value={exam?.slug ?? ""} />

      <Box>
        <F label={L.title} error={errors.title}>
          <input name="title" required minLength={3} maxLength={200} defaultValue={exam?.title} className={field} />
        </F>
        <F label={L.description}>
          <textarea name="description" rows={3} maxLength={2000} defaultValue={exam?.description ?? ""} className={cn(field, "h-auto py-3")} />
        </F>
        <F label={L.mode}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(["practice", "live"] as const).map((m) => (
              <label key={m} className={cn("flex cursor-pointer items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium ring-1 transition", mode === m ? "bg-foreground text-background ring-foreground" : "bg-muted ring-transparent")}>
                <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="sr-only" />
                {m === "practice" ? L.practice : L.live}
              </label>
            ))}
          </div>
        </F>
        <div className="grid grid-cols-2 gap-3">
          <F label={L.status}>
            <select name="status" defaultValue={exam?.status ?? "draft"} className={field}>
              {(["draft", "scheduled", "open", "closed", "archived"] as const).map((s) => (
                <option key={s} value={s}>
                  {L.statuses[s]}
                </option>
              ))}
            </select>
          </F>
          <F label={L.language}>
            <select name="locale" defaultValue={exam?.locale ?? locale} className={field}>
              <option value="bn">বাংলা</option>
              <option value="en">English</option>
            </select>
          </F>
          <F label={L.level}>
            <select name="levelId" value={levelId} onChange={(e) => setLevelId(e.target.value)} className={field}>
              <option value="">{L.none}</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </F>
          <F label={L.subject}>
            <select name="subjectId" defaultValue={exam?.subjectId ?? ""} key={levelId} className={field}>
              <option value="">{L.none}</option>
              {level?.subjects.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </F>
          <F label={L.duration} error={errors.durationMinutes}>
            <input name="durationMinutes" type="number" inputMode="numeric" min={1} max={600} defaultValue={exam?.durationMinutes ?? 30} className={field} />
          </F>
          <F label={L.passMarks}>
            <input name="passMarks" type="number" inputMode="decimal" min={0} step={0.5} defaultValue={exam?.passMarks ?? ""} className={field} />
          </F>
          <F label={L.maxAttempts} hint={L.maxHint} className="col-span-2 sm:col-span-1">
            <input name="maxAttempts" type="number" inputMode="numeric" min={1} defaultValue={exam?.maxAttempts ?? (mode === "live" ? 1 : "")} className={field} />
          </F>
        </div>
        {mode === "live" && (
          <div className="grid gap-3 sm:grid-cols-3">
            <F label={L.starts} error={errors.startsAt}>
              <input name="startsAt" type="datetime-local" defaultValue={dhaka(exam?.startsAt ?? null)} className={field} />
            </F>
            <F label={L.ends} error={errors.endsAt}>
              <input name="endsAt" type="datetime-local" defaultValue={dhaka(exam?.endsAt ?? null)} className={field} />
            </F>
            <F label={L.publishAt} hint={L.publishHint}>
              <input name="resultPublishAt" type="datetime-local" defaultValue={dhaka(exam?.resultPublishAt ?? null)} className={field} />
            </F>
          </div>
        )}
      </Box>

      <Box title={L.rules}>
        <Check name="shuffleQuestions" defaultChecked={exam?.shuffleQuestions ?? true}>
          {L.shuffleQ}
        </Check>
        <Check name="shuffleOptions" defaultChecked={exam?.shuffleOptions ?? true}>
          {L.shuffleO}
        </Check>
        <label className="flex items-center gap-3 text-[15px]">
          <input
            type="checkbox"
            checked={preset === "bcs"}
            onChange={(e) => {
              const on = e.target.checked;
              setPreset(on ? "bcs" : "normal");
              if (on) {
                setNegative("0.5");
                setLock(true);
              }
            }}
            className="size-5 accent-current"
          />
          {L.bcs}
        </label>
        <input type="hidden" name="preset" value={preset} />
        <F label={L.negative} hint={L.negativeHint}>
          <input name="negativePerWrong" type="number" inputMode="decimal" min={0} max={10} step={0.05} value={negative} onChange={(e) => setNegative(e.target.value)} className={field} />
        </F>
        <label className="flex items-center gap-3 text-[15px]">
          <input type="checkbox" name="lockAnswers" checked={lock} onChange={(e) => setLock(e.target.checked)} className="size-5 accent-current" />
          {L.lock}
        </label>
      </Box>

      {mode === "practice" && (
        <Box title={L.random}>
          <div className="grid grid-cols-2 gap-3">
            <F label={L.draw} hint={L.drawHint} error={errors.drawCount}>
              <input name="drawCount" type="number" inputMode="numeric" min={1} max={300} defaultValue={exam?.drawCount ?? ""} className={field} />
            </F>
            <F label={L.perDay} hint={L.perDayHint} error={errors.attemptsPerDay}>
              <input name="attemptsPerDay" type="number" inputMode="numeric" min={1} max={100} defaultValue={exam?.attemptsPerDay ?? ""} className={field} />
            </F>
          </div>
        </Box>
      )}

      <Box title={L.who}>
        {mode === "live" ? (
          <p className="text-sm text-muted-foreground">{L.liveLogin}</p>
        ) : (
          <>
            <label className="flex items-start gap-3 text-[15px]">
              <input type="radio" name="guestAccess" value="" defaultChecked={!exam?.guestAccess} className="mt-1 size-5 accent-current" />
              {L.loginOnly}
            </label>
            <label className="flex items-start gap-3 text-[15px]">
              <input type="radio" name="guestAccess" value="on" defaultChecked={!!exam?.guestAccess} className="mt-1 size-5 accent-current" />
              {L.guests}
            </label>
          </>
        )}
      </Box>

      {msg && <p className={cn("rounded-2xl px-4 py-3 text-sm", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}
      {/* Sticky on phones, so saving never needs a long scroll. */}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 -mx-1 rounded-full bg-(--canvas)/80 p-1 backdrop-blur md:static md:bg-transparent md:p-0">
        <button type="submit" disabled={pending} className="h-12 w-full rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-soft transition hover:opacity-90 disabled:opacity-60 md:w-auto">
          {pending ? L.saving : exam ? L.save : L.create}
        </button>
      </div>
    </form>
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

function Check({ name, defaultChecked, children }: { name: string; defaultChecked: boolean; children: ReactNode }) {
  return (
    <label className="flex items-center gap-3 text-[15px]">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-current" />
      {children}
    </label>
  );
}
