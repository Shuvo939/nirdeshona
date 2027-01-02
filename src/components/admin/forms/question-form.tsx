"use client";

import { BadgeCheck, Copy, Plus, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { addChapter, deleteQuestion, saveQuestion, type SaveQuestionResult } from "@/app/actions/exams";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { LiveField } from "@/components/editor/live-field";
import { UploadField } from "@/components/admin/upload-field";
import Link from "@/components/ui/link";
import { btnGhost, btnPrimary, Card, input, Label } from "@/components/admin/ui";
import {
  CREATIVE_TEMPLATE,
  defaultEvaluation,
  OPTION_TYPES,
  QUESTION_STATUSES,
  QUESTION_TYPES,
  SOURCE_KINDS,
  STIMULUS_TYPES,
  TYPE_LABELS,
  type QuestionType,
} from "@/lib/exam/question-input";
import { blankQuestion, emptyKey, emptyRubric, type Key, type Option, type Part, type QuestionInitial, type Rubric, type Source } from "@/lib/exam/question-defaults";
import type { QuestionDisplay } from "@/lib/db/schema";
import { splitMarks } from "@/lib/grading/criteria";
import { PhotoText, addText } from "@/components/photo/photo-text";
import { cn } from "@/lib/utils";

type Level = { id: string; nameEn: string; subjects: { id: string; nameEn: string; chapters: { id: string; nameBn: string }[] }[] };

const splitLines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const toKey = (k: Key) => ({
  accepted: splitLines(k.accepted),
  patterns: splitLines(k.patterns),
  numericValue: k.numericValue === "" ? null : Number(k.numericValue.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))),
  tolerance: Number(k.tolerance) || 0,
  caseSensitive: k.caseSensitive,
  partialCredit: k.partialCredit,
});
const toRubric = (r: Rubric) => ({
  modelAnswer: r.modelAnswer,
  keyPoints: splitLines(r.keyPoints),
  criteria: r.criteria.filter((c) => c.name.trim()),
  acceptedAlternatives: r.acceptedAlternatives || undefined,
  deductions: r.deductions || undefined,
});

