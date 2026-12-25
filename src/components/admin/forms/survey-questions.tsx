"use client";

import { ArrowDown, ArrowUp, Plus, Trash2, X } from "@/components/icons";
import { useState } from "react";

import { input } from "@/components/admin/ui";
import { isChoice, MAX_OPTIONS, MAX_QUESTIONS, QUESTION_KINDS, type QuestionKind, type SurveyQuestion } from "@/lib/surveys/rules";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<QuestionKind, string> = { single: "One choice", multi: "Several choices", rating: "Rating 1–5", short: "Short text", long: "Long text" };
const newId = () => Math.random().toString(36).slice(2, 8);
const blankOption = () => ({ id: newId(), bn: "", en: "" });

/**
 * Builds the survey's questions and keeps them in a hidden `questions` field as JSON.
 * With answers in, questions and options that existed are locked against removal and type changes.
 */
export function SurveyQuestions({ initial, locked, error }: { initial: SurveyQuestion[]; locked: boolean; error?: string }) {
  const [qs, setQs] = useState<SurveyQuestion[]>(initial.length ? initial : [{ id: newId(), kind: "single", bn: "", en: "", required: true, options: [blankOption(), blankOption()] }]);
  const keep = new Set(locked ? initial.map((q) => q.id) : []);
  const keepOpt = new Set(locked ? initial.flatMap((q) => q.options.map((o) => `${q.id}:${o.id}`)) : []);

  const edit = (i: number, patch: Partial<SurveyQuestion>) => setQs((list) => list.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const move = (i: number, d: -1 | 1) =>
    setQs((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div className="flex flex-col gap-4">
      <input type="hidden" name="questions" value={JSON.stringify(qs)} />
      {qs.map((q, i) => {
        const fixed = keep.has(q.id);
        return (
          <div key={q.id} className="rounded-2xl border border-border p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="grid size-7 place-items-center rounded-full bg-muted text-xs font-semibold">{i + 1}</span>
              <select
                aria-label="Question type"
                value={q.kind}
                disabled={fixed}
                onChange={(e) => {
                  const kind = e.target.value as QuestionKind;
                  edit(i, { kind, options: isChoice(kind) ? (q.options.length >= 2 ? q.options : [blankOption(), blankOption()]) : [] });
                }}
                className={cn(input, "w-auto")}
              >
                {QUESTION_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </select>
              <label className="inline-flex items-center gap-1.5 text-sm">
                <input type="checkbox" checked={q.required} onChange={(e) => edit(i, { required: e.target.checked })} /> Required
              </label>
              <span className="ml-auto flex gap-1">
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="grid size-8 place-items-center rounded-full hover:bg-muted disabled:opacity-30">
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === qs.length - 1} className="grid size-8 place-items-center rounded-full hover:bg-muted disabled:opacity-30">
                  <ArrowDown className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Remove question"
                  title={fixed ? "Has answers — can't be removed" : "Remove"}
                  onClick={() => setQs((list) => list.filter((_, k) => k !== i))}
                  disabled={fixed || qs.length === 1}
                  className="grid size-8 place-items-center rounded-full text-danger hover:bg-danger-soft disabled:opacity-30"
                >
                  <Trash2 className="size-4" />
                </button>
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={q.bn} onChange={(e) => edit(i, { bn: e.target.value })} placeholder="প্রশ্ন (বাংলা)" aria-label={`Question ${i + 1} (Bangla)`} className={input} />
              <input value={q.en} onChange={(e) => edit(i, { en: e.target.value })} placeholder="Question (English, optional)" aria-label={`Question ${i + 1} (English)`} className={input} />
            </div>
            {isChoice(q.kind) && (
              <div className="mt-3 flex flex-col gap-2 border-l-2 border-border pl-3">
                {q.options.map((o, k) => {
                  const fixedOpt = keepOpt.has(`${q.id}:${o.id}`);
                  const setOpt = (patch: Partial<typeof o>) => edit(i, { options: q.options.map((x, m) => (m === k ? { ...x, ...patch } : x)) });
                  return (
                    <div key={o.id} className="flex items-center gap-2">
                      <input value={o.bn} onChange={(e) => setOpt({ bn: e.target.value })} placeholder={`বিকল্প ${k + 1}`} aria-label={`Option ${k + 1} (Bangla)`} className={input} />
                      <input value={o.en} onChange={(e) => setOpt({ en: e.target.value })} placeholder={`Option ${k + 1}`} aria-label={`Option ${k + 1} (English)`} className={input} />
                      <button
                        type="button"
                        aria-label="Remove option"
                        onClick={() => edit(i, { options: q.options.filter((_, m) => m !== k) })}
                        disabled={fixedOpt || q.options.length <= 2}
                        className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-muted disabled:opacity-30"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  );
                })}
                {q.options.length < MAX_OPTIONS && (
                  <button type="button" onClick={() => edit(i, { options: [...q.options, blankOption()] })} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-primary">
                    <Plus className="size-4" /> Add option
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      {qs.length < MAX_QUESTIONS && (
        <button
          type="button"
          onClick={() => setQs((list) => [...list, { id: newId(), kind: "single", bn: "", en: "", required: false, options: [blankOption(), blankOption()] }])}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-dashed border-border px-4 py-2 text-sm font-semibold hover:bg-muted"
        >
          <Plus className="size-4" /> Add question
        </button>
      )}
    </div>
  );
}
