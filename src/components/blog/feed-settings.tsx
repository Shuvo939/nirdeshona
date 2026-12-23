"use client";

import { Check, Loader2, Plus, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import { feedHistory, feedPrefs } from "@/lib/blog/history";
import { feedSignal, sendNow } from "@/lib/feed/signals";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

export type FeedSettingsLabels = Dict["blog"]["feed"]["settings"];

type Topic = { key: string; name: string; level?: number };
type Data = { signedIn: boolean; interests?: Topic[]; blocked?: Topic[]; muted?: { id: string; name: string; image: string | null }[]; choices?: Topic[] };

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/** A topic chip: tap × to drop (or + to add); dots show how strong the interest is. */
function Chip({ t, action, label, onClick, busy }: { t: Topic; action: "remove" | "add" | "restore"; label: string; onClick: () => void; busy?: boolean }) {
  const Icon = action === "remove" ? X : action === "add" ? Plus : RotateCcw;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      disabled={busy}
      className={cn(
        "inline-flex h-9 max-w-full items-center gap-2 rounded-full pl-3.5 pr-2 text-sm font-semibold transition active:scale-[.97]",
        action === "add" ? "bg-card text-foreground ring-1 ring-border hover:bg-muted" : "bg-muted hover:bg-foreground/10",
      )}
    >
      <span className="truncate">{t.name}</span>
      {t.level ? (
        <span aria-hidden className="flex gap-0.5">
          {[1, 2, 3].map((n) => (
            <span key={n} className={cn("size-1.5 rounded-full", n <= t.level! ? "bg-foreground" : "bg-foreground/20")} />
          ))}
        </span>
      ) : null}
      <span className="grid size-6 place-items-center rounded-full bg-foreground/[0.07]">{busy ? <Loader2 className="size-3.5 animate-spin" /> : <Icon className="size-3.5" />}</span>
    </button>
  );
}

/**
 * The ⚙ on the feed: what the feed has learned on its own (Medium's "Refine recommendations",
 * Quora's interests) — topics strongest first, topics turned off, muted writers — with a tap to
 * drop, add or bring back, and a fresh start. No knobs: the order itself is learned from reading.
 */
