"use client";

import { useRouter } from "next/navigation";
import { Check, Copy, Download, PackageOpen, Upload } from "@/components/icons";
import { useMemo, useRef, useState } from "react";

import { deleteExercise, saveExercise } from "@/app/actions/exercises";
import { ActionForm } from "@/components/admin/action-form";
import { BankImport } from "@/components/admin/bank-import";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost, Card, input, Label } from "@/components/admin/ui";
import ExerciseRunner from "@/components/exercises/runner";
import type { ExerciseLabels } from "@/components/exercises/types";
import { embedCode } from "@/lib/exercises/embed";
import { fromH5P, H5PError, readH5P } from "@/lib/exercises/h5p";
import { ASSESSABLE, DEFAULT_SETTINGS, KINDS, type ExercisePayload, type Kind, type Settings } from "@/lib/exercises/model";
import { parseExercise } from "@/lib/exercises/parse";
import { KIND_INFO } from "@/lib/exercises/syntax";

type Exercise = {
  id: string;
  slug: string;
  title: string;
  locale: string;
  kind: Kind;
  source: string;
  explanation: string | null;
  tags: string[];
  status: string;
  settings: Settings;
};

const FEEDBACK_HELP: Record<Settings["feedback"], string> = {
  check: "Answer, then press Check",
  instant: "Feedback as soon as an option is picked (choice, true/false)",
  reveal: "No score — a Show answer button only",
  open: "Answers shown directly (study notes)",
};

