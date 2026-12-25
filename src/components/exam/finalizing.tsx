"use client";

import { CheckCircle2, Loader2, RefreshCw } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/*
 * Shown between "submitted" and "result ready": the submit queue writes the attempt to the database
 * within seconds. The page refreshes itself (server data only) until the result is there.
 */
export function ExamFinalizing({ title, t }: { title: string; t: { finalizing: string; finalizingNote: string; finalizingSlow: string; refresh: string } }) {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  const slow = tries >= 20;

  useEffect(() => {
    if (slow) return;
    // 2s, then a little longer each time, so a busy minute doesn't turn into a refresh storm.
    const id = setTimeout(() => {
      setTries((n) => n + 1);
      router.refresh();
    }, 2000 + tries * 500);
    return () => clearTimeout(id);
  }, [tries, slow, router]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2xl text-brand-deep">{title}</h1>
      <div className="mt-6 rounded-3xl border border-border bg-card p-6" role="status" aria-live="polite">
        <CheckCircle2 className="mx-auto size-10 text-primary" aria-hidden />
        <p className="mt-3 text-lg font-semibold">{t.finalizing}</p>
        <p className="mt-2 text-muted-foreground">{slow ? t.finalizingSlow : t.finalizingNote}</p>
        {slow ? (
          <button
            type="button"
            onClick={() => {
              setTries(0);
              router.refresh();
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground"
          >
            <RefreshCw className="size-4" aria-hidden /> {t.refresh}
          </button>
        ) : (
          <Loader2 className="mx-auto mt-5 size-6 animate-spin text-muted-foreground" aria-hidden />
        )}
      </div>
    </div>
  );
}
