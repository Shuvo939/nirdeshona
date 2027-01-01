"use client";

import { Fragment, useEffect, useRef, type ReactNode } from "react";

/** What the learner typed while a program waited: the text, and how much the program had printed by then. */
export type Typed = { now: number; lines: { at: number; text: string }[] };

/** The output as a terminal shows it: each typed line stands where the program asked for it. */
export function echoed(out: string, lines: Typed["lines"]): ReactNode {
  if (!lines.length) return out;
  const parts: ReactNode[] = [];
  let from = 0;
  lines.forEach((l, i) => {
    parts.push(
      <Fragment key={i}>
        {out.slice(from, l.at)}
        <b className="text-sky-300">{l.text}</b>
        {"\n"}
      </Fragment>,
    );
    from = l.at;
  });
  parts.push(out.slice(from));
  return parts;
}

/** The line a waiting program reads: type, Enter, it goes on. */
export function AskLine({ label, over, onLine, onOver }: { label: string; over: string; onLine: (text: string) => void; onOver: () => void }) {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => box.current?.focus({ preventScroll: false }), []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onLine(box.current?.value ?? "");
      }}
      className="mt-1.5 flex items-center gap-1.5 font-sans"
    >
      <input ref={box} aria-label={label} placeholder={label} enterKeyHint="send" autoCapitalize="off" autoComplete="off" spellCheck={false} className="h-10 min-w-0 flex-1 rounded-lg border border-sky-400/50 bg-ide-deep px-3 font-mono text-base text-white outline-none placeholder:font-sans placeholder:text-sm placeholder:text-white/40 focus:border-sky-300 sm:text-sm" />
      <button type="submit" className="h-10 shrink-0 rounded-lg bg-emerald-600 px-3.5 text-sm font-bold text-white">
        Enter
      </button>
      <button type="button" onClick={onOver} title="Ctrl + D" className="h-10 shrink-0 rounded-lg bg-white/10 px-2.5 text-xs font-semibold text-white/80">
        {over}
      </button>
    </form>
  );
}
