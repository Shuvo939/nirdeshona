"use client";

import { Database, Download, Table2 } from "@/components/icons";
import { saveFile } from "@/lib/browser/zip";
import type { IctLabels } from "@/lib/i18n/ict";
import { cn } from "@/lib/utils";

import type { SqlResult } from "../runner";

type Table = NonNullable<SqlResult["results"]>[number];

function saveCsv(r: Table) {
  const cell = (v: unknown) => (v === null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  saveFile(`\ufeff${[r.columns, ...r.rows].map((x) => x.map(cell).join(",")).join("\n")}`, "result.csv", "text/csv");
}

/** Each statement's result, one under the other. */
export function SqlResults({ results, T, csvLabel = "CSV নামাও" }: { results: Table[]; T: IctLabels["sql"]; csvLabel?: string }) {
  return results.map((r, i) => (
    <div key={i} className="overflow-hidden rounded-2xl border border-border">
      <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-3 py-1 font-mono text-xs text-muted-foreground">
        <p className="min-w-0 flex-1 truncate py-0.5">{r.sql}</p>
        {r.rows.length > 0 && (
          <button type="button" onClick={() => saveCsv(r)} aria-label={csvLabel} title={csvLabel} className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-muted">
            <Download className="size-3.5" />
          </button>
        )}
      </div>
      {r.columns.length ? (
        <div className="nd-scroll-thin max-h-72 overflow-auto">
          <table className="w-full min-w-max text-sm">
            <thead className="sticky top-0 bg-card">
              <tr>
                {r.columns.map((c, k) => (
                  <th key={k} className="px-3 py-1.5 text-left font-mono text-xs">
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
  ));
}

/** The tables there are, with their columns and keys; a tap on one shows its rows. */
export function SqlSchema({ schema, T, onTable, className }: { schema: SqlResult["schema"]; T: IctLabels["sql"]; onTable: (name: string) => void; className?: string }) {
  return (
    <div className={cn("text-sm", className)}>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
        <Database className="size-3.5" /> {T.tables}
      </p>
      {!schema?.length ? (
        <p className="text-xs text-muted-foreground">{T.noTables}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {schema.map((t) => (
            <li key={t.name}>
              <button type="button" onClick={() => onTable(t.name)} className="flex w-full items-center gap-1.5 font-mono text-sm font-bold hover:underline">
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
    </div>
  );
}
