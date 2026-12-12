"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";

import { controlGeneration } from "@/app/actions/qgen";

import { btnGhost } from "./ui";

/** Stop or resume one factory job. */
export function QgenControl({ id, what }: { id: string; what: "stop" | "resume" }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={btnGhost}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await controlGeneration(id, what);
          router.refresh();
        })
      }
    >
      {pending ? "…" : what === "stop" ? "Stop" : "Resume"}
    </button>
  );
}

/** While a job runs, refresh the page every few seconds (only while the tab is visible). */
export function QgenAutoRefresh({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 6000);
    return () => clearInterval(t);
  }, [active, router]);
  return null;
}
