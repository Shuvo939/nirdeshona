import type { ReactNode } from "react";

import { ChevronRight } from "@/components/icons";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

/** One grouped list, as in a phone app: rows in a single card, divided by hairlines; two columns on wide screens when asked. */
export function AppList({ children, cols, ordered, className }: { children: ReactNode; cols?: boolean; ordered?: boolean; className?: string }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <div className={cn("overflow-hidden rounded-3xl bg-card shadow-soft", className)}>
      <Tag className={cn("-mb-px", cols && "md:-mr-px md:grid md:grid-cols-2")}>{children}</Tag>
    </div>
  );
}

const ROW = "flex min-h-16 w-full items-center gap-3.5 px-4 py-3";

/** A row: something at the left (number, icon), a title with a line under it, and a chevron, tick or button at the right. */
export function AppRow({ href, lead, title, sub, trail, wrap }: { href?: string; lead?: ReactNode; title: ReactNode; sub?: ReactNode; trail?: ReactNode; /** The second line may take two lines. */ wrap?: boolean }) {
  const body = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-snug">{title}</span>
        {sub && <span className={cn("mt-0.5 text-[13px] leading-snug text-muted-foreground", wrap ? "line-clamp-2" : "block truncate")}>{sub}</span>}
      </span>
      {trail}
      {href && <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />}
    </>
  );
  return (
    <li className="border-b border-border md:[.md\:grid>&]:border-r">
      {href ? (
        <Link href={href} className={cn(ROW, "h-full transition-colors hover:bg-muted/50 active:bg-muted")}>
          {body}
        </Link>
      ) : (
        <div className={cn(ROW, "h-full")}>{body}</div>
      )}
    </li>
  );
}

/** The square tile that holds a row's icon. */
export function RowIcon({ children }: { children: ReactNode }) {
  return <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted [&_svg]:size-[22px]">{children}</span>;
}

/** The small heading over a group of rows. */
export function GroupTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="mb-2 flex items-end justify-between gap-3">
      <h2 className="text-lg font-bold leading-snug">{children}</h2>
      {note && <span className="shrink-0 text-sm text-muted-foreground">{note}</span>}
    </div>
  );
}
