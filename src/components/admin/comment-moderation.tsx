"use client";

import { ExternalLink, Flag } from "@/components/icons";

import { moderateComments } from "@/app/actions/community";
import { formatDate } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { BulkList } from "./bulk-select";
import { Badge } from "./ui";

export type ModRow = {
  id: string;
  body: string;
  status: string;
  createdAt: string;
  author: string;
  email: string;
  title: string;
  where: string;
  reports: number;
  reasons: string[];
  url: string;
};

export function CommentModeration({ rows }: { rows: ModRow[] }) {
  return (
    <BulkList
      ids={rows.map((r) => r.id)}
      actions={[
        { label: "Hide", run: (ids) => moderateComments(ids, "hidden"), danger: true },
        { label: "Show", run: (ids) => moderateComments(ids, "visible") },
        { label: "Dismiss reports", run: (ids) => moderateComments(ids, "dismiss") },
      ]}
    >
      {({ selected, toggle }) => (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.id} className={cn("flex gap-3 rounded-2xl border bg-card p-4", selected.has(r.id) ? "border-primary" : "border-border")}>
              <input type="checkbox" aria-label="select" className="mt-1 size-4 shrink-0 accent-[var(--primary)]" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{r.author}</span>
                  <span className="text-muted-foreground">{r.email}</span>
                  {r.status !== "visible" && <Badge value={r.status} />}
                  {r.reports > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">
                      <Flag className="size-3" /> {r.reports} · {r.reasons.join(", ").replaceAll("_", " ")}
                    </span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">{formatDate(r.createdAt, "en", true)}</span>
                </div>
                <p className={cn("mt-1.5 whitespace-pre-wrap break-words text-sm", r.status !== "visible" && "text-muted-foreground line-through")}>{r.body}</p>
                <a href={r.url} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline">
                  <ExternalLink className="size-3" /> {r.where}: {r.title}
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </BulkList>
  );
}
