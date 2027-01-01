"use client";

import { useRef, useState } from "react";

import { ChevronLeft, ChevronRight, Keyboard, MousePointerClick } from "@/components/icons";
import { aposForms, boardFrom, boardOf, boardText, type BoardWord } from "@/lib/course-kit/marks-text";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const T = {
  bn: { touch: "ছুঁয়ে বসাও", type: "লিখে বসাও", capital: "Capital letter", open: "Quotation শুরু", close: "Quotation শেষ", apos: "Apostrophe", comma: "কমা", stop: "Full stop", ask: "Question mark", wow: "Exclamation mark", prev: "আগের শব্দ", next: "পরের শব্দ", tools: "চিহ্ন", passage: "Passage", lost: "ছোঁয়ার তালিকায় ফিরতে হলে শব্দগুলো আগের মতো থাকতে হবে। কোনো শব্দ বাদ গেছে বা বদলে গেছে।" },
  en: { touch: "Touch", type: "Type", capital: "Capital letter", open: "Open speech", close: "Close speech", apos: "Apostrophe", comma: "Comma", stop: "Full stop", ask: "Question mark", wow: "Exclamation mark", prev: "Word before", next: "Next word", tools: "Marks", passage: "Passage", lost: "To go back to touching, the words must be the same as before. One was lost or changed." },
};

