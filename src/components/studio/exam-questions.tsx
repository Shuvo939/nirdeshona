"use client";

import { ArrowDown, ArrowUp, Plus, Search, X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteExam, duplicateExam, setExamQuestions } from "@/app/actions/exams";
import { studioExamStatus, studioSearchQuestions } from "@/app/actions/studio";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { field, studioError, type StudioEd } from "./exam-editor";
import { VoiceButton } from "@/components/ui/voice-button";

type Item = { questionId: string; type: string; stem: string; marks: number; marksOverride: number | null };
type Hit = Awaited<ReturnType<typeof studioSearchQuestions>>[number];

/** The exam's question list (order, marks) and a picker over the bank or my own questions. Phone first. */
export function StudioExamQuestions({ L, locale, examId, initial, locked, subjectId, types }: { L: StudioEd; locale: Locale; examId: string; initial: Item[]; locked: boolean; subjectId: string | null; types: Record<string, string> }) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<"mine" | "bank">("mine");
  const [onlySubject, setOnlySubject] = useState(!!subjectId);
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const n = (v: number) => formatNumber(v, locale);
  const total = items.reduce((s, i) => s + (i.marksOverride ?? i.marks), 0);
  const change = (f: (x: Item[]) => Item[]) => {
    setItems(f);
    setDirty(true);
    setMsg(null);
  };
  const move = (i: number, d: number) =>
    change((x) => {
      const a = [...x];
      const j = i + d;
      if (j < 0 || j >= a.length) return a;
      [a[i], a[j]] = [a[j]!, a[i]!];
      return a;
    });
  const find = (sc = scope) => start(async () => setHits(await studioSearchQuestions(q, sc, onlySubject ? (subjectId ?? undefined) : undefined).catch(() => [])));

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start">
      <section className="sheet flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">
            {L.inExam} <span className="text-muted-foreground">· {n(items.length)} · {n(total)} {L.marks}</span>
          </h2>
        </div>
        {locked && <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning">{L.locked}</p>}
        {items.length === 0 && <p className="rounded-2xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">{L.noQuestions}</p>}
        <ol className="flex flex-col gap-2">
          {items.map((it, i) => (
            <li key={it.questionId} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-card text-xs font-bold tabular-nums">{n(i + 1)}</span>
                <p className="line-clamp-3 min-w-0 flex-1 text-[15px] leading-snug">{it.stem}</p>
              </div>
              <div className="flex items-center gap-1.5 pl-8">
                <span className="mr-auto rounded-full bg-card px-2 py-0.5 text-xs text-muted-foreground">{types[it.type] ?? it.type}</span>
                {!locked ? (
                  <>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step={0.5}
                      value={it.marksOverride ?? it.marks}
                      aria-label={L.marks}
                      disabled={it.type === "creative" || it.type === "comprehension"}
                      onChange={(e) => change((x) => x.map((y, j) => (j === i ? { ...y, marksOverride: Number(e.target.value) === y.marks ? null : Number(e.target.value) } : y)))}
                      className="h-9 w-16 rounded-xl bg-card px-2 text-center text-sm tabular-nums"
                    />
                    <IconBtn label={L.up} onClick={() => move(i, -1)}>
                      <ArrowUp className="size-4" />
                    </IconBtn>
                    <IconBtn label={L.down} onClick={() => move(i, 1)}>
                      <ArrowDown className="size-4" />
                    </IconBtn>
                    <IconBtn label={L.remove} onClick={() => change((x) => x.filter((_, j) => j !== i))} danger>
                      <X className="size-4" />
                    </IconBtn>
                  </>
                ) : (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {n(it.marksOverride ?? it.marks)} {L.marks}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
        {msg && <p className={cn("rounded-2xl px-4 py-3 text-sm", msg.ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>{msg.text}</p>}
        {!locked && (
          <button
            type="button"
            disabled={pending || !dirty}
            onClick={() =>
              start(async () => {
                const r = await setExamQuestions(examId, items.map((i) => ({ questionId: i.questionId, marksOverride: i.marksOverride })));
                setMsg(r?.ok ? { ok: true, text: L.saved } : { ok: false, text: studioError(r?.error, L.errors) });
                if (r?.ok) {
                  setDirty(false);
                  router.refresh();
                }
              })
            }
            className="h-12 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-soft disabled:opacity-50"
          >
            {pending ? L.saving : L.saveList}
          </button>
        )}
      </section>

      {!locked && (
        <section className="sheet flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <h2 className="font-semibold">{L.addFrom}</h2>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
            {(["mine", "bank"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setScope(s);
                  find(s);
                }}
                className={cn("h-10 rounded-full text-sm font-semibold transition", scope === s ? "bg-card shadow-soft" : "text-muted-foreground")}
              >
                {s === "mine" ? L.mine : L.bank}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              find();
            }}
          >
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} className={field} />
            <VoiceButton onText={setQ} className="size-12 bg-card shadow-soft" />
            <button aria-label={L.search} className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              <Search className="size-5" />
            </button>
          </form>
          {subjectId && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlySubject} onChange={(e) => setOnlySubject(e.target.checked)} className="size-4 accent-current" /> {L.onlySubject}
            </label>
          )}
          {hits && hits.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{L.noResults}</p>}
          <ul className="flex flex-col gap-2">
            {(hits ?? []).map((r) => {
              const added = items.some((i) => i.questionId === r.id);
              return (
                <li key={r.id} className="flex items-start gap-3 rounded-2xl bg-muted/60 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-3 text-[15px] leading-snug">{r.stem}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {types[r.type] ?? r.type} · {n(r.marks)} {L.marks}
                      {r.subject ? ` · ${r.subject}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={added}
                    onClick={() => change((x) => [...x, { questionId: r.id, type: r.type, stem: r.stem, marks: r.marks, marksOverride: null }])}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-card px-3 text-sm font-semibold shadow-soft ring-1 ring-border disabled:opacity-50"
                  >
                    {added ? L.added : (
                      <>
                        <Plus className="size-4" /> {L.add}
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={cn("grid size-9 place-items-center rounded-full bg-card", danger ? "text-danger" : "text-foreground")}>
      {children}
    </button>
  );
}

/** Open / close, duplicate, delete-or-archive (asks first, in place; never window.confirm). */
export function StudioExamActions({ L, examId, status, base, hasQuestions }: { L: StudioEd; examId: string; status: string; base: string; hasQuestions: boolean }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (f: () => Promise<{ ok?: boolean; error?: string; id?: string } | null | undefined>, after?: (r: { id?: string }) => void) =>
    start(async () => {
      const r: { ok?: boolean; error?: string; id?: string } | null | undefined = await f().catch(() => ({ error: "error" }));
      if (r?.ok && !r.error) {
        setMsg(null);
        if (after) after(r);
        else router.refresh();
      } else if (r?.ok && r.error) {
        setMsg(studioError(r.error, L.errors));
        router.push(base);
      } else setMsg(studioError(r?.error, L.errors));
    });
  const btn = "inline-flex h-11 shrink-0 items-center justify-center rounded-full px-4 text-sm font-semibold transition disabled:opacity-50";
  return (
    <div className="flex flex-col gap-2">
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {status === "open" ? (
          <button type="button" disabled={pending} onClick={() => run(() => studioExamStatus(examId, "closed"))} className={cn(btn, "bg-card shadow-soft ring-1 ring-border")}>
            {L.close}
          </button>
        ) : (
          <button type="button" disabled={pending || !hasQuestions} onClick={() => run(() => studioExamStatus(examId, "open"))} className={cn(btn, "bg-primary text-primary-foreground shadow-soft")}>
            {L.open}
          </button>
        )}
        <button type="button" disabled={pending} onClick={() => run(() => duplicateExam(examId), (r) => r.id && router.push(`${base}/${r.id}`))} className={cn(btn, "bg-card shadow-soft ring-1 ring-border")}>
          {L.duplicate}
        </button>
        {!ask ? (
          <button type="button" disabled={pending} onClick={() => setAsk(true)} className={cn(btn, "bg-card text-danger shadow-soft ring-1 ring-border")}>
            {L.archive}
          </button>
        ) : (
          <span className="flex shrink-0 items-center gap-2 rounded-full bg-danger-soft py-1 pl-4 pr-1 text-sm text-danger">
            {L.archiveAsk}
            <button type="button" disabled={pending} onClick={() => run(() => deleteExam(examId), () => router.push(base))} className={cn(btn, "h-9 bg-danger text-white")}>
              {L.yes}
            </button>
            <button type="button" onClick={() => setAsk(false)} className={cn(btn, "h-9 bg-card text-foreground")}>
              {L.cancel}
            </button>
          </span>
        )}
      </div>
      {msg && <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{msg}</p>}
    </div>
  );
}