export function ExerciseForm({ exercise, base, labels }: { exercise?: Exercise; base: string; labels: Record<"bn" | "en", ExerciseLabels> }) {
  const router = useRouter();
  const [title, setTitle] = useState(exercise?.title ?? "");
  const [slug, setSlug] = useState(exercise?.slug ?? "");
  const [locale, setLocale] = useState<"bn" | "en">(exercise?.locale === "en" ? "en" : "bn");
  const [kind, setKind] = useState<Kind>(exercise?.kind ?? "choice");
  const [source, setSource] = useState(exercise?.source ?? KIND_INFO.choice.example);
  const [explanation, setExplanation] = useState(exercise?.explanation ?? "");
  const [tags, setTags] = useState((exercise?.tags ?? []).join(", "));
  const [status, setStatus] = useState(exercise?.status ?? "draft");
  const [s, setS] = useState<Settings>({ ...DEFAULT_SETTINGS, ...exercise?.settings });
  const [copied, setCopied] = useState(false);
  const [msg, alertBox] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const h5pFile = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseExercise(kind, source), [kind, source]);
  const assessable = ASSESSABLE.has(kind);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((x) => ({ ...x, [k]: v }));

  const changeKind = (k: Kind) => {
    if (!source.trim() || source === KIND_INFO[kind].example) setSource(KIND_INFO[k].example);
    setKind(k);
  };

  const payload: ExercisePayload | null = parsed.ok
    ? ({ id: exercise?.id ?? "preview", slug: slug || "preview", title: title || "Preview", kind, settings: { ...s, mode: "practice" }, explanation: explanation || null, data: parsed.data } as ExercisePayload)
    : null;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ format: "nirdeshona-exercise/1", title, locale, kind, source, explanation, tags: tags.split(",").map((t) => t.trim()).filter(Boolean), settings: s }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slug || "exercise"}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importJson = async (f: File) => {
    try {
      const j = JSON.parse(await f.text()) as Partial<{ title: string; locale: string; kind: Kind; source: string; explanation: string; tags: string[]; settings: Settings }>;
      if (j.kind && (KINDS as readonly string[]).includes(j.kind)) setKind(j.kind);
      if (typeof j.source === "string") setSource(j.source);
      if (typeof j.title === "string") setTitle(j.title);
      if (j.locale === "en" || j.locale === "bn") setLocale(j.locale);
      if (typeof j.explanation === "string") setExplanation(j.explanation);
      if (Array.isArray(j.tags)) setTags(j.tags.join(", "));
      if (j.settings) setS({ ...DEFAULT_SETTINGS, ...j.settings });
    } catch {
      alertBox("That file is not an exercise JSON export.");
    }
  };

  /** An .h5p package becomes source text in the editor; nothing is saved until the author saves. */
  const importH5P = async (f: File) => {
    try {
      const { meta, content } = await readH5P(await f.arrayBuffer());
      const r = fromH5P(meta, content);
      setKind(r.kind);
      setSource(r.source);
      if (!title.trim()) setTitle(r.title);
      if (r.locale) setLocale(r.locale);
      setNote([`Imported “${r.title}” from H5P as ${KIND_INFO[r.kind].en}. Check the preview, edit if needed, then save.`, ...r.notes].join(" "));
    } catch (e) {
      alertBox(e instanceof H5PError ? e.message : "That file couldn't be read as an H5P package.");
    } finally {
      if (h5pFile.current) h5pFile.current.value = "";
    }
  };

  return (
    <ActionForm
      action={saveExercise}
      redirectTo={exercise ? undefined : `${base}/{id}`}
      submitLabel={exercise ? "Save exercise" : "Create exercise"}
      className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
      extraButtons={
        <>
          <button type="button" className={btnGhost} onClick={exportJson}>
            <Download className="size-4" /> Export JSON
          </button>
          <button type="button" className={btnGhost} onClick={() => file.current?.click()}>
            <Upload className="size-4" /> Import JSON
          </button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          <button type="button" className={btnGhost} onClick={() => h5pFile.current?.click()}>
            <PackageOpen className="size-4" /> Import H5P
          </button>
          <input ref={h5pFile} type="file" accept=".h5p,application/zip" hidden onChange={(e) => e.target.files?.[0] && importH5P(e.target.files[0])} />
          {exercise && (
            <ConfirmButton
              onConfirm={async () => {
                const r = await deleteExercise(exercise.id);
                router.push(r.archived ? `${base}?archived=1` : base);
              }}
            >
              Delete
            </ConfirmButton>
          )}
        </>
      }
    >
      {(state) => (
        <>
          <div className="flex min-w-0 flex-col gap-4">
            {exercise && <input type="hidden" name="id" value={exercise.id} />}
            {msg && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{msg}</p>}
            <Card className="grid gap-4 sm:grid-cols-2">
              <Label text="Title" error={state?.fieldErrors?.title} className="sm:col-span-2">
                <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} className={input} required />
              </Label>
              <Label text="Type">
                <select name="kind" value={kind} onChange={(e) => changeKind(e.target.value as Kind)} className={input}>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {KIND_INFO[k].en} — {KIND_INFO[k].bn}
                    </option>
                  ))}
                </select>
              </Label>
              <Label text="Language">
                <select name="locale" value={locale} onChange={(e) => setLocale(e.target.value as "bn" | "en")} className={input}>
                  <option value="bn">বাংলা</option>
                  <option value="en">English</option>
                </select>
              </Label>
              <Label text="Slug" hint="Used in the embed code. Leave empty to generate one." error={state?.fieldErrors?.slug}>
                <input name="slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="ex-…" className={input} />
              </Label>
              <Label text="Status">
                <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} className={input}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </Label>
            </Card>

            <Card className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">Content</p>
                <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => setSource(KIND_INFO[kind].example)}>
                  Insert example
                </button>
              </div>
              <p className="rounded-xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">{KIND_INFO[kind].help}</p>
              <textarea
                name="source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                rows={12}
                spellCheck={false}
                className={`${input} resize-y font-mono leading-relaxed`}
              />
              <p className={`text-sm ${parsed.ok ? "text-success" : "text-danger"}`}>{parsed.ok ? "✓ Looks good — see the preview." : parsed.error}</p>
              {state?.fieldErrors?.source && <p className="text-sm text-danger">{state.fieldErrors.source}</p>}
              <BankImport
                onAdd={(src, n) => {
                  // Bank questions always arrive as a question set; an existing set keeps its questions.
                  const keep = kind === "set" && source.trim() && source !== KIND_INFO.set.example;
                  setKind("set");
                  setSource(keep ? `${source.trimEnd()}\n${src}` : src);
                  setNote(n);
                }}
              />
              {note && <p className="rounded-xl bg-success-soft p-3 text-xs text-success">{note}</p>}
              <Label text="Explanation (optional)" hint="Shown after checking.">
                <textarea name="explanation" value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={3} className={input} />
              </Label>
              <Label text="Tags" hint="Comma-separated, e.g. SSC, physics">
                <input name="tags" value={tags} onChange={(e) => setTags(e.target.value)} className={input} />
              </Label>
            </Card>

            <Card className="grid gap-4 sm:grid-cols-2">
              <Label text="Checking" hint={s.mode === "assessed" ? "Answers stay on the server until the reader submits; results are server-checked." : "Answers are checked in the reader's browser — instant and free."}>
                <select name="mode" value={assessable ? s.mode : "practice"} onChange={(e) => set("mode", e.target.value as Settings["mode"])} disabled={!assessable} className={input}>
                  <option value="practice">Practice (in the browser)</option>
                  <option value="assessed">Assessed (on the server)</option>
                </select>
                {!assessable && <input type="hidden" name="mode" value="practice" />}
              </Label>
              <Label text="Feedback" hint={FEEDBACK_HELP[s.feedback]}>
                <select name="feedback" value={s.feedback} onChange={(e) => set("feedback", e.target.value as Settings["feedback"])} className={input}>
                  <option value="check">Check button</option>
                  <option value="instant">Instant</option>
                  <option value="reveal" disabled={s.mode === "assessed"}>Show answer only</option>
                  <option value="open" disabled={s.mode === "assessed"}>Answers shown</option>
                </select>
              </Label>
              <Label text="Attempts" hint="0 = unlimited">
                <input type="number" name="attempts" min={0} max={100} value={s.attempts} onChange={(e) => set("attempts", Number(e.target.value))} className={input} />
              </Label>
              <Label text="Pass mark (%)">
                <input type="number" name="passPercent" min={0} max={100} value={s.passPercent} onChange={(e) => set("passPercent", Number(e.target.value))} className={input} />
              </Label>
              <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
                {(
                  [
                    ["retry", "Allow “try again”"],
                    ["showSolution", "Allow “show solution”"],
                    ["shuffle", "Shuffle options and items"],
                    ["typoTolerance", "Accept one typo (typed answers)"],
                    ["caseSensitive", "Case-sensitive (typed answers)"],
                    ["checkAtEnd", "Question set: check only at the end"],
                  ] as const
                ).map(([k, text]) => (
                  <label key={k} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name={k} checked={s[k]} onChange={(e) => set(k, e.target.checked)} className="size-4 accent-[var(--primary)]" />
                    {text}
                  </label>
                ))}
              </div>
            </Card>
          </div>

          <div className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-16 xl:self-start">
            {exercise && (
              <Card className="flex flex-col gap-2">
                <p className="text-sm font-semibold">Embed code</p>
                <p className="text-xs text-muted-foreground">Put this on its own line in a blog post or lesson.</p>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-xl bg-muted px-3 py-2 text-sm">{embedCode(exercise.slug)}</code>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => {
                      void navigator.clipboard.writeText(embedCode(exercise.slug));
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                  >
                    {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                  </button>
                </div>
              </Card>
            )}
            <div className="overflow-hidden rounded-3xl bg-card shadow-soft">
              <p className="border-b border-border bg-secondary/40 px-4 py-2.5 text-sm font-semibold">Preview{s.mode === "assessed" && assessable ? " (checked in the browser here; on the site, on the server)" : ""}</p>
              <div className="p-4">
                {payload ? (
                  <ExerciseRunner key={`${kind}:${source}:${JSON.stringify(s)}:${explanation}`} payload={payload} labels={labels[locale]} locale={locale} preview />
                ) : (
                  <p className="text-sm text-muted-foreground">Fix the content to see a preview.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </ActionForm>
  );
}
