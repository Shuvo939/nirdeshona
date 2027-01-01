"use client";

import { useEffect, useMemo, useState } from "react";

import { Loader2, Search } from "@/components/icons";
import { M } from "@/components/course-kit/maths-text";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { StudioText } from "@/lib/i18n/ict-studio";
import { findSamples, parseSamples, type CodeSample } from "@/lib/ict/samples";
import type { ProjectKind } from "@/lib/ict/studio";
import { cn } from "@/lib/utils";

const got: Partial<Record<ProjectKind, Promise<CodeSample[]>>> = {};
/** A language's samples, fetched once a visit; a failed try is made again the next time. */
function load(kind: ProjectKind): Promise<CodeSample[]> {
  return (got[kind] ??= fetch(`/code-samples/${kind}.txt`)
    .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then((t) => parseSamples(kind, t))
    .catch((e) => {
      delete got[kind];
      throw e;
    }));
}

/** Samples of a language: search, topics, and one opened at a time with its code and something to try. */
export function SamplesList({ kind, locale, T, action, onPick, busy, grid }: { kind: ProjectKind; locale: Locale; T: StudioText; /** What picking one is called. */ action: string; onPick: (s: CodeSample) => void; busy?: boolean; /** Side by side where there is room. */ grid?: boolean }) {
  const [have, setHave] = useState<{ kind: ProjectKind; list: CodeSample[] | null; failed?: boolean }>({ kind, list: null });
  const [round, setRound] = useState(0);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    let dead = false;
    load(kind).then(
      (list) => !dead && (setHave({ kind, list }), setGroup(""), setOpen(null)),
      () => !dead && setHave({ kind, list: null, failed: true }),
    );
    return () => {
      dead = true;
    };
  }, [kind, round]);
  const list = have.kind === kind ? have.list : null;
  const name = (s: CodeSample) => (locale === "bn" ? s.title : s.titleEn);
  const topic = (s: CodeSample) => (locale === "bn" ? s.group : s.groupEn);
  const groups = useMemo(() => [...new Map((list ?? []).map((s) => [s.group, s])).values()], [list]);
  const shown = useMemo(() => findSamples(list ?? [], q).filter((s) => !group || q || s.group === group), [list, q, group]);
  const few = grid && !all && !q && !group ? shown.slice(0, 8) : shown;
  if (!list)
    return have.kind === kind && have.failed ? (
      <p className="py-3 text-sm text-muted-foreground">
        {T.samplesFailed}{" "}
        <button type="button" onClick={() => setRound((n) => n + 1)} className="font-semibold text-foreground underline">
          {T.retry}
        </button>
      </p>
    ) : (
      <Loader2 className="my-3 size-5 animate-spin text-muted-foreground" />
    );
  return (
    <div className="flex flex-col gap-3">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.searchSamples} aria-label={T.searchSamples} className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-foreground/30" />
      </label>
      {!q && groups.length > 1 && (
        <div className={cn("flex gap-1.5", grid ? "flex-wrap" : "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden")}>
          {[null, ...groups].map((g) => (
            <button key={g?.group ?? ""} type="button" aria-pressed={group === (g?.group ?? "")} onClick={() => setGroup(g?.group ?? "")} className={cn("h-8 shrink-0 whitespace-nowrap rounded-full px-3 text-xs font-semibold", group === (g?.group ?? "") ? "bg-foreground text-background" : "bg-muted")}>
              {g ? topic(g) : `${T.allKinds} (${formatNumber(list.length, locale)})`}
            </button>
          ))}
        </div>
      )}
      {!shown.length && <p className="text-sm text-muted-foreground">{T.noSamples}</p>}
      <ul className={cn("grid items-start gap-2", grid && "sm:grid-cols-2")}>
        {few.map((s) => (
          <li key={s.id} className={cn("min-w-0 rounded-2xl border border-border", open === s.id && "bg-muted/40", grid && open === s.id && "sm:col-span-2")}>
            <button type="button" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} className="flex w-full flex-col px-3.5 py-2.5 text-left">
              <span className="text-sm font-semibold">{name(s)}</span>
              <span className="text-xs text-muted-foreground">{topic(s)}</span>
            </button>
            {open === s.id && (
              <div className="flex flex-col gap-2.5 px-3.5 pb-3.5">
                <pre className="nd-scroll-thin max-h-56 overflow-auto rounded-xl bg-background p-3 font-mono text-xs leading-relaxed">{s.files[0].code}</pre>
                {s.ask && locale === "bn" && (
                  <p className="text-sm leading-relaxed">
                    <b>{T.tryThis}:</b> <M>{s.ask}</M>
                  </p>
                )}
                <button type="button" disabled={busy} onClick={() => onPick(s)} className="inline-flex h-10 w-fit items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-60">
                  {busy && <Loader2 className="size-4 animate-spin" />} {action}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {few.length < shown.length && (
        <button type="button" onClick={() => setAll(true)} className="h-10 w-fit rounded-full bg-muted px-4 text-sm font-semibold">
          {T.more.replace("{n}", formatNumber(shown.length - few.length, locale))}
        </button>
      )}
    </div>
  );
}
