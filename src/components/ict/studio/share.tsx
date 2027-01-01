"use client";

import { useEffect, useState } from "react";

import { Eye, Link2, Loader2, Share2, X } from "@/components/icons";
import { toast } from "@/components/community/toast";
import { useConfirm } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { shareLink } from "@/components/ui/share-link";
import type { Locale } from "@/lib/i18n/config";
import { STUDIO } from "@/lib/i18n/ict-studio";

/** A project's read-only link: made, passed on and ended here. `save` sends what was typed last before the link goes out. */
export function ShareProject({ locale, id, title, save, onClose }: { locale: Locale; id: string; title: string; save?: () => void; onClose: () => void }) {
  const T = STUDIO[locale];
  const [link, setLink] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [confirm, dialog] = useConfirm(locale);
  useEffect(() => {
    let dead = false;
    fetch(`/api/ict/projects/${id}/share`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ share: string | null }>) : Promise.reject(new Error(String(r.status)))))
      .then(
        (j) => !dead && setLink(j.share),
        () => !dead && (toast(T.failed), onClose()),
      );
    return () => {
      dead = true;
    };
    // Asked once, when the window opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const address = `/${locale}/ict/code/shared/${link}`;
  const make = async () => {
    setBusy(true);
    save?.();
    const r = await fetch(`/api/ict/projects/${id}/share`, { method: "POST" }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return toast(r?.status === 409 ? T.shareBlocked : T.failed, 4500);
    setLink(((await r.json()) as { share: string }).share);
  };
  const end = async () => {
    if (!(await confirm({ title: T.shareEndTitle, text: T.shareEndText, confirmLabel: T.shareEnd, icon: <X /> }))) return;
    setBusy(true);
    const r = await fetch(`/api/ict/projects/${id}/share`, { method: "DELETE" }).catch(() => null);
    setBusy(false);
    if (!r?.ok) return toast(T.failed);
    setLink(null);
    toast(T.shareEnded);
  };
  const way = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold transition hover:bg-foreground/10 disabled:opacity-60";
  return (
    <Overlay open onClose={onClose} side="center" title={T.share} closeLabel={T.close}>
      {dialog}
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <p className="text-sm leading-relaxed">{T.shareText}</p>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
          {T.shareRules.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        {link === undefined ? (
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        ) : link === null ? (
          <button type="button" disabled={busy} onClick={() => void make()} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-go px-5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />} {T.shareMake}
          </button>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => (save?.(), shareLink({ url: address, text: title }, locale))} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-go px-5 text-sm font-semibold text-white sm:col-span-2">
              <Share2 className="size-4" /> {T.shareSend}
            </button>
            <a href={address} target="_blank" rel="noopener" className={way}>
              <Eye className="size-4" /> {T.shareSee}
            </a>
            <button type="button" disabled={busy} onClick={() => void end()} className={way}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />} {T.shareEnd}
            </button>
          </div>
        )}
      </div>
    </Overlay>
  );
}
