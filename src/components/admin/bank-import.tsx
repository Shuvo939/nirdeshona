"use client";

import { Database, Loader2, Plus, Search, X } from "@/components/icons";
import { useState } from "react";

import { bankQuestionsAsSource, findBankQuestions } from "@/app/actions/exercises";
import { btnGhost, input } from "@/components/admin/ui";
import type { BankPick } from "@/lib/exercises/bank";

const TYPE: Record<string, string> = {
  mcq_single: "MCQ",
  mcq_multi: "MCQ (multi)",
  true_false: "True / false",
  fill_blank: "Fill in",
  short_answer: "Short answer",
  numeric: "Number",
  matching: "Matching",
};
const plain = (s: string) => s.replace(/[#*_`>[\]()!]/g, "").replace(/\s+/g, " ").trim();

/** Pick question-bank questions and add them to the exercise as a question set. */
export function BankImport({ onAdd }: { onAdd: (source: string, note: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<BankPick[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = async () => {
    setBusy(true);
    setError(null);
    const r = await findBankQuestions(q);
    setBusy(false);
    if (r.error) setError(r.error);
    else setItems(r.items ?? []);
  };
  const add = async () => {
    setBusy(true);
    setError(null);
    const r = await bankQuestionsAsSource(picked);
    setBusy(false);
    if (r.error || !r.source) return setError(r.error ?? "None of these questions could be converted.");
    onAdd(r.source, `Added ${r.used} question(s) from the bank${r.skipped ? `; ${r.skipped} skipped (no usable answer)` : ""}. Edit them freely — the bank is not changed.`);
    setPicked([]);
    setOpen(false);
  };
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 50 ? p : [...p, id]));

  if (!open)
    return (
      <button
        type="button"
        className={btnGhost}
        onClick={() => {
          setOpen(true);
          if (!items) void search();
        }}
      >
        <Database className="size-4" /> Add from question bank
      </button>
    );

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">Question bank</p>
        <button type="button" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-muted" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        Active MCQ, true/false, fill-in, short-answer, number and matching questions. Questions in an upcoming or running live exam (or a BCS-rules exam) are hidden, because an exercise shows its answers.
      </p>
      <div className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void search();
            }
          }}
          placeholder="Search question text…"
          className={input}
        />
        <button type="button" onClick={() => void search()} className={btnGhost} aria-label="Search">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
        </button>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      {items && (
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
          {items.length === 0 && <li className="p-2 text-sm text-muted-foreground">No usable questions found.</li>}
          {items.map((it) => (
            <li key={it.id}>
              <label className="flex cursor-pointer items-start gap-2 rounded-xl p-2 text-sm hover:bg-muted/60">
                <input type="checkbox" checked={picked.includes(it.id)} onChange={() => toggle(it.id)} className="mt-1" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2">{plain(it.stem)}</span>
                  <span className="text-xs text-muted-foreground">
                    {TYPE[it.type] ?? it.type}
                    {it.subject ? ` · ${it.subject}` : ""}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        disabled={!picked.length || busy}
        onClick={() => void add()}
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        <Plus className="size-4" /> Add {picked.length || ""} to the exercise
      </button>
    </div>
  );
}
