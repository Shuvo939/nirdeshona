"use client";

import { ExternalLink, Flag, HelpCircle, MessageSquare, Pin, Star } from "@/components/icons";

import { moderateThreadsBulk } from "@/app/actions/forum";
import { formatDate } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { BulkList } from "./bulk-select";
import { Badge } from "./ui";

export type ThreadModRow = {
  id: string;
  kind: "question" | "post";
  title: string | null;
  body: string;
  status: string;
  pinned: boolean;
  faq: boolean;
  anonymous: boolean;
  answers: number;
  comments: number;
  score: number;
  createdAt: string;
  author: string | null;
  email: string | null;
  where: string;
  reports: number;
  reasons: string[];
  url: string;
};

const run = (action: Parameters<typeof moderateThreadsBulk>[1]) => async (ids: string[]) => {
  const r = await moderateThreadsBulk(ids, action);
  return r.error ? { error: r.error } : { ok: true as const };
};

/** Community moderation: Q&A questions and group posts, with bulk actions. */
export function ThreadModeration({ rows }: { rows: ThreadModRow[] }) {
  return (
    <BulkList
      ids={rows.map((r) => r.id)}
      actions={[
        { label: "Hide", run: run("hide"), danger: true },
        { label: "Show / reopen", run: run("open") },
        { label: "Close", run: run("close") },
        { label: "Pin", run: run("pin") },
        { label: "Unpin", run: run("unpin") },
        { label: "Add to FAQ", run: run("faq") },
        { label: "Remove from FAQ", run: run("unfaq") },
        { label: "Dismiss reports", run: run("dismiss") },
      ]}
    >
      {({ selected, toggle }) => (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.id} className={cn("flex gap-3 rounded-2xl border bg-card p-4", selected.has(r.id) ? "border-primary" : "border-border")}>
              <input type="checkbox" aria-label="select" className="mt-1 size-4 shrink-0 accent-[var(--primary)]" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">
                    {r.kind === "question" ? <HelpCircle className="size-3" /> : <MessageSquare className="size-3" />} {r.kind === "question" ? "Question" : "Group post"}
                  </span>
                  <span className="font-semibold">{r.author ?? "—"}</span>
                  {r.anonymous && <span className="text-xs text-muted-foreground">(shown as anonymous)</span>}
                  <span className="text-muted-foreground">{r.email}</span>
                  {r.status !== "open" && <Badge value={r.status} />}
                  {r.pinned && <Pin className="size-3.5 text-muted-foreground" aria-label="pinned" />}
                  {r.faq && <Star className="size-3.5 text-muted-foreground" aria-label="in FAQ" />}
                  {r.reports > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">
                      <Flag className="size-3" /> {r.reports} · {r.reasons.join(", ").replaceAll("_", " ")}
                    </span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">{formatDate(r.createdAt, "en", true)}</span>
                </div>
                {r.title && <p className={cn("mt-1.5 font-semibold", r.status === "hidden" && "text-muted-foreground line-through")}>{r.title}</p>}
                <p className={cn("mt-1 line-clamp-3 whitespace-pre-wrap break-words text-sm", r.status === "hidden" && "text-muted-foreground line-through")}>{r.body}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>
                    {r.score} votes · {r.answers} answers · {r.comments} comments
                  </span>
                  <a href={r.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-primary hover:underline">
                    <ExternalLink className="size-3" /> {r.where}
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </BulkList>
  );
}
