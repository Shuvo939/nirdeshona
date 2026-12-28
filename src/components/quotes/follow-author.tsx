"use client";

import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { Check, Plus } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

import type { QuoteLabels } from "./quote-item";

/** Follow an author: their quotes come first in "For you". The page is shared, so the reader's own state loads after it. */
export function FollowAuthor({ slug, locale, followers, labels: L }: { slug: string; locale: Locale; followers: number; labels: QuoteLabels }) {
  const { user, status } = useAccount();
  const uid = user?.id;
  const [on, setOn] = useState(false);
  const [n, setN] = useState(followers);
  const [busy, setBusy] = useState(false);
  const touched = useRef(false);
  const url = `/api/quotes/authors/${slug}`;
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    fetch(url, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ on: boolean }>) : null))
      .then((d) => alive && d && !touched.current && setOn(d.on))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [uid, url]);

  async function toggle() {
    if (status === "ready" && !user) return openLogin(href(locale, "/login"));
    if (busy) return;
    const next = !on;
    touched.current = true;
    setBusy(true);
    setOn(next);
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ on: next }) }).catch(() => null);
    const d = r?.ok ? ((await r.json().catch(() => null)) as { followers: number } | null) : null;
    if (d) setN(d.followers);
    else setOn(!next);
    setBusy(false);
  }
  return (
    <span className="inline-flex items-center gap-3">
      <button type="button" onClick={() => void toggle()} aria-pressed={on} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-sm font-semibold transition", on ? "bg-foreground/[0.07] hover:bg-foreground/10" : "bg-foreground text-background hover:opacity-90")}>
        {on ? <Check className="size-4" /> : <Plus className="size-4" />} {on ? L.following : L.follow}
      </button>
      {n > 0 && <span className="text-sm text-muted-foreground">{L.followers.replace("{n}", formatNumber(n, locale))}</span>}
    </span>
  );
}
