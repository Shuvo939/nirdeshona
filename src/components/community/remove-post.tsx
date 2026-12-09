"use client";

import { useTransition } from "react";

import { useAccount } from "@/components/account/account-provider";
import { Overlay } from "@/components/ui/sheet";
import { removePost } from "@/app/actions/blog";

import { toast } from "./toast";

export type RemoveLabels = { removePost: string; removeTitle: string; removeText: string; removeYes: string; removeCancel: string; postRemoved: string; removeFailed: string };

/** The dialog lives in the card / toolbar, not in the ⋯ menu (the menu unmounts when it closes). */

/** The post's author, an admin or a super admin may delete it (the server checks again). */
export function useCanRemove(authorId: string | null | undefined): boolean {
  const { user } = useAccount();
  if (!user) return false;
  return (!!authorId && user.id === authorId) || user.role === "admin" || user.role === "super_admin";
}

export function RemovePostDialog({ open, onClose, articleId, labels, onRemoved }: { open: boolean; onClose: () => void; articleId: string; labels: RemoveLabels; onRemoved: () => void }) {
  const [pending, start] = useTransition();
  const go = () =>
    start(async () => {
      const res = await removePost(articleId).catch(() => ({ error: "network" }) as { ok?: boolean; error?: string });
      if (!res?.ok) return void toast(labels.removeFailed);
      onClose();
      toast(labels.postRemoved);
      onRemoved();
    });
  return (
    <Overlay open={open} onClose={onClose} side="center" title={labels.removeTitle} closeLabel={labels.removeCancel} z={90}>
      <div className="p-5">
        <p className="text-[15px] leading-relaxed text-muted-foreground">{labels.removeText}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-muted">
            {labels.removeCancel}
          </button>
          <button type="button" onClick={go} disabled={pending} className="rounded-full bg-danger px-5 py-2 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60">
            {pending ? "…" : labels.removeYes}
          </button>
        </div>
      </div>
    </Overlay>
  );
}
