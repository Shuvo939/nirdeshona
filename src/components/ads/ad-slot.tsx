"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { usePrefs } from "@/components/account/prefs-provider";
import { adFreePath, type AdSlotKey, type PublicAd } from "@/lib/ads/core";
import { cn } from "@/lib/utils";

/*
 * <AdSlot slot="…" />: one ad place. Pages are cached for everyone, so the ad is chosen in the
 * browser: every slot on a page asks in one request (/api/ads), the answer may be empty (then the
 * slot takes no space at all). An impression counts once at least half the ad was on screen for
 * a second. Per-viewer daily caps are counted here, in this browser only.
 */

type Answer = { ads: Record<string, PublicAd>; label?: string; autoAds?: string | null };

const SEEN = "nd.ads.seen";
type Seen = { day: string; n: Record<string, number>; cap: Record<string, number> };
const today = () => new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);
function readSeen(): Seen {
  try {
    const s = JSON.parse(localStorage.getItem(SEEN) ?? "null") as Seen | null;
    if (s && s.day === today()) return s;
  } catch {}
  return { day: today(), n: {}, cap: {} };
}
function bumpSeen(ad: PublicAd) {
  try {
    const s = readSeen();
    s.n[ad.id] = (s.n[ad.id] ?? 0) + 1;
    if (ad.cap > 0) s.cap[ad.id] = ad.cap;
    localStorage.setItem(SEEN, JSON.stringify(s));
  } catch {}
}
function capped(): string[] {
  const s = readSeen();
  return Object.keys(s.cap).filter((id) => (s.n[id] ?? 0) >= (s.cap[id] ?? Infinity));
}

// ── One request per page for all its slots (collected for a moment after the first asks).
let batch: { path: string; slots: Set<string>; wait: Promise<Answer>; sent: boolean } | null = null;
function ask(path: string, slot: string, q: Record<string, string>): Promise<Answer> {
  if (batch && batch.path === path && !batch.sent) {
    batch.slots.add(slot);
    return batch.wait;
  }
  const mine = { path, slots: new Set([slot]), wait: null as unknown as Promise<Answer>, sent: false };
  mine.wait = new Promise<Answer>((resolve) => {
    setTimeout(() => {
      mine.sent = true;
      const u = new URLSearchParams({ ...q, path, slots: [...mine.slots].join(","), skip: capped().join(",") });
      fetch(`/api/ads?${u}`, { credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : { ads: {} }))
        .then((a: Answer) => resolve(a))
        .catch(() => resolve({ ads: {} }));
    }, 60);
  });
  batch = mine;
  return mine.wait;
}

// ── Impression beacons, sent together.
const queue: { c: string; s: string }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
function impression(ad: PublicAd) {
  bumpSeen(ad);
  queue.push({ c: ad.id, s: ad.slot });
  if (timer) return;
  timer = setTimeout(() => {
    const items = queue.splice(0, 10);
    timer = null;
    const body = JSON.stringify({ items });
    if (!navigator.sendBeacon?.("/api/ads/event", new Blob([body], { type: "text/plain" }))) void fetch("/api/ads/event", { method: "POST", body, keepalive: true }).catch(() => {});
  }, 1500);
}

const loaded = new Map<string, Promise<void>>();
function script(src: string, attrs: Record<string, string> = {}): Promise<void> {
  const hit = loaded.get(src);
  if (hit) return hit;
  const p = new Promise<void>((resolve, reject) => {
    const el = document.createElement("script");
    el.async = true;
    el.src = src;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.onload = () => resolve();
    el.onerror = () => reject(new Error("blocked"));
    document.head.appendChild(el);
  });
  loaded.set(src, p);
  return p;
}

type W = Window & { adsbygoogle?: unknown[]; googletag?: { cmd: (() => void)[]; defineSlot: (...a: unknown[]) => { addService: (s: unknown) => unknown } | null; pubads: () => unknown; enableServices: () => void; display: (id: string) => void } };

