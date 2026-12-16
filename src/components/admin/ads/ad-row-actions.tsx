"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { deleteAdCampaign, setAdStatus } from "@/app/actions/ads";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost } from "@/components/admin/ui";
import Link from "@/components/ui/link";

/** Pause / resume / end / delete from the campaign list. */
export function AdRowActions({ id, status, editHref }: { id: string; status: string; editHref: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (s: "active" | "paused" | "ended") => start(async () => void (await setAdStatus(id, s), router.refresh()));
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      <Link href={`${editHref}/stats`} className={btnGhost}>
        Statistics
      </Link>
      <Link href={editHref} className={btnGhost}>
        Edit
      </Link>
      {status === "active" ? (
        <button type="button" disabled={pending} onClick={() => run("paused")} className={btnGhost}>
          Pause
        </button>
      ) : status !== "ended" ? (
        <button type="button" disabled={pending} onClick={() => run("active")} className={btnGhost}>
          {status === "draft" ? "Start" : "Resume"}
        </button>
      ) : null}
      <ConfirmButton onConfirm={async () => (await deleteAdCampaign(id), router.refresh())} confirmLabel="Yes, remove">
        Remove
      </ConfirmButton>
    </div>
  );
}
