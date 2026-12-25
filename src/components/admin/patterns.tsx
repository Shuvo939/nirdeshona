"use client";

import { Plus, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { generateExam, makeChapterTests, patternFromTemplate, savePattern, type PatternPayload } from "@/app/actions/patterns";
import type { PatternSection } from "@/lib/db/schema";

import { btnGhost, btnPrimary, Card, input, Label } from "./ui";

type Level = { id: string; nameEn: string; subjects: { id: string; nameEn: string; chapters: { id: string; label: string; hidden: boolean }[] }[] };

function SubjectSelect({ levels, value, onChange, name }: { levels: Level[]; value: string; onChange: (v: string) => void; name?: string }) {
  return (
    <select name={name} value={value} onChange={(e) => onChange(e.target.value)} className={input}>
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
  );
}

/** Start a pattern from a built-in template. */
export function TemplatePicker({ templates, base }: { templates: { key: string; name: string; description: string }[]; base: string }) {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const router = useRouter();
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {templates.map((t) => (
        <button
          key={t.key}
          type="button"
          disabled={pending}
          onClick={() => {
            setBusy(t.key);
            start(async () => {
              const r = await patternFromTemplate(t.key);
              if (r.id) router.push(`${base}/${r.id}`);
              setBusy(null);
            });
          }}
          className="flex flex-col items-start gap-1 rounded-2xl bg-muted/50 p-3 text-left transition hover:bg-muted disabled:opacity-60"
        >
          <span className="text-sm font-semibold">{busy === t.key ? "Creating…" : t.name}</span>
          <span className="line-clamp-2 text-xs text-muted-foreground">{t.description}</span>
        </button>
      ))}
    </div>
  );
}

/** One practice exam per chapter that has enough questions. */
export function ChapterTests({ levels }: { levels: Level[] }) {
  const [subjectId, setSubjectId] = useState("");
  const [count, setCount] = useState(20);
  const [minutes, setMinutes] = useState(20);
  const [locale, setLocale] = useState<"bn" | "en">("bn");
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <Label text="Subject">
        <SubjectSelect levels={levels} value={subjectId} onChange={setSubjectId} />
      </Label>
      <div className="grid grid-cols-3 gap-2">
        <Label text="Questions">
          <input type="number" min={5} max={100} value={count} onChange={(e) => setCount(Number(e.target.value))} className={input} />
        </Label>
        <Label text="Minutes">
          <input type="number" min={5} max={180} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={input} />
        </Label>
        <Label text="Language">
          <select value={locale} onChange={(e) => setLocale(e.target.value as "bn" | "en")} className={input}>
            <option value="bn">Bangla</option>
            <option value="en">English</option>
          </select>
        </Label>
      </div>
      <button
        type="button"
        className={btnPrimary}
        disabled={!subjectId || pending}
        onClick={() =>
          start(async () => {
            const r = await makeChapterTests({ subjectId, count, durationMinutes: minutes, locale });
            if ("error" in r) return setNote(r.error ?? "Failed");
            const short = r.skipped.length ? ` Not enough questions yet: ${r.skipped.map((s) => `${s.chapter} (${s.found})`).join(", ")}.` : "";
            setNote(`${r.made} draft model tests made${r.existed ? `, ${r.existed} chapters already had one` : ""}.${short} Open them under Exams to check and publish.`);
          })
        }
      >
        {pending ? "Making…" : "Make chapter tests"}
      </button>
      {note && <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">{note}</p>}
    </div>
  );
}

type Draft = PatternPayload;

