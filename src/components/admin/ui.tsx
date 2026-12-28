import { Inbox } from "@/components/icons";

import { AdminPageIcon } from "@/components/admin/admin-page-icon";
import { AdminAreaNav, AdminBack } from "@/components/admin/admin-place";
import { HeaderText } from "@/components/admin/header-text";
import Link from "@/components/ui/link";
import { Pagination } from "@/components/ui/pagination";
import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

export const input = "w-full min-h-10 rounded-xl border border-border bg-background px-3 py-2 text-sm transition focus:border-primary";
export const btn = "inline-flex items-center justify-center min-h-10 gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-60";
export const btnPrimary = cn(btn, "bg-primary text-primary-foreground hover:bg-brand-deep");
export const btnGhost = cn(btn, "bg-card shadow-soft hover:bg-muted");
export const btnDanger = cn(btn, "border border-danger/30 bg-danger-soft text-danger hover:bg-danger-soft");

/**
 * Every admin page's title card: the page's icon, title, one line of help, actions on the right.
 * `tabs` (an <AdminTabs>) sit along the card's bottom edge, like the tabs under a profile header.
 * On phones the area's other pages are a sliding row above it; a page inside another one links back.
 */
export function AdminHeader({ title, text, action, tabs }: { title: string; text?: string; action?: ReactNode; tabs?: ReactNode }) {
  return (
    <>
      <AdminAreaNav />
      <div data-admin-header className="mb-4 rounded-3xl bg-card shadow-soft sm:mb-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-3.5 sm:flex-1 sm:basis-80">
            <AdminPageIcon />
            <div className="min-w-0">
              <AdminBack />
              <h1 className="text-xl font-bold leading-tight sm:text-2xl">{title}</h1>
              {text && <HeaderText text={text} />}
            </div>
          </div>
          {action}
        </div>
        {tabs}
      </div>
    </>
  );
}

/** Link tabs for the bottom of an AdminHeader: one row, swipes sideways on phones, the active one underlined. */
export function AdminTabs({ label, items }: { label: string; items: { href: string; label: string; icon?: ReactNode; count?: number; active: boolean }[] }) {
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
              {!!t.count && <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium leading-none text-muted-foreground tabular-nums">{t.count.toLocaleString("en")}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A few numbers about the page in one quiet card: side by side, two to a row on phones. */
export function Numbers({ items }: { items: { label: string; value: ReactNode; sub?: string }[] }) {
  return (
    <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-4 rounded-3xl bg-card p-4 shadow-soft sm:flex sm:flex-wrap sm:justify-between sm:p-5">
      {items.map((x, i) => (
        <div key={x.label} className={cn("min-w-0", items.length % 2 === 1 && i === items.length - 1 && "col-span-2")}>
          <dt className="truncate text-sm text-muted-foreground">{x.label}</dt>
          <dd className="truncate text-xl font-bold tabular-nums sm:text-2xl">{x.value}</dd>
          {x.sub && <dd className="truncate text-xs text-muted-foreground">{x.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** A number with a tinted icon (admin overview rows). */
export function Stat({ icon, label, value, tint, href }: { icon: ReactNode; label: string; value: ReactNode; tint: string; href?: string }) {
  const body = (
    <>
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", tint)}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-2xl leading-none tabular-nums">{value}</span>
        <span className="mt-1 line-clamp-2 text-xs leading-snug text-muted-foreground sm:text-sm">{label}</span>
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
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold first-letter:uppercase", tone[value] ?? "bg-secondary text-primary")}>{children ?? value.replace("_", " ")}</span>;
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

/**
 * A list as a table. On phones every row is a small card: the first cell is its title and the others
 * stand under it with their column's name beside them (globals.css, .admin-table).
 */
export function Table({ head, children, className }: { head: string[]; children: ReactNode; className?: string }) {
  const names = Object.fromEntries(head.map((h, i) => [`--h${i + 1}`, JSON.stringify(h)])) as CSSProperties;
  return (
    <div className={cn("overflow-x-auto rounded-3xl bg-card shadow-soft", className)}>
      <table className="admin-table w-full text-left text-sm" style={names}>
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-4 py-3 font-semibold">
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

/** Admin lists: the shared numbered pager; `pages` from lib/db/paged, or `total` + `per`. */
export function Pager(p: { page: number; hrefFor: (p: number) => string; pages?: number; total?: number; per?: number }) {
  return <Pagination {...p} />;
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
