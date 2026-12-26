"use client";

import { Database, Loader2, Play, RotateCcw, Table2 } from "@/components/icons";
import { useCallback, useEffect, useRef, useState } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { SQL_PRESETS } from "@/lib/ict/sql-presets";
import { cn } from "@/lib/utils";

import { CodeEditor } from "../code-editor";
import { SqlSession, type SqlResult } from "../runner";
import { askTutor } from "../tutor-panel";
import { chip, chipRow, LabFrame, useLabUse } from "./shared";

/**
 * Database Lab: SQLite in the browser (its own worker, its own database, never Nirdeshona's).
 * A preset fills the tables; every run shows each statement's result and the current schema.
 */
export function SqlLab({ L, preset: p0 = "students", sql: s0, lesson, onResult, onSql }: { locale: Locale; L: IctLabels; preset?: string; sql?: string; lesson?: string; onResult?: (r: SqlResult, sql: string) => void; onSql?: (sql: string) => void }) {
  const S = L.sql;
  const [preset, setPreset] = useState(p0 in SQL_PRESETS ? p0 : "students");
  const [sql, setSql] = useState(s0 ?? "SELECT * FROM student;");
  const [res, setRes] = useState<SqlResult | null>(null);
  const [busy, setBusy] = useState(false);
  const session = useRef<SqlSession | null>(null);
  const mark = useLabUse();
  const root = useRef<HTMLDivElement>(null);

  const fresh = useCallback(async (p: string) => {
    session.current ??= new SqlSession();
    const r = await session.current.run("", { reset: true, setup: SQL_PRESETS[p]?.sql ?? "" });
    setRes(r.ok ? { ...r, results: [] } : r);
  }, []);
  useEffect(() => {
    // A lesson can hold several labs: each starts its own SQLite only when the reader comes near it.
    const io = new IntersectionObserver(
      (seen) => {
        if (!seen.some((x) => x.isIntersecting)) return;
        io.disconnect();
        if (!session.current) void fresh(preset);
      },
      { rootMargin: "400px" },
    );
    if (root.current) io.observe(root.current);
    return () => {
      io.disconnect();
      session.current?.close();
      session.current = null;
    };
    // The first preset only; later changes go through choose().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = async () => {
    if (busy) return;
    mark();
    setBusy(true);
    session.current ??= new SqlSession();
    const r = await session.current.run(sql);
    setRes(r);
    setBusy(false);
    onResult?.(r, sql);
  };
  const choose = async (p: string) => {
    setPreset(p);
    await fresh(p);
  };

  return (
    <LabFrame>
      <div ref={root} />
      {!(lesson && s0) && (
        <>
          <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{S.preset}</p>
          <div className={cn(chipRow, "mb-3")}>
            {Object.entries(SQL_PRESETS).map(([k, v]) => (
              <button key={k} type="button" onClick={() => choose(k)} className={chip(k === preset)}>
                {v.label}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="flex min-w-0 flex-col gap-2">
          <CodeEditor value={sql} onChange={(v) => (setSql(v), onSql?.(v))} lang="sql" label="SQL" minHeight={s0 ? 60 : 150} onRun={run} />
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={run} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground" title="Ctrl + Enter">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {S.run}
            </button>
            <button type="button" onClick={() => choose(preset)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-muted">
              <RotateCcw className="size-4" /> {S.reset}
            </button>
            {res && !res.ok && (
              <button type="button" onClick={() => askTutor({ mode: "mistake", code: sql, lang: "sql", output: res.error, lesson })} className="inline-flex h-9 items-center rounded-full bg-warning-soft px-3 text-xs font-semibold">
                {L.askMistake}
              </button>
            )}
          </div>
        </div>
        <aside className="rounded-2xl bg-muted/50 p-3 text-sm">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <Database className="size-3.5" /> {S.tables}
          </p>
          {!res?.schema?.length ? (
            <p className="text-xs text-muted-foreground">{S.noTables}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {res.schema.map((t) => (
                <li key={t.name}>
                  <button type="button" onClick={() => setSql(`SELECT * FROM ${t.name};`)} className="flex w-full items-center gap-1.5 font-mono text-sm font-bold hover:underline">
                    <Table2 className="size-3.5" /> {t.name} <span className="ml-auto font-sans text-xs font-normal text-muted-foreground">{S.rows.replace("{n}", String(t.count))}</span>
                  </button>
                  <ul className="mt-0.5 pl-5 font-mono text-xs text-muted-foreground">
                    {t.columns.map((c) => (
                      <li key={c.name}>
                        {c.pk ? "🔑 " : t.fks.some((f) => f.from === c.name) ? "🔗 " : ""}
                        {c.name} <span className="opacity-70">{c.type}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
      <div className="mt-3 flex flex-col gap-3" aria-live="polite">
        {res && !res.ok && <pre className="whitespace-pre-wrap rounded-2xl bg-danger-soft p-3 font-mono text-sm">{res.error}</pre>}
        {res?.results?.map((r, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-border">
            <p className="truncate border-b border-border bg-muted/50 px-3 py-1.5 font-mono text-xs text-muted-foreground">{r.sql}</p>
            {r.columns.length ? (
              <div className="nd-scroll-thin max-h-72 overflow-auto">
                <table className="w-full min-w-max text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr>
                      {r.columns.map((c) => (
                        <th key={c} className="px-3 py-1.5 text-left font-mono text-xs">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {r.rows.map((row, j) => (
                      <tr key={j} className="border-t border-border/60">
                        {row.map((v, k) => (
                          <td key={k} className={cn("px-3 py-1.5", typeof v === "number" && "font-mono")}>
                            {v === null ? <span className="text-muted-foreground">NULL</span> : String(v)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="border-t border-border/60 px-3 py-1 text-xs text-muted-foreground">{S.rows.replace("{n}", String(r.rows.length + (r.more ?? 0)))}</p>
              </div>
            ) : (
              <p className="px-3 py-2 text-sm text-success">
                {S.ok}
                {r.changes ? ` · ${S.changes.replace("{n}", String(r.changes))}` : ""}
              </p>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{S.isolated}</p>
    </LabFrame>
  );
}
