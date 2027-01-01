"use client";

import { ChevronDown, ExternalLink, EyeOff, Flag, Loader2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { hideReportedComment, updateReports } from "@/app/actions/reports";
import { closeSharedCode } from "@/app/actions/shared-code";
import { formatDate } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { BulkList } from "./bulk-select";
import { ConfirmButton } from "./confirm-button";
import { Badge, btnGhost, btnPrimary, input } from "./ui";

export type BoardRow = {
  key: string;
  type: string;
  id: string;
  count: number;
  reasons: string[];
  first: string;
  last: string;
  title: string | null;
  excerpt: string | null;
  link: string | null;
  author: string | null;
  targetStatus: string | null;
  items: { id: string; reason: string; note: string | null; reporter: string | null; reporterEmail: string | null; createdAt: string; resolution: string | null; handler: string | null; handledAt: string | null }[];
};

const REASON_LABEL: Record<string, string> = {
  spam: "Spam",
  abuse: "Abusive",
  misinformation: "Wrong info",
  wrong_answer: "Wrong answer",
  personal_info: "Personal info",
  copyright: "Copyright",
  broken: "Broken",
  wrong_text: "Wrong words",
  wrong_author: "Wrong author",
  wrong_source: "Wrong or missing source",
  other: "Other",
};

const split = (key: string) => {
  const i = key.indexOf(":");
  return { type: key.slice(0, i), id: key.slice(i + 1) };
};

/** Reports grouped by target, with per-item details and moderation actions (single or bulk). */
export function ReportBoard({ rows, status }: { rows: BoardRow[]; status: string }) {
  const router = useRouter();
  const move = (keys: string[], to: string, note?: string) =>
    updateReports(keys.map(split), status, to, note).then(() => router.refresh());

  const bulk =
    status === "open" || status === "reviewing"
      ? [
          ...(status === "open" ? [{ label: "Mark reviewing", run: (ids: string[]) => move(ids, "reviewing") }] : []),
          { label: "Resolve", run: (ids: string[]) => move(ids, "resolved", "Resolved") },
          { label: "Dismiss", run: (ids: string[]) => move(ids, "dismissed"), danger: true },
        ]
      : [{ label: "Reopen", run: (ids: string[]) => move(ids, "open") }];

  return (
    <BulkList ids={rows.map((r) => r.key)} actions={bulk}>
      {({ selected, toggle }) => (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => (
            <ReportCard key={r.key} row={r} status={status} checked={selected.has(r.key)} onCheck={() => toggle(r.key)} move={move} />
          ))}
        </ul>
      )}
    </BulkList>
  );
}

function ReportCard({ row: r, status, checked, onCheck, move }: { row: BoardRow; status: string; checked: boolean; onCheck: () => void; move: (keys: string[], to: string, note?: string) => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<unknown>) => start(async () => void (await fn()));
  const active = status === "open" || status === "reviewing";

  return (
    <li className={cn("rounded-2xl border bg-card p-4 shadow-soft", checked ? "border-primary" : r.count >= 3 && status === "open" ? "border-danger/40" : "border-border")}>
      <div className="flex gap-3">
        <input type="checkbox" aria-label="select" className="mt-1 size-4 shrink-0 accent-[var(--primary)]" checked={checked} onChange={onCheck} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge value={r.type} />
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold", r.count >= 3 ? "bg-danger-soft text-danger" : "bg-muted")}>
              <Flag className="size-3" /> {r.count} {r.count === 1 ? "report" : "reports"}
            </span>
            {r.reasons.map((x) => (
              <span key={x} className="rounded-full border border-border px-2 py-0.5 text-muted-foreground">
                {REASON_LABEL[x] ?? x}
              </span>
            ))}
            {r.targetStatus && r.targetStatus !== "published" && r.targetStatus !== "visible" && <Badge value={r.targetStatus} />}
            <span className="ml-auto text-muted-foreground">last {formatDate(new Date(r.last), "en", true)}</span>
          </div>
          <p className="mt-2 font-semibold">{r.title ?? (r.type === "question" ? "Question" : "(missing)")}</p>
          {r.excerpt && <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{r.excerpt}</p>}
          {r.author && <p className="mt-1 text-xs text-muted-foreground">by {r.author}</p>}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {r.link && (
              <a href={r.link} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                <ExternalLink className="size-3.5" /> Open
              </a>
            )}
            {active && status === "open" && (
              <button type="button" disabled={pending} className={btnGhost} onClick={() => run(() => move([r.key], "reviewing"))}>
                Reviewing
              </button>
            )}
            {active && (
              <button type="button" disabled={pending} className={btnGhost} onClick={() => setResolving((v) => !v)}>
                Resolve…
              </button>
            )}
            {active && r.type === "comment" && r.targetStatus === "visible" && (
              <button
                type="button"
                disabled={pending}
                className={cn(btnGhost, "text-danger")}
                onClick={() => run(() => hideReportedComment(r.id).then(() => router.refresh()))}
              >
                <EyeOff className="size-3.5" /> Hide comment
              </button>
            )}
            {active && r.type === "code" && r.targetStatus === "visible" && (
              <ConfirmButton className={cn(btnGhost, "text-danger")} title="Close the link?" text="Nobody can open it any more, and its owner can't share this project again." confirmLabel="Close it" onConfirm={() => closeSharedCode(r.id).then(() => router.refresh())}>
                <EyeOff className="size-3.5" /> Close the link
              </ConfirmButton>
            )}
            {active ? (
              <button type="button" disabled={pending} className={cn(btnGhost, "text-muted-foreground")} onClick={() => run(() => move([r.key], "dismissed"))}>
                Dismiss
              </button>
            ) : (
              <button type="button" disabled={pending} className={btnGhost} onClick={() => run(() => move([r.key], "open"))}>
                Reopen
              </button>
            )}
            {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
              Details <ChevronDown className={cn("size-4 transition", open && "rotate-180")} />
            </button>
          </div>

          {resolving && (
            <form
              className="mt-3 flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => move([r.key], "resolved", note || "Resolved"));
              }}
            >
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="What was done? (e.g. corrected the answer, removed the link)" className={input} />
              <button className={btnPrimary} disabled={pending}>
                Mark resolved
              </button>
            </form>
          )}

          {open && (
            <ul className="mt-3 flex flex-col divide-y divide-border rounded-xl border border-border">
              {r.items.map((i) => (
                <li key={i.id} className="flex flex-col gap-1 p-3 text-sm">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{REASON_LABEL[i.reason] ?? i.reason}</span>
                    <span className="text-muted-foreground">
                      {i.reporter ?? "Deleted account"}
                      {i.reporterEmail ? ` · ${i.reporterEmail}` : ""} · {formatDate(new Date(i.createdAt), "en", true)}
                    </span>
                  </span>
                  {i.note && <span className="whitespace-pre-line text-foreground/85">“{i.note}”</span>}
                  {i.resolution && (
                    <span className="text-xs text-success">
                      {i.resolution}
                      {i.handler ? ` — ${i.handler}` : ""}
                      {i.handledAt ? `, ${formatDate(new Date(i.handledAt), "en", true)}` : ""}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}
