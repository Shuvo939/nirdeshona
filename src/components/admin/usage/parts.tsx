import type { ReactNode } from "react";

import { type CostLine, type PlanId, total } from "@/lib/admin/pricing";
import type { Source } from "@/lib/admin/usage";
import { cn } from "@/lib/utils";

/* Shared building blocks for /admin/usage (server components). */

export const nf = new Intl.NumberFormat("en");
export const usd = (n: number) => `$${n.toFixed(2)}`;
export function bytes(n: number) {
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
export function when(iso: string | null, time = true) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "short", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) });
}
export function ago(iso: string | null | undefined, now = Date.now()) {
  if (!iso) return "never";
  const m = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 48 * 60) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} days ago`;
}
export const PLAN_LABEL: Record<PlanId, string> = { free: "Free", paid: "Workers Paid", launch: "Launch", scale: "Scale", business: "Business", pro: "Pro", unknown: "Unknown plan" };

/* ------------------------------------------------------------------ pieces */

export function BillChip({ name, plan, detected, amount }: { name: string; plan: string; detected: boolean; amount: number | undefined }) {
  return (
    <li className="min-w-0 rounded-2xl bg-background/10 px-3 py-2.5">
      <p className="text-xs opacity-70">{name}</p>
      <p className="text-lg font-semibold tabular-nums">{amount == null ? "—" : usd(amount)}</p>
      <p className="truncate text-xs opacity-70" title={detected ? "Detected from the vendor's API" : "Set in configuration"}>
        {plan}
        {detected ? " · auto" : ""}
      </p>
    </li>
  );
}

export function Card<T>({ icon, title, plan, detected, link, source, children }: { icon: ReactNode; title: string; plan?: string; detected: boolean; link?: string; source: Source<T>; children: (d: T) => ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="grid size-9 place-items-center rounded-xl bg-muted">{icon}</span> {title}
        </h2>
        <span className="flex items-center gap-2 text-xs">
          {plan && (
            <span className={cn("rounded-full px-2.5 py-1 font-semibold", detected ? "bg-foreground text-background" : "bg-muted text-muted-foreground")} title={detected ? "Detected automatically" : "From configuration"}>
              {plan}
            </span>
          )}
          {link && (
            <a href={link} target="_blank" rel="noreferrer" className="text-muted-foreground underline underline-offset-2">
              open
            </a>
          )}
        </span>
      </header>
      {source.ok ? (
        children(source.data)
      ) : source.missing ? (
        <p className="rounded-xl border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
          Not connected. Set the secret{source.missing.length > 1 ? "s" : ""} <b className="font-mono text-foreground">{source.missing.join(", ")}</b> (read-only keys; see docs/SETUP.md → Usage page).
        </p>
      ) : (
        <p className="rounded-xl bg-danger-soft px-3 py-3 text-sm text-danger">Couldn&apos;t load: {source.error}</p>
      )}
    </section>
  );
}

export function CostTable({ lines }: { lines: CostLine[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <table className="w-full text-sm">
        <tbody>
          {lines.map((l) => (
            <tr key={l.label} className="border-b border-border last:border-0">
              <td className="px-3 py-1.5">
                <span className="font-medium">{l.label}</span>
                <span className="block text-xs text-muted-foreground">{l.usage}</span>
              </td>
              <td className={cn("px-3 py-1.5 text-right tabular-nums", l.amount > 0 ? "font-semibold" : "text-muted-foreground")}>{usd(l.amount)}</td>
            </tr>
          ))}
          <tr className="bg-muted">
            <td className="px-3 py-1.5 font-semibold">Total so far</td>
            <td className="px-3 py-1.5 text-right font-semibold tabular-nums">{usd(total(lines))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function Bars({ title, items }: { title: string; items: { key: string; label: string; value: number; tip: string; tone?: "danger" }[] }) {
  const max = Math.max(1e-9, ...items.map((i) => i.value));
  return (
    <figure>
      <figcaption className="mb-1 text-xs text-muted-foreground">{title}</figcaption>
      <div className="flex h-24 items-end gap-1">
        {items.map((i) => (
          <span key={i.key} title={i.tip} className="flex h-full max-w-12 flex-1 flex-col justify-end">
            <span className={cn("block rounded-t-md", i.tone === "danger" ? "bg-danger/70" : "bg-foreground/75")} style={{ height: `${Math.max(3, (i.value / max) * 100)}%` }} />
          </span>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-muted-foreground">
        {items.map((i, n) => (
          <span key={i.key} className="max-w-12 flex-1 text-center">
            {items.length <= 12 || n % Math.ceil(items.length / 8) === 0 ? i.label : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function Meter({ label, used, limit, format, projected, note }: { label: string; used: number; limit: number; format: (v: number) => string; projected?: number; note?: string }) {
  const pct = Math.min(100, (used / limit) * 100);
  const over = projected !== undefined && projected > limit;
  const tone = pct >= 90 ? "bg-danger" : pct >= 70 ? "bg-warning" : "bg-success";
  return (
    <div>
      <div className="mb-1 flex flex-wrap justify-between gap-x-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums">
          {format(used)} / {format(limit)} <span className="text-muted-foreground">({pct < 1 && used > 0 ? "<1" : pct.toFixed(0)}%)</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${Math.max(used > 0 ? 1 : 0, pct)}%` }} />
      </div>
      {(projected !== undefined || note) && (
        <p className={cn("mt-1 text-xs", over ? "font-semibold text-danger" : "text-muted-foreground")}>
          {projected !== undefined && `On track for ${format(projected)} by month end${over ? " — over the allowance" : ""}. `}
          {note}
        </p>
      )}
    </div>
  );
}

export function Stat({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <div className="rounded-2xl bg-muted px-2 py-2.5">
      <dd className={cn("font-semibold tabular-nums", warn && "text-danger")}>{v}</dd>
      <dt className="text-xs text-muted-foreground">{k}</dt>
    </div>
  );
}

export function Row({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 rounded-2xl bg-muted px-3 py-2 text-sm">
      <span className="font-medium capitalize">{left}</span>
      <span>{right}</span>
    </div>
  );
}

export function State({ s }: { s: string }) {
  return <span className={cn("font-semibold", s === "active" ? "text-success" : "text-muted-foreground")}>{s === "idle" ? "sleeping" : s}</span>;
}

export function Kpi({ label, value, sub, tone, icon }: { label: string; value: string; sub?: string; tone?: "ok" | "warn" | "danger"; icon?: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-3.5">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className={cn("mt-1 truncate text-2xl font-bold tabular-nums", tone === "danger" && "text-danger", tone === "warn" && "text-warning", tone === "ok" && "text-success")}>{value}</p>
      {sub && <p className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function Panel({ title, icon, action, children, className }: { title: string; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 sm:p-5", className)}>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {icon && <span className="grid size-8 place-items-center rounded-xl bg-muted">{icon}</span>}
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "ok" | "warn" | "danger" | "solid" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tone === "muted" && "bg-muted text-muted-foreground",
        tone === "ok" && "bg-success-soft text-success",
        tone === "warn" && "bg-warning-soft text-warning",
        tone === "danger" && "bg-danger-soft text-danger",
        tone === "solid" && "bg-foreground text-background",
      )}
    >
      {children}
    </span>
  );
}

/** The request's clock (server components render once per request). */
export const nowMs = () => Date.now();
