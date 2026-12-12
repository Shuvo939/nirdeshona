"use client";

import { Check, CircleCheck, Pencil, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { reviewQuestions, setCorrectOption } from "@/app/actions/question-review";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

import { Badge, btnGhost, btnPrimary } from "./ui";

export type ReviewItem = {
  id: string;
  type: string;
  stem: ReactNode;
  explanation: ReactNode | null;
  difficulty: string;
  status: string;
  where: string;
  options: { text: string; isCorrect: boolean; matchKey: string | null }[];
  sources: string[];
  parts: number;
  reports: number;
  ai: { verdict: string; confidence: number | null; notes: string | null; by: string; checks: string[] } | null;
  /** Page of the imported past paper (side-by-side check). */
  paperPage?: number | null;
};

type Decide = (ids: string[], decision: "approve" | "reject") => Promise<{ ok: boolean; done: string[]; skipped: number }>;

const VERDICT_TEXT: Record<string, string> = {
  agree: "Second model agrees",
  unsure: "Second model unsure",
  disagree: "Second model chose another answer",
  skipped: "Not sampled for the second check",
  none: "No second-model answer",
};
const VERDICT_TONE: Record<string, string> = { agree: "verified", unsure: "review", disagree: "rejected", skipped: "draft", none: "draft" };

const LETTERS = "ABCDEFGH";
const FIXABLE = new Set(["mcq_single", "true_false"]);

/**
 * The review queue: one question in focus at a time. Keys: J/K or ↓/↑ move, A approve, R reject, E edit,
 * X select, 1–4 make that option the correct one. Selected questions can be approved together.
 */
export function ReviewQueue({ items, base, decideAction = reviewQuestions, file, approveLabel = "Publish" }: { items: ReviewItem[]; base: string; decideAction?: Decide; file?: { url: string; mime: string }; approveLabel?: string }) {
  const [list, setList] = useState(items);
  const [focus, setFocus] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const refs = useRef<(HTMLElement | null)[]>([]);

  // New rows from the server (refresh, next page): start over with them.
  const [seen, setSeen] = useState(items);
  if (seen !== items) {
    setSeen(items);
    setList(items);
    setFocus((f) => Math.max(0, Math.min(f, items.length - 1)));
  }
  useEffect(() => {
    refs.current[focus]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [focus]);

  const decide = useCallback(
    (ids: string[], decision: "approve" | "reject") => {
      if (!ids.length) return;
      start(async () => {
        const r = await decideAction(ids, decision);
        const done = new Set(r.done);
        setList((l) => l.filter((q) => !done.has(q.id)));
        setSelected((s) => new Set([...s].filter((id) => !done.has(id))));
        setFocus((f) => Math.max(0, Math.min(f, list.length - done.size - 1)));
        setNote(r.skipped ? `${r.skipped} not changed: already decided, or no single correct answer marked.` : `${done.size} ${decision === "approve" ? "published" : "rejected"}.`);
        if (list.length - done.size <= 0) router.refresh();
      });
    },
    [list.length, router, decideAction],
  );

  const fixKey = useCallback(
    (q: ReviewItem, index: number) => {
      if (!FIXABLE.has(q.type) || index >= q.options.length) return;
      start(async () => {
        const r = await setCorrectOption(q.id, index);
        if (!r.ok) return setNote("Couldn't change the answer.");
        setList((l) => l.map((x) => (x.id === q.id ? { ...x, options: x.options.map((o, i) => ({ ...o, isCorrect: i === index })) } : x)));
        setNote(`Answer set to ${LETTERS[index]} (kept in the edit history).`);
      });
    },
    [],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
      const q = list[focus];
      const k = e.key.toLowerCase();
      if (k === "j" || e.key === "ArrowDown") setFocus((f) => Math.min(list.length - 1, f + 1));
      else if (k === "k" || e.key === "ArrowUp") setFocus((f) => Math.max(0, f - 1));
      else if (!q || pending) return;
      else if (k === "a") decide([q.id], "approve");
      else if (k === "r") decide([q.id], "reject");
      else if (k === "e") router.push(`${base}/${q.id}`);
      else if (k === "x") setSelected((s) => (s.has(q.id) ? new Set([...s].filter((i) => i !== q.id)) : new Set(s).add(q.id)));
      else if (/^[1-8]$/.test(e.key)) fixKey(q, Number(e.key) - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [list, focus, pending, decide, fixKey, router, base]);

  const agreeIds = list.filter((q) => q.ai?.verdict === "agree").map((q) => q.id);

  const page = list[focus]?.paperPage ?? 1;
  const queue = (
    <div className="flex flex-col gap-3">
      <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/95 px-3 py-2 shadow-soft backdrop-blur">
        <span className="text-sm font-medium">{selected.size ? `${selected.size} selected` : `${list.length} on this page`}</span>
        <button type="button" className={btnPrimary} disabled={pending || !selected.size} onClick={() => decide([...selected], "approve")}>
          Publish selected
        </button>
        <button type="button" className={btnGhost} disabled={pending || !selected.size} onClick={() => decide([...selected], "reject")}>
          Reject selected
        </button>
        {/* On a past-paper check each question is compared with the page, so no "select all that agree". */}
        {agreeIds.length > 0 && !file && (
          <button type="button" className={btnGhost} disabled={pending} onClick={() => setSelected(new Set(agreeIds))}>
            Select “agrees” ({agreeIds.length})
          </button>
        )}
        {pending && <span className="text-sm text-muted-foreground">Saving…</span>}
        <span className="ml-auto hidden text-xs text-muted-foreground lg:inline">
          <kbd>J</kbd>/<kbd>K</kbd> move · <kbd>A</kbd> publish · <kbd>R</kbd> reject · <kbd>E</kbd> edit · <kbd>X</kbd> select · <kbd>1</kbd>–<kbd>4</kbd> set answer
        </span>
      </div>
      {note && <p className="rounded-2xl bg-secondary px-4 py-2 text-sm">{note}</p>}
      {list.length === 0 && <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">This page is done. Loading the next questions…</p>}
      {list.map((q, i) => (
        <article
          key={q.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          onClick={() => setFocus(i)}
          className={cn("grid gap-4 rounded-3xl bg-card p-4 shadow-soft transition sm:p-5 lg:grid-cols-[minmax(0,1fr)_18rem]", i === focus && "ring-2 ring-primary")}
        >
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                aria-label="select"
                className="size-4 accent-[var(--primary)]"
                checked={selected.has(q.id)}
                onChange={() => setSelected((s) => (s.has(q.id) ? new Set([...s].filter((x) => x !== q.id)) : new Set(s).add(q.id)))}
                onClick={(e) => e.stopPropagation()}
              />
              <Badge value={q.status} />
              <span>{q.difficulty}</span>
              <span>·</span>
              <span className="truncate">{q.where}</span>
              {file && q.paperPage && (
                <a className="underline xl:hidden" href={file.mime === "application/pdf" ? `${file.url}#page=${q.paperPage}` : file.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                  Page {q.paperPage}
                </a>
              )}
              {file && q.paperPage && <span className="hidden xl:inline">Page {q.paperPage}</span>}
              {q.reports > 0 && <span className="font-semibold text-danger">{q.reports} report{q.reports > 1 ? "s" : ""}</span>}
            </div>
            <div className="prose-sm max-w-none text-base">{q.stem}</div>
            {q.parts > 0 && <p className="mt-2 text-xs text-muted-foreground">{q.parts} parts — open the editor to read them.</p>}
            {q.options.length > 0 && (
              <ol className="mt-3 flex flex-col gap-1.5">
                {q.options.map((o, j) => (
                  <li key={j}>
                    <button
                      type="button"
                      disabled={!FIXABLE.has(q.type) || o.isCorrect || pending}
                      onClick={(e) => {
                        e.stopPropagation();
                        fixKey(q, j);
                      }}
                      title={FIXABLE.has(q.type) && !o.isCorrect ? "Make this the correct answer" : undefined}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-xl px-3 py-2 text-left text-sm",
                        o.isCorrect ? "bg-success-soft font-semibold text-success" : "bg-muted/60 enabled:hover:bg-muted",
                      )}
                    >
                      <span className="w-4 shrink-0 tabular-nums">{q.type === "true_false" ? "" : LETTERS[j]}</span>
                      <span className="min-w-0 flex-1">
                        {q.type === "true_false" ? (o.text === "true" ? "True" : "False") : o.text}
                        {o.matchKey ? ` → ${o.matchKey}` : ""}
                      </span>
                      {o.isCorrect && <CircleCheck className="size-4 shrink-0" />}
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {q.explanation && <div className="mt-3 rounded-xl bg-muted/40 px-3 py-2 text-sm text-muted-foreground">{q.explanation}</div>}
          </div>
          <aside className="flex flex-col gap-3 text-sm lg:border-l lg:border-border lg:pl-4">
            {q.ai ? (
              <div className="flex flex-col gap-1.5">
                <Badge value={VERDICT_TONE[q.ai.verdict] ?? "draft"}>{VERDICT_TEXT[q.ai.verdict] ?? q.ai.verdict}</Badge>
                {q.ai.confidence !== null && <span className="text-xs text-muted-foreground">Confidence {Math.round(q.ai.confidence * 100)}%</span>}
                {q.ai.notes && <p className="rounded-xl bg-warning-soft px-3 py-2 text-warning">{q.ai.notes}</p>}
                <span className="text-xs text-muted-foreground">{q.ai.by}</span>
                {q.ai.checks.length > 0 && <span className="text-xs text-muted-foreground">Passed: {q.ai.checks.join(", ").replaceAll("_", " ")}</span>}
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">Written by a person — no AI check.</span>
            )}
            {q.sources.length > 0 && <p className="text-xs text-muted-foreground">Source: {q.sources.join("; ")}</p>}
            <div className="mt-auto flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} disabled={pending} onClick={(e) => (e.stopPropagation(), decide([q.id], "approve"))}>
                <Check className="size-4" /> {approveLabel}
              </button>
              <button type="button" className={btnGhost} disabled={pending} onClick={(e) => (e.stopPropagation(), decide([q.id], "reject"))}>
                <X className="size-4" /> Reject
              </button>
              <Link className={btnGhost} href={`${base}/${q.id}`} onClick={(e) => e.stopPropagation()}>
                <Pencil className="size-4" /> Edit
              </Link>
            </div>
          </aside>
        </article>
      ))}
    </div>
  );
  if (!file) return queue;
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
      {queue}
      <aside className="hidden xl:block">
        <div className="sticky top-20 overflow-hidden rounded-3xl bg-card shadow-soft">
          <p className="flex items-center justify-between px-4 py-2 text-sm font-semibold">
            Page {page}
            <a className="text-xs font-normal underline" href={file.mime === "application/pdf" ? `${file.url}#page=${page}` : file.url} target="_blank" rel="noreferrer">
              Open
            </a>
          </p>
          {file.mime === "application/pdf" ? (
            <iframe key={page} title={`Paper page ${page}`} src={`${file.url}#page=${page}&view=FitH`} className="h-[calc(100vh-10rem)] w-full border-0" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={file.url} alt="Paper" className="max-h-[calc(100vh-10rem)] w-full object-contain" />
          )}
        </div>
      </aside>
    </div>
  );
}
