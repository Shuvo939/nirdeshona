"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { setAdminHost } from "@/app/actions/site";
import { btnGhost, btnPrimary } from "@/components/admin/ui";

/** Owner switch: send the main site's /admin to the admin's own address. */
export function AdminHostSwitch({ on, host, here }: { on: boolean; host: string; here: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (v: boolean) =>
    start(async () => {
      const r = await setAdminHost(v);
      setError(r?.error ?? null);
      router.refresh();
    });
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {on ? (
          <button type="button" disabled={pending} onClick={() => run(false)} className={btnGhost}>
            Allow the admin on the main site again
          </button>
        ) : here ? (
          <button type="button" disabled={pending} onClick={() => run(true)} className={btnPrimary}>
            Use only {host} for the admin
          </button>
        ) : (
          <a href={`https://${host}/en/admin/site`} className={btnPrimary}>
            Open {host}
          </a>
        )}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}