/** The pattern editor: sections (subject, syllabus part, count, marks, mix) and the exam rules. */
export function PatternEditor({ initial, levels, base, supply }: { initial: Draft; levels: Level[]; base: string; supply: number[] | null }) {
  const [p, setP] = useState<Draft>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setP((x) => ({ ...x, [k]: v }));
  const setSec = (i: number, patch: Partial<PatternSection>) => set("sections", p.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const subjects = levels.flatMap((l) => l.subjects);
  const total = p.sections.reduce((n, s) => n + Number(s.count || 0), 0);
  const marks = p.sections.reduce((n, s) => n + Number(s.count || 0) * Number(s.marks || 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Label text="Name" className="sm:col-span-2">
          <input value={p.name} onChange={(e) => set("name", e.target.value)} className={input} />
        </Label>
        <Label text="Level">
          <select value={p.levelId ?? ""} onChange={(e) => set("levelId", e.target.value || null)} className={input}>
            <option value="">—</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nameEn}
              </option>
            ))}
          </select>
        </Label>
        <Label text="Exam language">
          <select value={p.locale} onChange={(e) => set("locale", e.target.value as "bn" | "en")} className={input}>
            <option value="bn">Bangla</option>
            <option value="en">English</option>
          </select>
        </Label>
        <Label text="Description" className="sm:col-span-2 lg:col-span-4">
          <textarea rows={2} value={p.description ?? ""} onChange={(e) => set("description", e.target.value)} className={input} />
        </Label>
        <Label text="Minutes">
          <input type="number" min={1} value={p.durationMinutes} onChange={(e) => set("durationMinutes", Number(e.target.value))} className={input} />
        </Label>
        <Label text="Cut per wrong answer" hint="Empty = each question's own.">
          <input type="number" min={0} step={0.05} value={p.negativePerWrong ?? ""} onChange={(e) => set("negativePerWrong", e.target.value === "" ? null : Number(e.target.value))} className={input} />
        </Label>
        <Label text="Rules">
          <select value={p.preset} onChange={(e) => set("preset", e.target.value as "normal" | "bcs")} className={input}>
            <option value="normal">Normal</option>
            <option value="bcs">BCS style (answers lock)</option>
          </select>
        </Label>
        <Label text="Pass mark (%)">
          <input type="number" min={0} max={100} value={p.passPercent ?? ""} onChange={(e) => set("passPercent", e.target.value === "" ? null : Number(e.target.value))} className={input} />
        </Label>
      </Card>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">Sections</h2>
        <p className="text-sm text-muted-foreground">
          {total} questions · {marks} marks · {p.durationMinutes} min
        </p>
      </div>
      {p.sections.map((s, i) => {
        const subject = subjects.find((x) => x.id === s.subjectId);
        const have = supply?.[i];
        return (
          <Card key={i} className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <Label text="Section">
              <input value={s.title} onChange={(e) => setSec(i, { title: e.target.value })} className={input} />
            </Label>
            <Label text="Subject" hint={have !== undefined && s.subjectId ? `${have} active questions` : undefined}>
              <SubjectSelect levels={levels} value={s.subjectId ?? ""} onChange={(v) => setSec(i, { subjectId: v || null, chapterId: null })} />
            </Label>
            <Label text="Syllabus part">
              <select value={s.chapterId ?? ""} onChange={(e) => setSec(i, { chapterId: e.target.value || null })} className={input} disabled={!subject}>
                <option value="">Whole subject</option>
                {subject?.chapters.filter((c) => !c.hidden).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Label>
            <Label text="Questions">
              <input type="number" min={1} value={s.count} onChange={(e) => setSec(i, { count: Number(e.target.value) })} className={input} />
            </Label>
            <Label text="Marks each">
              <input type="number" min={0.25} step={0.25} value={s.marks} onChange={(e) => setSec(i, { marks: Number(e.target.value) })} className={input} />
            </Label>
            <div className="flex items-end gap-2">
              <label className="inline-flex items-center gap-2 pb-2 text-xs">
                <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={!!s.mix} onChange={(e) => setSec(i, { mix: e.target.checked ? { easy: 30, medium: 50, hard: 20 } : null })} />
                Mix
              </label>
              <button type="button" aria-label="Remove section" className={btnGhost} onClick={() => set("sections", p.sections.filter((_, j) => j !== i))}>
                <Trash2 className="size-4" />
              </button>
            </div>
            {s.mix && (
              <div className="grid grid-cols-3 gap-2 sm:col-span-2 lg:col-span-3 lg:max-w-md">
                {(["easy", "medium", "hard"] as const).map((k) => (
                  <label key={k} className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {k} %
                    <input type="number" min={0} max={100} value={s.mix![k]} onChange={(e) => setSec(i, { mix: { ...s.mix!, [k]: Number(e.target.value) } })} className={input} />
                  </label>
                ))}
              </div>
            )}
          </Card>
        );
      })}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btnGhost} onClick={() => set("sections", [...p.sections, { title: `Section ${p.sections.length + 1}`, subjectId: null, chapterId: null, count: 10, marks: 1, mix: null }])}>
          <Plus className="size-4" /> Add section
        </button>
        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={!!p.hidden} onChange={(e) => set("hidden", e.target.checked)} />
          Hidden (not offered)
        </label>
        <button
          type="button"
          className={btnPrimary}
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await savePattern(p);
              setMsg(r.ok ? { ok: true, text: "Saved ✓" } : { ok: false, text: r.error ?? "Could not save" });
              if (r.ok && !p.id && r.id) router.push(`${base}/${r.id}`);
              else if (r.ok) router.refresh();
            })
          }
        >
          {pending ? "Saving…" : "Save pattern"}
        </button>
        {msg && <span className={msg.ok ? "text-sm text-success" : "text-sm text-danger"}>{msg.text}</span>}
      </div>
    </div>
  );
}

