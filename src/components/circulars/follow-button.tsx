"use client";

import { Bell, BellRing } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { followCircular } from "@/app/actions/circulars";
import { cn } from "@/lib/utils";

/** Save a circular for deadline and exam reminders. Signed-out readers are sent to log in. */
export function FollowButton({ id, initial, loginHref, labels }: { id: string; initial: boolean; loginHref: string | null; labels: { save: string; unsave: string; signIn: string } }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  if (loginHref)
    return (
      <a href={loginHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-semibold transition hover:bg-foreground/[0.05]">
        <Bell className="size-4" />
        {labels.signIn}
      </a>
    );
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await followCircular(id);
          if (r.ok && r.following !== undefined) setOn(r.following);
          else if (r.signIn) router.refresh();
        })
      }
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition disabled:opacity-60",
        on ? "bg-secondary text-foreground" : "border border-border hover:bg-foreground/[0.05]",
      )}
    >
      {on ? <BellRing className="size-4" /> : <Bell className="size-4" />}
      {on ? labels.unsave : labels.save}
    </button>
  );
}
