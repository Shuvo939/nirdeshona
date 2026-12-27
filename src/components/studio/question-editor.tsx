"use client";

import { ArrowDown, ArrowUp, Check, Plus, X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { deleteQuestion, saveQuestion, type SaveQuestionResult } from "@/app/actions/exams";
import { CREATIVE_TEMPLATE, defaultEvaluation, type QuestionType } from "@/lib/exam/question-input";
import { blankQuestion, emptyKey, emptyRubric, type Key, type Option, type QuestionInitial, type Rubric } from "@/lib/exam/question-defaults";
import type { Dict } from "@/lib/i18n/dict";
import { splitMarks } from "@/lib/grading/criteria";
import { cn } from "@/lib/utils";

import { optionLetter } from "@/lib/exam/labels";

import { LiveField } from "@/components/editor/live-field";

import { field } from "./exam-editor";
import { Answers, GapEditor, renumber, type ClozeMode, type Gap } from "./gap-editor";
import { KeyPoints, newPart, PairsEditor, PartsEditor } from "./type-editors";

export type StudioQ = Dict["studio"]["q"];
type Level = { id: string; name: string; subjects: { id: string; name: string; chapters: { id: string; label: string }[] }[] };
type SType = keyof StudioQ["types"];

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const bnDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
const toKey = (k: Key) => ({ accepted: lines(k.accepted), patterns: lines(k.patterns), numericValue: k.numericValue === "" ? null : Number(bnDigits(k.numericValue)), tolerance: Number(bnDigits(k.tolerance)) || 0, caseSensitive: k.caseSensitive, partialCredit: k.partialCredit });
/**
 * Studio shows key points, not criteria: the marks are shared over the points. Criteria already there (a template's,
 * or set in the console) stay while the points and the marks they were made for haven't changed.
 */
const toRubric = (r: Rubric, marks: number, lang: string, before = "") => {
  const criteria = r.criteria.filter((c) => c.name.trim());
  const keep = criteria.length > 0 && r.keyPoints === before && Math.abs(criteria.reduce((s, c) => s + c.maxScore, 0) - marks) < 0.001;
  return { modelAnswer: r.modelAnswer, keyPoints: lines(r.keyPoints), criteria: keep ? criteria : splitMarks(marks, lines(r.keyPoints), lang), acceptedAlternatives: r.acceptedAlternatives || undefined, deductions: r.deductions || undefined };
};
const OPTS = new Set<QuestionType>(["mcq_single", "mcq_multi", "true_false"]);

/**
 * Studio's question editor: the common kinds (MCQ, true/false, gaps, short, number, written,
 * creative) on the console's own save action, in plain words, one column on phones. Duplicates in
 * the bank come back for a look first, as in the console.
 */
export function StudioQuestionForm({ L, levels, initial, base, canPublish }: { L: StudioQ; levels: Level[]; initial?: QuestionInitial; base: string; canPublish: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState<QuestionInitial>(() => {
    const start = initial ?? { ...blankQuestion(), status: "draft" as const };
    // "Put in order": show the items in their right order (matchKey is each one's position).
    if (start.type === "matching" && start.display?.kind === "order") return { ...start, options: [...start.options].sort((a, b) => Number(a.matchKey) - Number(b.matchKey)) };
    return start;
  });
  const [err, setErr] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dups, setDups] = useState<NonNullable<SaveQuestionResult>["duplicates"] | null>(null);
  const [ask, setAsk] = useState(false);
  const [pending, start] = useTransition();
  const set = <K extends keyof QuestionInitial>(k: K, v: QuestionInitial[K]) => setQ((p) => ({ ...p, [k]: v }));
  // Blanks: one card per [[n]] in the text (answers, marks, explanation) and the answer style.
  const [gaps, setGaps] = useState<Gap[]>(() => {
    const init = initial ?? blankQuestion();
    const lines = init.key.accepted.split("\n").filter((x) => x.trim());
    const n = Math.max(lines.length, renumber(init.stem, []).gaps.length);
    const share = n ? Math.round((init.marks / n) * 100) / 100 : 1;
    return Array.from({ length: n }, (_, i) => ({
      answers: (lines[i] ?? "").split("||").map((x) => x.trim()).filter(Boolean),
      note: init.key.gapNotes?.[i] ?? "",
      marks: init.key.gapMarks?.[i] ?? share,
    }));
  });
  const [cloze, setCloze] = useState<{ mode: ClozeMode; bank: string[] }>(() => {
    const d = initial?.display;
    return d?.kind === "cloze" ? { mode: d.mode ?? "type", bank: d.bank ?? [] } : { mode: "type", bank: [] };
  });
  // Matching: pairs, or "put in order" (display kind "order"; each item's matchKey is its position).
  const [order, setOrder] = useState(initial?.display?.kind === "order");
  const lines = (v: string[]) => v.join("\n");
  const level = levels.find((l) => l.id === q.levelId);
  const subject = level?.subjects.find((x) => x.id === q.subjectId);
  const withOptions = OPTS.has(q.type);

  function changeType(type: QuestionType) {
    setQ((p) => {
      const next: QuestionInitial = { ...p, type, evaluation: defaultEvaluation(type) };
      if (type === "true_false") next.options = [{ text: "true", isCorrect: true, matchKey: "" }, { text: "false", isCorrect: false, matchKey: "" }];
      else if ((type === "mcq_single" || type === "mcq_multi") && (p.options.length < 2 || p.type === "true_false")) next.options = blankQuestion().options;
      if (type === "written") next.evaluation = "ai";
      if (type === "matching" && (p.type !== "matching" || p.options.length < 2)) next.options = Array.from({ length: 3 }, () => ({ text: "", isCorrect: false, matchKey: "" }));
      if (type === "comprehension" && p.type !== "comprehension") next.parts = [newPart(0, p.language), newPart(1, p.language)];
      if (type === "creative" && p.parts.length === 0)
        next.parts = CREATIVE_TEMPLATE.map((t) => ({ partLabel: t.partLabel, type: "written", stem: "", marks: t.marks, evaluation: "ai", rubric: { ...emptyRubric(), criteria: t.criteria }, key: emptyKey(), options: [] }));
      return next;
    });
  }

  const payload = () => ({
    id: q.id,
    type: q.type,
    evaluation: q.evaluation,
    language: q.language,
    levelId: q.levelId,
    subjectId: q.subjectId,
    chapterId: q.chapterId,
    topic: q.topic,
    stem: q.stem,
    marks: q.type === "creative" || q.type === "comprehension" ? q.parts.reduce((a, p) => a + p.marks, 0) : q.type === "fill_blank" && gaps.length ? gaps.reduce((a, g) => a + (Number(g.marks) || 0), 0) : q.marks,
    negativeMarks: q.negativeMarks,
    difficulty: q.difficulty,
    board: q.board,
    examYear: q.examYear ? Number(q.examYear) : null,
    explanation: q.explanation,
    status: q.status,
    display:
      q.type === "fill_blank" && (cloze.mode !== "type" || cloze.bank.length)
        ? { kind: "cloze" as const, mode: cloze.mode, bank: cloze.bank.length ? cloze.bank : undefined }
        : q.type === "matching" && order
          ? { kind: "order" as const }
          : null,
    options: withOptions
      ? q.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect }))
      : q.type === "matching"
        ? q.options.filter((o) => o.text.trim()).map((o, i) => ({ id: o.id, text: o.text, isCorrect: false, matchKey: order ? String(i + 1) : o.matchKey || undefined }))
        : [],
    key:
      q.type === "fill_blank"
        ? { ...toKey({ ...q.key, accepted: lines(gaps.map((g) => g.answers.join("||"))) }), gapNotes: gaps.map((g) => g.note.trim()), gapMarks: gaps.map((g) => Number(g.marks) || 0) }
        : withOptions && q.type !== "mcq_multi"
          ? undefined
          : toKey(q.key),
    rubric: q.type === "creative" || q.type === "comprehension" ? undefined : toRubric(q.rubric, q.marks, q.language, initial?.rubric.keyPoints),
    parts:
      q.type === "creative" || q.type === "comprehension"
        ? q.parts.map((p) => ({
            id: p.id,
            partLabel: p.partLabel,
            type: p.type,
            stem: p.stem,
            marks: p.marks,
            evaluation: p.evaluation,
            rubric: toRubric(p.rubric, p.marks, q.language, initial?.parts.find((x) => x.id && x.id === p.id)?.rubric.keyPoints),
            key: toKey(p.key),
            options: p.type === "mcq_single" || p.type === "true_false" ? p.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect })) : [],
            display: null,
          }))
        : [],
    sources: q.sources.map((s) => ({ id: s.id, kind: s.kind, authority: s.authority, exam: s.exam, year: s.year ? Number(s.year) : null, paperRef: s.paperRef, fileKey: s.fileKey, page: s.page ? Number(s.page) : null, note: s.note, verified: s.verified })),
  });

  const send = (force: boolean) =>
    start(async () => {
      setMsg(null);
      setDups(null);
      const r: SaveQuestionResult = await saveQuestion(payload(), force).catch(() => ({ error: "error" }));
      const fe = r?.fieldErrors ?? {};
      setErr(Object.fromEntries(Object.keys(fe).map((k) => [k.split(".")[0]!, L.err[k.split(".")[0] as keyof StudioQ["err"]] ?? L.fix])));
      if (r?.duplicates) return setDups(r.duplicates);
      if (r?.ok && r.id) {
        setMsg({ ok: true, text: L.saved });
        if (!q.id) router.push(`${base}/${r.id}`);
        else router.refresh();
      } else
        setMsg({
          ok: false,
          text: Object.keys(fe).length ? L.fix : r?.error && /own work/i.test(r.error) ? L.notYours : r?.error && /role/i.test(r.error) ? r.error : L.fix,
        });
    });

  const opt = (i: number, o: Partial<Option>) => set("options", q.options.map((x, j) => (j === i ? { ...x, ...o } : q.type !== "mcq_multi" && o.isCorrect ? { ...x, isCorrect: false } : x)));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        send(false);
      }}
    >
      <Box>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">{L.langTitle}</span>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
            {(["bn", "en"] as const).map((l) => (
              <button key={l} type="button" onClick={() => set("language", l)} className={cn("h-9 rounded-full px-4 text-sm font-semibold transition", q.language === l ? "bg-card shadow-soft" : "text-muted-foreground")}>
                {l === "bn" ? "বাংলা" : "English"}
              </button>
            ))}
          </div>
        </div>
        <p className="-mt-1 text-xs text-muted-foreground">{L.langHint}</p>
        <span className="text-sm font-medium">{L.type}</span>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {(Object.keys(L.types) as SType[]).map((t) => (
            <button key={t} type="button" onClick={() => changeType(t)} className={cn("h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition", q.type === t ? "bg-foreground text-background" : "bg-muted")}>
              {L.types[t]}
            </button>
          ))}
        </div>
        {q.type === "fill_blank" ? (
          <div className={cn("rounded-2xl", (err.stem || err.key) && "ring-2 ring-danger")}>
            <GapEditor
              L={L}
              lang={q.language}
              stem={q.stem}
              gaps={gaps}
              mode={cloze.mode}
              bank={cloze.bank}
              caseSensitive={q.key.caseSensitive}
              partial={q.key.partialCredit}
              onChange={(c) => {
                if (c.stem !== undefined) set("stem", c.stem);
                if (c.gaps) setGaps(c.gaps);
                if (c.mode || c.bank) setCloze((x) => ({ mode: c.mode ?? x.mode, bank: c.bank ?? x.bank }));
                if (c.caseSensitive !== undefined || c.partial !== undefined) setQ((p) => ({ ...p, key: { ...p.key, caseSensitive: c.caseSensitive ?? p.key.caseSensitive, partialCredit: c.partial ?? p.key.partialCredit } }));
              }}
            />
          </div>
        ) : (
          <LiveField
            label={<span className="text-sm font-medium">{q.type === "creative" ? L.stimulus : q.type === "comprehension" ? L.passage : L.stem}</span>}
            value={q.stem}
            onChange={(v) => set("stem", v)}
            lang={q.language}
            rows={q.type === "creative" || q.type === "comprehension" ? 6 : 4}
            invalid={!!err.stem}
          />
        )}
      </Box>

      {withOptions && (
        <Box title={L.options} error={err.options}>
          {q.type === "true_false" ? (
            <div className="grid grid-cols-2 gap-2">
              {q.options.map((o, i) => (
                <button key={o.text} type="button" onClick={() => opt(i, { isCorrect: true })} className={cn("flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold ring-1 transition", o.isCorrect ? "bg-success-soft text-success ring-success" : "bg-muted ring-transparent")}>
                  {o.isCorrect && <Check className="size-4" />} {o.text === "true" ? L.trueText : L.falseText}
                </button>
              ))}
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-2">
                {q.options.map((o, i) => (
                  <li key={i} className="flex flex-col gap-1.5 rounded-2xl bg-muted/40 p-2">
                    <div className="flex items-center gap-2">
                      <button type="button" aria-pressed={o.isCorrect} aria-label={`${L.correct} ${optionLetter(i, q.language)}`} onClick={() => opt(i, { isCorrect: q.type === "mcq_multi" ? !o.isCorrect : true })} className={cn("grid size-11 shrink-0 place-items-center rounded-full ring-1 transition", o.isCorrect ? "bg-success text-white ring-success" : "bg-card text-muted-foreground ring-border")}>
                        {o.isCorrect ? <Check className="size-5" /> : <span className="text-sm font-bold">{optionLetter(i, q.language)}</span>}
                      </button>
                      <LiveField compact value={o.text} onChange={(v) => opt(i, { text: v })} lang={q.language} placeholder={`${L.optionN} ${optionLetter(i, q.language)}`} className="flex-1" />
                    </div>
                    <div className="flex items-center gap-1 pl-[3.25rem]">
                      <span className="ml-auto flex items-center">
                        <IconBtn label={L.up} disabled={i === 0} onClick={() => set("options", swap(q.options, i, i - 1))}>
                          <ArrowUp className="size-4" />
                        </IconBtn>
                        <IconBtn label={L.down} disabled={i === q.options.length - 1} onClick={() => set("options", swap(q.options, i, i + 1))}>
                          <ArrowDown className="size-4" />
                        </IconBtn>
                        {q.options.length > 2 && (
                          <IconBtn label={L.remove} onClick={() => set("options", q.options.filter((_, j) => j !== i))}>
                            <X className="size-4" />
                          </IconBtn>
                        )}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              {q.options.length < 8 && (
                <button type="button" onClick={() => set("options", [...q.options, { text: "", isCorrect: false, matchKey: "" }])} className="inline-flex h-10 items-center gap-1.5 self-start rounded-full bg-muted px-4 text-sm font-semibold">
                  <Plus className="size-4" /> {L.addOption}
                </button>
              )}
            </>
          )}
        </Box>
      )}

      {q.type === "matching" && (
        <Box title={L.pairs.title} error={err.options}>
          <PairsEditor
            L={L}
            lang={q.language}
            options={q.options}
            order={order}
            onChange={(o) => set("options", o)}
            onOrder={(on) => {
              setOrder(on);
              // Switching to pairs: positions are not matches.
              if (!on) set("options", q.options.map((o) => (/^\d+$/.test(o.matchKey) ? { ...o, matchKey: "" } : o)));
            }}
          />
        </Box>
      )}

      {q.type === "comprehension" && (
        <Box title={L.parts.title} error={err.parts}>
          <PartsEditor L={L} lang={q.language} parts={q.parts} onChange={(p) => set("parts", p)} />
        </Box>
      )}

      {(q.type === "short_answer" || q.type === "grammar") && (
        <Box error={err.key}>
          {q.type === "grammar" && <p className="text-xs text-muted-foreground">{L.grammarHint}</p>}
          <Answers L={L} values={q.key.accepted.split("\n").map((x) => x.trim()).filter(Boolean)} onChange={(v) => set("key", { ...q.key, accepted: lines(v) })} />
          <label className="flex items-center gap-3 text-[15px]">
            <input type="checkbox" checked={q.key.caseSensitive} onChange={(e) => set("key", { ...q.key, caseSensitive: e.target.checked })} className="size-5 accent-current" />
            {L.caseSensitive}
          </label>
          {q.marks > 2 && <KeyPoints L={L} value={q.rubric.keyPoints} onChange={(v) => set("rubric", { ...q.rubric, keyPoints: v })} error={err.rubric} />}
        </Box>
      )}

      {q.type === "numeric" && (
        <Box error={err.key}>
          <div className="grid grid-cols-2 gap-3">
            <F label={L.number}>
              <input inputMode="decimal" value={q.key.numericValue} onChange={(e) => set("key", { ...q.key, numericValue: e.target.value })} className={field} />
            </F>
            <F label={L.tolerance}>
              <input inputMode="decimal" value={q.key.tolerance} onChange={(e) => set("key", { ...q.key, tolerance: e.target.value })} className={field} />
            </F>
          </div>
        </Box>
      )}

      {q.type === "grammar" && (
        <Box>
          <LiveField label={<span className="text-sm font-medium">{L.modelAnswer}</span>} value={q.rubric.modelAnswer} onChange={(v) => set("rubric", { ...q.rubric, modelAnswer: v })} lang={q.language} rows={2} />
        </Box>
      )}

      {q.type === "written" && <RubricBox L={L} lang={q.language} r={q.rubric} onChange={(r) => set("rubric", r)} error={err.rubric} />}

      {q.type === "creative" && (
        <Box error={err.parts}>
          <p className="text-xs text-muted-foreground">{L.aiNote}</p>
          {q.parts.map((p, i) => (
            <div key={p.partLabel} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3">
              <p className="text-sm font-semibold">
                {L.part} {p.partLabel} · {p.marks} {L.marks}
              </p>
              <LiveField value={p.stem} onChange={(v) => set("parts", q.parts.map((x, j) => (j === i ? { ...x, stem: v } : x)))} lang={q.language} rows={2} placeholder={L.stem} />
              <LiveField value={p.rubric.modelAnswer} onChange={(v) => set("parts", q.parts.map((x, j) => (j === i ? { ...x, rubric: { ...x.rubric, modelAnswer: v } } : x)))} lang={q.language} rows={2} placeholder={L.modelAnswer} />
            </div>
          ))}
        </Box>
      )}

      {/* One explanation for the whole question, right after its answer (students see it with the result). */}
      <Box>
        <LiveField
          label={
            <span className="flex flex-col">
              <span className="text-sm font-medium">{L.explanation}</span>
              <span className="text-xs text-muted-foreground">{L.explanationHint}</span>
            </span>
          }
          value={q.explanation}
          onChange={(v) => set("explanation", v)}
          lang={q.language}
          rows={3}
        />
      </Box>

      <Box>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {q.type !== "creative" && q.type !== "comprehension" && q.type !== "fill_blank" && (
            <F label={L.marks}>
              <input type="number" inputMode="decimal" min={0} max={100} step={0.5} value={q.marks} onChange={(e) => set("marks", Number(e.target.value))} className={field} />
            </F>
          )}
          {withOptions && (
            <F label={L.negative}>
              <input type="number" inputMode="decimal" min={0} max={100} step={0.25} value={q.negativeMarks} onChange={(e) => set("negativeMarks", Number(e.target.value))} className={field} />
            </F>
          )}
          <F label={L.difficulty}>
            <select value={q.difficulty} onChange={(e) => set("difficulty", e.target.value as QuestionInitial["difficulty"])} className={field}>
              {(["easy", "medium", "hard"] as const).map((d) => (
                <option key={d} value={d}>
                  {L.diff[d]}
                </option>
              ))}
            </select>
          </F>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <F label={L.level}>
            <select value={q.levelId ?? ""} onChange={(e) => setQ((p) => ({ ...p, levelId: e.target.value || null, subjectId: null, chapterId: null }))} className={field}>
              <option value="">—</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </F>
          <F label={L.subject}>
            <select value={q.subjectId ?? ""} onChange={(e) => setQ((p) => ({ ...p, subjectId: e.target.value || null, chapterId: null }))} className={field}>
              <option value="">—</option>
              {level?.subjects.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </F>
          <F label={L.chapter}>
            <select value={q.chapterId ?? ""} onChange={(e) => set("chapterId", e.target.value || null)} className={field}>
              <option value="">—</option>
              {subject?.chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </F>
        </div>

      </Box>

      {dups && (
        <Box title={L.dupTitle}>
          <ul className="flex flex-col gap-2 text-sm">
            {[...dups.exact, ...dups.near].slice(0, 5).map((d) => (
              <li key={d.id} className="line-clamp-2 rounded-2xl bg-muted px-3 py-2">
                {d.stem}
              </li>
            ))}
          </ul>
          <button type="button" disabled={pending} onClick={() => send(true)} className="h-11 self-start rounded-full bg-card px-5 text-sm font-semibold shadow-soft ring-1 ring-border">
            {L.dupSave}
          </button>
        </Box>
      )}

      <Box>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
          {(["draft", "active"] as const).map((s) => (
            <button key={s} type="button" onClick={() => set("status", s)} className={cn("h-10 rounded-full text-sm font-semibold transition", (s === "active" ? ["active", "review", "ai_checked"].includes(q.status) : q.status === s) ? "bg-card shadow-soft" : "text-muted-foreground")}>
              {s === "active" ? L.publish : L.draft}
            </button>
          ))}
        </div>
        {!canPublish && q.status !== "draft" && <p className="text-xs text-muted-foreground">{L.reviewNote}</p>}
        {q.id &&
          (ask ? (
            <span className="flex flex-wrap items-center gap-1 self-start rounded-2xl bg-danger-soft py-1 pl-3 pr-1 text-sm text-danger">
              {L.deleteAsk}
              <button
                type="button"
                onClick={() =>
                  start(async () => {
                    await deleteQuestion(q.id!);
                    router.push(base);
                  })
                }
                className="h-9 rounded-full bg-danger px-3 font-semibold text-white"
              >
                {L.yes}
              </button>
              <button type="button" onClick={() => setAsk(false)} className="h-9 rounded-full bg-card px-3 font-semibold text-foreground">
                {L.no}
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setAsk(true)} className="inline-flex h-9 items-center gap-1.5 self-start rounded-full px-3 text-sm font-semibold text-danger hover:bg-danger-soft">
              {L.delete}
            </button>
          ))}
      </Box>

      {msg && <p className={cn("rounded-2xl px-4 py-3 text-sm", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex flex-wrap items-center gap-2 rounded-full bg-(--canvas)/80 p-1 backdrop-blur md:static md:bg-transparent md:p-0">
        <button type="submit" disabled={pending} className="h-12 flex-1 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-soft disabled:opacity-60 md:flex-none">
          {pending ? L.saving : L.save}
        </button>
        <button type="button" onClick={() => router.push(base)} className="h-12 rounded-full bg-card px-5 text-sm font-semibold shadow-soft ring-1 ring-border">
          {L.discard}
        </button>
      </div>
    </form>
  );
}

const swap = <T,>(a: T[], i: number, j: number) => {
  const b = [...a];
  [b[i], b[j]] = [b[j]!, b[i]!];
  return b;
};

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground disabled:opacity-30">
      {children}
    </button>
  );
}

function RubricBox({ L, lang, r, onChange, error }: { L: StudioQ; lang: "bn" | "en"; r: Rubric; onChange: (r: Rubric) => void; error?: string }) {
  return (
    <Box error={error}>
      <LiveField label={<span className="text-sm font-medium">{L.modelAnswer}</span>} value={r.modelAnswer} onChange={(v) => onChange({ ...r, modelAnswer: v })} lang={lang} rows={4} />
      <KeyPoints L={L} value={r.keyPoints} onChange={(v) => onChange({ ...r, keyPoints: v })} />
      <p className="text-xs text-muted-foreground">{L.aiNote}</p>
    </Box>
  );
}

function Box({ title, error, children }: { title?: string; error?: string; children: ReactNode }) {
  return (
    <section className={cn("sheet flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:p-5", error && "ring-2 ring-danger")}>
      {title && <h2 className="font-semibold">{title}</h2>}
      {error && <p className="text-sm text-danger">{error}</p>}
      {children}
    </section>
  );
}

function F({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <span className={cn("rounded-2xl", error && "ring-2 ring-danger")}>{children}</span>
      {error ? <span className="text-xs text-danger">{error}</span> : hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
    </label>
  );
}
