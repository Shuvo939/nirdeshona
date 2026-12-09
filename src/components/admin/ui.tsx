import Link from "@/components/ui/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const input = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:border-primary";
export const btn = "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-60";
export const btnPrimary = cn(btn, "bg-primary text-primary-foreground hover:bg-brand-deep");
export const btnGhost = cn(btn, "border border-border bg-card");
export const btnDanger = cn(btn, "border border-danger/30 bg-danger-soft text-danger hover:bg-danger-soft");

export function AdminHeader({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold sm:text-[1.7rem]">{title}</h1>
        {text && <p className="text-sm text-muted-foreground">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-3xl border border-border bg-card p-5 shadow-sm", className)}>{children}</div>;
}

const tone: Record<string, string> = {
  published: "bg-success-soft text-success",
  active: "bg-success-soft text-success",
  open: "bg-success-soft text-success",
  graded: "bg-success-soft text-success",
  review: "bg-warning-soft text-warning",
  scheduled: "bg-warning-soft text-warning",
  needs_review: "bg-warning-soft text-warning",
  draft: "bg-muted text-muted-foreground",
  closed: "bg-muted text-muted-foreground",
  archived: "bg-muted text-muted-foreground",
  retired: "bg-muted text-muted-foreground",
  filled: "bg-success-soft text-success",
  hidden: "bg-danger-soft text-danger",
  pending: "bg-warning-soft text-warning",
  verified: "bg-success-soft text-success",
  rejected: "bg-danger-soft text-danger",
  suspended: "bg-danger-soft text-danger",
};
export function Badge({ children, value }: { children?: ReactNode; value: string }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", tone[value] ?? "bg-secondary text-primary")}>{children ?? value.replace("_", " ")}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-3xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">{children}</p>;
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-border bg-card shadow-sm">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Pager({ page, hasNext, hrefFor }: { page: number; hasNext: boolean; hrefFor: (p: number) => string }) {
  if (page <= 1 && !hasNext) return null;
  return (
    <div className="mt-4 flex justify-between text-sm">
      {page > 1 ? <Link className={btnGhost} href={hrefFor(page - 1)}>← Previous</Link> : <span />}
      {hasNext && <Link className={btnGhost} href={hrefFor(page + 1)}>Next →</Link>}
    </div>
  );
}

export function Label({ text, children, hint, error, className }: { text: string; children: ReactNode; hint?: string; error?: string; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1 text-sm font-medium", className)}>
      {text}
      {children}
      {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
      {error && <span className="text-xs font-normal text-danger">{error}</span>}
    </label>
  );
}
