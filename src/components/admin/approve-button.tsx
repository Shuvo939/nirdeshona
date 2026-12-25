"use client";

import { Check } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { approveArticle } from "@/app/actions/content";

import { btnPrimary } from "./ui";

/** "Approve & publish" for an article waiting for expert review (admin+). */
export function ApproveButton({ id, compact }: { id: string; compact?: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        disabled={pending}
        className={compact ? "inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-semibold text-primary-foreground hover:bg-brand-deep disabled:opacity-60" : btnPrimary}
        onClick={() =>
          start(async () => {
            const r = await approveArticle(id);
            if (r?.error) setError(r.error);
            else router.refresh();
          })
        }
      >
        <Check className="size-4" /> {pending ? "Publishing…" : "Approve & publish"}
      </button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </span>
  );
}
