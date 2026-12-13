"use client";

import { Clock, Loader2, Power } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { claimSitePass, setSiteMode } from "@/app/actions/site";
import { cn } from "@/lib/utils";

import { ConfirmButton } from "./confirm-button";
import { btnGhost, btnPrimary } from "./ui";

/** Open / close buttons for /admin/site. */
export function SiteSwitch({ open }: { open: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = (input: Parameters<typeof setSiteMode>[0], done: string) =>
    start(async () => {
      setMsg(null);
      const res = await setSiteMode(input);
      if (res?.ok) {
        setMsg({ ok: true, text: `${done} Takes effect within about a minute.` });
        router.refresh();
      } else setMsg({ ok: false, text: res?.error ?? "Couldn't change it." });
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {[2, 6, 24].map((h) => (
          <button key={h} type="button" disabled={pending} className={btnGhost} onClick={() => run({ kind: "open-for", hours: h }, `Open for ${h} hours, then closed again.`)}>
            <Clock className="size-4" /> Open for {h} h
          </button>
        ))}
        <button type="button" disabled={pending} className={btnPrimary} onClick={() => run({ kind: "open" }, "Open, with no end time.")}>
          <Power className="size-4" /> Always open
        </button>
        <ConfirmButton confirmLabel="Yes, close the site" onConfirm={async () => run({ kind: "close" }, "Closed.")}>
          <Power className="size-4" /> {open ? "Close the site" : "Close now"}
        </ConfirmButton>
        {pending && <Loader2 className="size-5 animate-spin self-center text-muted-foreground" />}
      </div>
      {msg && <p className={cn("text-sm", msg.ok ? "text-success" : "text-danger")}>{msg.text}</p>}
    </div>
  );
}

/** Gives a super admin's browser the pass that gets through a closed site (once per tab). */
export function SitePassClaim() {
  useEffect(() => {
    if (sessionStorage.getItem("nd-site-pass")) return;
    claimSitePass()
      .then((r) => r?.ok && sessionStorage.setItem("nd-site-pass", "1"))
      .catch(() => {});
  }, []);
  return null;
}
