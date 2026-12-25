"use client";

import { BadgeCheck } from "@/components/icons";
import Link from "@/components/ui/link";
import { useEffect, useState, useSyncExternalStore } from "react";

import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import { profileHref } from "@/lib/profile/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { REACTIONS, topReactions, type Reaction } from "@/lib/community/reaction-kinds";
import { cn } from "@/lib/utils";

import { ReactionIcon } from "./reaction-icon";

type Person = { id: string; name: string; image: string | null; role: string; kind: Reaction };

export type ReactorLabels = {
  reactionsTitle: string;
  all: string;
  noReactions: string;
  loadError: string;
  close: string;
  staff: string;
  reactions: Record<Reaction, string>;
};

const wide = (cb: () => void) => {
  const m = window.matchMedia("(min-width: 640px)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** "Who reacted": a bottom sheet on phones, a centred card on wider screens, tabs per reaction. */
export function ReactorsSheet({
  open,
  onClose,
  url,
  counts,
  locale,
  labels,
}: {
  open: boolean;
  onClose: () => void;
  /** e.g. /api/reactions?target=article&id=… */
  url: string;
  counts: Partial<Record<Reaction, number>>;
  locale: Locale;
  labels: ReactorLabels;
}) {
  const desktop = useSyncExternalStore(wide, () => window.matchMedia("(min-width: 640px)").matches, () => false);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<"all" | Reaction>("all");

  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetch(url, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { people: Person[] }) => {
        if (!alive) return;
        setPeople(d.people);
        setFailed(false);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [open, url]);

  // Tabs follow the fetched list when it is in (it is the truth); the page's counts until then.
  const live: Partial<Record<Reaction, number>> = people
    ? Object.fromEntries(REACTIONS.map((r) => [r, people.filter((p) => p.kind === r).length]))
    : counts;
  const tabs = topReactions(live, REACTIONS.length);
  const total = people ? people.length : REACTIONS.reduce((n, r) => n + (counts[r] ?? 0), 0);
  const shown = (people ?? []).filter((p) => tab === "all" || p.kind === tab);
  const n = (v: number) => formatNumber(v, locale);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      side={desktop ? "center" : "bottom"}
      title={labels.reactionsTitle}
      closeLabel={labels.close}
      z={90}
      className="sm:max-h-[70dvh]"
    >
      <div role="tablist" className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-border bg-card px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Tab active={tab === "all"} onClick={() => setTab("all")}>
          {labels.all} {n(total)}
        </Tab>
        {tabs.map((r) => (
          <Tab key={r} active={tab === r} onClick={() => setTab(r)} label={`${labels.reactions[r]} ${n(live[r] ?? 0)}`}>
            <ReactionIcon type={r} size={18} /> {n(live[r] ?? 0)}
          </Tab>
        ))}
      </div>
      <ul className="min-h-52 px-2 py-2">
        {failed ? (
          <li className="px-3 py-10 text-center text-sm text-muted-foreground">{labels.loadError}</li>
        ) : !people ? (
          Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-3 py-2.5">
              <span className="size-10 animate-pulse rounded-full bg-muted" />
              <span className="h-3.5 w-40 animate-pulse rounded-full bg-muted" />
            </li>
          ))
        ) : shown.length === 0 ? (
          <li className="px-3 py-10 text-center text-sm text-muted-foreground">{labels.noReactions}</li>
        ) : (
          shown.map((p) => (
            <li key={p.id}>
              <Link href={profileHref(locale, p)} className="flex items-center gap-3 rounded-2xl px-3 py-2 transition hover:bg-muted">
              <span className="relative shrink-0">
                <UserAvatar name={p.name} image={p.image} />
                <span className="absolute -bottom-1 -right-1 flex rounded-full ring-2 ring-card" title={labels.reactions[p.kind]}>
                  <ReactionIcon type={p.kind} size={18} />
                </span>
              </span>
              <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
                <span className="truncate">{p.name}</span>
                {p.role !== "student" && <BadgeCheck className="size-4 shrink-0 text-primary" aria-label={labels.staff} />}
              </span>
              </Link>
            </li>
          ))
        )}
      </ul>
    </Overlay>
  );
}

function Tab({ active, onClick, label, children }: { active: boolean; onClick: () => void; label?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "-mb-px inline-flex h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-semibold transition",
        active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
