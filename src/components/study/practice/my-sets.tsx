"use client";

import type { ReactNode } from "react";

import { Loader2, PenLine, Play, Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import type { BankRow } from "@/lib/exam/builder";
import type { PracticeSetup } from "@/lib/exam/custom-input";
import type { PracticeSet } from "@/lib/exam/saved";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { practiceText } from "@/lib/i18n/practice";

/** "ICT, 20 questions, to learn": what a kept choice is, in one line. */
export function setLine(s: PracticeSetup, rows: BankRow[], lang: Locale): string {
  const T = practiceText(lang);
  const names = [...new Set(rows.filter((r) => s.subjectIds.includes(r.subjectId)).map((r) => r.subjectName))];
  return [names.length === 1 ? names[0] : T.sets.mix, T.nQuestions.replace("{n}", formatNumber(s.count + (s.mode === "exam" ? s.written : 0), lang)), T.mode[s.mode]].join(", ");
}

/** The choices kept under a name: start, open to change, delete. */
export function MySets({ sets, lang, rows, busy, onStart, onOpen, onRemove, children }: { sets: PracticeSet[]; lang: Locale; rows: BankRow[]; busy: string | null; onStart: (s: PracticeSet) => void; onOpen: (s: PracticeSet) => void; onRemove: (s: PracticeSet) => Promise<void>; children: ReactNode }) {
  const T = practiceText(lang);
  const [confirm, dialog] = useConfirm(lang);
  const icon = "grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted";

  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6" data-my-sets>
      {dialog}
      <h2 className="text-base font-semibold">{T.sets.title}</h2>
      {sets.length ? (
        <ul className="mt-2 divide-y divide-border">
          {sets.map((s) => (
            <li key={s.id} className="flex items-center gap-1 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{s.name}</p>
                <p className="mt-0.5 text-xs leading-snug text-muted-foreground tabular-nums">{setLine(s.setup, rows, lang)}</p>
              </div>
              <button
                type="button"
                aria-label={`${T.sets.remove}: ${s.name}`}
                title={T.sets.remove}
                className={`${icon} text-muted-foreground`}
                onClick={async () => {
                  if (await confirm({ title: T.sets.removeTitle, confirmLabel: T.sets.remove })) await onRemove(s);
                }}
              >
                <Trash2 className="size-4" />
              </button>
              <button type="button" aria-label={`${T.sets.open}: ${s.name}`} title={T.sets.open} className={`${icon} text-muted-foreground`} onClick={() => onOpen(s)}>
                <PenLine className="size-4" />
              </button>
              <button type="button" aria-label={`${T.sets.start}: ${s.name}`} title={T.sets.start} disabled={!!busy} className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-background disabled:opacity-50" onClick={() => onStart(s)}>
                {busy === s.id ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{T.sets.text}</p>
      )}
      <div className="mt-3">{children}</div>
    </section>
  );
}
