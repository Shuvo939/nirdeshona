"use client";

import { Check, FileCheck2, Loader2, ShieldCheck, Upload } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { saveTutorProfile } from "@/app/actions/tutors";
import { fieldClass } from "@/components/auth/auth-form";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { DISTRICTS } from "@/lib/tutors/places";
import { cleanSubjects, GENDERS, MEDIUMS, MODES, SUBJECT_SUGGESTIONS } from "@/lib/tutors/rules";
import { uploadFile } from "@/lib/upload-client";
import { cn } from "@/lib/utils";

export type TutorFormInitial = {
  headline: string;
  about: string;
  subjects: string[];
  levels: string[];
  mediums: string[];
  modes: string[];
  district: string;
  areas: string;
  gender: string | null;
  education: string;
  experienceYears: number;
  feeMin: number | null;
  feeMax: number | null;
  availability: string;
  hasDoc: boolean;
};

const chip = (on: boolean) =>
  cn(
    "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition",
    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
  );

function toggle(list: string[], v: string) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

/** Register as a tutor, or edit the profile (with the private verification document). */
export function TutorForm({
  locale,
  L,
  levels,
  initial,
  existing,
}: {
  locale: Locale;
  L: Dict["tutors"];
  levels: { value: string; label: string }[];
  initial: TutorFormInitial;
  existing: boolean;
}) {
  const F = L.form;
  const router = useRouter();
  const [subjects, setSubjects] = useState(initial.subjects.join(", "));
  const [lv, setLv] = useState(initial.levels);
  const [mediums, setMediums] = useState(initial.mediums);
  const [modes, setModes] = useState(initial.modes);
  const [gender, setGender] = useState<string | null>(initial.gender);
  const [doc, setDoc] = useState<{ key: string | null; name: string | null; state: "none" | "on_file" | "uploading" | "ready" | "failed" }>({
    key: null,
    name: null,
    state: initial.hasDoc ? "on_file" : "none",
  });
  const [agree, setAgree] = useState(existing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const picked = cleanSubjects(subjects).map((s) => s.toLowerCase());
  const addSubject = (s: string) => {
    if (picked.includes(s.toLowerCase())) setSubjects(cleanSubjects(subjects).filter((x) => x.toLowerCase() !== s.toLowerCase()).join(", "));
    else setSubjects([...cleanSubjects(subjects), s].join(", "));
  };

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setDoc((d) => ({ ...d, state: "uploading" }));
    try {
      const up = await uploadFile(f, "tutor-docs", { bucket: "private", maxSide: 2000 });
      setDoc({ key: up.key, name: up.name, state: "ready" });
    } catch {
      setDoc((d) => ({ ...d, state: "failed" }));
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !agree) return;
    const fd = new FormData(e.currentTarget);
    const num = (k: string) => {
      const v = String(fd.get(k) ?? "").trim();
      return v === "" ? null : Number(v);
    };
    setBusy(true);
    setError(null);
    const r = await saveTutorProfile(
      {
        headline: fd.get("headline"),
        about: fd.get("about"),
        subjects,
        levels: lv,
        mediums,
        modes,
        district: fd.get("district"),
        areas: fd.get("areas"),
        gender,
        education: fd.get("education"),
        experienceYears: num("experienceYears") ?? 0,
        feeMin: num("feeMin"),
        feeMax: num("feeMax"),
        availability: fd.get("availability"),
        docKey: doc.key,
      },
      locale,
    ).catch(() => ({ error: locale === "bn" ? "কিছু একটা ভুল হয়েছে, আবার চেষ্টা করুন।" : "Something went wrong — try again." }) as const);
    setBusy(false);
    if ("ok" in r && r.ok) {
      router.push(`/${locale}/tutors/${r.code}`);
      router.refresh();
      return;
    }
    const err = r as { error: string; field?: string };
    setError({ text: err.error, field: err.field });
    const el = err.field ? form.current?.querySelector<HTMLElement>(`[data-field="${err.field}"]`) : null;
    (el ?? form.current)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const bad = (f: string) => error?.field === f;
  const label = "text-sm font-semibold";
  const section = "flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-6";

  return (
    <form ref={form} onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <section className={section}>
        <h2 className="text-lg font-bold">{F.basics}</h2>
        <label className="flex flex-col gap-1.5" data-field="headline">
          <span className={label}>{F.headline}</span>
          <input name="headline" defaultValue={initial.headline} maxLength={120} required placeholder={F.headlinePh} className={cn(fieldClass, bad("headline") && "border-danger")} />
        </label>
        <label className="flex flex-col gap-1.5" data-field="education">
          <span className={label}>{F.education}</span>
          <input name="education" defaultValue={initial.education} maxLength={200} required placeholder={F.educationPh} className={cn(fieldClass, bad("education") && "border-danger")} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={label}>{F.experience}</span>
            <input name="experienceYears" type="number" min={0} max={60} inputMode="numeric" defaultValue={initial.experienceYears || ""} className={fieldClass} />
          </label>
          <fieldset className="flex flex-col gap-1.5">
            <legend className={cn(label, "mb-1.5")}>{F.gender}</legend>
            <div className="flex flex-wrap gap-2">
              {GENDERS.map((g) => (
                <button key={g} type="button" aria-pressed={gender === g} onClick={() => setGender(gender === g ? null : g)} className={chip(gender === g)}>
                  {L.genders[g]}
                </button>
              ))}
              <button type="button" aria-pressed={gender === null} onClick={() => setGender(null)} className={chip(gender === null)}>
                {F.genderNone}
              </button>
            </div>
          </fieldset>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className={label}>{F.about}</span>
          <textarea name="about" defaultValue={initial.about} maxLength={2000} rows={4} placeholder={F.aboutPh} className={cn(fieldClass, "h-auto py-3 leading-relaxed")} />
        </label>
      </section>

      <section className={section}>
        <h2 className="text-lg font-bold">{F.teaching}</h2>
        <div className="flex flex-col gap-1.5" data-field="subjects">
          <label htmlFor="tf-subjects" className={label}>
            {F.subjects}
          </label>
          <input id="tf-subjects" value={subjects} onChange={(e) => setSubjects(e.target.value)} maxLength={500} className={cn(fieldClass, bad("subjects") && "border-danger")} />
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
        <fieldset data-field="levels">
          <legend className={cn(label, "mb-2", bad("levels") && "text-danger")}>{F.levels}</legend>
          <div className="flex flex-wrap gap-2">
            {levels.map((l) => (
              <button key={l.value} type="button" aria-pressed={lv.includes(l.value)} onClick={() => setLv(toggle(lv, l.value))} className={chip(lv.includes(l.value))}>
                {l.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset data-field="mediums">
          <legend className={cn(label, "mb-2", bad("mediums") && "text-danger")}>{F.mediums}</legend>
          <div className="flex flex-wrap gap-2">
            {MEDIUMS.map((m) => (
              <button key={m} type="button" aria-pressed={mediums.includes(m)} onClick={() => setMediums(toggle(mediums, m))} className={chip(mediums.includes(m))}>
                {L.mediums[m]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset data-field="modes">
          <legend className={cn(label, "mb-2", bad("modes") && "text-danger")}>{F.modes}</legend>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button key={m} type="button" aria-pressed={modes.includes(m)} onClick={() => setModes(toggle(modes, m))} className={chip(modes.includes(m))}>
                {L.modes[m]}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <section className={section}>
        <h2 className="text-lg font-bold">{F.where}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5" data-field="district">
            <span className={label}>{F.district}</span>
            <select name="district" defaultValue={initial.district} required className={cn(fieldClass, bad("district") && "border-danger")}>
              <option value="">{F.pickDistrict}</option>
              {DISTRICTS.map(([slug, bn, en]) => (
                <option key={slug} value={slug}>
                  {locale === "bn" ? bn : en}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={label}>{F.areas}</span>
            <input name="areas" defaultValue={initial.areas} maxLength={200} placeholder={F.areasPh} className={fieldClass} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={label}>{F.feeMin}</span>
            <input name="feeMin" type="number" min={0} step={500} inputMode="numeric" defaultValue={initial.feeMin ?? ""} className={fieldClass} />
          </label>
          <label className="flex flex-col gap-1.5" data-field="feeMax">
            <span className={label}>{F.feeMax}</span>
            <input name="feeMax" type="number" min={0} step={500} inputMode="numeric" defaultValue={initial.feeMax ?? ""} className={cn(fieldClass, bad("feeMax") && "border-danger")} />
          </label>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className={label}>{F.availability}</span>
          <input name="availability" defaultValue={initial.availability} maxLength={200} placeholder={F.availabilityPh} className={fieldClass} />
        </label>
      </section>

      <section className={section} data-field="docKey">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ShieldCheck className="size-5 text-success" />
          {F.verify}
        </h2>
        <div className={cn("flex flex-col gap-3 rounded-2xl border border-dashed p-4 sm:flex-row sm:items-center", bad("docKey") ? "border-danger" : "border-border")}>
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted">
            {doc.state === "uploading" ? <Loader2 className="size-5 animate-spin" /> : doc.state === "ready" || doc.state === "on_file" ? <FileCheck2 className="size-5 text-success" /> : <Upload className="size-5" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{F.doc}</span>
            <span className="block text-xs text-muted-foreground">
              {doc.state === "uploading" ? F.uploading : doc.state === "ready" ? doc.name : doc.state === "on_file" ? F.uploaded : doc.state === "failed" ? F.uploadFailed : F.docText}
            </span>
          </span>
          <label className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-muted">
            {doc.state === "none" || doc.state === "failed" ? F.upload : F.replace}
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={pick} disabled={doc.state === "uploading"} />
          </label>
        </div>
        <p className="text-xs text-muted-foreground">{existing ? F.docChangeNote : F.docText}</p>
        {!existing && (
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" />
            {F.agree}
          </label>
        )}
      </section>

      {error && (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {error.text}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !agree || doc.state === "uploading"}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50 sm:self-start"
      >
        {busy && <Loader2 className="size-4 animate-spin" />}
        {busy ? F.saving : existing ? F.save : F.submit}
      </button>
    </form>
  );
}
