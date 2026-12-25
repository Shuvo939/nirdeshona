"use client";

import { EyeOff, Loader2 } from "@/components/icons";
import { useEffect, useRef } from "react";

import { useAccount } from "@/components/account/account-provider";
import { LiveField } from "@/components/editor/live-field";
import { TextHint } from "@/components/moderation/text-hint";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";

export type PostDialogLabels = { title: string; close: string; placeholder: string; post: string; anon: string; anonName?: string };

/**
 * "Create post" in a full-screen layer on phones and a large centred card on bigger screens (like
 * Facebook): who is posting, the editor, the anonymous switch and the Post button. The text is kept
 * when the layer is closed, so nothing written is lost.
 */
export function PostDialog({
  open,
  onClose,
  body,
  setBody,
  anonymous,
  setAnonymous,
  busy,
  onSubmit,
  locale,
  L,
  context,
  top,
  valid = true,
}: {
  open: boolean;
  onClose: () => void;
  body: string;
  setBody: (v: string) => void;
  anonymous: boolean;
  setAnonymous: (v: boolean) => void;
  busy: boolean;
  onSubmit: () => void;
  locale: string;
  L: PostDialogLabels;
  /** Where it goes, under the name (a group's name). */
  context?: string;
  /** Above the editor: the feed composer's "where to post" choice (and a question's title). */
  top?: React.ReactNode;
  /** More that must be filled in before Post works (a question's title). */
  valid?: boolean;
}) {
  const { user } = useAccount();
  const ready = !busy && valid && (body.trim().length >= 2 || (!!top && valid));
  const box = useRef<HTMLDivElement>(null);
  // Straight into writing, as on Facebook: the cursor waits in the editor when the layer opens.
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => box.current?.querySelector<HTMLElement>("[contenteditable=true], textarea")?.focus(), 80);
    return () => window.clearTimeout(id);
  }, [open]);
  return (
    <Overlay
      open={open}
      onClose={onClose}
      side="full"
      title={L.title}
      closeLabel={L.close}
      z={90}
      bodyClassName="flex flex-1 flex-col p-4 sm:p-5"
      footer={
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="size-4 accent-foreground" />
            <EyeOff className="size-4" /> {L.anon}
          </label>
          <button type="button" onClick={onSubmit} disabled={!ready} className="inline-flex h-10 min-w-28 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition disabled:opacity-40">
            {busy && <Loader2 className="size-4 animate-spin" />} {L.post}
          </button>
        </div>
      }
    >
      <div className="mb-3 flex items-center gap-3">
        {user ? <UserAvatar name={anonymous ? "?" : user.name} image={anonymous ? null : (user.image ?? null)} className="size-11 text-sm" /> : <span aria-hidden className="size-11 rounded-full bg-muted" />}
        <div className="min-w-0">
          <p className="truncate font-semibold">{anonymous ? (L.anonName ?? L.anon) : user?.name}</p>
          {context && <p className="truncate text-xs text-muted-foreground">{context}</p>}
        </div>
      </div>
      {top}
      <div ref={box}>
        {/* Keyed by the prompt, so switching Feed ↔ Q&A shows the right hint. */}
        <LiveField key={L.placeholder} post value={body} onChange={(v) => setBody(v.slice(0, 8000))} lang={locale === "en" ? "en" : "bn"} rows={8} images={false} placeholder={L.placeholder} className="min-w-0" />
      </div>
      <TextHint text={body} surface="post" className="mt-2" />
    </Overlay>
  );
}
