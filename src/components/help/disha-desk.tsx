"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ArrowLeft, History, LoaderCircle, RotateCcw, X } from "@/components/icons";
import { ToolNavCtx, type ToolNav } from "@/components/study/kit/nav";
import { ToolIcon } from "@/components/study/kit/tool-icon";
import type { Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import type { DeskData } from "@/lib/study/desk";
import { deskOf, TOOLS, type DeskTool } from "@/lib/study/tools";
import { cn, href } from "@/lib/utils";

const ToolView = dynamic(() => import("@/components/study/kit/tool-view").then((m) => m.ToolView), { ssr: false });
const HistorySheet = dynamic(() => import("@/components/study/kit/history").then((m) => m.HistorySheet), { ssr: false });

/** A tool open beside the talk. `n` changes each time one is opened, so it starts afresh. */
export type Desk = { tool: DeskTool; search: string; n: number };

/**
 * The work place beside Disha: a study tool, whole, in the chat itself. Wide enough, the talk stays at its
 * left; otherwise it covers the talk and "back" returns to it.
 */
export function DishaDesk({ lang, desk, who, onOpen, onStay, onLeave, onClose, className }: { lang: Locale; desk: Desk; /** Whose data it is: another account asks again. */ who: string | null; onOpen: (tool: DeskTool, search: string) => void; /** The same tool, looking at something else. */ onStay: (search: string) => void; onLeave: (to: string) => void; onClose: () => void; className?: string }) {
  const T = dishaText(lang).desk;
  const { tool, search, n } = desk;
  const [got, setGot] = useState<{ n: number; data: DeskData } | null>(null);
  const [failed, setFailed] = useState(false);
  const [again, setAgain] = useState(0);
  const [past, setPast] = useState(false);

  useEffect(() => {
    const stop = new AbortController();
    const q = new URLSearchParams(search);
    const ask = new URLSearchParams({ tool, lang });
    for (const k of ["run", "d"]) if (q.get(k)) ask.set(k, q.get(k)!);
    fetch(`/api/study/desk?${ask}`, { cache: "no-store", signal: stop.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const data = (await r.json()) as DeskData;
        if (stop.signal.aborted) return;
        setGot({ n, data });
        setFailed(false);
      })
      .catch(() => !stop.signal.aborted && setFailed(true));
    return () => stop.abort();
  }, [tool, search, n, lang, who, again]);

  const data = got?.n === n ? got.data : null;
  const refresh = useCallback(() => setAgain((v) => v + 1), []);
  const run = new URLSearchParams(search).get("run");
  const nav = useMemo<ToolNav>(() => {
    const go = (to: string, stay: boolean) => {
      const at = deskOf(to);
      if (!at) return onLeave(to);
      if (stay && at.tool === tool) return onStay(at.search);
      onOpen(at.tool, at.search);
    };
    return { push: (to) => go(to, false), replace: (to) => go(to, true), refresh, run };
  }, [tool, run, refresh, onOpen, onStay, onLeave]);

  const btn = "grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";
  const kept = data && "keeps" in data && who ? data : null;
  return (
    <section aria-label={T.names[tool]} data-disha-desk={tool} className={cn("flex min-h-0 min-w-0 flex-col bg-canvas [--tab-bar:0.5rem]", className)}>
      <header className="flex shrink-0 items-center gap-2.5 border-b border-border bg-card px-2 py-1.5 sm:px-3">
        <button type="button" onClick={onClose} aria-label={T.back} title={T.back} className={cn(btn, "@6xl/disha:hidden")}>
          <ArrowLeft className="size-5" />
        </button>
        <ToolIcon tool={tool} className="size-9 rounded-xl @max-6xl/disha:hidden" />
        <h2 className="min-w-0 flex-1 truncate text-base font-bold">{T.names[tool]}</h2>
        {kept && (
          <button type="button" onClick={() => setPast(true)} aria-label={T.past} title={T.past} className={btn} data-tool-history>
            <History className="size-[18px]" />
          </button>
        )}
        <button type="button" onClick={onClose} aria-label={T.close} title={T.close} className={cn(btn, "@max-6xl/disha:hidden")}>
          <X className="size-[18px]" />
        </button>
      </header>
      <div key={n} className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 sm:py-4">
        {data ? (
          <ToolNavCtx.Provider value={nav}>
            <ToolView data={data} />
          </ToolNavCtx.Provider>
        ) : failed ? (
          <div className="mx-auto mt-10 flex max-w-sm flex-col items-center gap-3 text-center">
            <p role="alert" className="text-sm">
              {T.failed}
            </p>
            <button type="button" onClick={() => (setFailed(false), refresh())} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background">
              <RotateCcw className="size-4" /> {T.again}
            </button>
          </div>
        ) : (
          <div role="status" aria-label={T.loading} className="grid h-40 place-items-center">
            <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>
      {past && kept && (
        <ToolNavCtx.Provider value={nav}>
          <HistorySheet lang={lang} tool={kept.tool} path={href(lang, TOOLS[tool].path)} keeps={kept.keeps} onClose={() => setPast(false)} />
        </ToolNavCtx.Provider>
      )}
    </section>
  );
}
