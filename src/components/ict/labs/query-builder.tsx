"use client";

import { useState } from "react";

import { Plus, X } from "@/components/icons";
import { buildQuery, OPS, type Query } from "@/lib/ict/tune";
import { cn } from "@/lib/utils";

import type { SqlResult } from "../runner";
import { label } from "@/components/course-kit/bench";
import { chip, chipRow } from "./shared";

const box = "h-10 min-w-0 rounded-xl border border-border bg-card px-2 text-sm outline-none focus:border-foreground/30";

/** Tap a table, its columns, conditions and an order: the SELECT writes itself and its result follows at once. */
export function QueryBuilder({ schema, onQuery }: { schema: NonNullable<SqlResult["schema"]>; onQuery: (sql: string) => void }) {
  const blank = (table: string): Query => ({ table, cols: [], where: [], sort: "", desc: false, distinct: false });
  const [q0, setQ] = useState<Query>(() => blank(schema[0].name));
  // The table may have been dropped or the database changed meanwhile.
  const t = schema.find((x) => x.name === q0.table) ?? schema[0];
  const has = (c: string) => t.columns.some((x) => x.name === c);
  const q: Query = t.name === q0.table ? { ...q0, cols: q0.cols.filter(has), where: q0.where.filter((w) => has(w.col)), sort: has(q0.sort) ? q0.sort : "" } : blank(t.name);
  const numeric = (c: string) => /INT|REAL|NUM|DEC|FLOAT|DOUBLE/i.test(t.columns.find((x) => x.name === c)?.type ?? "");
  const change = (p: Partial<Query>) => {
    const n = { ...q, ...p };
    setQ(n);
    onQuery(buildQuery(n, numeric));
  };
  const cond = (i: number, p: Partial<Query["where"][number]>) => change({ where: q.where.map((w, j) => (j === i ? { ...w, ...p } : w)) });
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-muted/50 p-3">
      {schema.length > 1 && (
        <div>
          <span className={label}>কোন টেবিল (FROM)</span>
          <div className={chipRow}>
            {schema.map((x) => (
              <button key={x.name} type="button" onClick={() => change(blank(x.name))} className={cn(chip(x.name === t.name), "font-mono", x.name !== t.name && "bg-card")}>
                {x.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <span className={label}>কোন কলাম (SELECT)। কিছু না বাছলে সব</span>
        <div className={chipRow}>
          {t.columns.map((c) => {
            const on = q.cols.includes(c.name);
            return (
              <button key={c.name} type="button" aria-pressed={on} onClick={() => change({ cols: on ? q.cols.filter((x) => x !== c.name) : [...q.cols, c.name] })} className={cn(chip(on), "font-mono", !on && "bg-card")}>
                {c.name}
              </button>
            );
          })}
        </div>
        <label className="mt-1.5 inline-flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={q.distinct} onChange={(e) => change({ distinct: e.target.checked })} className="size-4 accent-foreground" /> একই সারি একবার (DISTINCT)
        </label>
      </div>
      <div className="flex flex-col gap-2">
        <span className={cn(label, "mb-0")}>কোন সারি (WHERE)</span>
        {q.where.map((w, i) => (
          <div key={i} className="flex flex-wrap items-center gap-1.5">
            {i > 0 && (
              <button type="button" onClick={() => cond(i, { and: w.and === "OR" ? "AND" : "OR" })} className="h-10 rounded-xl bg-foreground px-2.5 font-mono text-xs font-bold text-background" title="AND / OR">
                {w.and ?? "AND"}
              </button>
            )}
            <select value={w.col} onChange={(e) => cond(i, { col: e.target.value })} aria-label="কলাম" className={cn(box, "font-mono")}>
              {t.columns.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
            <select value={w.op} onChange={(e) => cond(i, { op: e.target.value })} aria-label="তুলনা" className={cn(box, "font-mono")}>
              {OPS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            {w.op !== "IS NULL" && <input value={w.value} onChange={(e) => cond(i, { value: e.target.value })} aria-label="মান" placeholder={w.op === "BETWEEN" ? "60, 80" : w.op === "LIKE" ? "র%" : "মান"} className={cn(box, "w-24 flex-1")} />}
            <button type="button" onClick={() => change({ where: q.where.filter((_, j) => j !== i) })} aria-label="শর্ত বাদ" className="grid size-9 place-items-center rounded-full hover:bg-muted">
              <X className="size-4" />
            </button>
          </div>
        ))}
        {q.where.length < 4 && (
          <button type="button" onClick={() => change({ where: [...q.where, { col: t.columns[0].name, op: "=", value: "" }] })} className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-card px-3 text-sm font-semibold">
            <Plus className="size-4" /> শর্ত
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-end gap-1.5">
        <label>
          <span className={label}>কীসে সাজাবে (ORDER BY)</span>
          <select value={q.sort} onChange={(e) => change({ sort: e.target.value })} className={cn(box, "font-mono")}>
            <option value="">—</option>
            {t.columns.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        {q.sort && (
          <button type="button" onClick={() => change({ desc: !q.desc })} className="h-10 rounded-xl bg-card px-3 text-sm font-semibold">
            {q.desc ? "বড় থেকে ছোট" : "ছোট থেকে বড়"}
          </button>
        )}
      </div>
    </div>
  );
}
