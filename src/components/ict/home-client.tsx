"use client";

import { ArrowRight, Play } from "@/components/icons";

import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";

import { useIctMe } from "./me";

/** The course home's progress ring and its main button: start (guests, first visit) or continue where you are. */
export function ContinueCard({ base, first, locale, labels }: { base: string; first: { href: string; title: string }; locale: Locale; labels: { start: string; continue: string; done: string; lessons: string } }) {
  const { me } = useIctMe();
  const total = me?.total ?? 0;
  const done = me?.done ?? 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const next = me?.next ? { href: `${base}/${me.next.chapter}/${me.next.lesson}`, title: me.next.title } : first;
  const R = 44;
  const C = 2 * Math.PI * R;
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-background/10 p-4 ring-1 ring-background/15 backdrop-blur-sm">
      <svg viewBox="0 0 110 110" className="size-24 shrink-0" aria-hidden>
        <circle cx={55} cy={55} r={R} fill="none" className="stroke-background/15" strokeWidth={10} />
        <circle cx={55} cy={55} r={R} fill="none" className="stroke-success" strokeWidth={10} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 55 55)" style={{ transition: "stroke-dashoffset .8s" }} />
        <text x={55} y={60} textAnchor="middle" className="fill-background text-[22px] font-bold">{formatNumber(pct, locale)}%</text>
      </svg>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold opacity-70">
          {me ? `${formatNumber(done, locale)}/${formatNumber(total, locale)} ${labels.lessons} ${labels.done}` : labels.start}
        </p>
        <p className="mt-0.5 line-clamp-2 font-semibold leading-snug">{next.title}</p>
        <Link href={next.href} className="mt-2.5 inline-flex h-10 items-center gap-1.5 rounded-full bg-background px-4 text-sm font-semibold text-foreground transition active:scale-95">
          <Play className="size-4" /> {me && done > 0 ? labels.continue : labels.start} <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
