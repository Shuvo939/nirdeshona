"use client";

import { CloudUpload, Loader2, LogIn } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveGuestAttempt } from "@/app/actions/guest-exams";
import Link from "@/components/ui/link";
import type { Dict } from "@/lib/i18n/dict";

/** Banner over a guest attempt's result: log in, then save it to the account. */
export function GuestSave({ attemptId, signedIn, loginHref, pendingWritten, t }: { attemptId: string; signedIn: boolean; loginHref: string; pendingWritten: boolean; t: Dict["exams"] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6">
      <div className="rounded-3xl border border-warning/30 bg-warning-soft p-4 sm:p-5">
        <p className="font-semibold">{t.guestResultTitle}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.guestResultBody}
          {pendingWritten && <> {t.guestResultPending}</>}
        </p>
        {msg && <p className="mt-2 text-sm font-semibold text-danger">{msg}</p>}
        <div className="mt-3">
          {signedIn ? (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await saveGuestAttempt(attemptId);
                  if (r?.ok) router.refresh();
                  else setMsg(r?.error === "max_attempts" ? t.guestSaveMax : t.guestSaveGone);
                })
              }
              className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <CloudUpload className="size-4" />} {t.guestSave}
            </button>
          ) : (
            <Link href={loginHref} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              <LogIn className="size-4" /> {t.guestLoginToSave}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