/** How a word of the board looks with its marks, speech marks curled. */
const face = (x: BoardWord) => boardText([x]).replace(/^"/, "“").replace(/"$/, "”").replace(/'/g, "’");

/**
 * A passage with marks missing (all of them, or the ten the board leaves out): touch a word and give it its marks and capital, or type over the whole text.
 * Both are one answer, the text itself (lib/course-kit/marks-text.ts).
 */
export function MarksBoard({ raw, value, onChange, locale }: { raw: string; value: string; onChange: (text: string) => void; locale: Locale }) {
  const t = T[locale];
  const board = boardFrom(raw, value) ?? null;
  const [typing, setTyping] = useState(!board);
  const [at, setAt] = useState(() => Math.max(0, (board ?? []).findIndex((w) => !w.label)));
  const [lost, setLost] = useState(false);
  const row = useRef<HTMLParagraphElement>(null);
  const words = board ?? boardOf(raw);
  // As it was printed: what the learner changed stands out from it.
  const start = boardFrom(raw, raw) ?? boardOf(raw);
  const x = words[Math.min(at, words.length - 1)];
  const put = (p: Partial<BoardWord>) => onChange(boardText(words.map((w, i) => (i === at ? { ...w, ...p } : w))));
  const mark = (m: string) => put({ post: x.post === m ? "" : m });
  const go = (d: number, focus = false) => {
    let n = Math.max(0, Math.min(words.length - 1, at + d));
    // Who speaks is not part of the question.
    if (words[n].label) n = n + d >= 0 && n + d < words.length ? n + d : at;
    setAt(n);
    if (focus) row.current?.querySelectorAll("button")[n]?.focus();
  };
  const forms = aposForms(x.w);
  const key = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowRight") go(1, true);
    else if (e.key === "ArrowLeft") go(-1, true);
    else if (/^[.,?!]$/.test(e.key)) mark(e.key);
    else if (e.key === "'") put({ apos: (x.apos + 1) % forms.length });
    else if (e.key === '"') put(x.post || x.close ? { close: !x.close } : { pre: !x.pre });
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") put({ cap: e.key === "ArrowUp" });
    else return;
    e.preventDefault();
  };
  const tool = (on: boolean) => cn("grid h-12 min-w-0 flex-1 place-items-center rounded-xl border text-xl font-bold leading-none transition active:scale-95", on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-muted");
  const tab = (on: boolean) => cn("inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-semibold transition sm:flex-none sm:px-4", on ? "bg-card shadow-soft" : "text-muted-foreground");
  return (
    <div>
      <div className="mb-3 flex rounded-full bg-muted p-1 sm:inline-flex" role="group">
        <button
          type="button"
          aria-pressed={!typing}
          className={tab(!typing)}
          onClick={() => {
            setLost(!board);
            if (board) setTyping(false);
          }}
        >
          <MousePointerClick className="size-4" /> {t.touch}
        </button>
        <button type="button" aria-pressed={typing} className={tab(typing)} onClick={() => setTyping(true)}>
          <Keyboard className="size-4" /> {t.type}
        </button>
      </div>
      {typing ? (
        <>
          <textarea
            lang="en"
            value={value}
            onChange={(e) => {
              setLost(false);
              onChange(e.target.value.replace(/\n/g, " "));
            }}
            aria-label={t.passage}
            rows={9}
            maxLength={2000}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            className="block w-full resize-y rounded-2xl border border-border bg-muted/40 px-3 py-3 text-[17px] leading-loose text-primary outline-none transition focus:border-foreground/40"
          />
          {lost && <p role="status" className="mt-2 rounded-2xl bg-warning-soft px-3 py-2 text-sm">{t.lost}</p>}
        </>
      ) : (
        <>
          <p ref={row} lang="en" className="text-[18px] leading-[2.3]" onKeyDown={key}>
            {words.map((w, i) => {
              const done = face(w) !== face(start[i]);
              if (w.label) return <span key={i}>{i > 0 && <br />}<b className="text-base text-muted-foreground">{face(w)}</b> </span>;
              return (
                <span key={i}>
                  <button type="button" aria-pressed={i === at} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)} className={cn("rounded-lg px-1 py-1 leading-snug transition", i === at ? "bg-foreground text-background" : done ? "font-semibold text-primary hover:bg-muted" : "hover:bg-muted")}>{face(w)}</button>{" "}
                </span>
              );
            })}
          </p>
          <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 mt-3 rounded-2xl border border-border bg-card p-2 lg:bottom-16" role="group" aria-label={t.tools}>
            <div className="mb-2 flex items-center gap-2">
              <button type="button" onClick={() => go(-1)} disabled={at === 0 || (at === 1 && !!words[0].label)} aria-label={t.prev} className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted disabled:opacity-40"><ChevronLeft className="size-5" /></button>
              <p lang="en" className="min-w-0 flex-1 truncate text-center text-lg font-bold" aria-live="polite">{face(x)}</p>
              <button type="button" onClick={() => go(1)} disabled={at === words.length - 1} aria-label={t.next} className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted disabled:opacity-40"><ChevronRight className="size-5" /></button>
            </div>
            <div className="flex gap-1">
              <button type="button" aria-pressed={x.pre} aria-label={t.open} title={t.open} onClick={() => put({ pre: !x.pre })} className={tool(x.pre)}>“</button>
              <button type="button" aria-pressed={x.cap} aria-label={t.capital} title={t.capital} onClick={() => put({ cap: !x.cap })} className={cn(tool(x.cap), "text-base")}>Aa</button>
              <button type="button" aria-pressed={x.apos > 0} aria-label={t.apos} title={t.apos} disabled={forms.length < 2} onClick={() => put({ apos: (x.apos + 1) % forms.length })} className={cn(tool(x.apos > 0), "disabled:opacity-40")}>’</button>
              {([[",", t.comma], [".", t.stop], ["?", t.ask], ["!", t.wow]] as const).map(([m, name]) => (
                <button key={m} type="button" aria-pressed={x.post === m} aria-label={name} title={name} onClick={() => mark(m)} className={tool(x.post === m)}>{m}</button>
              ))}
              <button type="button" aria-pressed={x.close} aria-label={t.close} title={t.close} onClick={() => put({ close: !x.close })} className={tool(x.close)}>”</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** The passage as it should stand after marking: green where the learner had it, red where not. */
export function MarksResult({ clean, gaps }: { clean: string; gaps: { at?: number; right: boolean }[] }) {
  const by = new Map<number, boolean>();
  for (const g of gaps) if (g.at !== undefined) by.set(g.at, (by.get(g.at) ?? true) && g.right);
  return (
    <p lang="en" className="text-[17px] leading-[2.1]">
      {clean.split(/\s+/).map((w, i) => {
        const ok = by.get(i);
        if (/^[A-Z][A-Za-z]*:$/.test(w)) return <span key={i}>{i > 0 && <br />}<b className="text-base text-muted-foreground">{w}</b> </span>;
        return <span key={i}><span className={cn(ok !== undefined && "rounded px-0.5 font-semibold", ok === true && "bg-success-soft text-success", ok === false && "bg-danger-soft text-danger underline decoration-2 underline-offset-4")}>{w}</span> </span>;
      })}
    </p>
  );
}
