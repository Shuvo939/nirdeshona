"use client";

import { Check, Loader2, ShieldCheck } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { saveTuition } from "@/app/actions/tuition";
import { fieldClass } from "@/components/auth/auth-form";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { DISTRICTS } from "@/lib/tutors/places";
import { cleanSubjects, MEDIUMS, SUBJECT_SUGGESTIONS } from "@/lib/tutors/rules";
import { TUITION_MODES, TUTOR_GENDERS } from "@/lib/tutors/tuition-rules";
import { cn } from "@/lib/utils";

export type TuitionFormInitial = {
  levelSlug: string;
  subjects: string[];
  medium: string;
  mode: string;
  district: string;
  area: string;
  students: number;
  studentGender: string | null;
  tutorGender: string;
  salary: number | null;
  daysPerWeek: number;
  time: string;
  requirements: string;
  phone: string;
};

const chip = (on: boolean) =>
  cn(
    "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition",
    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
  );

/** Post or edit a tuition. The phone stays private (see lib/tutors/tuition-rules). */
export function TuitionForm({
  id,
  locale,
  L,
  medL,
  levels,
  initial,
}: {
  id: string | null;
  locale: Locale;
  L: Dict["tuition"];
  medL: Dict["tutors"]["mediums"];
  levels: { value: string; label: string }[];
  initial: TuitionFormInitial;
}) {
  const F = L.form;
  const router = useRouter();
  const [subjects, setSubjects] = useState(initial.subjects.join(", "));
  const [medium, setMedium] = useState(initial.medium);
  const [mode, setMode] = useState(initial.mode);
  const [days, setDays] = useState(initial.daysPerWeek);
  const [tutorGender, setTutorGender] = useState(initial.tutorGender);
  const [studentGender, setStudentGender] = useState<string | null>(initial.studentGender);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const picked = cleanSubjects(subjects).map((s) => s.toLowerCase());
  const addSubject = (s: string) =>
    setSubjects(
      picked.includes(s.toLowerCase()) ? cleanSubjects(subjects).filter((x) => x.toLowerCase() !== s.toLowerCase()).join(", ") : [...cleanSubjects(subjects), s].join(", "),
    );

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const r = await saveTuition(
      id,
      {
        levelSlug: fd.get("levelSlug"),
        subjects,
        medium,
        mode,
        district: fd.get("district"),
        area: fd.get("area"),
        students: Number(fd.get("students") || 1),
        studentGender,
        tutorGender,
        salary: Number(fd.get("salary") || 0),
        daysPerWeek: days,
        time: fd.get("time"),
        requirements: fd.get("requirements"),
        phone: fd.get("phone"),
      },
      locale,
    ).catch(() => ({ error: locale === "bn" ? "কিছু একটা ভুল হয়েছে, আবার চেষ্টা করুন।" : "Something went wrong — try again." }));
    setBusy(false);
    if ("ok" in r && r.ok) {
      router.push(`/${locale}/tuition/${r.id}`);
      router.refresh();
      return;
    }
    const err = r as { error: string; field?: string };
    setError({ text: err.error, field: err.field });
    const el = err.field ? form.current?.querySelector<HTMLElement>(`[data-field="${err.field}"]`) : null;
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const bad = (f: string) => error?.field === f;
  const label = "text-sm font-semibold";
  const section = "flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-6";

  return (
    <form ref={form} onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <section className={section}>
        <h2 className="text-lg font-bold">{F.student}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5" data-field="levelSlug">
            <span className={label}>{F.level}</span>
            <select name="levelSlug" defaultValue={initial.levelSlug} className={cn(fieldClass, bad("levelSlug") && "border-danger")}>
              <option value="">{F.pickLevel}</option>
              {levels.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={label}>{F.students}</span>
            <input name="students" type="number" min={1} max={10} inputMode="numeric" defaultValue={initial.students} className={fieldClass} />
          </label>
        </div>
        <fieldset>
          <legend className={cn(label, "mb-2")}>{F.medium}</legend>
          <div className="flex flex-wrap gap-2">
            {MEDIUMS.map((m) => (
              <button key={m} type="button" aria-pressed={medium === m} onClick={() => setMedium(m)} className={chip(medium === m)}>
                {medL[m]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-1.5" data-field="subjects">
          <label htmlFor="tu-subjects" className={label}>
            {F.subjects}
          </label>
          <input id="tu-subjects" value={subjects} onChange={(e) => setSubjects(e.target.value)} maxLength={500} className={cn(fieldClass, bad("subjects") && "border-danger")} />
          <span className="text-xs text-muted-foreground">{F.subjectsHint}</span>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {SUBJECT_SUGGESTIONS[locale].map((s) => (
              <button key={s} type="button" aria-pressed={picked.includes(s.toLowerCase())} onClick={() => addSubject(s)} className={cn(chip(picked.includes(s.toLowerCase())), "min-h-8 px-3 text-xs")}>
                {picked.includes(s.toLowerCase()) && <Check className="size-3.5" />}
                {s}
              </button>
            ))}
          </div>
        </div>
        <fieldset>
          <legend className={cn(label, "mb-2")}>{F.studentGender}</legend>
          <div className="flex flex-wrap gap-2">
            {(["male", "female"] as const).map((g) => (
              <button key={g} type="button" aria-pressed={studentGender === g} onClick={() => setStudentGender(studentGender === g ? null : g)} className={chip(studentGender === g)}>
                {L.studentGenders[g]}
              </button>
            ))}
            <button type="button" aria-pressed={studentGender === null} onClick={() => setStudentGender(null)} className={chip(studentGender === null)}>
              {F.noMatter}
            </button>
          </div>
        </fieldset>
      </section>

      <section className={section}>
        <h2 className="text-lg font-bold">{F.where}</h2>
        <fieldset>
          <legend className={cn(label, "mb-2")}>{F.mode}</legend>
          <div className="flex flex-wrap gap-2">
            {TUITION_MODES.map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={chip(mode === m)}>
                {L.modes[m]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5" data-field="district">
            <span className={label}>{F.district}</span>
            <select name="district" defaultValue={initial.district} className={cn(fieldClass, bad("district") && "border-danger")}>
              <option value="">{F.pickDistrict}</option>
              {DISTRICTS.map(([slug, bn, en]) => (
                <option key={slug} value={slug}>
                  {locale === "bn" ? bn : en}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={label}>{F.area}</span>
            <input name="area" defaultValue={initial.area} maxLength={80} placeholder={F.areaPh} className={fieldClass} />
          </label>
        </div>
        <fieldset data-field="daysPerWeek">
          <legend className={cn(label, "mb-2")}>{F.days}</legend>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={cn(chip(days === d), "w-11 justify-center px-0")}>
                {d.toLocaleString(locale === "bn" ? "bn-BD" : "en-US")}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5">
          <span className={label}>{F.time}</span>
          <input name="time" defaultValue={initial.time} maxLength={80} placeholder={F.timePh} className={fieldClass} />
        </label>
      </section>

      <section className={section}>
        <h2 className="text-lg font-bold">{F.tutor}</h2>
        <fieldset>
          <legend className={cn(label, "mb-2")}>{F.tutorGender}</legend>
          <div className="flex flex-wrap gap-2">
            {TUTOR_GENDERS.map((g) => (
              <button key={g} type="button" aria-pressed={tutorGender === g} onClick={() => setTutorGender(g)} className={chip(tutorGender === g)}>
                {L.tutorGenders[g]}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-1.5 sm:max-w-xs" data-field="salary">
          <span className={label}>{F.salary}</span>
          <input name="salary" type="number" min={500} step={500} inputMode="numeric" defaultValue={initial.salary ?? ""} className={cn(fieldClass, bad("salary") && "border-danger")} />
        </label>
        <label className="flex flex-col gap-1.5" data-field="requirements">
          <span className={label}>{F.requirements}</span>
          <textarea name="requirements" defaultValue={initial.requirements} maxLength={1000} rows={3} placeholder={F.requirementsPh} className={cn(fieldClass, "h-auto py-3 leading-relaxed", bad("requirements") && "border-danger")} />
        </label>
        <label className="flex flex-col gap-1.5 sm:max-w-xs" data-field="phone">
          <span className={label}>{F.phone}</span>
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={initial.phone} placeholder="01XXXXXXXXX" className={cn(fieldClass, bad("phone") && "border-danger")} />
        </label>
        <p className="flex gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0 text-success" />
          {F.phoneHint}
        </p>
      </section>

      <p className="rounded-3xl bg-warning-soft p-4 text-sm leading-relaxed">{L.safety}</p>
      {error && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {error.text}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50 sm:self-start"
      >
        {busy && <Loader2 className="size-4 animate-spin" />}
        {busy ? F.saving : id ? F.save : F.submit}
      </button>
    </form>
  );
}
