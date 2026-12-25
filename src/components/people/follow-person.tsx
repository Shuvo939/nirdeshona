"use client";

import { Check, Loader2, Plus, UserMinus, UserPlus } from "@/components/icons";
import { useEffect, useState, useTransition } from "react";

import { followState } from "@/app/actions/people";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { useConfirm } from "@/components/ui/confirm";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { follow, useFollowerCount, useFollowing } from "./following-store";

export type FollowLabels = { follow: string; following: string; followers: string; unfollowTitle?: string; unfollowText?: string; unfollow?: string };

/**
 * Follow a person (article author, profile, instructor, people lists). Every button and count on the
 * page shares one state (following-store), so they all change together; guests are asked to log in.
 * Hidden on your own name. `showCount` adds "N followers".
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
  const set = useFollowing(user?.id);
  const [base, setBase] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const [confirm, dialog] = useConfirm(locale === "en" ? "en" : "bn");

  // The follower count, once (the page may be cached for everyone).
  useEffect(() => {
    if (!showCount || status === "loading") return;
    let alive = true;
    followState(userId)
      .then((s) => alive && setBase(s.followers))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userId, status, showCount]);

  const count = useFollowerCount(userId, base ?? 0);
  if (user && user.id === userId) return showCount && base !== null ? <Count n={count} locale={locale} label={labels.followers} /> : null;
  const on = !!set?.has(userId);
  const ready = !user ? status !== "loading" : !!set;
  return (
    <div className={cn("flex flex-wrap items-center gap-3", block && "w-full", className)}>
      <button
        type="button"
        aria-pressed={on}
        disabled={pending || !ready}
        onClick={async () => {
          if (!user) return openLogin(loginHref);
          // Following is one tap; unfollowing asks first.
          if (on && !(await confirm({ title: labels.unfollowTitle ?? labels.following, text: labels.unfollowText ?? "", confirmLabel: labels.unfollow ?? labels.following, icon: <UserMinus className="size-5" /> }))) return;
          start(async () => {
            await follow(userId);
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
      {showCount && base !== null && <Count n={count} locale={locale} label={labels.followers} />}
      {dialog}
    </div>
  );
}

/** "N followers" for a person, moving with every Follow button on the page (server gives the start). */
export function FollowerCount({ userId, initial, locale, label, className }: { userId: string; initial: number; locale: string; label: string; className?: string }) {
  const n = useFollowerCount(userId, initial);
  return <Count n={n} locale={locale} label={label} className={className} />;
}

function Count({ n, locale, label, className }: { n: number; locale: string; label: string; className?: string }) {
  return (
    <span className={cn("text-sm text-muted-foreground", className)}>
      <b className="font-semibold text-foreground">{formatNumber(n, locale === "en" ? "en" : "bn")}</b> {label}
    </span>
  );
}
