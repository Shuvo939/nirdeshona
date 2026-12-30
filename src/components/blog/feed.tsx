"use client";

import { ChevronDown, EyeOff, Flame, Loader2, Sparkles, ThumbsDown, Wand2 } from "@/components/icons";

import { confirmNow } from "@/components/ui/confirm";
import { useCallback, useEffect, useRef, useState } from "react";

import { feedHistory, feedPrefs } from "@/lib/blog/history";
import { feedSignal } from "@/lib/feed/signals";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { useAccount } from "@/components/account/account-provider";
import { ThreadCard, type ThreadCardLabels } from "@/components/feed/thread-card";

import { ActivityCard, type ActivityLabels } from "@/components/feed/activity-card";
import { FeedSettings, FeedStart, type FeedSettingsLabels } from "./feed-settings";
import { FeedCard, StoryCard, type CommunityLabels, type FeedCardLabels, type FeedPost } from "./feed-card";

export type FeedLabels = FeedCardLabels & {
  forYou: string;
  latest: string;
  popular: string;
  all: string;
  loadMore: string;
  loading: string;
  empty: string;
  /** The "following" tab when it has nothing, signed in or not. */
  followingEmpty: string;
  followingLogin: string;
  error: string;
  hidden: string;
  undo: string;
  /** The ⚙ feed settings sheet (left out where the feed can't be tuned). */
  settings?: FeedSettingsLabels;
  /** The cards of things to do in the community feed. */
  activity?: ActivityLabels;
};
type Sort = "foryou" | "latest" | "popular";
type Signals = ReturnType<typeof feedHistory.signals>;

const newSeed = () => Math.random().toString(36).slice(2, 10);
const SKIP = "nd.feed.startSkipped";
/** Posts in the list, without the activity cards between them: what the next page starts from. */
const postsIn = (xs: FeedPost[]) => xs.filter((x) => !x.activity).length;
const skippedStart = () => {
  try {
    return Date.now() - Number(localStorage.getItem(SKIP) ?? 0) < 14 * 86_400_000;
  } catch {
    return false;
  }
};

/*
 * Like a social app: coming back to a feed — by Back, a tab, the logo or any link — shows it
 * exactly as it was left: same posts, same order, same place. It starts fresh only when it was
 * left more than KEEP ago, on a reload, or when the reader taps the feed's own tab while on it
 * (that scrolls to the top and brings new posts). The state lives in sessionStorage.
 */
type Saved = { sort: Sort; cat: string | null; items: FeedPost[]; more: boolean; seed: string; frozen: Signals | null; hidden: Record<string, boolean>; y: number; anchor: string | null; off: number; at: number };
const KEEP = 30 * 60_000;
const storeKey = (k: string) => `nd.feedstate.${k}`;
/** True while React hydrates the server HTML of this feed (its markup is already in the page). */
const hydrating = (key: string) => typeof document !== "undefined" && !!document.querySelector(`[data-feed="${CSS.escape(key)}"]`);
/** How this document was opened: a reload starts fresh; Back into a reloaded page restores. */
const navType = () => (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
/** Ids of the post cards that are at least partly on screen right now. */
const visibleIds = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-post]"))
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    })
    .map((el) => el.dataset.post!);
function readSaved(key: string): Saved | null {
  if (typeof window === "undefined") return null;
  try {
    const s = JSON.parse(sessionStorage.getItem(storeKey(key)) ?? "null") as Saved | null;
    return s && Date.now() - s.at < KEEP && Array.isArray(s.items) ? s : null;
  } catch {
    return null;
  }
}

/** Where a card was just put away: one line that brings it back. */
function Undo({ text, label, onClick }: { text: string; label: string; onClick: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm shadow-soft">
      <span className="text-muted-foreground">{text}</span>
      <button type="button" onClick={onClick} className="shrink-0 rounded-full px-3 py-1.5 font-semibold hover:bg-muted">
        {label}
      </button>
    </div>
  );
}

/**
 * The blog feed. "For you" (default) is ranked for this reader from their own history and, when
 * signed in, their reactions, saves and comments; "Latest" and "Popular" are the same for everyone.
 * The first page comes with the cached page, the rest load as the reader scrolls.
 */
