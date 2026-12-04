"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { useAccount } from "@/components/account/account-provider";

import { bookmark, react } from "@/app/actions/community";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { loadCommunity } from "./community-data";

const EMOJI = { like: "👍", love: "❤️", helpful: "💡", wow: "😮", sad: "😢" } as const;
type Kind = keyof typeof EMOJI;
type Summary = { counts: Record<Kind, number>; mine: Kind | null; saved: boolean };

export function ReactionBar({
  articleId,
  initial,
  locale,
  loginHref,
  labels,
}: {
  articleId: string;
  initial: Summary;
  locale: Locale;
  loginHref: string;
  labels: { title: string; reactions: Record<Kind, string>; save: string; saved: string };
}) {
  const [s, setS] = useState(initial);
  const [, start] = useTransition();
  const router = useRouter();
  const { status, user } = useAccount();

  // The cached page carries public counts; a signed-in reader also needs their own reaction and bookmark.
  useEffect(() => {
    if (status !== "ready" || !user) return;
    let alive = true;
    loadCommunity(articleId).then((d) => alive && d && setS(d.reactions));
    return () => {
      alive = false;
    };
  }, [articleId, status, user]);

  const onReact = (kind: Kind) => {
    if (status === "ready" && !user) return router.push(loginHref);
    // Optimistic: update counts now, reconcile with the server's answer.
    const prev = s;
    const counts = { ...s.counts };
    if (s.mine) counts[s.mine] = Math.max(0, counts[s.mine] - 1);
    const mine = s.mine === kind ? null : kind;
    if (mine) counts[mine] += 1;
    setS({ ...s, counts, mine });
    start(async () => {
      const res = await react(articleId, kind);
      if (res.error === "unauthorized") return router.push(loginHref);
      if (res.summary) setS(res.summary);
      else setS(prev);
    });
  };

  const onSave = () => {
    if (status === "ready" && !user) return router.push(loginHref);
    setS((v) => ({ ...v, saved: !v.saved }));
    start(async () => {
      const res = await bookmark(articleId);
      if (res.error === "unauthorized") return router.push(loginHref);
      if (typeof res.saved === "boolean") setS((v) => ({ ...v, saved: res.saved! }));
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-muted-foreground">{labels.title}</p>
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(EMOJI) as Kind[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => onReact(k)}
            aria-pressed={s.mine === k}
            title={labels.reactions[k]}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-sm transition active:scale-95",
              s.mine === k ? "border-primary bg-secondary font-semibold text-primary" : "border-border bg-card hover:border-primary/40",
            )}
          >
            <span className="text-base leading-none" aria-hidden>
              {EMOJI[k]}
            </span>
            <span className="sr-only">{labels.reactions[k]}</span>
            {s.counts[k] > 0 && <span>{formatNumber(s.counts[k], locale)}</span>}
          </button>
        ))}
        <button
          type="button"
          onClick={onSave}
          aria-pressed={s.saved}
          className={cn(
            "ml-auto inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition",
            s.saved ? "border-accent bg-accent-soft text-warning" : "border-border bg-card hover:border-primary/40",
          )}
        >
          {s.saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
          {s.saved ? labels.saved : labels.save}
        </button>
      </div>
    </div>
  );
}
