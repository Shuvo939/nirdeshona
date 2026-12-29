"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { newCollection } from "@/app/actions/quotes";
import { toast } from "@/components/community/toast";
import { Bookmark, FolderOpen, FolderPlus, Globe, Loader2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

import type { QuoteLabels } from "./quote-item";
import { loadSets, onSetsChanged, setsChanged, type SetRow } from "./sets-data";

function useSets() {
  const { user } = useAccount();
  const uid = user?.id;
  const [sets, setSets] = useState<SetRow[] | null>(null);
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const go = () => void loadSets().then((d) => alive && d && setSets(d));
    go();
    const off = onSetsChanged(go);
    return () => {
      alive = false;
      off();
    };
  }, [uid]);
  return uid ? sets : null;
}

/** In the side menu: what is saved and the reader's own collections. */
export function SetLinks({ locale, labels: L }: { locale: Locale; labels: QuoteLabels }) {
  const sets = useSets();
  const path = usePathname();
  if (!sets?.length) return null;
  return (
    <div className="border-t border-border pt-3">
      <p className="mb-1 px-2.5 text-xs font-semibold text-muted-foreground">{L.sets.mine}</p>
      <ul className="flex flex-col">
        {sets.slice(0, 8).map((s) => {
          const to = href(locale, `/quotes/collections/${s.id}`);
          return (
            <li key={s.id}>
              <Link href={to} aria-current={path === to ? "page" : undefined} className={cn("flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[15px] transition hover:bg-foreground/[0.05]", path === to && "bg-foreground/[0.06] font-semibold")}>
                <FolderOpen className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{s.name}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{formatNumber(s.n, locale)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const tile = "flex min-h-20 min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left shadow-soft transition hover:border-foreground/25";

/** On the collections page: every folder, and a box to make one. */
export function SetTiles({ locale, labels: L }: { locale: Locale; labels: QuoteLabels }) {
  const { user } = useAccount();
  const sets = useSets();
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name?.trim() || busy) return;
    setBusy(true);
    const r = await newCollection(name.trim(), null, locale).catch(() => ({ error: "network" }) as { error: string; message?: string });
    setBusy(false);
    if (!("id" in r)) return toast(r.message ?? (r.error === "full" ? L.sets.full : L.sets.failed));
    setName(null);
    setsChanged();
  }
  return (
    <section aria-label={L.sets.mine} data-set-tiles>
      <ul className="grid grid-cols-2 gap-2 sm:gap-3">
        {sets === null
          ? Array.from({ length: 2 }, (_, i) => <li key={i} aria-hidden className={cn(tile, "animate-pulse")} />)
          : sets.map((s) => (
              <li key={s.id}>
                <Link href={href(locale, `/quotes/collections/${s.id}`)} className={cn(tile, "h-full max-sm:flex-col max-sm:items-start")}>
                  <span className="tint-violet grid size-11 shrink-0 place-items-center rounded-xl">
                    <FolderOpen className="size-5" />
                  </span>
                  <span className="w-full min-w-0">
                    <span className="block truncate font-semibold">{s.name}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      {(s.n === 1 ? L.countOne : L.count).replace("{n}", formatNumber(s.n, locale))}
                      {s.isPublic && <Globe className="size-3.5" aria-label={L.sets.public} />}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
        <li className={cn(name !== null && "max-sm:col-span-2")}>
          {name === null ? (
            <button type="button" onClick={() => setName("")} className={cn(tile, "h-full w-full max-sm:flex-col max-sm:items-start")}>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-foreground/[0.05]">
                <FolderPlus className="size-5" />
              </span>
              <span className="font-semibold">{L.sets.new}</span>
            </button>
          ) : (
            <form onSubmit={add} className={cn(tile, "flex-wrap")}>
              <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setName(null)} maxLength={60} placeholder={L.sets.newName} aria-label={L.sets.newName} className="h-10 min-w-0 flex-1 rounded-full bg-muted px-4 text-[15px] outline-none" />
              <button type="submit" disabled={!name.trim() || busy} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-40">
                {busy && <Loader2 className="size-4 animate-spin" />} {L.sets.make}
              </button>
            </form>
          )}
        </li>
      </ul>
      <h2 className="mt-5 flex items-center gap-2 px-1 text-lg font-bold">
        <Bookmark className="size-5 text-muted-foreground" aria-hidden /> {L.sets.all}
      </h2>
    </section>
  );
}
