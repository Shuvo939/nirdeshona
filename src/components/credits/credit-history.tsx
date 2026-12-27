"use client";

import { useState } from "react";

import Link from "@/components/ui/link";
import type { LedgerRow } from "@/lib/credits";
import { ACTIONS, isAction } from "@/lib/credits/rules";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { cn } from "@/lib/utils";

type Page = { page: number; hasNext: boolean; rows: LedgerRow[] };
type Only = "all" | "use" | "add";

/** Where a row's result can be opened again, when it is kept. */
function resultOf(r: LedgerRow, lang: Locale): string | null {
  const [kind, id] = (r.ref ?? "").split(":");
  if (kind === "attempt" && id) return `/${lang}/exams/attempt/${id}`;
  if (r.kind !== "use") return null;
  return r.action === "summary" ? `/${lang}/dashboard/notes` : r.action === "coach" ? `/${lang}/study/coach` : null;
}

/** Every credit added, used, given back or expired: newest first, 20 a page. */
export function CreditHistory({ first, lang }: { first: Page; lang: Locale }) {
  const T = creditText(lang);
  const [data, setData] = useState(first);
  const [only, setOnly] = useState<Only>("all");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const n = (v: number) => formatNumber(v, lang);

  async function load(page: number, next: Only) {
    setBusy(true);
    setFailed(false);
    setOnly(next);
    const r = await fetch(`/api/credits?page=${page}${next === "all" ? "" : `&only=${next}`}`).then((x) => (x.ok ? (x.json() as Promise<Page>) : null)).catch(() => null);
    if (r) setData(r);
    else setFailed(true);
    setBusy(false);
  }

  return (
    <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{T.history}</h2>
        <div className="flex gap-1 rounded-full bg-muted p-1" role="group" aria-label={T.history}>
          {(["all", "use", "add"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={only === k} disabled={busy} onClick={() => void load(1, k)} className={cn("h-8 rounded-full px-3 text-xs font-semibold", only === k ? "bg-card shadow-soft" : "text-muted-foreground")}>
              {k === "all" ? T.all : k === "use" ? T.onlyUse : T.onlyAdd}
            </button>
          ))}
        </div>
      </div>
      {failed && (
        <p role="alert" className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-muted px-4 py-3 text-sm">
          {T.failed}
          <button type="button" onClick={() => void load(data.page, only)} className="shrink-0 font-semibold underline">
            {T.retry}
          </button>
        </p>
      )}
      {data.rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{T.emptyHistory}</p>
      ) : (
        <ul className={cn("mt-3 divide-y divide-border", busy && "opacity-60")} aria-busy={busy}>
          {data.rows.map((r) => {
            const to = resultOf(r, lang);
            const row = (
              <span className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block font-medium">
                    {r.kind !== "use" && r.kind !== "refund" ? T.kinds[r.kind] : r.action && isAction(r.action) ? `${r.kind === "refund" ? `${T.kinds.refund}: ` : ""}${ACTIONS[r.action][lang]}` : T.kinds[r.kind]}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(r.at, lang, true)}
                    {to && <span className="font-semibold text-foreground">, {T.open}</span>}
                  </span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className={cn("block font-semibold", r.delta > 0 && "text-success")}>
                    {r.delta > 0 ? "+" : "−"}
                    {n(Math.abs(r.delta))}
                  </span>
                  <span className="text-xs text-muted-foreground">{T.after.replace("{n}", n(r.balance))}</span>
                </span>
              </span>
            );
            return <li key={r.id}>{to ? <Link href={to} className="block rounded-xl transition hover:bg-muted/50">{row}</Link> : row}</li>;
          })}
        </ul>
      )}
      {(data.page > 1 || data.hasNext) && (
        <div className="mt-3 flex justify-between gap-3">
          <button type="button" disabled={busy || data.page === 1} onClick={() => void load(data.page - 1, only)} className="h-10 rounded-full border border-border px-5 text-sm font-semibold disabled:opacity-40">
            {T.newer}
          </button>
          <button type="button" disabled={busy || !data.hasNext} onClick={() => void load(data.page + 1, only)} className="h-10 rounded-full border border-border px-5 text-sm font-semibold disabled:opacity-40">
            {T.older}
          </button>
        </div>
      )}
    </section>
  );
}
