"use client";

import { CheckCircle2, Flag, History, XCircle } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { updateReports } from "@/app/actions/reports";
import type { QuestionSnapshot } from "@/lib/db/schema";

import { btnGhost, Card, input } from "./ui";

const when = (d: Date | string) => new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const plain = (s: string) => s.replace(/[#*_>`]/g, "").trim();

/** Readers' "something is wrong with this question" reports, settled from the question itself (editor+). */
export function QuestionReports({ questionId, reports, canResolve }: { questionId: string; reports: { id: string; reason: string; note: string | null; status: string; createdAt: Date }[]; canResolve: boolean }) {
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!reports.length) return null;
  const settle = (to: "resolved" | "dismissed") =>
    start(async () => {
      const target = [{ type: "question", id: questionId }];
      await updateReports(target, "open", to, note);
      await updateReports(target, "reviewing", to, note);
      setNote("");
      router.refresh();
    });
  return (
    <Card className="flex flex-col gap-3 ring-1 ring-danger/30">
      <p className="flex items-center gap-2 text-sm font-semibold text-danger">
        <Flag className="size-4" /> {reports.length} open report{reports.length > 1 ? "s" : ""} from readers
      </p>
      <ul className="flex flex-col gap-2 text-sm">
        {reports.map((r) => (
          <li key={r.id} className="rounded-xl bg-muted/60 p-2.5">
            <span className="font-medium">{r.reason.replace(/_/g, " ")}</span>
            {r.note && <p className="mt-0.5 whitespace-pre-wrap text-muted-foreground">{r.note}</p>}
            <p className="mt-1 text-xs text-muted-foreground">{when(r.createdAt)}</p>
          </li>
        ))}
      </ul>
      {canResolve ? (
        <div className="flex flex-col gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="What was done (optional)" className={input} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGhost} disabled={pending} onClick={() => settle("resolved")}>
              <CheckCircle2 className="size-4" /> Fixed — resolve
            </button>
            <button type="button" className={btnGhost} disabled={pending} onClick={() => settle("dismissed")}>
              <XCircle className="size-4" /> Nothing wrong — dismiss
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Fix the question and save; an editor closes the reports.</p>
      )}
    </Card>
  );
}

/** Earlier versions of the question, newest first. */
export function QuestionHistory({ revisions }: { revisions: { id: string; version: number; snapshot: QuestionSnapshot; reason: string | null; createdAt: Date; by: string | null }[] }) {
  if (!revisions.length) return null;
  return (
    <Card className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <History className="size-4 text-muted-foreground" /> Edit history
      </p>
      <ol className="flex flex-col gap-2">
        {revisions.map((r) => {
          const q = r.snapshot.question as { stem?: string; status?: string; explanation?: string | null };
          const accepted = (r.snapshot.key?.accepted as string[] | undefined) ?? [];
          const numeric = r.snapshot.key?.numericValue as number | null | undefined;
          return (
            <li key={r.id}>
              <details className="rounded-xl bg-muted/50 p-2.5 text-sm">
                <summary className="cursor-pointer">
                  <span className="font-medium">Before change {r.version}</span>
                  <span className="text-muted-foreground"> · {r.by ?? "someone"} · {when(r.createdAt)}</span>
                  {r.reason && <span className="block text-xs text-muted-foreground">“{r.reason}”</span>}
                </summary>
                <div className="mt-2 flex flex-col gap-1.5">
                  <p className="whitespace-pre-wrap">{plain(q.stem ?? "")}</p>
                  {r.snapshot.options.length > 0 && (
                    <ul className="flex flex-col gap-0.5 text-xs">
                      {r.snapshot.options.map((o, i) => (
                        <li key={i} className={o.isCorrect ? "font-semibold text-success" : "text-muted-foreground"}>
                          {o.isCorrect ? "✓" : "·"} {o.text}
                          {o.matchKey ? ` → ${o.matchKey}` : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                  {accepted.length > 0 && <p className="text-xs text-muted-foreground">Accepted: {accepted.join(" · ")}</p>}
                  {numeric !== null && numeric !== undefined && <p className="text-xs text-muted-foreground">Answer: {numeric}</p>}
                  {r.snapshot.parts.length > 0 && <p className="text-xs text-muted-foreground">{r.snapshot.parts.length} parts</p>}
                  <p className="text-xs text-muted-foreground">Status then: {q.status?.replace("_", " ")}</p>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