export function FeedSettings({ L, locale, loginHref, onDone }: { L: FeedSettingsLabels; locale: Locale; loginHref: string; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const [allChoices, setAllChoices] = useState(false);
  const [confirm, dialog] = useConfirm(locale);
  const { user } = useAccount();

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/feed/profile?locale=${locale}`, { cache: "no-store" });
      setData(r.ok ? ((await r.json()) as Data) : { signedIn: false });
    } catch {
      setData({ signedIn: false });
    }
  }, [locale]);

  const act = async (id: string, ev: Parameters<typeof sendNow>[0], patch: (d: Data) => Data) => {
    setBusy(id);
    await sendNow(ev);
    setData((d) => (d ? patch(d) : d));
    setChanged(true);
    setBusy(null);
  };
  const drop = (t: Topic) =>
    act(t.key, [{ type: "not_topic", topic: t.key }], (d) => ({ ...d, interests: d.interests?.filter((x) => x.key !== t.key), blocked: [...(d.blocked ?? []), { key: t.key, name: t.name }] }));
  const add = (t: Topic) =>
    act(t.key, [{ type: "follow_topic", topic: t.key }], (d) => ({ ...d, choices: d.choices?.filter((x) => x.key !== t.key), interests: [...(d.interests ?? []), { ...t, level: 3 }] }));
  const restore = (t: Topic) => act(t.key, [{ type: "unfollow_topic", topic: t.key }], (d) => ({ ...d, blocked: d.blocked?.filter((x) => x.key !== t.key), choices: [...(d.choices ?? []), t] }));
  const unmute = (id: string) => {
    const p = feedPrefs.get();
    feedPrefs.set({ ...p, muted: (p.muted ?? []).filter((x) => x !== id) });
    return act(id, [{ type: "unmute", author: id }], (d) => ({ ...d, muted: d.muted?.filter((x) => x.id !== id) }));
  };

  const close = () => {
    setOpen(false);
    if (changed) onDone();
    setChanged(false);
  };
  const reset = async () => {
    if (!(await confirm({ title: L.resetTitle, text: L.resetText, confirmLabel: L.resetYes, icon: <RotateCcw className="size-5" /> }))) return;
    feedHistory.reset();
    feedPrefs.set({});
    if (user) await fetch("/api/feed/profile", { method: "DELETE" }).catch(() => {});
    setChanged(true);
    await load();
  };

  const h3 = "text-[15px] font-bold";
  const localMuted = typeof window === "undefined" ? [] : (feedPrefs.get().muted ?? []);
  const names = typeof window === "undefined" ? {} : (feedPrefs.get().names ?? {});
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setData(null);
          setOpen(true);
          void load();
        }}
        aria-label={L.open}
        title={L.open}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-foreground/10 active:scale-95"
      >
        <SlidersHorizontal className="size-[18px]" />
      </button>
      <Overlay open={open} onClose={close} side="full" title={L.title} closeLabel={L.done} z={85}>
        <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-5">
          <p className="text-[15px] leading-relaxed text-muted-foreground">{L.lead}</p>
          {!data ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> {L.loading}
            </p>
          ) : !data.signedIn ? (
            <div className="rounded-2xl bg-muted p-4">
              <p className="text-[15px] leading-relaxed">{L.guest}</p>
              <Link href={loginHref} className="mt-3 inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
                {L.login}
              </Link>
            </div>
          ) : (
            <>
              <section className="flex flex-col gap-2.5">
                <h3 className={h3}>{L.learnedTitle}</h3>
                <p className="text-sm text-muted-foreground">{data.interests?.length ? L.learnedText : L.learnedEmpty}</p>
                {!!data.interests?.length && (
                  <div className="flex flex-wrap gap-2">
                    {data.interests.map((t) => (
                      <Chip key={t.key} t={t} action="remove" label={fill(L.remove, { name: t.name })} busy={busy === t.key} onClick={() => void drop(t)} />
                    ))}
                  </div>
                )}
              </section>
              {!!data.choices?.length && (
                <section className="flex flex-col gap-2.5">
                  <h3 className={h3}>{L.addTitle}</h3>
                  <div className="flex flex-wrap gap-2">
                    {(allChoices ? data.choices : data.choices.slice(0, 10)).map((t) => (
                      <Chip key={t.key} t={t} action="add" label={fill(L.add, { name: t.name })} busy={busy === t.key} onClick={() => void add(t)} />
                    ))}
                    {!allChoices && data.choices.length > 10 && (
                      <button type="button" onClick={() => setAllChoices(true)} className="inline-flex h-9 items-center rounded-full px-3.5 text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline">
                        {fill(L.moreTopics, { n: (data.choices.length - 10).toLocaleString(locale === "en" ? "en-US" : "bn-BD") })}
                      </button>
                    )}
                  </div>
                </section>
              )}
              {!!data.blocked?.length && (
                <section className="flex flex-col gap-2.5">
                  <h3 className={h3}>{L.blockedTitle}</h3>
                  <div className="flex flex-wrap gap-2">
                    {data.blocked.map((t) => (
                      <Chip key={t.key} t={t} action="restore" label={L.restore} busy={busy === t.key} onClick={() => void restore(t)} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
          {(() => {
            const people = data?.signedIn ? (data.muted ?? []) : localMuted.map((id) => ({ id, name: names[id] ?? id, image: null }));
            return people.length ? (
              <section className="flex flex-col gap-1">
                <h3 className={cn(h3, "mb-1.5")}>{L.mutedTitle}</h3>
                <ul className="flex flex-col">
                  {people.map((m) => (
                    <li key={m.id} className="flex items-center gap-3 py-2">
                      <UserAvatar name={m.name} image={m.image} className="size-10 text-sm" />
                      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{m.name}</span>
                      <button
                        type="button"
                        disabled={busy === m.id}
                        onClick={() => (data?.signedIn ? void unmute(m.id) : (feedPrefs.set({ ...feedPrefs.get(), muted: localMuted.filter((x) => x !== m.id) }), setChanged(true), setData((d) => (d ? { ...d } : d))))}
                        className="h-9 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-foreground/10"
                      >
                        {L.unmute}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null;
          })()}
          <div className="flex flex-col gap-2 border-t border-border pt-5">
            <button type="button" onClick={() => void reset()} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-danger-soft px-5 text-sm font-semibold text-danger">
              <RotateCcw className="size-4" /> {L.reset}
            </button>
            <button type="button" onClick={close} className="h-12 rounded-full bg-primary text-[15px] font-semibold text-primary-foreground">
              {L.done}
            </button>
          </div>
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
