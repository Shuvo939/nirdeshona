"use client";

import { Loader2, Play } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import type { IctLabels } from "@/lib/i18n/ict";
import type { IctTestKind } from "@/lib/ict/tests";
import { cn } from "@/lib/utils";

/** Starts an HSC ICT test (a kind, or a ready paper by id) on the server and opens it inside the course. */
export function StartTest({ kind, paper, chapter, locale, L, className, dark, label }: { kind?: IctTestKind; paper?: string; chapter?: number; label?: string; locale: string; L: IctLabels["testsPage"]; className?: string; dark?: boolean }) {
  const { user, status } = useAccount();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const btn = cn("inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition active:scale-95 disabled:opacity-60", dark ? "bg-background text-foreground" : "bg-foreground text-background", className);
  if (status === "ready" && !user) {
    return (
      <Link href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/ict/tests`)}`} className={btn} title={L.login}>
        <Play className="size-4" /> {label ?? L.start}
      </Link>
    );
  }
  const start = async () => {
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/ict/test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(paper ? { paper } : { kind, chapter, locale }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { attemptId?: string; error?: string } | null;
    if (r?.ok && j?.attemptId) return router.push(`/${locale}/ict/tests/${j.attemptId}`);
    setBusy(false);
    const e = r?.status === 402 ? L.errors.pro : r?.status === 400 ? L.errors.few : j?.error === "max_attempts" ? L.errors.limit : L.errors.other;
    setErr(e);
  };
  return (
    <span className="inline-flex shrink-0 flex-col items-start gap-1">
      <button type="button" onClick={start} disabled={busy} className={btn}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {busy ? L.starting : (label ?? L.start)}
      </button>
      {err && <span className={cn("text-xs", dark ? "text-background/80" : "text-danger")} role="alert">{err}</span>}
    </span>
  );
}
