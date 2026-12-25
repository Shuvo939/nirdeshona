"use client";

import { ArrowLeft, Check, Share2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

function cameFromSite() {
  try {
    if (sessionStorage.getItem("nd.inapp") === "1") return true;
    return !!document.referrer && new URL(document.referrer).origin === location.origin;
  } catch {
    return false;
  }
}

/**
 * A course page has no site header: this bar instead — back (to where the visitor came from, or the
 * course list), the course name once the hero has scrolled away, share, and the account.
 */
export function CourseTopBar({ title, fallback, labels, account }: { title: string; fallback: string; labels: { back: string; share: string; copied: string }; account: ReactNode }) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 160);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const back = () => (window.history.length > 1 && cameFromSite() ? router.back() : router.push(fallback));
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
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-2 sm:h-16 sm:px-4">
        <button type="button" onClick={back} aria-label={labels.back} title={labels.back} className={btn}>
          <ArrowLeft className="size-[1.35rem]" />
        </button>
        <p className={cn("min-w-0 flex-1 truncate px-1 text-[15px] font-bold transition-opacity sm:text-base", scrolled ? "opacity-100" : "opacity-0")}>{title}</p>
        <button type="button" onClick={share} aria-label={labels.share} title={copied ? labels.copied : labels.share} className={btn}>
          {copied ? <Check className="size-5 text-success" /> : <Share2 className="size-5" />}
        </button>
        <div className="flex shrink-0 items-center gap-1">{account}</div>
      </div>
    </header>
  );
}
