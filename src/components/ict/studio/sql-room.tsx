"use client";

import { useEffect, useRef, useState } from "react";

import { Table2 } from "@/components/icons";
import { toast } from "@/components/community/toast";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import type { StudioText } from "@/lib/i18n/ict-studio";
import { csvToSql, freeName, sqlBefore } from "@/lib/ict/studio";

import type { EditorHandle } from "../code-editor";
import { QueryBuilder } from "../labs/query-builder";
import { SqlResults, SqlSchema } from "../labs/sql-parts";
import { noteActivity, SqlSession, type SqlResult } from "../runner";
import { StudioFrame } from "./frame";
import { fits } from "./side";
import type { ProjectStore } from "./use-project";

/** SQL: each run starts a new database, prepares it with the files above, then runs the open one. */
export function SqlRoom({ locale, L, T, S }: { locale: Locale; L: IctLabels; T: StudioText; S: ProjectStore }) {
  const editor = useRef<EditorHandle | null>(null);
  const session = useRef<SqlSession | null>(null);
  const turn = useRef(0);
  const [tab, setTab] = useState("result");
  const [res, setRes] = useState<SqlResult | null>(null);
  const [peek, setPeek] = useState<{ name: string; r: SqlResult } | null>(null);
  const [built, setBuilt] = useState<{ sql: string; r: SqlResult | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const csv = useRef<HTMLInputElement>(null);
  useEffect(
    () => () => {
      session.current?.close();
      session.current = null;
    },
    [],
  );
  const db = () => (session.current ??= new SqlSession());

  const run = async () => {
    const n = ++turn.current;
    setBusy(true);
    setPeek(null);
    setBuilt(null);
    const before = sqlBefore(S.files, S.active);
    let r = await db().run("", { reset: true });
    if (r.ok && before) {
      r = await db().run(before);
      if (!r.ok) r = { ...r, error: `${T.earlier}${r.error}` };
    }
    if (r.ok) r = await db().run(S.file?.code ?? "");
    if (n !== turn.current) return;
    setRes(r);
    setBusy(false);
    noteActivity("run");
  };
  const look = async (name: string) => setPeek({ name, r: await db().run(`SELECT * FROM "${name.replace(/"/g, '""')}";`) });
  const fromCsv = async (f: File | undefined) => {
    if (csv.current) csv.current.value = "";
    if (!f) return;
    const made = f.size > 3_000_000 ? null : csvToSql(f.name, await f.text());
    if (!made) return toast(T.csvBad, 5000);
    const base = /^\w+$/.test(made.table) ? made.table : "table";
    const name = S.files.some((x) => x.name === `${base}.sql`) ? freeName("sql", S.files, base) : `${base}.sql`;
    // Above the rest, so that the open file finds its table.
    const files = [{ name, code: made.sql }, ...S.files];
    if (!fits(files, T)) return;
    S.setFiles(files);
    toast([T.csvDone.replace("{table}", made.table).replace("{n}", formatNumber(made.rows, locale)), made.left ? T.csvLeft.replace("{n}", formatNumber(made.left, locale)) : ""].filter(Boolean).join(" "), 5000);
  };
  const said = res?.error ?? (res?.results ?? []).map((r) => `${r.sql}\n${r.columns.join(" | ")}\n${r.rows.slice(0, 10).map((x) => x.join(" | ")).join("\n")}`).join("\n\n");

  return (
    <StudioFrame
      locale={locale}
      L={L}
      T={T}
      S={S}
      editor={editor}
      room={{
        tabs: [
          { id: "result", label: T.result, dot: res?.ok === false },
          { id: "tables", label: `${T.tables}${res?.schema?.length ? ` · ${formatNumber(res.schema.length, locale)}` : ""}` },
          { id: "build", label: T.build },
        ],
        tab,
        setTab,
        after: "result",
        busy,
        run: () => void run(),
        stop: () => {
          turn.current++;
          session.current?.close();
          setBusy(false);
        },
        said: { output: said, wrong: res?.ok === false },
        files: (
          <>
            <button type="button" onClick={() => csv.current?.click()} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-muted px-3 text-[13px] font-semibold hover:bg-foreground/10">
              <Table2 className="size-4" /> {T.csv}
            </button>
            <input ref={csv} type="file" hidden accept=".csv,text/csv" onChange={(e) => void fromCsv(e.target.files?.[0])} />
          </>
        ),
        view: () => (
          <div className="flex flex-col gap-3 p-3" aria-live="polite">
            {tab === "result" && (
              <>
                {!res && <p className="p-1 text-sm text-muted-foreground">{T.sqlEmpty}</p>}
                {res?.results && <SqlResults results={res.results} T={L.sql} csvLabel={T.csvOut} />}
                {res && !res.ok && <pre className="whitespace-pre-wrap rounded-2xl bg-danger-soft p-3 font-mono text-sm">{res.error}</pre>}
              </>
            )}
            {tab === "tables" && (
              <>
                {res?.schema?.length ? <SqlSchema schema={res.schema} T={L.sql} onTable={(n) => void look(n)} /> : <p className="p-1 text-sm text-muted-foreground">{T.noTables}</p>}
                {peek?.r.results && <SqlResults results={peek.r.results} T={L.sql} csvLabel={T.csvOut} />}
              </>
            )}
            {tab === "build" &&
              (res?.schema?.length ? (
                <>
                  <QueryBuilder
                    schema={res.schema}
                    onQuery={(sql) => {
                      setBuilt((b) => ({ sql, r: b?.r ?? null }));
                      void db()
                        .run(sql)
                        .then((r) => setBuilt((b) => (b?.sql === sql ? { sql, r } : b)));
                    }}
                  />
                  {built && (
                    <>
                      <div className="flex items-start gap-2 rounded-2xl border border-border p-3">
                        <pre className="min-w-0 flex-1 whitespace-pre-wrap font-mono text-sm">{built.sql}</pre>
                        <button type="button" onClick={() => S.file && (S.setCode(S.file.name, `${S.file.code.trimEnd()}\n\n${built.sql}\n`), toast(T.done))} className="h-9 shrink-0 rounded-full bg-foreground px-3 text-xs font-semibold text-background">
                          {T.put}
                        </button>
                      </div>
                      {built.r?.results && <SqlResults results={built.r.results} T={L.sql} csvLabel={T.csvOut} />}
                    </>
                  )}
                </>
              ) : (
                <p className="p-1 text-sm text-muted-foreground">{T.noTables}</p>
              ))}
          </div>
        ),
      }}
    />
  );
}
