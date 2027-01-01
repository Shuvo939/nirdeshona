"use client";

import { ArrowRight, Hammer, Megaphone, Sparkles, X } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import type { Strip } from "@/lib/notices";
import { cn } from "@/lib/utils";

const dhakaDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
const KEY = "nd.strip.closed";

function closedKeys(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/**
 * The strip above the header: a special day's name and quote, a notice running as a banner and, when
 * there is no such notice, the word that the site is still being built (content/progress.ts).
 * The server sends the days near its "today"; the browser picks the reader's Dhaka day, so a page
 * cached yesterday still shows the right day. Closing remembers that notice version or that day.
 */
export function SiteStrip({ strip, locale, building, labels }: { strip: Strip; locale: Locale; building: { key: string; text: string; more: string } | null; labels: { details: string; close: string; urgent: string } }) {
  const [today, setToday] = useState(strip.today);
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => {
    // Read the reader's clock and dismissals after hydration (not available on the server).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(dhakaDay());
    setClosed(closedKeys());
  }, []);
  // How much of the strip is on the screen right now: what is fixed or as high as the screen on a computer (side panels) starts below it.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    const root = document.documentElement;
    if (!el) return;
    let was = -1;
    const tell = () => {
      const now = Math.max(0, Math.round(el.getBoundingClientRect().bottom));
      if (now !== was) root.style.setProperty("--strip-now", `${(was = now)}px`);
    };
    tell();
    const ro = new ResizeObserver(tell);
    ro.observe(el);
    window.addEventListener("scroll", tell, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", tell);
      root.style.removeProperty("--strip-now");
    };
  });
  const en = locale === "en";
  const day = strip.days.find((d) => d.date === today) ?? null;
  const dayKey = day ? `d:${day.id}:${day.date}` : "";
  const n = strip.banner;
  const noticeKey = n ? `n:${n.id}:${n.updatedAt}` : "";
  const close = (k: string) => {
    const next = [...closedKeys().filter((x) => x !== k), k].slice(-20);
    localStorage.setItem(KEY, JSON.stringify(next));
    setClosed(next);
  };
  const showDay = day && !closed.includes(dayKey);
  const showNotice = n && !closed.includes(noticeKey);
  const showBuilding = building && !n && !closed.includes(building.key);
  if (!showDay && !showNotice && !showBuilding) return null;

  const btn = "grid size-8 shrink-0 place-items-center rounded-full transition";
  return (
    <div ref={box} data-site-strip className="print:hidden">
      {showDay && day && (
        <div className="bg-foreground text-background">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
            <Sparkles className="size-4 shrink-0 text-accent" aria-hidden />
            <p className="min-w-0 flex-1 text-sm leading-snug">
              <span className="font-semibold">{en ? day.titleEn || day.titleBn : day.titleBn}</span>
              {(en ? day.quoteEn || day.quoteBn : day.quoteBn) && (
                <span className="text-background/75 max-sm:block max-sm:truncate">
                  <span className="max-sm:hidden"> · </span>“{en ? day.quoteEn || day.quoteBn : day.quoteBn}”{(en ? day.quoteByEn || day.quoteBy : day.quoteBy) && <span className="text-background/60"> — {en ? day.quoteByEn || day.quoteBy : day.quoteBy}</span>}
                </span>
              )}
            </p>
            {day.linkUrl && (
              <a href={day.linkUrl.startsWith("/") ? `/${locale}${day.linkUrl}` : day.linkUrl} className="hidden shrink-0 items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline sm:inline-flex">
                {labels.details} <ArrowRight className="size-4" />
              </a>
            )}
            <button type="button" onClick={() => close(dayKey)} className={cn(btn, "hover:bg-background/10")} aria-label={labels.close}>
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
      {showNotice && n && (
        <div className={cn("border-b border-border", n.kind === "urgent" ? "bg-accent-soft" : "bg-card")}>
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
            <Megaphone className={cn("size-4 shrink-0", n.kind === "urgent" ? "text-accent" : "text-primary")} aria-hidden />
            <Link href={`/${locale}/notices/${n.slug}`} className="group min-w-0 flex-1 text-sm leading-snug">
              {n.kind === "urgent" && <span className="mr-1.5 font-semibold text-accent">{labels.urgent}:</span>}
              <span className="font-medium group-hover:underline">{en ? n.titleEn || n.titleBn : n.titleBn}</span>
              <span className="ml-2 hidden font-semibold text-primary sm:inline">
                {labels.details} <ArrowRight className="inline size-3.5" />
              </span>
            </Link>
            <button type="button" onClick={() => close(noticeKey)} className={cn(btn, "text-muted-foreground hover:bg-muted")} aria-label={labels.close}>
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
      {showBuilding && building && (
        <div data-building className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-1.5">
            <Hammer className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <p className="min-w-0 flex-1 text-sm leading-snug">
              {building.text}{" "}
              <Link href={`/${locale}/progress`} className="whitespace-nowrap font-semibold underline underline-offset-4">
                {building.more}
              </Link>
            </p>
            <button type="button" onClick={() => close(building.key)} className={cn(btn, "text-muted-foreground hover:bg-muted")} aria-label={labels.close}>
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
