"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { startTrial } from "@/app/actions/plans";
import type { ActionState } from "@/lib/auth/action";
import { toast } from "@/components/community/toast";
import { cn } from "@/lib/utils";

/** Starts the free trial of a plan; signed-out visitors are sent to log in first. */
export function TrialButton({ planId, label, labels, loginHref, doneHref, className }: {
  planId: string;
  label: string;
  labels: { starting: string; on: string; used: string; running: string; failed: string };
  loginHref: string;
  doneHref: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = () =>
    start(async () => {
      const r: ActionState = await startTrial(planId).catch(() => ({ error: "failed" }));
      if (r?.ok) {
        toast(labels.on);
        router.push(doneHref);
      } else if (r?.error === "login") router.push(loginHref);
      else toast(r?.error === "used" ? labels.used : r?.error === "running" ? labels.running : labels.failed, 3200);
    });
  return (
    <button type="button" onClick={go} disabled={pending} className={cn("disabled:opacity-60", className)}>
      {pending ? labels.starting : label}
    </button>
  );
}
