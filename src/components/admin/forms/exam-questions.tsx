"use client";

import { ArrowDown, ArrowUp, Search, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { searchQuestionBank, setExamQuestions } from "@/app/actions/exams";
import { btnGhost, btnPrimary, Card, input } from "@/components/admin/ui";
import { TYPE_LABELS, type QuestionType } from "@/lib/exam/question-input";
import { cn } from "@/lib/utils";

type Item = { questionId: string; type: string; stem: string; marks: number; marksOverride: number | null };

export function ExamQuestions({ examId, initial, locked, subjectId }: { examId: string; initial: Item[]; locked: boolean; subjectId?: string | null }) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [onlySubject, setOnlySubject] = useState(!!subjectId);
  const [results, setResults] = useState<Awaited<ReturnType<typeof searchQuestionBank>>>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const total = items.reduce((s, i) => s + (i.marksOverride ?? i.marks), 0);

  const move = (i: number, d: number) => setItems((x) => { const a = [...x]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Questions in this exam ({items.length}) · {total} marks</h2>
          {!locked && (
            <button
              type="button"
              className={btnPrimary}
              disabled={pending}
              onClick={() => start(async () => {
                const r = await setExamQuestions(examId, items.map((i) => ({ questionId: i.questionId, marksOverride: i.marksOverride })));
                setMsg(r?.error ? { ok: false, text: r.error } : { ok: true, text: "Saved ✓" });
                router.refresh();
              })}
            >
              {pending ? "Saving…" : "Save list"}
            </button>
          )}
        </div>
        {locked && <p className="rounded-xl bg-accent-soft p-3 text-sm">Students have taken this exam, so its questions are locked. Duplicate it to make changes.</p>}
        {msg && <p className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
        <ol className="flex flex-col gap-2">
          {items.map((it, i) => (
            <li key={it.questionId} className="flex flex-wrap items-start gap-2 rounded-2xl border border-border p-3 text-sm sm:flex-nowrap">
              <span className="font-semibold text-primary">{i + 1}.</span>
              <div className="min-w-0 flex-1 basis-48">
                <p className="line-clamp-2">{it.stem}</p>
                <p className="text-xs text-muted-foreground">{TYPE_LABELS[it.type as QuestionType] ?? it.type}</p>
              </div>
              {!locked && (
                <div className="ml-auto flex shrink-0 items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={it.marksOverride ?? it.marks}
                    onChange={(e) => setItems((x) => x.map((y, j) => (j === i ? { ...y, marksOverride: Number(e.target.value) === y.marks ? null : Number(e.target.value) } : y)))}
                    className={cn(input, "w-16")}
                    aria-label="marks"
                    disabled={it.type === "creative" || it.type === "comprehension"}
                  />
                  <button type="button" onClick={() => move(i, -1)} aria-label="Up" className="p-1 hover:text-primary"><ArrowUp className="size-4" /></button>
                  <button type="button" onClick={() => move(i, 1)} aria-label="Down" className="p-1 hover:text-primary"><ArrowDown className="size-4" /></button>
                  <button type="button" onClick={() => setItems((x) => x.filter((_, j) => j !== i))} aria-label="Remove" className="p-1 hover:text-danger"><Trash2 className="size-4" /></button>
                </div>
              )}
            </li>
          ))}
        </ol>
      </Card>

      {!locked && (
        <Card className="flex flex-col gap-3">
          <h2 className="font-semibold">Add from the question bank</h2>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => setResults(await searchQuestionBank(q, onlySubject ? (subjectId ?? undefined) : undefined)));
            }}
          >
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search active questions…" className={input} />
            <button className={btnGhost}><Search className="size-4" /></button>
          </form>
          {subjectId && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlySubject} onChange={(e) => setOnlySubject(e.target.checked)} /> Only this exam&apos;s subject</label>}
          <ul className="flex flex-col gap-2">
            {results.map((r) => {
              const added = items.some((i) => i.questionId === r.id);
              return (
                <li key={r.id} className="flex items-start gap-2 rounded-2xl border border-border p-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2">{r.stem}</p>
                    <p className="text-xs text-muted-foreground">{TYPE_LABELS[r.type as QuestionType]} · {r.marks} marks{r.subject ? ` · ${r.subject}` : ""}</p>
                  </div>
                  <button type="button" disabled={added} className={btnGhost} onClick={() => setItems((x) => [...x, { questionId: r.id, type: r.type, stem: r.stem, marks: r.marks, marksOverride: null }])}>
                    {added ? "Added" : "+ Add"}
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
