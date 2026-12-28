"use client";

import { BadgeCheck, Flag } from "@/components/icons";

import Link from "@/components/ui/link";
import { useState } from "react";

import { bulkQuestions } from "@/app/actions/exams";

import { BulkList } from "./bulk-select";
import { Badge, Table } from "./ui";

export type QuestionRow = { id: string; stem: string; parts: number; typeLabel: string; evaluation: string; level: string | null; subject: string | null; totalMarks: number; status: string; reports?: number; pastPaper?: boolean };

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
          { label: "To review", run: run("review") },
          { label: "Draft", run: run("draft") },
          { label: "Reject", run: run("rejected") },
          { label: "Retire", run: run("retired") },
          { label: "Delete", run: run("delete"), danger: true },
        ]}
      >
        {({ selected, toggle }) => (
          <Table head={["", "Question", "Type", "Level · Subject", "Marks", "Status"]}>
            {rows.map((r) => (
              <tr key={r.id} className={selected.has(r.id) ? "bg-secondary/50" : "hover:bg-muted/40"}>
                <td data-pick className="w-10 px-3 py-3">
                  <input type="checkbox" aria-label="select" className="size-4 accent-[var(--primary)]" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                </td>
                <td data-main className="max-w-md px-4 py-3">
                  <Link href={`${base}/${r.id}`} className="line-clamp-2 font-medium leading-relaxed hover:text-primary">
                    {r.stem}
                  </Link>
                  {(r.parts > 0 || !!r.reports || r.pastPaper) && (
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      {r.parts > 0 && <span>{r.parts} parts</span>}
                      {r.pastPaper && (
                        <span className="inline-flex items-center gap-1 text-success">
                          <BadgeCheck className="size-3.5" /> past paper
                        </span>
                      )}
                      {!!r.reports && (
                        <span className="inline-flex items-center gap-1 font-semibold text-danger">
                          <Flag className="size-3.5" /> {r.reports} report{r.reports > 1 ? "s" : ""}
                        </span>
                      )}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-xs">
                  {r.typeLabel}
                  <br className="max-sm:hidden" />
                  <span className="text-muted-foreground max-sm:ml-1">{r.evaluation}</span>
                </td>
                <td className="px-4 py-3 text-xs">
                  {r.level ?? "—"}
                  <br className="max-sm:hidden" />
                  <span className="max-sm:ml-1">{r.subject ?? ""}</span>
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
