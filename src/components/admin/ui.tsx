import { Inbox } from "@/components/icons";

import { AdminPageIcon } from "@/components/admin/admin-page-icon";
import Link from "@/components/ui/link";
import { Pagination } from "@/components/ui/pagination";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const input = "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:border-primary";
export const btn = "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-60";
export const btnPrimary = cn(btn, "bg-primary text-primary-foreground hover:bg-brand-deep");
export const btnGhost = cn(btn, "bg-card shadow-soft hover:bg-muted");
export const btnDanger = cn(btn, "border border-danger/30 bg-danger-soft text-danger hover:bg-danger-soft");

/**
 * Every admin page's title card: the page's sidebar icon, title, one line of help, actions on the right.
 * `tabs` (an <AdminTabs>) sit along the card's bottom edge, like the tabs under a profile header.
 */
export function AdminHeader({ title, text, action, tabs }: { title: string; text?: string; action?: ReactNode; tabs?: ReactNode }) {
  return (
    <div className="mb-5 rounded-3xl bg-card shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <AdminPageIcon />
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">{title}</h1>
            {text && <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>}
          </div>
        </div>
        {action}
      </div>
      {tabs}
    </div>
  );
}

/** Link tabs for the bottom of an AdminHeader: one row, swipes sideways on phones, the active one underlined. */
export function AdminTabs({ label, items }: { label: string; items: { href: string; label: string; icon?: ReactNode; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="border-t border-border px-2 sm:px-3">
      <ul className="no-scrollbar flex overflow-x-auto">
        {items.map((t) => (
          <li key={t.href} className="shrink-0">
            <Link
              href={t.href}
              scroll={false}
              aria-current={t.active ? "page" : undefined}
              className={cn(
                "flex h-12 items-center gap-1.5 border-b-[3px] px-3 text-sm font-semibold transition",
                t.active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.icon}
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A number with a tinted icon (admin overview rows). */
export function Stat({ icon, label, value, tint, href }: { icon: ReactNode; label: string; value: ReactNode; tint: string; href?: string }) {
  const body = (
    <>
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", tint)}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-2xl leading-none tabular-nums">{value}</span>
        <span className="mt-1 line-clamp-2 block text-xs leading-snug text-muted-foreground sm:text-sm">{label}</span>
      </span>
    </>
  );
  const cls = "flex items-center gap-3 rounded-2xl bg-card p-4 shadow-soft";
  return href ? (
    <Link href={href} className={cn(cls, "transition hover:shadow-hover")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-3xl bg-card p-5 shadow-soft", className)}>{children}</div>;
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
  ai_checked: "bg-warning-soft text-warning",
  verified: "bg-success-soft text-success",
  rejected: "bg-danger-soft text-danger",
  suspended: "bg-danger-soft text-danger",
  // Reports on Disha
  new: "bg-warning-soft text-warning",
  looking: "bg-muted text-muted-foreground",
  fixed: "bg-success-soft text-success",
  // AI factory jobs
  queued: "bg-muted text-muted-foreground",
  running: "bg-warning-soft text-warning",
  done: "bg-success-soft text-success",
  stopped: "bg-muted text-muted-foreground",
  failed: "bg-danger-soft text-danger",
};
export function Badge({ children, value }: { children?: ReactNode; value: string }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", tone[value] ?? "bg-secondary text-primary")}>{children ?? value.replace("_", " ")}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    // No shadow and no second card inside a card: a dashed outline marks the empty space.
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <Inbox className="size-5" />
      </span>
      <p className="max-w-md text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-3xl bg-card shadow-soft">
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

/** Admin lists: the shared numbered pager (pass total + per when the count is known). */
export function Pager({ page, hasNext, hrefFor, total, per }: { page: number; hasNext: boolean; hrefFor: (p: number) => string; total?: number; per?: number }) {
  return <Pagination page={page} hasNext={hasNext} hrefFor={hrefFor} total={total} per={per} />;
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
