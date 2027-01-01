"use client";

import { ArrowLeft, Check, Share2 } from "@/components/icons";
import { useEffect, useState, type ReactNode } from "react";

import { AppMark } from "@/components/layout/brand";
import { HEADER_BACK, HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

/**
 * A course page has no site header: this bar instead — back (always to the page above: the course list for a course), the course name once the hero has scrolled away, share, and the account.
 */
export function CourseTopBar({ title, fallback, home, labels, account }: { title: string; fallback: string; home: string; labels: { back: string; goBack: string; brand: string; share: string; copied: string }; account: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 160);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  const btn = "grid size-10 shrink-0 place-items-center rounded-full transition hover:bg-muted active:scale-95";
  return (
    <header data-site-header className={cn("sticky top-0 z-40 border-b transition-colors print:hidden", scrolled ? "border-border bg-background/95 backdrop-blur-md" : "border-transparent bg-background")}>
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-2 sm:h-16 sm:px-4 lg:h-(--header-h)">
        {/* Always the page above this one (a course goes back to the course list), never the browser history. */}
        <Link href={fallback} aria-label={labels.back} title={labels.back} className={`${btn} text-muted-foreground hover:text-foreground lg:hidden`}>
          <ArrowLeft className="size-[26px]" />
        </Link>
        <Link href={home} aria-label={labels.brand} className="shrink-0 max-lg:hidden">
          <AppMark className="size-9" alt={labels.brand} />
        </Link>
        <Link href={fallback} className={cn(HEADER_BACK, "ml-1")}>
          <ArrowLeft className="size-5" /> {labels.goBack}
        </Link>
        <p className={cn("min-w-0 flex-1 truncate px-1 text-[15px] font-bold transition-opacity sm:text-base", scrolled ? "opacity-100" : "opacity-0 lg:opacity-100")}>{title}</p>
        <button type="button" onClick={share} aria-label={labels.share} title={copied ? labels.copied : labels.share} className={HEADER_BTN}>
          {copied ? <Check className={cn(HEADER_ICON, "text-success")} /> : <Share2 className={HEADER_ICON} />}
        </button>
        <div className="ml-1 flex shrink-0 items-center gap-1">{account}</div>
      </div>
    </header>
  );
}
