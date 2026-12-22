"use client";

import { Check, Loader2, Plus, UserPlus } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { followState, followUser } from "@/app/actions/people";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export type FollowLabels = { follow: string; following: string; followers: string };

/**
 * Follow a person (article author, profile, instructor). The state is read in the browser, so it works on
 * cached pages; guests are asked to log in. Hidden on your own name. `showCount` adds "N followers".
 */
export function FollowPerson({
  userId,
  locale,
  labels,
  loginHref,
  showCount = false,
  className,
  variant = "solid",
  block = false,
}: {
  userId: string;
  locale: string;
  labels: FollowLabels;
  loginHref: string;
  showCount?: boolean;
  className?: string;
  /** "outline": the "+ Follow" pill of people lists. */
  variant?: "solid" | "outline";
  /** Fill the width (profile header buttons). */
  block?: boolean;
}) {
  const { user, status } = useAccount();
  const [state, setState] = useState<{ following: boolean; followers: number; me: boolean } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (status === "loading") return;
    let alive = true;
    followState(userId)
      .then((s) => alive && setState(s))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId, status, user?.id]);

  if (state?.me || (user && user.id === userId)) return showCount && state ? <Count n={state.followers} locale={locale} label={labels.followers} /> : null;
  const on = !!state?.following;
  return (
    <div className={cn("flex flex-wrap items-center gap-3", block && "w-full", className)}>
      <button
        type="button"
        aria-pressed={on}
        disabled={pending || !state}
        onClick={() => {
          if (!user) return openLogin(loginHref);
          const was = state;
          setState((s) => (s ? { ...s, following: !on, followers: Math.max(0, s.followers + (on ? -1 : 1)) } : s));
          start(async () => {
            const r = await followUser(userId).catch(() => ({ ok: false as const }));
            if ("login" in r && r.login) return openLogin(loginHref);
            if (!r.ok) setState(was);
          });
        }}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition disabled:opacity-60",
          block ? "h-11 w-full" : "h-10",
          on
            ? "border border-border bg-card text-foreground hover:bg-muted"
            : variant === "outline"
              ? "border border-foreground/70 bg-card text-foreground hover:bg-muted"
              : "bg-primary text-primary-foreground hover:opacity-90",
        )}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : on ? <Check className="size-4" /> : variant === "outline" ? <Plus className="size-4" /> : <UserPlus className="size-4" />}
        {on ? labels.following : labels.follow}
      </button>
      {showCount && state && <Count n={state.followers} locale={locale} label={labels.followers} />}
    </div>
  );
}

function Count({ n, locale, label }: { n: number; locale: string; label: string }) {
  return (
    <span className="text-sm text-muted-foreground">
      <b className="font-semibold text-foreground">{formatNumber(n, locale === "en" ? "en" : "bn")}</b> {label}
    </span>
  );
}
