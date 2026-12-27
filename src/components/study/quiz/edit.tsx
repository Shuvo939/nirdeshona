"use client";

import { useState } from "react";

import { CheckCircle2, ChevronDown, Pencil, Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { rightAnswer, type QuizQuestion } from "@/lib/quizmaker/rules";

import { field } from "../kit/text-box";
import { optionsOf } from "./player";

/** The quiz's questions with their answers, folded away until asked for: change one or leave one out. */
export function QuizEditor({ lang, questions, onChange }: { lang: Locale; questions: QuizQuestion[]; onChange: (q: QuizQuestion[]) => void }) {
  const S = toolText(lang);
  const T = S.quiz;
  const n = (v: number) => formatNumber(v, lang);
  const [on, setOn] = useState<number | null>(null);
  const [confirm, dialog] = useConfirm(lang);
  const icon = "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40";

  return (
    <details className="group rounded-3xl bg-card shadow-soft" data-quiz-edit>
      {dialog}
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
        <span className="flex-1">
          <span className="block font-semibold">{T.look}</span>
          <span className="block text-xs text-muted-foreground group-open:hidden">{T.editHint}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 transition group-open:rotate-180" />
      </summary>
      <ol className="divide-y divide-border px-5 pb-3">
        {questions.map((q, i) => (
          <li key={`${i}-${q.stem}`} className="py-3">
            {on === i ? (
              <Form
                lang={lang}
                q={q}
                onCancel={() => setOn(null)}
                onSave={(x) => {
                  setOn(null);
                  onChange(questions.map((y, k) => (k === i ? x : y)));
                }}
              />
            ) : (
              <div className="flex items-start gap-1">
                <div className="min-w-0 flex-1 pt-2">
                  <p className="text-[0.95rem] leading-relaxed">
                    {n(i + 1)}. {q.stem}
                  </p>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> {rightAnswer(q, lang)}
                  </p>
                </div>
                <button type="button" className={icon} aria-label={`${T.edit}: ${q.stem}`} onClick={() => setOn(i)}>
                  <Pencil className="size-4" />
                </button>
                <button
                  type="button"
                  className={icon}
                  disabled={questions.length < 2}
                  aria-label={`${T.drop}: ${q.stem}`}
                  onClick={async () => {
                    if (await confirm({ title: T.dropTitle, text: T.dropText })) onChange(questions.filter((_, k) => k !== i));
                  }}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}

function Form({ lang, q, onSave, onCancel }: { lang: Locale; q: QuizQuestion; onSave: (q: QuizQuestion) => void; onCancel: () => void }) {
  const S = toolText(lang);
  const T = S.quiz;
  const n = (v: number) => formatNumber(v, lang);
  const [d, setD] = useState(q);
  const choice = q.kind === "mcq" || q.kind === "tf";
  const ok = d.stem.trim() && (choice ? d.options.every((o) => o.trim()) : d.accept[0]?.trim());
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onSave({ ...d, stem: d.stem.trim(), options: d.options.map((o) => o.trim()), accept: d.accept.map((a) => a.trim()).filter(Boolean), explanation: d.explanation.trim() });
      }}
    >
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {T.stemLabel}
        <textarea value={d.stem} onChange={(e) => setD({ ...d, stem: e.target.value })} maxLength={1200} rows={2} className={field} />
      </label>
      {choice ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">{T.rightLabel}</legend>
          {optionsOf(d, lang).map((o, j) => (
            <div key={j} className="flex items-center gap-3">
              <input type="radio" name={`right-${q.stem}`} checked={d.correct === j} onChange={() => setD({ ...d, correct: j })} aria-label={o} className="size-5 shrink-0 accent-foreground" />
              {q.kind === "mcq" ? <input value={o} onChange={(e) => setD({ ...d, options: d.options.map((x, k) => (k === j ? e.target.value : x)) })} maxLength={300} aria-label={T.optionLabel.replace("{n}", n(j + 1))} className={field} /> : <span>{o}</span>}
            </div>
          ))}
        </fieldset>
      ) : (
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {T.rightLabel}
          <input value={d.accept[0] ?? ""} onChange={(e) => setD({ ...d, accept: [e.target.value, ...d.accept.slice(1)] })} maxLength={300} className={field} />
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm font-semibold">
        {T.whyLabel}
        <textarea value={d.explanation} onChange={(e) => setD({ ...d, explanation: e.target.value })} maxLength={2000} rows={2} className={field} />
      </label>
      <div className="flex gap-2">
        <button disabled={!ok} className="h-11 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50">
          {S.save}
        </button>
        <button type="button" onClick={onCancel} className="h-11 rounded-full px-5 text-sm font-semibold hover:bg-muted">
          {S.cancel}
        </button>
      </div>
    </form>
  );
}
