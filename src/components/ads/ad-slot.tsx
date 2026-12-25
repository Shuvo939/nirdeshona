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
const queue: { c: string; s: string; t: string; d: string; a: string }[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
type Dims = { d: "m" | "d"; a: "m" | "g" };
function beacon(ad: PublicAd, t: "i" | "vs" | "vc", dims: Dims) {
  if (t === "i") bumpSeen(ad);
  queue.push({ c: ad.id, s: ad.slot, t, ...dims });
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
/** `off`: the page knows this viewer gets no ads here (a Pro learner of the course). */
export function AdSlot({ slot, className, wideOnly, off }: { slot: AdSlotKey; className?: string; wideOnly?: boolean; off?: boolean }) {
  const path = usePathname() ?? "/";
  const { status, user } = useAccount();
  const { adFree, kind, level, group, ready } = usePrefs();
  const [ad, setAd] = useState<PublicAd | null>(null);
  const [label, setLabel] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const locale = path.startsWith("/en") ? "en" : "bn";
  const [wide] = useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches);
  const dims: Dims = { d: wide ? "d" : "m", a: user ? "m" : "g" };

  // Choose (once the account is known, so members get member campaigns and ad-free plans none).
  useEffect(() => {
    if (off || status !== "ready" || (user && !ready) || adFree || adFreePath(path, slot)) return;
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
  }, [off, status, user, ready, adFree, kind, level, group, path, slot, locale, wideOnly]);

  // Count an impression once it has been at least half visible for a second.
  useEffect(() => {
    const el = box.current;
    if (!ad || !el) return;
    let t: ReturnType<typeof setTimeout> | null = null;
    let done = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (done) return;
        if (e?.isIntersecting)
          t = setTimeout(() => {
            done = true;
            beacon(ad, "i", dims);
            io.disconnect();
          }, 1000);
        else if (t) clearTimeout(t);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (t) clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dims only change with the account, which reloads the ad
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

  if (!ad || off) return null;
  const click = ad.link ? `/api/ads/click?c=${ad.id}&s=${slot}&d=${dims.d}&a=${dims.a}` : undefined;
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
      {ad.kind === "video" && ad.video && (
        <div className="overflow-hidden rounded-2xl bg-black shadow-soft">
          <VideoAd video={ad.video} label={ad.title ?? label} onStart={() => beacon(ad, "vs", dims)} onEnd={() => beacon(ad, "vc", dims)} onFail={() => setAd(null)} />
          {(ad.title || ad.cta) && click && (
            <a href={click} target="_blank" rel="sponsored noopener" className="flex items-center gap-3 bg-card px-3.5 py-3">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{ad.title}</span>
              {ad.cta && <span className="shrink-0 rounded-full bg-foreground px-3.5 py-2 text-xs font-semibold text-background">{ad.cta}</span>}
            </a>
          )}
        </div>
      )}
      {ad.kind === "rich" && (
        <div className="overflow-hidden rounded-2xl bg-card shadow-soft" style={ad.bg ? { background: ad.bg, color: readableOn(ad.bg) } : undefined}>
          {ad.video ? (
            <VideoAd video={ad.video} label={ad.title ?? label} onStart={() => beacon(ad, "vs", dims)} onEnd={() => beacon(ad, "vc", dims)} onFail={() => setAd(null)} />
          ) : (
            ad.image && (
              <a href={click} target="_blank" rel="sponsored noopener" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element -- advertiser images of any size */}
                <img src={ad.image} alt="" loading="lazy" className="block aspect-[16/9] w-full object-cover" />
              </a>
            )
          )}
          <a href={click} target="_blank" rel="sponsored noopener" className="flex items-center gap-3 p-3.5 sm:p-4">
            {ad.logo && (
              // eslint-disable-next-line @next/next/no-img-element -- advertiser logo
              <img src={ad.logo} alt="" loading="lazy" className="size-11 shrink-0 rounded-xl bg-white object-contain p-0.5" />
            )}
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-semibold leading-snug">{ad.title}</span>
              {ad.body && <span className="mt-0.5 line-clamp-2 block text-sm opacity-75">{ad.body}</span>}
            </span>
            {ad.cta && <span className={cn("shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold", ad.bg ? "bg-white text-black" : "bg-foreground text-background")}>{ad.cta}</span>}
          </a>
        </div>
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

/** Dark or light text for a background colour (#rrggbb). */
function readableOn(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111111" : "#ffffff";
}

/**
 * A video ad: muted, plays while at least half on screen and pauses when scrolled away (no data
 * spent off screen); a button turns the sound on. With "reduce motion" it waits for a tap.
 * Reports one start and one "watched to the end" per showing.
 */
function VideoAd({ video, label, onStart, onEnd, onFail }: { video: { src: string; poster: string | null; loop: boolean }; label: string; onStart: () => void; onEnd: () => void; onFail: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(true);
  const started = useRef(false);
  const ended = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calm = document.documentElement.dataset.motion === "reduce" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting && !calm) void el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="relative">
      <video
        ref={ref}
        src={video.src}
        poster={video.poster ?? undefined}
        muted={muted}
        playsInline
        loop={video.loop}
        preload="metadata"
        aria-label={label}
        // A video that can't load takes its ad with it (no empty black box).
        onError={onFail}
        className="block aspect-video w-full bg-black object-cover"
        onPlay={() => {
          setPaused(false);
          if (!started.current) {
            started.current = true;
            onStart();
          }
        }}
        onPause={() => setPaused(true)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (!ended.current && v.duration > 0 && v.currentTime / v.duration > 0.95) {
            ended.current = true;
            onEnd();
          }
        }}
        onClick={(e) => {
          const v = e.currentTarget;
          if (v.paused) void v.play().catch(() => {});
          else v.pause();
        }}
      />
      {paused && (
        <span aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="grid size-14 place-items-center rounded-full bg-black/55 text-white">
            <svg viewBox="0 0 24 24" className="ml-1 size-6 fill-current">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </span>
      )}
      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        aria-label={muted ? "Sound on" : "Sound off"}
        className="absolute bottom-2 right-2 grid size-9 place-items-center rounded-full bg-black/60 text-white"
      >
        {muted ? (
          <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-current" strokeWidth={2}>
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path d="m23 9-6 6M17 9l6 6" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-current" strokeWidth={2}>
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
          </svg>
        )}
      </button>
    </div>
  );
}
