"use client";

import Link from "@/components/ui/link";
import { useState } from "react";

import { bulkQuestions } from "@/app/actions/exams";

import { BulkList } from "./bulk-select";
import { Badge, Table } from "./ui";

export type QuestionRow = { id: string; stem: string; parts: number; typeLabel: string; evaluation: string; level: string | null; subject: string | null; totalMarks: number; status: string };

export function QuestionList({ rows, base }: { rows: QuestionRow[]; base: string }) {
  const [note, setNote] = useState<string | null>(null);
  const run = (op: Parameters<typeof bulkQuestions>[1]) => async (ids: string[]) => {
    const r = await bulkQuestions(ids, op);
    setNote(r?.error ?? null);
  };
  return (
    <>
      {note && <p className="mb-3 rounded-2xl bg-warning-soft px-4 py-2 text-sm text-warning">{note}</p>}
      <BulkList
        ids={rows.map((r) => r.id)}
        actions={[
          { label: "Activate", run: run("active") },
          { label: "Draft", run: run("draft") },
          { label: "Retire", run: run("retired") },
          { label: "Delete", run: run("delete"), danger: true },
        ]}
      >
        {({ selected, toggle }) => (
          <Table head={["", "Question", "Type", "Level · Subject", "Marks", "Status"]}>
            {rows.map((r) => (
              <tr key={r.id} className={selected.has(r.id) ? "bg-secondary/50" : "hover:bg-muted/40"}>
                <td className="w-10 px-3 py-3">
                  <input type="checkbox" aria-label="select" className="size-4 accent-[var(--primary)]" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                </td>
                <td className="max-w-md px-4 py-3">
                  <Link href={`${base}/${r.id}`} className="line-clamp-2 font-medium hover:text-primary">
                    {r.stem}
                  </Link>
                  {r.parts > 0 && <p className="text-xs text-muted-foreground">{r.parts} parts</p>}
                </td>
                <td className="px-4 py-3 text-xs">
                  {r.typeLabel}
                  <br />
                  <span className="text-muted-foreground">{r.evaluation}</span>
                </td>
                <td className="px-4 py-3 text-xs">
                  {r.level ?? "—"}
                  <br />
                  {r.subject ?? ""}
                </td>
                <td className="px-4 py-3 tabular-nums">{r.totalMarks}</td>
                <td className="px-4 py-3">
                  <Badge value={r.status} />
                </td>
              </tr>
            ))}
          </Table>
        )}
      </BulkList>
    </>
  );
}
