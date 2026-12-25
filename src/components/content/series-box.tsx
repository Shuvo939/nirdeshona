import { ChevronLeft, ChevronRight, Layers } from "@/components/icons";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

type Part = { id: string; title: string; slug: string; order: number | null; sectionSlug: string; categorySlug: string | null };
type Labels = { series: string; part: string; partOf: string; prevPart: string; nextPart: string };

/** "Series: … — Part 2 of 5", every part listed, and previous / next links. */
export function SeriesBox({ title, parts, currentId, locale, labels }: { title: string; parts: Part[]; currentId: string; locale: Locale; labels: Labels }) {
  const i = parts.findIndex((p) => p.id === currentId);
  if (parts.length < 2 || i < 0) return null;
  const n = (v: number) => formatNumber(v, locale);
  const link = (p: Part) => href(locale, `/${p.sectionSlug}/${p.categorySlug ?? "general"}/${p.slug}`);
  const prev = parts[i - 1];
  const next = parts[i + 1];
  return (
    <nav aria-label={`${labels.series}: ${title}`} className="mt-8 rounded-2xl border border-border bg-muted/40 p-4 sm:p-5">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <Layers className="size-4" /> {labels.series} · {labels.partOf.replace("{n}", n(i + 1)).replace("{total}", n(parts.length))}
      </p>
      <p className="mt-1 text-lg font-bold">{title}</p>
      <ol className="mt-3 flex flex-col gap-1">
        {parts.map((p, k) => (
          <li key={p.id}>
            <Link
              href={link(p)}
              aria-current={k === i ? "page" : undefined}
              className={cn("flex gap-2 rounded-lg px-2 py-1.5 text-[15px] transition hover:bg-foreground/[0.05]", k === i ? "font-semibold text-foreground" : "text-foreground/75")}
            >
              <span className="w-14 shrink-0 text-muted-foreground">{labels.part.replace("{n}", n(k + 1))}</span>
              <span className="min-w-0">{p.title}</span>
            </Link>
          </li>
        ))}
      </ol>
      {(prev || next) && (
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-sm font-semibold">
          {prev ? (
            <Link href={link(prev)} className="flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-foreground/[0.05]">
              <ChevronLeft className="size-4 shrink-0" /> <span className="truncate">{labels.prevPart}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={link(next)} className="flex items-center justify-end gap-1 rounded-lg px-2 py-1.5 text-right hover:bg-foreground/[0.05]">
              <span className="truncate">{labels.nextPart}</span> <ChevronRight className="size-4 shrink-0" />
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
