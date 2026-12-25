"use client";

import { Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { removeMyResult } from "@/app/actions/results";
import { toast } from "@/components/community/toast";
import { Overlay } from "@/components/ui/sheet";

/** The owner hides this result from their list, then goes back to "My results". */
export function RemoveResultButton({
  id,
  title,
  back,
  className,
  T,
}: {
  id: string;
  title: string;
  back: string;
  className?: string;
  T: { remove: string; removeTitle: string; removeText: string; removed: string; cancel: string; failedAction: string };
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const remove = () =>
    start(async () => {
      const res = await removeMyResult(id).catch(() => null);
      if (!res?.ok) return void toast(T.failedAction);
      toast(T.removed);
      router.push(back);
    });
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className} aria-label={T.remove} title={T.remove}>
        <Trash2 className="size-4" />
      </button>
      <Overlay open={open} onClose={() => setOpen(false)} side="center" title={T.removeTitle} closeLabel={T.cancel} z={90}>
        <div className="p-5 text-foreground">
          <p className="mb-2 font-semibold">{title}</p>
          <p className="text-[15px] leading-relaxed text-muted-foreground">{T.removeText}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-muted">
              {T.cancel}
            </button>
            <button type="button" disabled={pending} onClick={remove} className="rounded-full bg-danger px-5 py-2 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60">
              {pending ? "…" : T.remove}
            </button>
          </div>
        </div>
      </Overlay>
    </>
  );
}
