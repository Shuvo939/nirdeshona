"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { LoaderCircle } from "@/components/icons";
import { ownHeaders, sawOwn } from "@/lib/browser/own-ai";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";

/** One request to a tool at a time. "stopped": they didn't want to wait (the result still lands in their history). */
export function useAsk<R>(url: string) {
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const ask = useCallback(
    async (body: unknown, /** The price beside the button. */ cost?: number): Promise<{ status: number; body: R } | "stopped" | null> => {
      const c = new AbortController();
      abort.current = c;
      setBusy(true);
      try {
        const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...ownHeaders(cost) }, body: JSON.stringify(body), signal: c.signal });
        const got = (await res.json().catch(() => ({}))) as R;
        if (res.ok) sawOwn(url, (got as { own?: boolean }).own);
        return { status: res.status, body: got };
      } catch {
        return c.signal.aborted ? "stopped" : null;
      } finally {
        setBusy(false);
      }
    },
    [url],
  );
  return { busy, ask, stop: () => abort.current?.abort() };
}

/** While the AI works: what it is doing, how long it has been, and a way out. No made-up percentage. */
export function Waiting({ lang, what, onStop }: { lang: Locale; what: string; onStop: () => void }) {
  const T = toolText(lang);
  const [s, setS] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const from = Date.now();
    const t = window.setInterval(() => setS(Math.floor((Date.now() - from) / 1000)), 1000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div ref={box} className="flex flex-col items-center gap-3 rounded-3xl bg-card px-5 py-10 text-center shadow-soft" data-waiting>
      <LoaderCircle className="size-8 animate-spin text-muted-foreground" />
      <p role="status" className="font-semibold">
        {what}
      </p>
      <p className="text-sm tabular-nums text-muted-foreground">{T.waiting.replace("{s}", formatNumber(s, lang))}</p>
      <button type="button" onClick={onStop} className="mt-1 h-11 rounded-full bg-muted px-5 text-sm font-semibold hover:bg-border/70">
        {T.stop}
      </button>
    </div>
  );
}