/** `wideOnly`: for side rails that phones don't show (no request is made on a narrow screen). */
export function AdSlot({ slot, className, wideOnly }: { slot: AdSlotKey; className?: string; wideOnly?: boolean }) {
  const path = usePathname() ?? "/";
  const { status, user } = useAccount();
  const { adFree, kind, level, group, ready } = usePrefs();
  const [ad, setAd] = useState<PublicAd | null>(null);
  const [label, setLabel] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const locale = path.startsWith("/en") ? "en" : "bn";

  // Choose (once the account is known, so members get member campaigns and ad-free plans none).
  useEffect(() => {
    if (status !== "ready" || (user && !ready) || adFree || adFreePath(path, slot)) return;
    if (wideOnly && !window.matchMedia("(min-width: 1024px)").matches) return;
    let alive = true;
    const q: Record<string, string> = { l: locale, m: user ? "1" : "0", d: window.matchMedia("(min-width: 768px)").matches ? "desktop" : "mobile" };
    if (user && kind) q.k = kind;
    if (user && level) q.lv = level;
    if (user && group) q.g = group;
    ask(path, slot, q).then((a) => {
      // AdSense Auto ads (if the admin allows them) need only the script on the page.
      if (a.autoAds) void script(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(a.autoAds)}`, { crossorigin: "anonymous" }).catch(() => {});
      if (!alive) return;
      setLabel(a.label ?? "");
      setAd(a.ads[slot] ?? null);
    });
    return () => {
      alive = false;
      setAd(null);
    };
  }, [status, user, ready, adFree, kind, level, group, path, slot, locale, wideOnly]);

  // Count an impression once it has been at least half visible for a second.
  useEffect(() => {
    const el = box.current;
    if (!ad || !el) return;
    let t: ReturnType<typeof setTimeout> | null = null;
    let done = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (done) return;
        if (e?.isIntersecting) t = setTimeout(() => ((done = true), impression(ad), io.disconnect()), 1000);
        else if (t) clearTimeout(t);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (t) clearTimeout(t);
    };
  }, [ad]);

  // Network units fill themselves in once their script is there.
  useEffect(() => {
    if (!ad) return;
    const w = window as W;
    if (ad.adsense) {
      script(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ad.adsense.client)}`, { crossorigin: "anonymous" })
        .then(() => (w.adsbygoogle = w.adsbygoogle ?? []).push({}))
        .catch(() => setAd(null));
    } else if (ad.gam) {
      const id = `gam-${ad.id}-${slot}`;
      const gam = ad.gam;
      script("https://securepubads.g.doubleclick.net/tag/js/gpt.js")
        .then(() => {
          const g = w.googletag!;
          g.cmd = g.cmd ?? [];
          g.cmd.push(() => {
            g.defineSlot(gam.path, gam.sizes, id)?.addService(g.pubads());
            g.enableServices();
            g.display(id);
          });
        })
        .catch(() => setAd(null));
    }
  }, [ad, slot]);

  if (!ad) return null;
  const click = ad.link ? `/api/ads/click?c=${ad.id}&s=${slot}` : undefined;
  return (
    <aside ref={box} aria-label={label} className={cn("nd-ad mx-auto w-full print:hidden", slot === "article-side" ? "max-w-[300px]" : "max-w-3xl", className)}>
      <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">{label}</p>
      {ad.kind === "image" && ad.image && (
        <a href={click} target="_blank" rel="sponsored noopener" className="block overflow-hidden rounded-2xl bg-card shadow-soft">
          <picture>
            {ad.imageWide && <source media="(min-width: 768px)" srcSet={ad.imageWide} />}
            <img src={ad.image} alt={ad.title ?? label} loading="lazy" className="block h-auto w-full" />
          </picture>
        </a>
      )}
      {ad.kind === "text" && (
        <a href={click} target="_blank" rel="sponsored noopener" className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft transition hover:shadow-hover">
          {ad.image && (
            // eslint-disable-next-line @next/next/no-img-element -- small advertiser logo
            <img src={ad.image} alt="" loading="lazy" className="size-12 shrink-0 rounded-xl object-cover" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{ad.title}</span>
            {ad.body && <span className="line-clamp-2 text-sm text-muted-foreground">{ad.body}</span>}
          </span>
          {ad.cta && <span className="shrink-0 rounded-full bg-foreground px-3.5 py-2 text-xs font-semibold text-background">{ad.cta}</span>}
        </a>
      )}
      {ad.kind === "html" && ad.html && (
        // A partner's code runs in its own sandbox: no access to this page, its cookies or the account.
        <iframe
          title={label}
          srcDoc={`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><style>html,body{margin:0;padding:0;overflow:hidden}</style></head><body>${ad.html}</body></html>`}
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          loading="lazy"
          className="block w-full rounded-2xl border-0"
          style={{ height: ad.htmlHeight ?? 250 }}
        />
      )}
      {ad.adsense && <ins className="adsbygoogle block" style={{ display: "block" }} data-ad-client={ad.adsense.client} data-ad-slot={ad.adsense.slot} data-ad-format={ad.adsense.format} data-full-width-responsive="true" />}
      {ad.gam && <div id={`gam-${ad.id}-${slot}`} className="flex justify-center" style={{ minHeight: Math.min(...ad.gam.sizes.map((x) => x[1])) }} />}
    </aside>
  );
}
