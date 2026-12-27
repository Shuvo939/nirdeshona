"use client";

import { Ban, Check, Loader2, Minus, Plus, RotateCcw, Search, Settings, SlidersHorizontal, X } from "@/components/icons";
import { useCallback, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { Popover } from "@/components/ui/popover";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import { feedHistory, feedPrefs } from "@/lib/blog/history";
import { feedSignal, sendNow } from "@/lib/feed/signals";
import { toast } from "@/components/community/toast";
import { formatDate, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export type FeedSettingsLabels = Dict["blog"]["feed"]["settings"];

type Topic = { key: string; name: string; level?: number; kind?: "group" | "subject" | "level" | "blog" };
type Person = { id: string; name: string; image: string | null };
type Data = {
  signedIn: boolean;
  learn?: boolean;
  restoreUntil?: string | null;
  interests?: Topic[];
  blocked?: Topic[];
  muted?: Person[];
  authors?: Person[];
  choices?: Topic[];
  stats?: { topics: number; writers: number; read: number; hidden: number };
};
type Tab = "interests" | "explore" | "writers" | "hidden";

/*
 * The sheet's data is kept in this tab (sessionStorage) and shown at once on the next open; it is
 * read again only when older than two minutes. Changes made here update the kept copy, so nothing
 * is loaded twice for the same answer.
 */
const KEEP_MS = 2 * 60_000;
const keyOf = (l: string) => `nd.feedSheet.${l}`;
function kept(l: string): { at: number; data: Data } | null {
  try {
    return JSON.parse(sessionStorage.getItem(keyOf(l)) ?? "null");
  } catch {
    return null;
  }
}
function keep(l: string, data: Data | null) {
  try {
    if (data) sessionStorage.setItem(keyOf(l), JSON.stringify({ at: Date.now(), data }));
    else sessionStorage.removeItem(keyOf(l));
  } catch {}
}

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/** Three bars for how strong an interest is. */
function Strength({ level }: { level: number }) {
  return (
    <span aria-hidden className="flex items-end gap-0.5">
      {[1, 2, 3].map((n) => (
        <span key={n} className={cn("w-1 rounded-full", n === 1 ? "h-2" : n === 2 ? "h-3" : "h-4", n <= level ? "bg-foreground" : "bg-foreground/15")} />
      ))}
    </span>
  );
}

const round = "grid size-9 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-foreground/10 active:scale-95 disabled:opacity-40";

/**
 * The ⚙ on the feed: what the feed learned on its own (Medium's "Refine recommendations",
 * Quora's interests). Four tabs — interests (more / less / not this, strongest first), find topics
 * (search groups, subjects, exam levels and blog topics), writers (read most, muted) and hidden —
 * with the numbers on top and "start over" tucked under ⋯. Every change is learned at once.
 */
export function FeedSettings({ L, locale, loginHref, onDone }: { L: FeedSettingsLabels; locale: Locale; loginHref: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const [tab, setTab] = useState<Tab>("interests");
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const [confirm, dialog] = useConfirm(locale);
  const { user } = useAccount();
  const nf = (n: number) => n.toLocaleString(locale === "en" ? "en-US" : "bn-BD");

  const load = useCallback(
    async (force = false) => {
      const k = kept(locale);
      if (k) setData(k.data);
      if (k && !force && Date.now() - k.at < KEEP_MS) return;
      try {
        const r = await fetch(`/api/feed/profile?locale=${locale}`, { cache: "no-store" });
        const d = r.ok ? ((await r.json()) as Data) : { signedIn: false };
        setData(d);
        if (d.signedIn) keep(locale, d);
      } catch {
        if (!k) setData({ signedIn: false });
      }
    },
    [locale],
  );

  const act = async (id: string, ev: Parameters<typeof sendNow>[0], patch: (d: Data) => Data) => {
    setBusy(id);
    await sendNow(ev);
    setData((d) => {
      const next = d ? patch(d) : d;
      if (next?.signedIn) keep(locale, next);
      return next;
    });
    setChanged(true);
    setBusy(null);
  };
  const level = (t: Topic, by: number) => (d: Data) => ({ ...d, interests: d.interests?.map((x) => (x.key === t.key ? { ...x, level: Math.max(1, Math.min(3, (x.level ?? 1) + by)) } : x)) });
  const boost = (t: Topic) => act(t.key, [{ type: "boost_topic", topic: t.key }], level(t, 1));
  // − steps down; from the lowest step it would take the topic away, so only then it asks first.
  const lower = async (t: Topic) => {
    if ((t.level ?? 1) > 1) return act(t.key, [{ type: "lower_topic", topic: t.key }], level(t, -1));
    if (!(await confirm({ title: fill(L.removeTopic, { name: t.name }), text: L.removeText, confirmLabel: L.removeYes, icon: <Minus className="size-5" /> }))) return;
    return act(t.key, [{ type: "unfollow_topic", topic: t.key }], (d) => ({ ...d, interests: d.interests?.filter((x) => x.key !== t.key), choices: [t, ...(d.choices ?? [])] }));
  };
  const drop = async (t: Topic) =>
    (await confirm({ title: fill(L.notInterested, { name: t.name }), text: fill(L.topicText, { name: t.name }), confirmLabel: L.confirmYes, icon: <Ban className="size-5" /> })) &&
    act(t.key, [{ type: "not_topic", topic: t.key }], (d) => ({ ...d, interests: d.interests?.filter((x) => x.key !== t.key), blocked: [...(d.blocked ?? []), t] }));
  const add = (t: Topic) =>
    act(t.key, [{ type: "follow_topic", topic: t.key }], (d) => ({ ...d, choices: d.choices?.filter((x) => x.key !== t.key), interests: [{ ...t, level: 3 }, ...(d.interests ?? [])] }));
  // Back among the topics to pick from (its old score was cleared by "never").
  const restore = (t: Topic) => act(t.key, [{ type: "unfollow_topic", topic: t.key }], (d) => ({ ...d, blocked: d.blocked?.filter((x) => x.key !== t.key), choices: [t, ...(d.choices ?? [])] }));
  const mute = async (p: Person) => {
    if (!(await confirm({ title: fill(L.notInterested, { name: p.name }), text: fill(L.muteText, { name: p.name }), confirmLabel: L.confirmYes, icon: <Ban className="size-5" /> }))) return;
    const pr = feedPrefs.get();
    feedPrefs.set({ ...pr, muted: [...new Set([...(pr.muted ?? []), p.id])], names: { ...(pr.names ?? {}), [p.id]: p.name } });
    return act(p.id, [{ type: "mute", author: p.id }], (d) => ({ ...d, authors: d.authors?.filter((x) => x.id !== p.id), muted: [...(d.muted ?? []), p] }));
  };
  const unmute = (id: string) => {
    const p = feedPrefs.get();
    feedPrefs.set({ ...p, muted: (p.muted ?? []).filter((x) => x !== id) });
    // Back where they were: among the writers you read.
    return act(id, [{ type: "unmute", author: id }], (d) => {
      const p = d.muted?.find((x) => x.id === id);
      return { ...d, muted: d.muted?.filter((x) => x.id !== id), authors: p && !d.authors?.some((x) => x.id === id) ? [p, ...(d.authors ?? [])] : d.authors };
    });
  };

  const close = () => {
    setOpen(false);
    setMenu(false);
    if (changed) onDone();
    setChanged(false);
  };
  // Learning on or off: kept for the member on the server, and for this browser too (all a visitor has).
  const learning = data?.signedIn ? data.learn !== false : typeof window === "undefined" || feedPrefs.get().learn !== false;
  // A pause, not a deletion, so one tap either way and nothing to confirm (as on Facebook's own activity switches).
  const setLearning = async (on: boolean) => {
    setBusy("learn");
    setData((d) => (d ? { ...d, learn: on } : d));
    feedPrefs.set({ ...feedPrefs.get(), learn: on });
    if (user) await fetch("/api/feed/profile", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ learn: on }) }).catch(() => {});
    toast(on ? L.learn.resumed : L.learn.paused, 3200);
    setChanged(true);
    keep(locale, null);
    setBusy(null);
  };
  const bringBack = async () => {
    setBusy("restore");
    await fetch("/api/feed/profile", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ restore: true }) }).catch(() => {});
    setChanged(true);
    keep(locale, null);
    await load(true);
    toast(L.restored, 3200);
    setBusy(null);
  };
  const clearedRow = data?.restoreUntil && (
    <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
      <p className="min-w-0 flex-1 text-sm leading-relaxed">{fill(L.cleared, { d: formatDate(data.restoreUntil, locale) })}</p>
      <button type="button" disabled={busy === "restore"} onClick={() => void bringBack()} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
        {busy === "restore" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />} {L.restoreAll}
      </button>
    </div>
  );
  const offCards = typeof window === "undefined" ? [] : (feedPrefs.get().off ?? []).filter((k): k is keyof typeof L.cards => k in L.cards);
  const showCard = (k: string) => {
    feedPrefs.set({ ...feedPrefs.get(), off: offCards.filter((x) => x !== k) });
    setChanged(true);
    setData((d) => (d ? { ...d } : d));
  };
  const learnRow = (
    <div className="flex items-start gap-4 rounded-2xl bg-muted p-4">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">{L.learn.title}</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{learning ? L.learn.on : L.learn.off}</p>
      </div>
      <button type="button" role="switch" aria-checked={learning} aria-label={L.learn.title} disabled={busy === "learn"} onClick={() => void setLearning(!learning)} className={cn("relative h-8 w-14 shrink-0 rounded-full transition disabled:opacity-60", learning ? "bg-success" : "bg-muted-foreground/40")}>
        <span className={cn("absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform", learning && "translate-x-6")} />
      </button>
    </div>
  );
  const cardsOff = offCards.length > 0 && (
    <section className="flex flex-col gap-1">
      <h3 className="text-[15px] font-bold">{L.cardsTitle}</h3>
      <ul className="divide-y divide-border">
        {offCards.map((k) => (
          <li key={k} className="flex items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{L.cards[k]}</span>
            <button type="button" onClick={() => showCard(k)} className="h-9 shrink-0 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-foreground/10">
              {L.restore}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  const reset = async () => {
    setMenu(false);
    if (!(await confirm({ title: L.resetTitle, text: user ? `${L.resetText} ${L.resetBack}` : L.resetText, confirmLabel: L.resetYes, icon: <RotateCcw className="size-5" /> }))) return;
    feedHistory.reset();
    // The switches stay as the reader set them; only what was learned is cleared.
    const { learn, off } = feedPrefs.get();
    feedPrefs.set({ ...(learn === false ? { learn } : {}), ...(off?.length ? { off } : {}) });
    if (user) await fetch("/api/feed/profile", { method: "DELETE" }).catch(() => {});
    setChanged(true);
    keep(locale, null);
    await load(true);
  };

  const localMuted = typeof window === "undefined" ? [] : (feedPrefs.get().muted ?? []);
  const names = typeof window === "undefined" ? {} : (feedPrefs.get().names ?? {});
  const mutedPeople: Person[] = data?.signedIn ? (data.muted ?? []) : localMuted.map((id) => ({ id, name: names[id] ?? id, image: null }));
  const needle = q.trim().toLowerCase();
  const found = (data?.choices ?? []).filter((c) => !needle || c.name.toLowerCase().includes(needle));
  const kinds = ["group", "subject", "level", "blog"] as const;
  const h3 = "text-[15px] font-bold";
  const empty = (text: string) => <p className="rounded-2xl bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">{text}</p>;
  const personRow = (p: Person, action: React.ReactNode) => (
    <li key={p.id} className="flex items-center gap-3 py-2.5">
      <UserAvatar name={p.name} image={p.image} className="size-10 text-sm" />
      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{p.name}</span>
      {action}
    </li>
  );
  const pill = "h-9 shrink-0 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-foreground/10 disabled:opacity-40";

  // Title on the left; a settings button by the close button holds the rare "start over".
  const header = (
    <div className="flex w-full items-center gap-1">
      <span className="min-w-0 flex-1 truncate">{L.title}</span>
      {data?.signedIn !== false && (
        <>
          <button ref={menuBtn} type="button" aria-label={L.options} aria-expanded={menu} onClick={() => setMenu((v) => !v)} className="grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
            <Settings className="size-5" />
          </button>
          {/* In <body>, above the sheet: "start over" is a rare, careful step, so it hides here. */}
          <Popover open={menu} onClose={() => setMenu(false)} anchor={menuBtn} width={240} label={L.options} className="z-[95] p-1.5">
            <button type="button" role="menuitem" onClick={() => void reset()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-danger hover:bg-danger-soft">
              <RotateCcw className="size-4" /> {L.reset}
            </button>
          </Popover>
        </>
      )}
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setData(kept(locale)?.data ?? null);
          setTab("interests");
          setQ("");
          setOpen(true);
          void load();
        }}
        aria-label={L.open}
        title={L.open}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-foreground/10 active:scale-95"
      >
        <SlidersHorizontal className="size-[18px]" />
      </button>
      <Overlay
        open={open}
        onClose={close}
        side="full"
        title={header}
        closeLabel={L.done}
        z={85}
        footer={
          <div className="mx-auto w-full max-w-xl">
            <button type="button" onClick={close} className="h-11 w-full rounded-full bg-primary text-[15px] font-semibold text-primary-foreground">
              {L.done}
            </button>
          </div>
        }
      >
        <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-4">
          <p className="text-sm leading-relaxed text-muted-foreground">{L.lead}</p>
          {data && learnRow}
          {clearedRow}
          {data && !data.signedIn && cardsOff}
          {!data ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> {L.loading}
            </p>
          ) : !data.signedIn ? (
            <>
              <div className="rounded-2xl bg-muted p-4">
                <p className="text-[15px] leading-relaxed">{L.guest}</p>
                <Link href={loginHref} className="mt-3 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
                  {L.login}
                </Link>
              </div>
              {mutedPeople.length > 0 && (
                <section>
                  <h3 className={h3}>{L.mutedTitle}</h3>
                  <ul className="divide-y divide-border">
                    {mutedPeople.map((m) =>
                      personRow(
                        m,
                        <button type="button" className={pill} onClick={() => (feedPrefs.set({ ...feedPrefs.get(), muted: localMuted.filter((x) => x !== m.id) }), setChanged(true), setData((d) => (d ? { ...d } : d)))}>
                          {L.unmute}
                        </button>,
                      ),
                    )}
                  </ul>
                </section>
              )}
              <button type="button" onClick={() => void reset()} className="inline-flex items-center gap-2 self-start text-sm font-semibold text-danger">
                <RotateCcw className="size-4" /> {L.reset}
              </button>
            </>
          ) : (
            <>
              {data.stats && (
                <div className="grid grid-cols-4 gap-2">
                  {([
                    [data.stats.topics, L.statTopics],
                    [data.stats.writers, L.statWriters],
                    [data.stats.read, L.statRead],
                    [data.stats.hidden, L.statHidden],
                  ] as const).map(([n, label]) => (
                    <div key={label} className="rounded-2xl bg-muted/70 px-2 py-2.5 text-center">
                      <p className="text-lg font-bold leading-none tabular-nums">{nf(n)}</p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{label}</p>
                    </div>
                  ))}
                </div>
              )}
              <div role="tablist" className="sticky top-0 z-[1] -mx-4 flex gap-5 overflow-x-auto border-b border-border bg-card px-4 no-scrollbar">
                {([
                  ["interests", L.tabInterests],
                  ["explore", L.tabExplore],
                  ["writers", L.tabWriters],
                  ["hidden", L.tabHidden],
                ] as const).map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("-mb-px h-11 shrink-0 border-b-2 text-[15px] font-semibold transition", tab === k ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
                    {label}
                  </button>
                ))}
              </div>

              {tab === "interests" && (
                <section className="flex flex-col gap-2">
                  <p className="text-sm text-muted-foreground">{data.interests?.length ? L.learnedText : L.learnedEmpty}</p>
                  {data.interests?.length ? (
                    <ul className="divide-y divide-border">
                      {data.interests.map((t) => (
                        <li key={t.key} className="flex items-center gap-3 py-2.5">
                          <Strength level={t.level ?? 1} />
                          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{t.name}</span>
                          <button type="button" disabled={busy === t.key} onClick={() => void lower(t)} aria-label={fill(L.lower, { name: t.name })} title={fill(L.lower, { name: t.name })} className={round}>
                            <Minus className="size-4" />
                          </button>
                          <button type="button" disabled={busy === t.key || (t.level ?? 1) >= 3} onClick={() => void boost(t)} aria-label={fill(L.boost, { name: t.name })} title={fill(L.boost, { name: t.name })} className={round}>
                            <Plus className="size-4" />
                          </button>
                          <button type="button" disabled={busy === t.key} onClick={() => void drop(t)} aria-label={fill(L.notInterested, { name: t.name })} title={fill(L.notInterested, { name: t.name })} className={cn(round, "hover:bg-danger-soft hover:text-danger")}>
                            {busy === t.key ? <Loader2 className="size-4 animate-spin" /> : <Ban className="size-4" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <button type="button" onClick={() => setTab("explore")} className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
                      <Search className="size-4" /> {L.tabExplore}
                    </button>
                  )}
                </section>
              )}

              {tab === "explore" && (
                <section className="flex flex-col gap-4">
                  <label className="flex h-11 items-center gap-2 rounded-full bg-muted px-4 focus-within:ring-2 focus-within:ring-foreground/20">
                    <Search className="size-4 shrink-0 text-muted-foreground" />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
                    <VoiceButton onText={setQ} className="size-8" />
                    {q && (
                      <button type="button" onClick={() => setQ("")} aria-label={L.done} className="text-muted-foreground">
                        <X className="size-4" />
                      </button>
                    )}
                  </label>
                  {found.length === 0 && empty(L.noMatch)}
                  {kinds.map((k) => {
                    const list = found.filter((c) => (c.kind ?? "group") === k);
                    if (!list.length) return null;
                    return (
                      <div key={k} className="flex flex-col gap-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{L.kinds[k]}</h3>
                        <div className="flex flex-wrap gap-2">
                          {list.map((t) => (
                            <button key={t.key} type="button" disabled={busy === t.key} onClick={() => void add(t)} aria-label={fill(L.add, { name: t.name })} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-semibold ring-1 ring-border transition hover:bg-muted active:scale-[.97]">
                              {busy === t.key ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} {t.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </section>
              )}

              {tab === "writers" && (
                <section className="flex flex-col gap-1">
                  <h3 className={h3}>{L.writersTitle}</h3>
                  <p className="text-sm text-muted-foreground">{L.writersText}</p>
                  {data.authors?.length ? (
                    <ul className="divide-y divide-border">
                      {data.authors.map((p) =>
                        personRow(
                          p,
                          <button type="button" disabled={busy === p.id} onClick={() => void mute(p)} className={pill}>
                            {L.muteOne}
                          </button>,
                        ),
                      )}
                    </ul>
                  ) : (
                    <div className="mt-2">{empty(L.writersEmpty)}</div>
                  )}
                </section>
              )}

              {tab === "hidden" && (
                <section className="flex flex-col gap-4">
                  {!data.blocked?.length && !mutedPeople.length && !offCards.length && empty(L.hiddenEmpty)}
                  {cardsOff}
                  {!!data.blocked?.length && (
                    <div className="flex flex-col gap-2">
                      <h3 className={h3}>{L.blockedTitle}</h3>
                      <ul className="divide-y divide-border">
                        {data.blocked.map((t) => (
                          <li key={t.key} className="flex items-center gap-3 py-2.5">
                            <Ban className="size-4 shrink-0 text-muted-foreground" />
                            <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{t.name}</span>
                            <button type="button" disabled={busy === t.key} onClick={() => void restore(t)} className={pill}>
                              {L.restore}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {mutedPeople.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <h3 className={h3}>{L.mutedTitle}</h3>
                      <ul className="divide-y divide-border">
                        {mutedPeople.map((m) =>
                          personRow(
                            m,
                            <button type="button" disabled={busy === m.id} onClick={() => void unmute(m.id)} className={pill}>
                              {L.unmute}
                            </button>,
                          ),
                        )}
                      </ul>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </Overlay>
      {dialog}
    </>
  );
}

/** Mute a writer from a post's menu: gone from this browser's feed at once, and (signed in) everywhere. */
export function muteWriter(id: string, name: string) {
  const p = feedPrefs.get();
  if (!(p.muted ?? []).includes(id)) feedPrefs.set({ ...p, muted: [...(p.muted ?? []), id], names: { ...(p.names ?? {}), [id]: name } });
  feedSignal({ type: "mute", author: id });
}

/**
 * The first time (or while the feed knows almost nothing): a card at the top of "For you" with
 * topics to pick, like Medium's and Quora's start. Picks go to the feed at once; it then learns.
 */
export function FeedStart({ L, locale, choices, onDone }: { L: FeedSettingsLabels; locale: Locale; choices: Topic[]; onDone: (picked: boolean) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  if (!choices.length) return null;
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  return (
    <section className="bg-card p-4 shadow-soft sm:rounded-2xl sm:p-5">
      <h2 className="text-lg font-bold">{L.startTitle}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{L.startText}</p>
      <div className="mt-3.5 flex flex-wrap gap-2">
        {choices.slice(0, 12).map((t) => {
          const on = picked.includes(t.key);
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(t.key)}
              className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition active:scale-[.97]", on ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-foreground/10")}
            >
              {on ? <Check className="size-4" /> : <Plus className="size-4" />} {t.name}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          disabled={!picked.length || busy}
          onClick={async () => {
            setBusy(true);
            await sendNow(picked.map((topic) => ({ type: "follow_topic" as const, topic })));
            onDone(true);
          }}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          {busy && <Loader2 className="size-4 animate-spin" />} {L.startDone}
        </button>
        <button type="button" onClick={() => onDone(false)} className="h-10 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted">
          {L.startSkip}
        </button>
        {picked.length > 0 && <span className="ml-auto text-sm text-muted-foreground">{fill(L.startPicked, { n: picked.length.toLocaleString(locale === "en" ? "en-US" : "bn-BD") })}</span>}
      </div>
    </section>
  );
}