export function BlogFeed({
  locale,
  initial,
  initialMore,
  labels,
  community,
  loginHref,
  signupHref,
  top,
  author,
  stateKey,
  mix = false,
  threadLabels,
  story = false,
  nav,
  fixedCat,
  personal,
}: {
  /** A signed-in reader's page: the server already ranked the first page "for you" with this seed. */
  personal?: { seed: string; start?: { key: string; name: string }[] | null };
  /** The community home: its sections on the left and the order as a dropdown on the right, in one row. */
  nav?: React.ReactNode;
  /** A feed of one kind only (the Groups tab: "k:groups"); its ranking and ⚙ stay the same. */
  fixedCat?: string;
  /** The blog's own list (and a writer's): Medium-style stories in one white list, not boxed cards. */
  story?: boolean;
  /** The community feed: members' posts, group posts and questions mixed in (lib/feed/mixed.ts). */
  mix?: boolean;
  threadLabels?: ThreadCardLabels;
  /** A member's profile: only their posts, newest first, no tabs or topics. */
  author?: string;
  /** Where this feed keeps its state for Back (one per page: blog language, profile). */
  stateKey: string;
  locale: Locale;
  initial: FeedPost[];
  initialMore: boolean;
  topics: { slug: string; name: string }[];
  labels: FeedLabels;
  community: CommunityLabels;
  loginHref: string;
  signupHref: string;
  top?: React.ReactNode;
}) {
  // In-app navigation mounts the feed on the client: restore right away. A full page load hydrates
  // the server HTML first (restoring there would not match it), so that case is handled after mount.
  const [hydrated] = useState(() => hydrating(stateKey));
  const [restored, setRestored] = useState(() => (hydrated ? null : readSaved(stateKey)));
  const decided = useRef(false);
  const [sort, setSort] = useState<Sort>(restored?.sort ?? (author ? "latest" : "foryou"));
  const [cat, setCat] = useState<string | null>(fixedCat ?? restored?.cat ?? null);
  const account = useAccount();
  const [items, setItems] = useState(restored?.items ?? initial);
  const [more, setMore] = useState(restored?.more ?? initialMore);
  const [busy, setBusy] = useState(false);
  // Only a new list (tab, topic, refresh) dims the old one; loading more while scrolling never does.
  const [swapping, setSwapping] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hidden, setHidden] = useState<Record<string, boolean>>(restored?.hidden ?? {});
  // A member the feed knows almost nothing about: topics to start from, above the list.
  const [start, setStart] = useState<{ key: string; name: string }[] | null>(personal?.start?.length ? personal.start : null);
  // The reader said "later" to the topic picker on this device: drop the server's copy after hydration.
  useEffect(() => {
    if (personal?.start?.length && skippedStart()) queueMicrotask(() => setStart(null));
  }, [personal]);
  const req = useRef(0);
  const seed = useRef(restored?.seed ?? personal?.seed ?? newSeed());
  // Signals are frozen when a list starts, so later pages come from the same ranking (no skipped posts).
  // The server ranked a personal first page from what it knows alone, so its later pages send none.
  const frozen = useRef<Signals | null>(restored?.frozen ?? (personal ? ({} as Signals) : null));
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (opts: { sort: Sort; cat: string | null; offset: number; replace: boolean; keepVisible?: boolean }) => {
      const id = ++req.current;
      setBusy(true);
      setSwapping(opts.replace && !opts.keepVisible);
      setFailed(false);
      try {
        let res: Response;
        if (opts.sort === "foryou") {
          if (opts.replace || !frozen.current) frozen.current = feedHistory.signals();
          res = await fetch("/api/blog/feed", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ locale, cat: opts.cat ?? undefined, offset: opts.offset, seed: seed.current, signals: frozen.current, ...(mix && (!opts.cat || opts.cat.startsWith("k:")) ? { mix: true, page: Math.ceil(opts.offset / 10), off: feedPrefs.get().off } : {}) }),
          });
        } else {
          const qs = new URLSearchParams({ locale, sort: opts.sort, offset: String(opts.offset) });
          if (opts.cat) qs.set("cat", opts.cat);
          if (author) qs.set("author", author);
          if (mix && (!opts.cat || opts.cat.startsWith("k:"))) qs.set("mix", "1");
          res = await fetch(`/api/blog/feed?${qs}`);
        }
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { items: FeedPost[]; more: boolean; thin?: boolean; choices?: { key: string; name: string }[] };
        if (id !== req.current) return; // a newer tab/topic click won
        if (opts.replace) setStart(data.thin && data.choices?.length && !skippedStart() ? data.choices : null);
        // The first swap after a page load keeps the cards already on screen where they are, so the
        // reader's own order doesn't make the page jump under them (layout shift); it starts below them.
        const onScreen = opts.keepVisible ? visibleIds() : [];
        setItems((old) => {
          if (!opts.replace) return [...old, ...data.items.filter((x) => !old.some((o) => o.id === x.id))];
          const kept = old.filter((o) => onScreen.includes(o.id));
          return kept.length ? [...kept, ...data.items.filter((x) => !onScreen.includes(x.id))] : data.items;
        });
        setMore(data.more);
      } catch {
        if (id === req.current) setFailed(true);
      } finally {
        if (id === req.current) setBusy(false);
      }
    },
    [locale, author, mix],
  );

  // The cached first page is the same for everyone; swap in this reader's own order right away —
  // unless the reader came Back, then the feed is put back where they left it.
  useEffect(() => {
    if (restored) {
      // Put the post that was at the top back at the same height; cards above may still be
      // settling (counts, pictures), so keep re-aligning for a moment unless the reader scrolls.
      let stop = false;
      const halt = () => (stop = true);
      const opts = { passive: true, once: true } as const;
      window.addEventListener("wheel", halt, opts);
      window.addEventListener("touchstart", halt, opts);
      window.addEventListener("keydown", halt, { once: true });
      const align = () => {
        const el = restored.anchor ? document.querySelector<HTMLElement>(`[data-post="${restored.anchor}"]`) : null;
        const target = el ? window.scrollY + el.getBoundingClientRect().top - restored.off : restored.y;
        if (Math.abs(window.scrollY - target) > 1) window.scrollTo(0, target);
      };
      const timers = [0, 60, 150, 300, 500, 800, 1200, 1800].map((ms) => window.setTimeout(() => !stop && align(), ms));
      timers.push(window.setTimeout(() => (settling.current = false), 1900));
      return () => {
        timers.forEach((x) => window.clearTimeout(x));
        window.removeEventListener("wheel", halt);
        window.removeEventListener("touchstart", halt);
        window.removeEventListener("keydown", halt);
      };
    }
    if (decided.current) return;
    decided.current = true;
    const late = hydrated && navType() === "back_forward" ? readSaved(stateKey) : null;
    if (late) {
      queueMicrotask(() => {
        seed.current = late.seed;
        frozen.current = late.frozen;
        settling.current = true;
        setSort(late.sort);
        setCat(late.cat);
        setItems(late.items);
        setMore(late.more);
        setHidden(late.hidden);
        setRestored(late);
      });
      return;
    }
    // Already this reader's own order (rendered on the server for a signed-in member): nothing to swap.
    // A guest with nothing learned yet (first visit, crawlers) would get the same order back:
    // keep the cached page and skip the request (it would wake the database for nothing).
    const freshGuest = document.documentElement.dataset.account !== "in" && feedHistory.isEmpty();
    if (!author && !personal && !freshGuest) queueMicrotask(() => void load({ sort: "foryou", cat: null, offset: 0, replace: true, keepVisible: true }));
  }, [load, restored, author, hydrated, stateKey, personal]);


  // Keep the state for Back: on every change and, lightly, while scrolling.
  const settling = useRef(!!restored); // no saving while a restored feed is being put back in place
  const snap = useRef<Omit<Saved, "y" | "anchor" | "off" | "at">>(null);
  useEffect(() => {
    snap.current = { sort, cat, items, more, seed: seed.current, frozen: frozen.current, hidden };
  }, [sort, cat, items, more, hidden]);
  useEffect(() => {
    let t: number | undefined;
    const save = () => {
      if (!snap.current || settling.current) return;
      try {
        // The first post still on screen, and where it sits: restoring by post survives height changes.
        const top = [...document.querySelectorAll<HTMLElement>("[data-post]")].find((el) => el.getBoundingClientRect().bottom > 72);
        const saved: Saved = { ...snap.current, frozen: frozen.current, y: window.scrollY, anchor: top?.dataset.post ?? null, off: top?.getBoundingClientRect().top ?? 0, at: Date.now() };
        sessionStorage.setItem(storeKey(stateKey), JSON.stringify(saved));
      } catch {
        /* storage full or blocked */
      }
    };
    const onScroll = () => {
      window.clearTimeout(t);
      t = window.setTimeout(save, 150);
    };
    save();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
    };
  }, [stateKey, items, sort, cat, hidden, more]);

  // Tapping a link to this very page (the feed's tab, the logo) while on it: back to the top with new posts.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target === "_blank" || !a.closest("header, nav")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname) return;
      window.scrollTo({ top: 0, behavior: "smooth" });
      const now = snap.current;
      if (!now) return;
      if (now.sort === "foryou") seed.current = newSeed();
      void load({ sort: now.sort, cat: now.cat, offset: 0, replace: true });
    };
    // Capture: Next's Link cancels the click before it would bubble up here.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [load]);

  // The feed was tuned (⚙, the start card): a fresh "for you" list from what it now knows.
  const retune = () => {
    seed.current = newSeed();
    frozen.current = null;
    setSort("foryou");
    window.scrollTo({ top: 0 });
    void load({ sort: "foryou", cat, offset: 0, replace: true });
  };
  // Kinds of activity cards the reader turned down on this device: the server's first page may still hold one.
  const [off, setOff] = useState<string[]>([]);
  useEffect(() => {
    const on = () => {
      const muted = new Set(feedHistory.signals().prefs?.muted ?? []);
      setItems((xs) => xs.filter((x) => !(x.author?.id && muted.has(x.author.id))));
      setOff(feedPrefs.get().off ?? []);
    };
    window.addEventListener("nd:feed-prefs", on);
    return () => window.removeEventListener("nd:feed-prefs", on);
  }, []);
  const [turnedOff, setTurnedOff] = useState<string | null>(null);
  useEffect(() => {
    queueMicrotask(() => setOff(feedPrefs.get().off ?? []));
  }, []);
  const tuneActivity = (kind: string, on: boolean) => {
    const p = feedPrefs.get();
    feedPrefs.set({ ...p, off: on ? (p.off ?? []).filter((x) => x !== kind) : [...new Set([...(p.off ?? []), kind])] });
  };
  const gear = labels.settings ? <FeedSettings L={labels.settings} locale={locale} loginHref={loginHref} onDone={retune} /> : null;
  const choose = (next: { sort?: Sort; cat?: string | null }) => {
    const s = next.sort ?? sort;
    const c = next.cat === undefined ? cat : next.cat;
    if (s === sort && c === cat) return;
    if (s === "foryou") seed.current = newSeed();
    setSort(s);
    setCat(c);
    void load({ sort: s, cat: c, offset: 0, replace: true });
  };

  // Endless scroll: fetch the next page as the end of the list comes into view.
  useEffect(() => {
    const el = end.current;
    if (!el || !more || busy || failed) return;
    const io = new IntersectionObserver((e) => e[0]?.isIntersecting && void load({ sort, cat, offset: postsIn(items), replace: false }), { rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [more, busy, failed, sort, cat, items, load]);

  // Hiding or "less like this" is a step back, so it asks first (unless the menu already asked).
  const hide = async (p: FeedPost, less: boolean, confirmed = false) => {
    if (!confirmed && labels.tune && !(await confirmNow({ title: less ? labels.tune.less : labels.hide, text: labels.tune.hideText, confirmLabel: less ? labels.tune.lessYes : labels.tune.hideYes, icon: less ? <ThumbsDown className="size-5" /> : <EyeOff className="size-5" /> }))) return;
    feedHistory.hide({ id: p.id, cat: p.categorySlug }, less);
    feedSignal({ type: less ? "less" : "hide", item: p.id });
    setHidden((h) => ({ ...h, [p.id]: less }));
  };
  const unhide = (p: FeedPost) => {
    feedHistory.unhide({ id: p.id, cat: p.categorySlug }, !!hidden[p.id]);
    feedSignal({ type: "unhide", item: p.id });
    setHidden((h) => {
      const n = { ...h };
      delete n[p.id];
      return n;
    });
  };

  const tab = (s: Sort, Icon: typeof Flame, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={sort === s}
      onClick={() => choose({ sort: s })}
      className={cn(
        // Plain words with the chosen one underlined (LinkedIn / Medium), on the blog and the community alike.
        "-mb-px inline-flex h-11 items-center gap-1.5 whitespace-nowrap border-b-2 px-0.5 text-sm font-semibold transition sm:px-1 sm:text-[15px]",
        sort === s ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="size-4" /> {label}
    </button>
  );

  return (
    <div data-feed={stateKey} className="flex min-w-0 flex-col gap-4">
      {/* Tabs above the composer (Facebook-style) when the feed has its own nav. */}
      {!nav && top}
      {!author && (
      <div className="flex flex-col gap-3">
        {nav ? (
          <div className="flex items-center gap-2 bg-card py-1.5 pl-1 pr-2 shadow-soft sm:rounded-2xl sm:pl-3 lg:-mb-1 lg:bg-transparent lg:p-0 lg:shadow-none">
            <div className="min-w-0 flex-1">{nav}</div>
            <label className="relative ml-auto shrink-0">
              <span className="sr-only">{labels.forYou}</span>
              <select
                value={sort}
                onChange={(e) => choose({ sort: e.target.value as Sort })}
                className="h-9 appearance-none rounded-full bg-muted py-0 pl-3.5 pr-8 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
              >
                <option value="foryou">{labels.forYou}</option>
                <option value="latest">{labels.latest}</option>
                <option value="popular">{labels.popular}</option>
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </label>
            {gear}
          </div>
        ) : (
          <div role="tablist" className="flex gap-4 border-b border-border">
            {tab("foryou", Wand2, labels.forYou)}
            {tab("latest", Sparkles, labels.latest)}
            {tab("popular", Flame, labels.popular)}
            {gear && <div className="ml-auto self-center pb-1">{gear}</div>}
          </div>
        )}
        {/* No topic chips: the feed picks topics for the reader; ⚙ is where they steer it. */}
      </div>
      )}
      {nav && top}
      {start && sort === "foryou" && labels.settings && (
        <FeedStart
          L={labels.settings}
          locale={locale}
          choices={start}
          onDone={(picked) => {
            setStart(null);
            if (picked) retune();
            else
              try {
                localStorage.setItem(SKIP, String(Date.now()));
              } catch {}
          }}
        />
      )}

      <div className={cn("flex flex-col transition-opacity", story ? "overflow-hidden bg-card sm:rounded-2xl sm:border sm:border-border sm:shadow-soft" : "gap-4", busy && swapping && items.length > 0 && "opacity-70")} aria-busy={busy}>
        {items.map((p) =>
          p.activity ? (
            !labels.activity ? null : p.id === turnedOff ? (
              <Undo key={p.id} text={labels.activity.A.lessDone} label={labels.activity.A.undo} onClick={() => (setTurnedOff(null), tuneActivity(p.activity!.kind, true))} />
            ) : off.includes(p.activity.kind) ? null : (
              <ActivityCard key={p.id} a={p.activity} id={p.id} locale={locale} L={labels.activity} onLess={(kind) => (setTurnedOff(p.id), tuneActivity(kind, false))} />
            )
          ) : p.id in hidden ? (
            <Undo key={p.id} text={labels.hidden} label={labels.undo} onClick={() => unhide(p)} />
          ) : p.thread && threadLabels ? (
            <ThreadCard key={p.id} t={p.thread} locale={locale} L={threadLabels} community={community} onHide={(less, ok) => void hide(p, less, ok)} feed={{ post: p, tune: labels.tune }} />
          ) : (
            story ? (
              <StoryCard key={p.id} p={p} locale={locale} labels={labels} community={community} loginHref={loginHref} onHide={author ? undefined : (less, ok) => void hide(p, less, ok)} />
            ) : (
              <FeedCard key={p.id} p={p} locale={locale} labels={labels} community={community} loginHref={loginHref} signupHref={signupHref} onHide={author ? undefined : (less, ok) => void hide(p, less, ok)} />
            )
          ),
        )}
        {!busy && items.length === 0 && !failed && (
          <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
            {cat === "k:following" ? (account.user ? labels.followingEmpty : labels.followingLogin) : labels.empty}
          </p>
        )}
      </div>

      <div ref={end} className="flex justify-center py-2 empty:-mt-4 empty:py-0">
        {failed ? (
          <button type="button" onClick={() => void load({ sort, cat, offset: postsIn(items), replace: false })} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted">
            {labels.error}
          </button>
        ) : busy ? (
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> {labels.loading}
          </span>
        ) : more ? (
          <button type="button" onClick={() => void load({ sort, cat, offset: postsIn(items), replace: false })} className="rounded-full border border-border bg-card px-5 py-2 text-sm font-semibold shadow-soft hover:bg-muted">
            {labels.loadMore}
          </button>
        ) : null}
      </div>
    </div>
  );
}
