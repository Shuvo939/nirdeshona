"use client";

import { Check, Link2, List, Share2 } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

import { FacebookIcon, WhatsappIcon } from "@/components/ui/brand-icons";
import type { TocItem } from "@/lib/content/toc";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/** Thin bar under the header showing how far the reader is through the article. */
export function ReadingProgress({ targetId }: { targetId: string }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setP(Math.min(1, Math.max(0, -r.top / Math.max(total, 1))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [targetId]);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-16 z-30 h-[3px]">
      <div className="h-full origin-left bg-gradient-to-r from-primary to-accent" style={{ transform: `scaleX(${p})` }} />
    </div>
  );
}

/** Table of contents with the current section highlighted. */
export function Toc({ items, title, className }: { items: TocItem[]; title: string; className?: string }) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);

  return (
    <nav aria-label={title} className={cn("rounded-3xl border border-border bg-card p-5 shadow-soft", className)}>
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-deep">
        <List className="size-4 text-primary" /> {title}
      </p>
      <ol className="flex flex-col gap-0.5 border-l border-border">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              className={cn(
                "-ml-px block border-l-2 py-1.5 text-[0.92rem] leading-snug transition",
                i.level === 3 ? "pl-6" : "pl-3",
                active === i.id ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {i.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function ShareButtons({ title, labels }: { title: string; labels: { share: string; copy: string; copied: string } }) {
  const [copied, setCopied] = useState(false);
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);
  const url = () => window.location.href.split("#")[0];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };
  const btn = "grid size-10 place-items-center rounded-full border border-border bg-card text-foreground/75 transition hover:border-primary/50 hover:text-primary";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-semibold text-muted-foreground">{labels.share}</span>
      {canShare && (
        <button type="button" className={btn} aria-label={labels.share} onClick={() => navigator.share({ title, url: url() }).catch(() => {})}>
          <Share2 className="size-4" />
        </button>
      )}
      <button type="button" className={btn} aria-label="Facebook" onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`, "_blank", "noopener,width=640,height=560")}>
        <FacebookIcon className="size-4" />
      </button>
      <button type="button" className={btn} aria-label="WhatsApp" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}`, "_blank", "noopener")}>
        <WhatsappIcon className="size-4" />
      </button>
      <button type="button" className={cn(btn, copied && "border-success text-success")} aria-label={copied ? labels.copied : labels.copy} title={labels.copy} onClick={copy}>
        {copied ? <Check className="size-4" /> : <Link2 className="size-4" />}
      </button>
    </div>
  );
}
