"use client";

import Link from "@/components/ui/link";

import { ArrowLeft, ArrowRight } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";

import { UnitName, useUnits } from "./unit-order";

/*
 * From unit to unit in the order of the learner's own exam year (Kit.batches). Pages are the same for everyone and
 * carry the first year's way; the browser puts the learner's in its place. A course without batches keeps the page's.
 */
export type UnitStop = { n: number; href: string; title: string };
export type UnitWay = { n: number; units: UnitStop[]; /** What of the bar leads out of the unit. */ side: "prev" | "next"; /** Added to the neighbour's address. */ tail?: string; /** At the start or end of the course. */ edge: string };

function useNeighbours(way?: Pick<UnitWay, "n" | "units">): [UnitStop | undefined, UnitStop | undefined] {
  const u = useUnits();
  const line = way ? u.groups(way.units).flatMap((g) => g.units) : [];
  const at = line.findIndex((x) => x.n === way?.n);
  return at < 0 ? [undefined, undefined] : [line[at - 1], line[at + 1]];
}

/** The addresses of a bottom bar's previous and next. */
export function useWay(step?: { prev: string; next: string; way?: UnitWay }): { prev: string; next: string } {
  const [before, after] = useNeighbours(step?.way);
  if (!step) return { prev: "", next: "" };
  const { way } = step;
  if (!way) return step;
  const to = way.side === "prev" ? before : after;
  return { ...step, [way.side]: to ? `${to.href}${way.tail ?? ""}` : way.edge };
}

/** Under a unit's page: the units before and after it. */
export function UnitNeighbours({ n, units, word, label, locale }: { n: number; units: UnitStop[]; word: string; label: string; locale: Locale }) {
  return (
    <nav className="mt-8 grid gap-3 sm:grid-cols-2" aria-label={label}>
      {useNeighbours({ n, units }).map((x, i) =>
        x ? (
          <Link key={x.n} href={x.href} className={cn("flex min-h-16 items-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-soft transition hover:shadow-hover active:scale-[0.99]", i === 1 && "flex-row-reverse text-right sm:col-start-2")}>
            {i === 0 ? <ArrowLeft className="size-5 shrink-0 text-muted-foreground" /> : <ArrowRight className="size-5 shrink-0 text-muted-foreground" />}
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-muted-foreground"><UnitName n={x.n} word={word} locale={locale} /></span>
              <span className="block truncate text-[15px] font-semibold">{x.title}</span>
            </span>
          </Link>
        ) : null,
      )}
    </nav>
  );
}

/** The card after a unit's check: what comes next. */
export function NextUnit({ n, units, last, text }: { n: number; units: UnitStop[]; /** Where the course goes on after its last unit. */ last: { href: string; title: string; kicker: string; go: string }; text: { kicker: string; go: string } }) {
  const [, after] = useNeighbours({ n, units });
  const at = after ? { href: after.href, title: after.title, ...text } : last;
  return (
    <section className="rounded-3xl bg-foreground p-5 text-background sm:p-6">
      <p className="text-sm font-semibold opacity-75">{at.kicker}</p>
      <p className="mt-1 text-xl font-bold leading-snug">{at.title}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={at.href} className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-go px-5 text-[15px] font-semibold text-white transition hover:opacity-90 active:scale-95">
          {at.go} <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}
