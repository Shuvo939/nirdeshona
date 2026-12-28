"use client";

import { Camera, Plus, Sparkles, Trash2, X } from "@/components/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { PdfButton } from "@/components/pdf/pdf";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import {
  CV_HEADS,
  cvFileName,
  emptyCv,
  emptyEdu,
  emptyJob,
  hasPersonal,
  lines,
  MAX_ROWS,
  parseCv,
  sampleCv,
  splitList,
  usedEducation,
  usedExperience,
  type Cv,
  type CvLang,
  type Edu,
  type Job,
  type Personal,
} from "@/lib/tools/cv";
import { cn } from "@/lib/utils";

const KEY = "nd.cv.v1";
const field = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground/40";
const chip = "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition";

/** Shrink a chosen photo to a small passport-shaped JPEG that fits in localStorage. */
async function photoUrl(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const W = 240;
  const H = 288;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, W, H);
  const s = Math.max(W / img.width, H / img.height);
  ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  img.close();
  return c.toDataURL("image/jpeg", 0.8);
}

/** Build a CV in Bangla or English, see it as an A4 page, and save it as a PDF. Kept only in this browser. */
export function CvMaker({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const T = t.cv;
  const [cv, setCv] = useState<Cv>(() => emptyCv(locale));
  /** The person's own CV, put aside while the example is on screen: the example is only looked at, never saved over it. */
  const [mine, setMine] = useState<Cv | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [sure, setSure] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) setCv(parseCv(JSON.parse(raw)));
      } catch {
        /* a broken save starts fresh */
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded || mine) return;
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(cv));
      } catch {
        /* storage full or blocked: the page still works */
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [cv, loaded, mine]);

  useEffect(() => {
    if (!sure) return;
    const id = window.setTimeout(() => setSure(false), 4000);
    return () => window.clearTimeout(id);
  }, [sure]);

  const set = <K extends keyof Cv>(k: K, v: Cv[K]) => setCv((c) => ({ ...c, [k]: v }));
  const setPersonal = (k: keyof Personal, v: string) => setCv((c) => ({ ...c, personal: { ...c.personal, [k]: v } }));
  const setEdu = (i: number, k: keyof Edu, v: string) => setCv((c) => ({ ...c, education: c.education.map((e, j) => (j === i ? { ...e, [k]: v } : e)) }));
  const setJob = (i: number, k: keyof Job, v: string) => setCv((c) => ({ ...c, experience: c.experience.map((e, j) => (j === i ? { ...e, [k]: v } : e)) }));

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    setPhotoError(false);
    try {
      set("photo", await photoUrl(file));
    } catch {
      setPhotoError(true);
    }
    if (photoInput.current) photoInput.current.value = "";
  };

  const clear = () => {
    if (!sure) return setSure(true);
    setSure(false);
    setCv(emptyCv(cv.lang));
  };

  const pdfLabel = T.pdf;
  const showSample = () => {
    // A change typed a moment ago may not be stored yet.
    try {
      localStorage.setItem(KEY, JSON.stringify(cv));
    } catch {
      /* storage full or blocked: it stays in memory */
    }
    setSure(false);
    setMine(cv);
    setCv(sampleCv(cv.lang));
  };
  const backToMine = () => {
    if (mine) setCv(mine);
    setMine(null);
  };
  const blank = !!mine && JSON.stringify(mine) === JSON.stringify(emptyCv(mine.lang));
  const actions = (
    <div className="flex flex-wrap gap-2">
      <PdfButton filename={cvFileName(cv)} label={pdfLabel} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
        <CvSheet cv={cv} />
      </PdfButton>
      {!mine && (
        <>
          <button type="button" onClick={showSample} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">
            <Sparkles className="size-4" /> {T.sample}
          </button>
          <button type="button" onClick={clear} className={cn("inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold hover:bg-muted", sure ? "text-danger" : "text-muted-foreground")}>
            <Trash2 className="size-4" /> {sure ? T.clearSure : T.clear}
          </button>
        </>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{T.cvLang}</span>
          {(["bn", "en"] as CvLang[]).map((l) => (
            <button key={l} type="button" aria-pressed={cv.lang === l} disabled={!!mine} onClick={() => set("lang", l)} className={cn(chip, cv.lang === l ? "bg-foreground text-background" : "bg-muted hover:bg-muted/70")}>
              {l === "bn" ? "বাংলা" : "English"}
            </button>
          ))}
        </div>
        {actions}
      </div>

      {mine && (
        <div role="status" className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between" data-cv-sample>
          <p className="text-sm">
            <span className="font-semibold">{T.sampleOn}</span> {!blank && T.sampleSafe}
          </p>
          <div className="flex flex-wrap gap-2">
            {blank && (
              <button type="button" onClick={() => setMine(null)} className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">
                {T.sampleUse}
              </button>
            )}
            <button type="button" onClick={backToMine} className="inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">
              {T.sampleBack}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-1 rounded-full bg-card p-1 shadow-soft lg:hidden" role="tablist">
        {(["edit", "preview"] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cn("h-10 rounded-full text-sm font-semibold", view === v ? "bg-foreground text-background" : "text-muted-foreground")}>
            {T[v]}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div inert={!!mine} className={cn("flex min-w-0 flex-col gap-4", mine && "opacity-60", view !== "edit" && "hidden lg:flex")}>
          <Card title={T.basics}>
            <div className="flex gap-4">
              <div className="flex shrink-0 flex-col items-center gap-1.5">
                <button type="button" onClick={() => photoInput.current?.click()} className="grid h-28 w-24 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-muted/40 text-muted-foreground hover:bg-muted" aria-label={T.photo}>
                  {cv.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cv.photo} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="flex flex-col items-center gap-1 px-1 text-center text-[11px] leading-tight">
                      <Camera className="size-6" /> {T.photo}
                    </span>
                  )}
                </button>
                {cv.photo && (
                  <button type="button" onClick={() => set("photo", "")} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                    <X className="size-3" /> {T.removePhoto}
                  </button>
                )}
                <input ref={photoInput} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Photo" onChange={(e) => void pickPhoto(e.target.files?.[0])} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <Field label={T.name}>
                  <input className={field} value={cv.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" />
                </Field>
                <Field label={T.headline}>
                  <input className={field} value={cv.headline} onChange={(e) => set("headline", e.target.value)} placeholder={T.headlineHint} />
                </Field>
              </div>
            </div>
            {photoError && <p className="text-sm font-medium text-danger">{T.photoError}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={T.phone}>
                <input className={field} value={cv.phone} onChange={(e) => set("phone", e.target.value)} inputMode="tel" autoComplete="tel" />
              </Field>
              <Field label={T.email}>
                <input className={field} value={cv.email} onChange={(e) => set("email", e.target.value)} inputMode="email" autoComplete="email" />
              </Field>
            </div>
            <Field label={T.address}>
              <input className={field} value={cv.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" />
            </Field>
            <Field label={T.objective}>
              <textarea className={cn(field, "min-h-24")} value={cv.objective} onChange={(e) => set("objective", e.target.value)} />
            </Field>
          </Card>

          <Card title={T.education}>
            {cv.education.map((e, i) => (
              <Row key={i} n={i + 1} onRemove={() => set("education", cv.education.filter((_, j) => j !== i))} removeLabel={T.remove}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={T.degree}>
                    <input className={field} value={e.degree} onChange={(x) => setEdu(i, "degree", x.target.value)} placeholder={T.degreeHint} />
                  </Field>
                  <Field label={T.institute}>
                    <input className={field} value={e.institute} onChange={(x) => setEdu(i, "institute", x.target.value)} />
                  </Field>
                  <Field label={T.year}>
                    <input className={field} value={e.year} onChange={(x) => setEdu(i, "year", x.target.value)} />
                  </Field>
                  <Field label={T.result}>
                    <input className={field} value={e.result} onChange={(x) => setEdu(i, "result", x.target.value)} placeholder={T.resultHint} />
                  </Field>
                </div>
              </Row>
            ))}
            <AddButton disabled={cv.education.length >= MAX_ROWS} onClick={() => set("education", [...cv.education, emptyEdu()])} label={T.add} />
          </Card>

          <Card title={T.experience} hint={T.experienceHint}>
            {cv.experience.map((e, i) => (
              <Row key={i} n={i + 1} onRemove={() => set("experience", cv.experience.filter((_, j) => j !== i))} removeLabel={T.remove}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={T.role}>
                    <input className={field} value={e.role} onChange={(x) => setJob(i, "role", x.target.value)} />
                  </Field>
                  <Field label={T.org}>
                    <input className={field} value={e.org} onChange={(x) => setJob(i, "org", x.target.value)} />
                  </Field>
                </div>
                <Field label={T.period}>
                  <input className={field} value={e.period} onChange={(x) => setJob(i, "period", x.target.value)} placeholder={T.periodHint} />
                </Field>
                <Field label={T.details}>
                  <textarea className={cn(field, "min-h-20")} value={e.details} onChange={(x) => setJob(i, "details", x.target.value)} />
                </Field>
              </Row>
            ))}
            <AddButton disabled={cv.experience.length >= MAX_ROWS} onClick={() => set("experience", [...cv.experience, emptyJob()])} label={T.add} />
          </Card>

          <Card title={T.skillsTitle}>
            <Field label={T.skills} hint={T.listHint}>
              <textarea className={cn(field, "min-h-16")} value={cv.skills} onChange={(e) => set("skills", e.target.value)} />
            </Field>
            <Field label={T.languages} hint={T.listHint}>
              <input className={field} value={cv.languages} onChange={(e) => set("languages", e.target.value)} />
            </Field>
          </Card>

          <Card title={T.personal} hint={T.personalHint}>
            <div className="grid gap-3 sm:grid-cols-2">
              {(["father", "mother", "dob", "nationality", "religion"] as const).map((k) => (
                <Field key={k} label={T[k]}>
                  <input className={field} value={cv.personal[k]} onChange={(e) => setPersonal(k, e.target.value)} />
                </Field>
              ))}
            </div>
          </Card>

          <Card title={T.references}>
            <Field label={T.references} hint={T.referencesHint}>
              <textarea className={cn(field, "min-h-20")} value={cv.references} onChange={(e) => set("references", e.target.value)} />
            </Field>
          </Card>
        </div>

        <div className={cn("min-w-0 lg:sticky lg:top-16", view !== "preview" && "hidden lg:block")}>
          <div className="overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-black/5">
            <div className="cv-screen">
              <CvSheet cv={cv} />
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{T.tip}</p>
        </div>
      </div>
    </div>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted-foreground">
      {label}
      {children}
      {hint && <span className="font-normal">{hint}</span>}
    </label>
  );
}

function Row({ n, onRemove, removeLabel, children }: { n: number; onRemove: () => void; removeLabel: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-muted/40 p-3">
      <div className="flex items-center justify-between">
        <span className="grid size-6 place-items-center rounded-full bg-foreground text-xs font-bold text-background">{n}</span>
        <button type="button" onClick={onRemove} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-danger">
          <Trash2 className="size-3.5" /> {removeLabel}
        </button>
      </div>
      {children}
    </div>
  );
}

function AddButton({ onClick, label, disabled }: { onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-dashed border-border text-sm font-semibold text-muted-foreground hover:bg-muted disabled:opacity-50">
      <Plus className="size-4" /> {label}
    </button>
  );
}

/** The CV page itself: the same markup for the on-screen preview and the PDF. */
export function CvSheet({ cv }: { cv: Cv }) {
  const H = CV_HEADS[cv.lang];
  const edu = usedEducation(cv);
  const jobs = usedExperience(cv);
  const skills = splitList(cv.skills);
  const langs = splitList(cv.languages);
  const refs = lines(cv.references);
  const contact = [cv.phone, cv.email, cv.address].map((x) => x.trim()).filter(Boolean);
  const personal = (["father", "mother", "dob", "nationality", "religion"] as const).filter((k) => cv.personal[k].trim());

  return (
    <article className="cv" lang={cv.lang}>
      <header className="cv-head">
        <div className="cv-who">
          <h1>{cv.name.trim() || "—"}</h1>
          {cv.headline.trim() && <p className="cv-headline">{cv.headline}</p>}
          {contact.length > 0 && (
            <p className="cv-contact">
              {contact.map((c, i) => (
                <span key={i}>{c}</span>
              ))}
            </p>
          )}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cv.photo && <img src={cv.photo} alt="" className="cv-photo" />}
      </header>

      {cv.objective.trim() && (
        <section className="cv-sec">
          <h2>{H.objective}</h2>
          <p className="cv-pre">{cv.objective}</p>
        </section>
      )}

      {edu.length > 0 && (
        <section className="cv-sec">
          <h2>{H.education}</h2>
          {edu.map((e, i) => (
            <div key={i} className="cv-item">
              <div className="cv-line">
                <b>{e.degree}</b>
                {e.year && <span>{e.year}</span>}
              </div>
              {(e.institute || e.result) && (
                <p className="cv-sub">
                  {e.institute}
                  {e.institute && e.result && " · "}
                  {e.result && `${H.result}: ${e.result}`}
                </p>
              )}
            </div>
          ))}
        </section>
      )}

      {jobs.length > 0 && (
        <section className="cv-sec">
          <h2>{H.experience}</h2>
          {jobs.map((j, i) => (
            <div key={i} className="cv-item">
              <div className="cv-line">
                <b>{j.role}</b>
                {j.period && <span>{j.period}</span>}
              </div>
              {j.org && <p className="cv-sub">{j.org}</p>}
              {lines(j.details).length > 0 && (
                <ul>
                  {lines(j.details).map((d, k) => (
                    <li key={k}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {skills.length > 0 && (
        <section className="cv-sec">
          <h2>{H.skills}</h2>
          <p className="cv-tags">
            {skills.map((s, i) => (
              <span key={i}>{s}</span>
            ))}
          </p>
        </section>
      )}

      {langs.length > 0 && (
        <section className="cv-sec">
          <h2>{H.languages}</h2>
          <p>{langs.join(", ")}</p>
        </section>
      )}

      {hasPersonal(cv) && (
        <section className="cv-sec">
          <h2>{H.personal}</h2>
          <dl className="cv-kv">
            {personal.map((k) => (
              <div key={k}>
                <dt>{H[k]}</dt>
                <dd>{cv.personal[k]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {refs.length > 0 && (
        <section className="cv-sec">
          <h2>{H.references}</h2>
          <ul>
            {refs.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </section>
      )}

      <footer className="cv-sign">
        <p>{H.declaration}</p>
        <div>
          <span />
          {H.signature}
        </div>
      </footer>
    </article>
  );
}