/** Generate a draft exam from a saved pattern. */
export function GeneratePanel({ patternId, name, examsBase }: { patternId: string; name: string; examsBase: string }) {
  const [title, setTitle] = useState(`${name} — model test`);
  const [kind, setKind] = useState<"fixed" | "random">("fixed");
  const [mode, setMode] = useState<"practice" | "live">("practice");
  const [poolFactor, setPoolFactor] = useState(3);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">Make an exam</h2>
      <Label text="Exam title">
        <input value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
      </Label>
      <div className="grid grid-cols-2 gap-2">
        <Label text="Mode">
          <select value={mode} onChange={(e) => setMode(e.target.value as "practice" | "live")} className={input}>
            <option value="practice">Practice</option>
            <option value="live">Live</option>
          </select>
        </Label>
        <Label text="Paper">
          <select value={mode === "live" ? "fixed" : kind} onChange={(e) => setKind(e.target.value as "fixed" | "random")} className={input} disabled={mode === "live"}>
            <option value="fixed">Same for everyone</option>
            <option value="random">Fresh for every attempt</option>
          </select>
        </Label>
      </div>
      {kind === "random" && mode === "practice" && (
        <Label text="Question pool" hint="Each section keeps this many times its questions; every attempt draws its own paper from them.">
          <select value={poolFactor} onChange={(e) => setPoolFactor(Number(e.target.value))} className={input}>
            {[2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        </Label>
      )}
      <button
        type="button"
        className={btnPrimary}
        disabled={pending || title.trim().length < 2}
        onClick={() =>
          start(async () => {
            const r = await generateExam({ patternId, title, kind, poolFactor, mode });
            if (r.error || !r.examId) return setMsg(r.error ?? "Failed");
            const q = r.shortfalls?.length ? `?short=${encodeURIComponent(r.shortfalls.map((s) => `${s.section}: ${s.found}/${s.wanted}`).join("; "))}` : "";
            router.push(`${examsBase}/${r.examId}${q}`);
          })
        }
      >
        {pending ? "Making…" : "Make draft exam"}
      </button>
      {msg && <p className="rounded-2xl bg-danger-soft px-3 py-2 text-sm text-danger">{msg}</p>}
      <p className="text-xs text-muted-foreground">Only active questions are used. The exam is a draft: check it, then open it.</p>
    </Card>
  );
}
