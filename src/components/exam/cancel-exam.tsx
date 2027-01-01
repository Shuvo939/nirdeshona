"use client";

import { useState } from "react";

import { toast } from "@/components/community/toast";
import { Loader2, X } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import { CANCEL_EXAM } from "@/lib/i18n/cancel-exam";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/** Calls off a running exam after asking. `send` does it on the server; `done` is where the learner goes then. */
export function CancelExam({ send, done, locale, small, className }: { send: () => Promise<Response | null>; done: () => void; locale: Locale; /** Only the cross, in a list. */ small?: boolean; className?: string }) {
  const t = CANCEL_EXAM[locale];
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (busy || !(await confirmNow({ title: t.title, text: t.text, confirmLabel: t.yes, icon: <X className="size-5" /> }, locale))) return;
    setBusy(true);
    const r = await send();
    // Not there any more: called off in another tab.
    if (r?.ok || r?.status === 404) return done();
    setBusy(false);
    toast(r?.status === 409 ? t.over : t.fail);
  };
  return (
    <button
      type="button"
      data-cancel-exam
      disabled={busy}
      onClick={() => void go()}
      aria-label={small ? t.button : undefined}
      title={small ? t.button : undefined}
      className={cn("inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition active:scale-95 disabled:opacity-50", small ? "size-11 shrink-0 bg-card/70" : "min-h-11 px-4 text-sm text-danger hover:bg-danger-soft", className)}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
      {!small && t.button}
    </button>
  );
}
