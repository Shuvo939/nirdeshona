"use client";

import { Database, Download, Loader2, Play, RotateCcw, Table2 } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import type { Locale } from "@/lib/i18n/config";
import { SQL_EXPERIMENTS } from "@/lib/ict/playground";
import { SQL_PRESETS } from "@/lib/ict/sql-presets";
import { cn } from "@/lib/utils";

import { CodeEditor } from "../code-editor";
import { SqlSession, type SqlResult } from "../runner";
import { openSathi } from "@/components/help/open-sathi";
import { Bench, useBench, type Experiment } from "@/components/course-kit/bench";
import { QueryBuilder } from "./query-builder";
import { chip, chipRow } from "./shared";

/** `seed` counts up to ask for fresh tables. */
type S = { preset: string; sql: string; seed: number };
type Table = NonNullable<SqlResult["results"]>[number];

function saveCsv(r: Table) {
  const cell = (v: unknown) => (v === null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", [r.columns, ...r.rows].map((x) => x.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  a.download = "result.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

/**
 * Database Lab: SQLite in the browser (its own worker, its own database, never Nirdeshona's).
 * A preset fills the tables; every run shows each statement's result and the current schema. A query can
 * be built by tapping, run live while it is built, and earlier queries come back with a tap.
 */
export function SqlLab({ L, preset: p0 = "students", sql: s0, lesson, onResult, onSql }: { locale: Locale; L: IctLabels; preset?: string; sql?: string; lesson?: string; onResult?: (r: SqlResult, sql: string) => void; onSql?: (sql: string) => void }) {
  const T = L.sql;
  const bench = useBench<S>({ preset: p0 in SQL_PRESETS ? p0 : "students", sql: s0 ?? "SELECT * FROM student;", seed: 0 });
  const { preset, sql, seed } = bench.s;
  const [res, setRes] = useState<SqlResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [near, setNear] = useState(false);
  const [build, setBuild] = useState(false);
  const [past, setPast] = useState<{ sql: string; note: string; ok: boolean }[]>([]);
  const session = useRef<SqlSession | null>(null);
  const turn = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const tell = useRef(onSql);
  const told = useRef(sql);
  useEffect(() => {
    tell.current = onSql;
  });
  useEffect(() => {
    if (told.current === sql) return;
    told.current = sql;
    tell.current?.(sql);
  }, [sql]);

  // A lesson can hold several labs: each starts its own SQLite only when the reader comes near it.
  useEffect(() => {
    const io = new IntersectionObserver((seen) => seen.some((x) => x.isIntersecting) && (io.disconnect(), setNear(true)), { rootMargin: "400px" });
    if (root.current) io.observe(root.current);
    return () => {
      io.disconnect();
      session.current?.close();
      session.current = null;
    };
  }, []);
  // Fresh tables at the start, for another preset, and whenever they are asked for.
  useEffect(() => {
    if (!near) return;
    session.current ??= new SqlSession();
    const n = ++turn.current;
    void session.current.run("", { reset: true, setup: SQL_PRESETS[preset]?.sql ?? "" }).then((r) => {
      if (n !== turn.current) return;
      setBusy(false);
      setRes(r.ok ? { ...r, results: [] } : r);
    });
  }, [near, preset, seed]);

  const run = async (q = sql, live = false) => {
    if (busy && !live) return;
    setBusy(true);
    session.current ??= new SqlSession();
    const n = ++turn.current;
    const r = await session.current.run(q);
    if (n !== turn.current) return;
    setRes((x) => (r.ok ? r : { ...r, schema: r.schema ?? x?.schema }));
    setBusy(false);
    onResult?.(r, q);
    if (live) return;
    const last = r.results?.at(-1);
    setPast((x) => [{ sql: q, ok: r.ok, note: !r.ok ? "ভুল" : last?.columns.length ? T.rows.replace("{n}", String(last.rows.length + (last.more ?? 0))) : T.ok }, ...x.filter((y) => y.sql !== q)].slice(0, 12));
  };
  const experiments: Experiment<S>[] = SQL_EXPERIMENTS.map((e) => ({ title: e.title, ask: e.ask, see: e.see, set: { preset: e.preset, sql: e.sql, seed: seed + 1 } }));

  return (
    <Bench lab="sql" bench={bench} experiments={experiments}>
      <div ref={root} />
      {!(lesson && s0) && (
        <>
          <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{T.preset}</p>
          <div className={cn(chipRow, "mb-3")}>
            {Object.entries(SQL_PRESETS).map(([k, v]) => (
              <button key={k} type="button" onClick={() => bench.set({ preset: k, seed: seed + 1 })} className={chip(k === preset)}>
                {v.label}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="flex min-w-0 flex-col gap-2">
          <CodeEditor value={sql} onChange={(v) => v !== sql && bench.set({ sql: v })} lang="sql" label="SQL" minHeight={s0 ? 60 : 110} onRun={() => void run()} />
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => void run()} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground" title="Ctrl + Enter">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {T.run}
            </button>
            <button type="button" onClick={() => bench.set({ seed: seed + 1 })} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-muted">
              <RotateCcw className="size-4" /> {T.reset}
            </button>
            {!!res?.schema?.length && (
              <button type="button" aria-expanded={build} onClick={() => setBuild((x) => !x)} className={cn("h-9 rounded-full px-3 text-sm font-semibold", build ? "bg-foreground text-background" : "bg-muted")}>
                বেছে বেছে কোয়েরি
              </button>
            )}
            {res && !res.ok && (
              <button type="button" onClick={() => openSathi({ draft: true, mode: "mistake", code: sql, lang: "sql", output: res.error, lesson })} className="inline-flex h-9 items-center rounded-full bg-warning-soft px-3 text-xs font-semibold">
                {L.askMistake}
              </button>
            )}
          </div>
          {build && !!res?.schema?.length && <QueryBuilder schema={res.schema} onQuery={(q) => (bench.set({ sql: q }), void run(q, true))} />}
          {past.length > 0 && (
            <details className="rounded-2xl bg-muted/50 px-3 py-2 text-sm">
              <summary className="cursor-pointer text-xs font-semibold text-muted-foreground">আগের কোয়েরি ({past.length.toLocaleString("bn-BD")})</summary>
              <ul className="mt-1 flex flex-col">
                {past.map((x) => (
                  <li key={x.sql}>
                    <button type="button" onClick={() => bench.set({ sql: x.sql })} className="flex w-full items-center gap-2 py-1.5 text-left hover:underline">
                      <span className="min-w-0 flex-1 truncate font-mono text-xs">{x.sql.replace(/\s+/g, " ")}</span>
                      <span className={cn("shrink-0 text-xs", x.ok ? "text-muted-foreground" : "text-danger")}>{x.note}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
        <aside className="rounded-2xl bg-muted/50 p-3 text-sm">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <Database className="size-3.5" /> {T.tables}
          </p>
          {!res?.schema?.length ? (
            <p className="text-xs text-muted-foreground">{T.noTables}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {res.schema.map((t) => (
                <li key={t.name}>
                  <button type="button" onClick={() => (bench.set({ sql: `SELECT * FROM ${t.name};` }), void run(`SELECT * FROM ${t.name};`))} className="flex w-full items-center gap-1.5 font-mono text-sm font-bold hover:underline">
                    <Table2 className="size-3.5" /> {t.name} <span className="ml-auto font-sans text-xs font-normal text-muted-foreground">{T.rows.replace("{n}", String(t.count))}</span>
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
            <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-3 py-1 font-mono text-xs text-muted-foreground">
              <p className="min-w-0 flex-1 truncate py-0.5">{r.sql}</p>
              {r.rows.length > 0 && (
                <button type="button" onClick={() => saveCsv(r)} aria-label="CSV নামাও" title="CSV নামাও" className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-muted">
                  <Download className="size-3.5" />
                </button>
              )}
            </div>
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
                <p className="border-t border-border/60 px-3 py-1 text-xs text-muted-foreground">{T.rows.replace("{n}", String(r.rows.length + (r.more ?? 0)))}</p>
              </div>
            ) : (
              <p className="px-3 py-2 text-sm text-success">
                {T.ok}
                {r.changes ? ` · ${T.changes.replace("{n}", String(r.changes))}` : ""}
              </p>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{T.isolated}</p>
    </Bench>
  );
}