export function QuestionForm({ levels, initial, base, usedIn }: { levels: Level[]; initial: QuestionInitial; base: string; usedIn?: { id: string; title: string }[] }) {
  const [q, setQ] = useState<QuestionInitial>(initial);
  const [errors, setErrors] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [dups, setDups] = useState<NonNullable<SaveQuestionResult>["duplicates"] | null>(null);
  const [reason, setReason] = useState("");
  const last = useRef<Parameters<typeof saveQuestion>[0] | null>(null);
  const router = useRouter();
  const set = <K extends keyof QuestionInitial>(k: K, v: QuestionInitial[K]) => setQ((p) => ({ ...p, [k]: v }));

  const level = levels.find((l) => l.id === q.levelId);
  const subject = level?.subjects.find((s) => s.id === q.subjectId);
  const stimulus = STIMULUS_TYPES.includes(q.type);
  const withOptions = OPTION_TYPES.includes(q.type);

  function changeType(type: QuestionType) {
    setQ((p) => {
      const next = { ...p, type, evaluation: defaultEvaluation(type) };
      if (type === "true_false") next.options = [{ text: "true", isCorrect: true, matchKey: "" }, { text: "false", isCorrect: false, matchKey: "" }];
      else if (OPTION_TYPES.includes(type) && p.options.length < 2) next.options = blankQuestion().options;
      if (type === "creative" && p.parts.length === 0)
        next.parts = CREATIVE_TEMPLATE.map((t) => ({ partLabel: t.partLabel, type: "written", stem: "", marks: t.marks, evaluation: "ai", rubric: { ...emptyRubric(), criteria: t.criteria }, key: emptyKey(), options: [] }));
      if (type === "comprehension" && p.parts.length === 0)
        next.parts = ["a", "b", "c"].map((l) => ({ partLabel: l, type: "short_answer", stem: "", marks: 1, evaluation: "hybrid", rubric: emptyRubric(), key: emptyKey(), options: [] }));
      return next;
    });
  }

  function submit() {
    const payload = {
      id: q.id,
      type: q.type,
      evaluation: q.evaluation,
      language: q.language,
      levelId: q.levelId,
      subjectId: q.subjectId,
      chapterId: q.chapterId,
      topic: q.topic,
      stem: q.stem,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
      difficulty: q.difficulty,
      board: q.board,
      examYear: q.examYear ? Number(q.examYear) : null,
      explanation: q.explanation,
      status: q.status,
      display: q.type === "fill_blank" || q.type === "matching" ? q.display : null,
      options: withOptions ? q.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey || undefined })) : [],
      key: withOptions && q.type !== "mcq_multi" ? undefined : toKey(q.key),
      rubric: stimulus ? undefined : toRubric(q.rubric),
      parts: stimulus ? q.parts.map((p) => ({ id: p.id, partLabel: p.partLabel, type: p.type, stem: p.stem, marks: p.marks, evaluation: p.evaluation, rubric: toRubric(p.rubric), key: toKey(p.key), options: p.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey || undefined })), display: p.display ?? null })) : [],
      sources: q.sources.map((s) => ({
        id: s.id,
        kind: s.kind,
        authority: s.authority,
        exam: s.exam,
        year: s.year ? Number(s.year) : null,
        paperRef: s.paperRef,
        fileKey: s.fileKey,
        page: s.page ? Number(s.page) : null,
        note: s.note,
        verified: s.verified,
      })),
      reason: reason || undefined,
    };
    send(payload, false);
  }

  function send(payload: Parameters<typeof saveQuestion>[0], force: boolean) {
    last.current = payload;
    start(async () => {
      setError(null);
      setDups(null);
      const r: SaveQuestionResult = await saveQuestion(payload, force).catch((e: unknown) => ({ error: e instanceof Error ? e.message : "error" }));
      setErrors(r?.fieldErrors ?? null);
      if (r?.duplicates) {
        setDups(r.duplicates);
        return;
      }
      if (r?.error) setError(r.error);
      if (r?.ok && r.id) {
        setReason("");
        if (!q.id) router.push(`${base}/${r.id}`);
        else router.refresh();
        setError(null);
      }
    });
  }

  return (
    <form action={submit} className="grid gap-5 xl:grid-cols-[1fr_320px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Card className="flex flex-col gap-3">
          <p className="text-sm font-medium">{stimulus ? "Stimulus / passage (উদ্দীপক)" : "Question"}</p>
          {/* The same live editor as the Studio: what you write shows as students will see it. */}
          <LiveField value={q.stem} onChange={(v) => set("stem", v)} lang={q.language === "en" ? "en" : "bn"} rows={stimulus ? 8 : 5} gaps={q.type === "fill_blank"} invalid={!!errors?.stem} />
          {errors?.stem && <p className="text-xs text-danger">{errors.stem}</p>}
        </Card>

        {(q.type === "fill_blank" || q.type === "matching") && <LayoutEditor type={q.type} display={q.display} onChange={(d) => set("display", d)} error={errors?.display} />}

        {withOptions && <OptionsEditor type={q.type} options={q.options} onChange={(o) => set("options", o)} error={errors?.options} />}

        {q.type === "mcq_multi" && (
          <Card>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={q.key.partialCredit} onChange={(e) => set("key", { ...q.key, partialCredit: e.target.checked })} /> Partial credit (each right choice earns a share; wrong ones cancel)
            </label>
          </Card>
        )}

        {!withOptions && !stimulus && <KeyAndRubric type={q.type} marks={q.marks} lang={q.language} evaluation={q.evaluation} k={q.key} r={q.rubric} onKey={(k) => set("key", k)} onRubric={(r) => set("rubric", r)} errors={errors} />}

        {stimulus && (
          <PartsEditor
            parts={q.parts}
            lang={q.language}
            onChange={(p) => set("parts", p)}
            error={errors?.parts}
          />
        )}

        <Card className="flex flex-col gap-2">
          <p className="text-sm font-medium">Explanation (shown with the result)</p>
          <LiveField value={q.explanation} onChange={(v) => set("explanation", v)} lang={q.language === "en" ? "en" : "bn"} rows={3} />
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-3">
          <Label text="Type">
            <select value={q.type} onChange={(e) => changeType(e.target.value as QuestionType)} className={input} disabled={!!usedIn?.length}>
              {QUESTION_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
            </select>
          </Label>
          {!stimulus && (
            <Label text="Marking" hint={q.evaluation === "hybrid" ? "Known answers by rules, anything else by AI" : q.evaluation === "manual" ? "A teacher marks every answer" : undefined}>
              <select value={q.evaluation} onChange={(e) => set("evaluation", e.target.value as QuestionInitial["evaluation"])} className={input}>
                <option value="rule">Rules only (free, instant)</option>
                <option value="hybrid">Rules, then AI</option>
                <option value="ai">AI (rubric)</option>
                <option value="manual">Teacher</option>
              </select>
            </Label>
          )}
          <div className="grid grid-cols-2 gap-2">
            {!stimulus && (
              <Label text="Marks"><input type="number" min={0} step={0.5} value={q.marks} onChange={(e) => set("marks", Number(e.target.value))} className={input} /></Label>
            )}
            {(q.type === "mcq_single" || q.type === "mcq_multi" || q.type === "true_false") && (
              <Label text="Negative"><input type="number" min={0} step={0.25} value={q.negativeMarks} onChange={(e) => set("negativeMarks", Number(e.target.value))} className={input} /></Label>
            )}
            <Label text="Language">
              <select value={q.language} onChange={(e) => set("language", e.target.value as "bn" | "en")} className={input}><option value="bn">bn</option><option value="en">en</option></select>
            </Label>
            <Label text="Difficulty">
              <select value={q.difficulty} onChange={(e) => set("difficulty", e.target.value as QuestionInitial["difficulty"])} className={input}>
                <option value="easy">easy</option><option value="medium">medium</option><option value="hard">hard</option>
              </select>
            </Label>
          </div>
          <Label text="Status">
            <select value={q.status} onChange={(e) => set("status", e.target.value as QuestionInitial["status"])} className={input}>
              {QUESTION_STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </Label>
        </Card>

        <Card className="flex flex-col gap-3">
          <Label text="Level">
            <select value={q.levelId ?? ""} onChange={(e) => setQ((p) => ({ ...p, levelId: e.target.value || null, subjectId: null, chapterId: null }))} className={input}>
              <option value="">—</option>
              {levels.map((l) => <option key={l.id} value={l.id}>{l.nameEn}</option>)}
            </select>
          </Label>
          <Label text="Subject">
            <select value={q.subjectId ?? ""} onChange={(e) => setQ((p) => ({ ...p, subjectId: e.target.value || null, chapterId: null }))} className={input} disabled={!level}>
              <option value="">—</option>
              {level?.subjects.map((s) => <option key={s.id} value={s.id}>{s.nameEn}</option>)}
            </select>
          </Label>
          <ChapterPicker subject={subject} value={q.chapterId} onChange={(v) => set("chapterId", v)} />
          <Label text="Topic"><input value={q.topic} onChange={(e) => set("topic", e.target.value)} className={input} /></Label>
          <div className="grid grid-cols-2 gap-2">
            <Label text="Board / exam"><input value={q.board} onChange={(e) => set("board", e.target.value)} placeholder="dhaka, du-ka, bcs" className={input} /></Label>
            <Label text="Year"><input value={q.examYear} onChange={(e) => set("examYear", e.target.value)} inputMode="numeric" className={input} /></Label>
          </div>
        </Card>

        <SourcesEditor sources={q.sources} onChange={(s) => set("sources", s)} error={errors?.sources} />

        {usedIn && usedIn.length > 0 && (
          <Card className="text-sm">
            <p className="font-medium">Used in</p>
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">{usedIn.map((e) => <li key={e.id}>{e.title}</li>)}</ul>
          </Card>
        )}

        {dups && (
          <Card className="flex flex-col gap-3 ring-1 ring-warning/40">
            <p className="flex items-center gap-2 text-sm font-semibold text-warning"><Copy className="size-4" /> {dups.exact.length ? "This question is already in the bank" : "Similar questions are already in the bank"}</p>
            <ul className="flex flex-col gap-2 text-sm">
              {[...dups.exact, ...dups.near].map((d) => (
                <li key={d.id} className="rounded-xl bg-muted/60 p-2.5">
                  <Link href={`${base}/${d.id}`} target="_blank" className="line-clamp-2 font-medium hover:text-primary">{d.stem.replace(/[#*_>`]/g, "").slice(0, 200)}</Link>
                  <span className="text-xs text-muted-foreground">{dups.exact.some((e) => e.id === d.id) ? "exact copy" : d.byMeaning ? "probably the same question in other words" : d.similarity >= 0.99 ? "same text, different options" : `${Math.round(d.similarity * 100)}% similar`} · {d.status.replace("_", " ")}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnGhost} disabled={pending} onClick={() => last.current && send(last.current, true)}>Not a duplicate — save anyway</button>
              <button type="button" className={btnGhost} onClick={() => setDups(null)}>Keep editing</button>
            </div>
          </Card>
        )}
        {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
        {errors && Object.keys(errors).length > 0 && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{Object.entries(errors).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>}
        {q.id && (
          <Label text="What changed? (optional)" hint="Kept in the edit history.">
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Fixed option C, clearer wording…" className={input} />
          </Label>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={btnPrimary} disabled={pending}>{pending ? "Saving…" : q.id ? "Save question" : "Create question"}</button>
          {q.id && (
            <ConfirmButton onConfirm={async () => { await deleteQuestion(q.id!); router.push(base); }}>Delete</ConfirmButton>
          )}
        </div>
      </div>
    </form>
  );
}

const KIND_LABELS: Record<Source["kind"], string> = { past_paper: "Past paper", book: "Book", ai: "AI generated", teacher: "Written by a teacher" };
const blankSource = (): Source => ({ kind: "past_paper", authority: "", exam: "", year: "", paperRef: "", fileKey: "", page: "", note: "", verified: false });

/** Where the question comes from. A past-paper label is shown to students only once someone ticks "verified". */
function SourcesEditor({ sources, onChange, error }: { sources: Source[]; onChange: (s: Source[]) => void; error?: string }) {
  const upd = (i: number, patch: Partial<Source>) => onChange(sources.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Source</p>
        {sources.length < 10 && (
          <button type="button" className={btnGhost} onClick={() => onChange([...sources, blankSource()])}><Plus className="size-4" /> Add</button>
        )}
      </div>
      {sources.length === 0 && <p className="text-xs text-muted-foreground">Past paper, book, AI or teacher. Past-paper questions show their board and year to students once verified.</p>}
      {sources.map((s, i) => (
        <div key={s.id ?? `s${i}`} className="flex flex-col gap-2 rounded-2xl bg-muted/50 p-3">
          <div className="flex gap-2">
            <select value={s.kind} onChange={(e) => upd(i, { kind: e.target.value as Source["kind"] })} className={input}>
              {SOURCE_KINDS.map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
            </select>
            <button type="button" onClick={() => onChange(sources.filter((_, j) => j !== i))} aria-label="Remove source" className="text-muted-foreground hover:text-danger"><Trash2 className="size-4" /></button>
          </div>
          {(s.kind === "past_paper" || s.kind === "book") && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <Label text={s.kind === "book" ? "Publisher" : "Board / authority"}><input value={s.authority} onChange={(e) => upd(i, { authority: e.target.value })} placeholder={s.kind === "book" ? "NCTB" : "dhaka, bpsc, du"} className={input} /></Label>
                <Label text={s.kind === "book" ? "Book" : "Exam"}><input value={s.exam} onChange={(e) => upd(i, { exam: e.target.value })} placeholder={s.kind === "book" ? "Physics, class 9–10" : "SSC, 44th BCS"} className={input} /></Label>
                <Label text="Year"><input value={s.year} onChange={(e) => upd(i, { year: e.target.value })} inputMode="numeric" className={input} /></Label>
                <Label text="Page"><input value={s.page} onChange={(e) => upd(i, { page: e.target.value })} inputMode="numeric" className={input} /></Label>
              </div>
              <Label text="Paper / set / question no."><input value={s.paperRef} onChange={(e) => upd(i, { paperRef: e.target.value })} placeholder="1st paper, set B, Q 12" className={input} /></Label>
              <Label text="Scan or PDF (optional)"><UploadField name={`source-file-${i}`} folder="question-sources" kind="file" defaultKey={s.fileKey || null} onUploaded={(u) => upd(i, { fileKey: u.key })} onClear={() => upd(i, { fileKey: "" })} /></Label>
            </>
          )}
          <Label text="Note"><input value={s.note} onChange={(e) => upd(i, { note: e.target.value })} maxLength={500} className={input} /></Label>
          {s.kind === "past_paper" && (
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={s.verified} onChange={(e) => upd(i, { verified: e.target.checked })} className="mt-0.5 size-4 accent-[var(--primary)]" />
              <span>
                Checked against the original paper
                {s.verified && s.verifiedBy && <span className="flex items-center gap-1 text-xs text-success"><BadgeCheck className="size-3.5" /> verified by {s.verifiedBy}</span>}
              </span>
            </label>
          )}
        </div>
      ))}
      {error && <p className="text-xs text-danger">{error}</p>}
    </Card>
  );
}

function ChapterPicker({ subject, value, onChange }: { subject?: { id: string; chapters: { id: string; nameBn: string; label?: string }[] }; value: string | null; onChange: (v: string | null) => void }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [extra, setExtra] = useState<{ id: string; nameBn: string; label?: string }[]>([]);
  const router = useRouter();
  const list = [...(subject?.chapters ?? []), ...extra];
  return (
    <Label text="Chapter">
      <div className="flex gap-1.5">
        <select value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className={input} disabled={!subject}>
          <option value="">—</option>
          {list.map((c) => <option key={c.id} value={c.id}>{c.label ?? c.nameBn}</option>)}
        </select>
        {subject && (
          <button type="button" className={btnGhost} onClick={() => setAdding((a) => !a)} aria-label="Add chapter"><Plus className="size-4" /></button>
        )}
      </div>
      {adding && subject && (
        <div className="mt-1 flex gap-1.5">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New chapter name" className={input} />
          <button
            type="button"
            className={btnGhost}
            onClick={async () => {
              const r = await addChapter(subject.id, name);
              if (r?.ok && r.id) {
                setExtra((x) => [...x, { id: r.id!, nameBn: name }]);
                onChange(r.id);
                setName("");
                setAdding(false);
                router.refresh();
              }
            }}
          >
            Add
          </button>
        </div>
      )}
    </Label>
  );
}

function OptionsEditor({ type, options, onChange, error, group = "correct" }: { type: string; options: Option[]; onChange: (o: Option[]) => void; error?: string; group?: string }) {
  const multi = type === "mcq_multi";
  const matching = type === "matching";
  const tf = type === "true_false";
  const upd = (i: number, patch: Partial<Option>) => onChange(options.map((o, j) => (j === i ? { ...o, ...patch } : multi || matching || !("isCorrect" in patch) ? o : { ...o, isCorrect: false })));
  return (
    <Card className="flex flex-col gap-2">
      <p className="text-sm font-medium">{matching ? "Pairs (left item → right answer)" : tf ? "Correct answer" : `Options — mark ${multi ? "every" : "the"} correct one`}</p>
      {options.map((o, i) => (
        <div key={o.id ?? `n${i}`} className="flex items-center gap-2">
          {!matching && (
            <input
              type={multi ? "checkbox" : "radio"}
              name={group}
              checked={o.isCorrect}
              onChange={(e) => upd(i, { isCorrect: multi ? e.target.checked : true })}
              aria-label="correct"
              className="size-4 accent-[var(--primary)]"
            />
          )}
          {tf ? (
            <span className="text-sm">{o.text === "true" ? "True (সত্য)" : "False (মিথ্যা)"}</span>
          ) : (
            <input value={o.text} onChange={(e) => upd(i, { text: e.target.value })} placeholder={matching ? "Left item" : `Option ${i + 1}`} className={input} />
          )}
          {matching && <input value={o.matchKey} onChange={(e) => upd(i, { matchKey: e.target.value })} placeholder="Matches…" className={input} />}
          {!tf && options.length > 2 && (
            <button type="button" onClick={() => onChange(options.filter((_, j) => j !== i))} aria-label="Remove" className="text-muted-foreground hover:text-danger"><Trash2 className="size-4" /></button>
          )}
        </div>
      ))}
      {!tf && options.length < 12 && (
        <button type="button" className={`${btnGhost} w-fit`} onClick={() => onChange([...options, { text: "", isCorrect: false, matchKey: "" }])}><Plus className="size-4" /> Add {matching ? "pair" : "option"}</button>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </Card>
  );
}

const LAYOUTS = [
  ["", "One answer box (no gaps)"],
  ["type", "Gaps typed in the text"],
  ["box", "Word table (with clues)"],
  ["drag", "Drag & drop pieces"],
  ["table", "Information table"],
  ["flow", "Flow chart"],
] as const;

/** How the answer area looks: gaps in the text, word table, drag & drop, table, flow chart; or put-in-order for matching. */
function LayoutEditor({ type, display, onChange, error }: { type: string; display: QuestionDisplay | null; onChange: (d: QuestionDisplay | null) => void; error?: string }) {
  const kind = display?.kind === "cloze" ? (display.mode ?? "type") : (display?.kind ?? "");
  const [words, setWords] = useState(display?.kind === "cloze" ? (display.bank ?? []).join("\n") : "");
  const [cells, setCells] = useState(display?.kind === "table" ? [...(display.head ? [display.head] : []), ...display.rows].map((r) => r.join(" | ")).join("\n") : "");
  const [header, setHeader] = useState(display?.kind === "table" ? !!display.head : true);
  const [steps, setSteps] = useState(display?.kind === "flow" ? display.steps.join("\n") : "");
  const bank = (s: string) => splitLines(s);
  const table = (s: string, h: boolean): QuestionDisplay => {
    const rows = splitLines(s).map((l) => l.split("|").map((c) => c.trim()));
    return h && rows.length > 1 ? { kind: "table", head: rows[0], rows: rows.slice(1) } : { kind: "table", rows: rows.length ? rows : [[""]] };
  };
  const pick = (v: string) => {
    if (v === "") onChange(null);
    else if (v === "type") onChange({ kind: "cloze", mode: "type" });
    else if (v === "box" || v === "drag") onChange({ kind: "cloze", mode: v, bank: bank(words) });
    else if (v === "table") onChange(table(cells, header));
    else if (v === "flow") onChange({ kind: "flow", steps: splitLines(steps) });
    else if (v === "order") onChange({ kind: "order" });
  };

  if (type === "matching") {
    return (
      <Card className="flex flex-col gap-2">
        <Label text="Show as" hint={display?.kind === "order" ? "Left: the sentences. Right: each one's position (1, 2, 3 …). Students see them shuffled and drag them into order (rearranging)." : undefined}>
          <select value={display?.kind === "order" ? "order" : ""} onChange={(e) => pick(e.target.value)} className={input}>
            <option value="">Match the pairs</option>
            <option value="order">Put in order (rearrange sentences)</option>
          </select>
        </Label>
      </Card>
    );
  }
  return (
    <Card className="flex flex-col gap-3">
      <Label text="Answer layout" hint="Mark gaps as [[1]], [[2]] … where they are in the text (or in the table cells / flow-chart boxes). Answer key: one line per gap, alternatives joined with ||, e.g. the||a.">
        <select value={kind} onChange={(e) => pick(e.target.value)} className={input}>
          {LAYOUTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Label>
      {(kind === "box" || kind === "drag") && (
        <Label text={kind === "box" ? "Words in the table (one per line)" : "Pieces to drag (one per line)"} hint="May have more than the gaps, as in board papers.">
          <textarea rows={4} value={words} onChange={(e) => { setWords(e.target.value); onChange({ kind: "cloze", mode: kind, bank: bank(e.target.value) }); }} className={input} />
        </Label>
      )}
      {kind === "table" && (
        <>
          <Label text="Table (one row per line, cells separated by |)" hint="e.g. Year of birth | [[1]]">
            <textarea rows={5} value={cells} onChange={(e) => { setCells(e.target.value); onChange(table(e.target.value, header)); }} className={cn(input, "font-mono")} />
          </Label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={header} onChange={(e) => { setHeader(e.target.checked); onChange(table(cells, e.target.checked)); }} /> First row is the header</label>
        </>
      )}
      {kind === "flow" && (
        <Label text="Flow chart boxes (one per line, in order)" hint="e.g. Born in [[1]]">
          <textarea rows={5} value={steps} onChange={(e) => { setSteps(e.target.value); onChange({ kind: "flow", steps: splitLines(e.target.value) }); }} className={input} />
        </Label>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </Card>
  );
}

function KeyAndRubric({ type, marks, lang, evaluation, k, r, onKey, onRubric, errors }: { type: string; marks: number; lang: string; evaluation: string; k: Key; r: Rubric; onKey: (k: Key) => void; onRubric: (r: Rubric) => void; errors: Record<string, string> | null }) {
  const showKey = type !== "written" && type !== "comprehension" && evaluation !== "ai";
  const showRubric = evaluation !== "rule" && type !== "numeric" && type !== "fill_blank";
  return (
    <>
      {showKey && (
        <Card className="flex flex-col gap-3">
          <p className="text-sm font-medium">Answer key (rules)</p>
          {type === "numeric" ? (
            <div className="grid grid-cols-2 gap-2">
              <Label text="Correct value"><input value={k.numericValue} onChange={(e) => onKey({ ...k, numericValue: e.target.value })} inputMode="decimal" className={input} /></Label>
              <Label text="± tolerance"><input value={k.tolerance} onChange={(e) => onKey({ ...k, tolerance: e.target.value })} inputMode="decimal" className={input} /></Label>
            </div>
          ) : (
            <>
              <Label text="Accepted answers" hint={type === "fill_blank" ? "One per line. With gaps [[1]], [[2]] … in the text: one line per gap, alternatives joined with || (an||a). Punctuation, spaces and case are ignored." : "One per line. Compared after removing punctuation, extra spaces and case; Bangla/English digits are equal."}>
                <textarea rows={3} value={k.accepted} onChange={(e) => onKey({ ...k, accepted: e.target.value })} className={input} />
              </Label>
              {(type === "grammar" || type === "short_answer") && (
                <Label text="Patterns (advanced, optional)" hint="Regular expressions, one per line, matched against the normalised lower-case answer.">
                  <textarea rows={2} value={k.patterns} onChange={(e) => onKey({ ...k, patterns: e.target.value })} className={cn(input, "font-mono")} />
                </Label>
              )}
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={k.caseSensitive} onChange={(e) => onKey({ ...k, caseSensitive: e.target.checked })} /> Case sensitive</label>
            </>
          )}
          {errors?.key && <p className="text-xs text-danger">{errors.key}</p>}
        </Card>
      )}
      {showRubric && <RubricEditor r={r} marks={marks} lang={lang} onChange={onRubric} error={errors?.rubric} />}
    </>
  );
}

function RubricEditor({ r, marks, lang, onChange, error, compact }: { r: Rubric; marks: number; lang: string; onChange: (r: Rubric) => void; error?: string; compact?: boolean }) {
  const total = r.criteria.reduce((s, c) => s + (c.name.trim() ? c.maxScore : 0), 0);
  return (
    <Card className="flex flex-col gap-3">
      <p className="text-sm font-medium">Rubric for AI marking</p>
      <Label text="Model answer" hint="The AI judges meaning, not wording — students can answer in their own words.">
        <textarea rows={compact ? 3 : 5} value={r.modelAnswer} onChange={(e) => onChange({ ...r, modelAnswer: e.target.value })} className={input} />
      </Label>
      <PhotoText lang={lang === "en" ? "en" : "bn"} onText={(x) => onChange({ ...r, modelAnswer: addText(r.modelAnswer, x, 20_000) })} className="self-start" />
      <Label text="Key points (one per line)">
        <textarea rows={3} value={r.keyPoints} onChange={(e) => onChange({ ...r, keyPoints: e.target.value })} className={input} />
      </Label>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-medium">Marking criteria</p>
        {r.criteria.map((c, i) => (
          <div key={i} className="flex gap-2">
            <input value={c.name} onChange={(e) => onChange({ ...r, criteria: r.criteria.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} placeholder="জ্ঞান / Grammar…" className={input} />
            <input type="number" min={0.5} step={0.5} value={c.maxScore} onChange={(e) => onChange({ ...r, criteria: r.criteria.map((x, j) => (j === i ? { ...x, maxScore: Number(e.target.value) } : x)) })} className={cn(input, "w-24")} />
            <button type="button" onClick={() => onChange({ ...r, criteria: r.criteria.filter((_, j) => j !== i) })} aria-label="Remove" className="text-muted-foreground hover:text-danger"><Trash2 className="size-4" /></button>
          </div>
        ))}
        <span className="flex flex-wrap gap-2">
          <button type="button" className={`${btnGhost} w-fit`} onClick={() => onChange({ ...r, criteria: [...r.criteria, { name: "", maxScore: 1 }] })}><Plus className="size-4" /> Criterion</button>
          <button type="button" className={`${btnGhost} w-fit`} onClick={() => onChange({ ...r, criteria: splitMarks(marks, r.keyPoints.split("\n"), lang) })}>Share the marks over the key points</button>
        </span>
        <p className={cn("text-xs", Math.abs(total - marks) < 0.001 ? "text-muted-foreground" : "text-danger")}>{total} of {marks} marks shared. A question can go live only when its criteria add up to its marks.</p>
      </div>
      {!compact && (
        <>
          <Label text="Also accept"><textarea rows={2} value={r.acceptedAlternatives} onChange={(e) => onChange({ ...r, acceptedAlternatives: e.target.value })} className={input} /></Label>
          <Label text="Deduct marks for"><textarea rows={2} value={r.deductions} onChange={(e) => onChange({ ...r, deductions: e.target.value })} className={input} /></Label>
        </>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </Card>
  );
}

const OBJECTIVE_PARTS: Part["type"][] = ["mcq_single", "true_false", "matching"];

/** Switching a part to an objective type gives it options and rule marking. */
function partTypeChange(p: Part, type: Part["type"]): Partial<Part> {
  if (!OBJECTIVE_PARTS.includes(type)) return { type, options: [] };
  const options =
    type === "true_false"
      ? [{ text: "true", isCorrect: true, matchKey: "" }, { text: "false", isCorrect: false, matchKey: "" }]
      : p.options.length >= 2 && p.type !== "true_false"
        ? p.options
        : blankQuestion().options;
  return { type, evaluation: "rule", options };
}

function PartsEditor({ parts, lang, onChange, error }: { parts: Part[]; lang: string; onChange: (p: Part[]) => void; error?: string }) {
  const upd = (i: number, patch: Partial<Part>) => onChange(parts.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const total = parts.reduce((s, p) => s + (Number(p.marks) || 0), 0);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold">Parts · total {total} marks</p>
      {parts.map((p, i) => (
        <Card key={p.id ?? `p${i}`} className="flex flex-col gap-3 border-l-4 border-l-accent">
          <div className="flex flex-wrap items-end gap-2">
            <Label text="Label" className="w-20"><input value={p.partLabel} onChange={(e) => upd(i, { partLabel: e.target.value })} className={input} /></Label>
            <Label text="Marks" className="w-24"><input type="number" min={0.5} step={0.5} value={p.marks} onChange={(e) => upd(i, { marks: Number(e.target.value) })} className={input} /></Label>
            <Label text="Type" className="w-40">
              <select value={p.type} onChange={(e) => upd(i, partTypeChange(p, e.target.value as Part["type"]))} className={input}>
                <option value="written">written</option><option value="short_answer">short answer</option><option value="grammar">grammar</option><option value="fill_blank">fill blank</option><option value="numeric">numeric</option>
                <option value="mcq_single">MCQ</option><option value="true_false">true / false</option><option value="matching">matching</option>
              </select>
            </Label>
            <Label text="Marking" className="w-40">
              <select value={p.evaluation} onChange={(e) => upd(i, { evaluation: e.target.value as Part["evaluation"] })} className={input}>
                <option value="ai">AI</option><option value="hybrid">rules → AI</option><option value="rule">rules</option><option value="manual">teacher</option>
              </select>
            </Label>
            <span className="flex-1" />
            <button type="button" onClick={() => onChange(parts.filter((_, j) => j !== i))} className="text-sm text-danger">Remove part</button>
          </div>
          <Label text="Question"><textarea rows={2} value={p.stem} onChange={(e) => upd(i, { stem: e.target.value })} className={input} /></Label>
          {OBJECTIVE_PARTS.includes(p.type) && <OptionsEditor type={p.type} options={p.options} onChange={(o) => upd(i, { options: o })} group={`correct-${i}`} />}
          {!OBJECTIVE_PARTS.includes(p.type) && p.evaluation !== "ai" && (
            <Label text="Accepted answers (one per line)"><textarea rows={2} value={p.key.accepted} onChange={(e) => upd(i, { key: { ...p.key, accepted: e.target.value } })} className={input} /></Label>
          )}
          {p.type === "numeric" && (
            <Label text="Correct value"><input value={p.key.numericValue} onChange={(e) => upd(i, { key: { ...p.key, numericValue: e.target.value } })} className={input} /></Label>
          )}
          {!OBJECTIVE_PARTS.includes(p.type) && p.evaluation !== "rule" && <RubricEditor r={p.rubric} marks={p.marks} lang={lang} onChange={(r) => upd(i, { rubric: r })} compact />}
        </Card>
      ))}
      <button
        type="button"
        className={`${btnGhost} w-fit`}
        onClick={() => onChange([...parts, { partLabel: String.fromCharCode(0x995 + parts.length), type: "written", stem: "", marks: 1, evaluation: "ai", rubric: emptyRubric(), key: emptyKey(), options: [] }])}
      >
        <Plus className="size-4" /> Add part
      </button>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
