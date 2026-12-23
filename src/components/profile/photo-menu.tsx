"use client";

import { Camera, Eye, ImageUp, Loader2, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, useTransition, type ReactNode } from "react";

import { setAvatar, setCover } from "@/app/actions/account";
import { useConfirm } from "@/components/ui/confirm";
import { ImageEditor } from "@/components/ui/image-editor";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { uploadFile } from "@/lib/upload-client";
import { cn } from "@/lib/utils";

export type PhotoMenuLabels = {
  view: string;
  upload: string;
  change: string;
  remove: string;
  removeTitle: string;
  removeText: string;
  busy: string;
  failed: string;
  close: string;
};

/** The options sheet (Facebook: tap the photo → see, change, remove) and the full-size viewer. */
type Setter = (mediaId: string | null) => Promise<{ error?: string } | void | null | undefined>;

function useSheet({ kind, url, locale, L, onPick, onSet }: { kind: "avatar" | "cover"; url: string | null; locale: Locale; L: PhotoMenuLabels; onPick: () => void; onSet?: Setter }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [current, setCurrent] = useState(url);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold hover:bg-muted";

  const remove = async () => {
    setOpen(false);
    if (!(await confirm({ title: L.removeTitle, text: L.removeText, confirmLabel: L.remove, icon: <Trash2 className="size-5" /> }))) return;
    start(async () => {
      await (onSet ? onSet(null) : kind === "avatar" ? setAvatar(null) : setCover(null));
      setCurrent(null);
      router.refresh();
    });
  };

  const sheet = (
    <>
      <Overlay open={open} onClose={() => setOpen(false)} side="bottom" closeLabel={L.close} z={80} className="sm:max-w-sm">
        <div className="flex flex-col gap-0.5 p-2 pb-4">
          {current && (
            <button type="button" className={item} onClick={() => (setOpen(false), setViewing(true))}>
              <span className="grid size-9 place-items-center rounded-full bg-muted"><Eye className="size-5" /></span> {L.view}
            </button>
          )}
          <button type="button" className={item} onClick={() => (setOpen(false), onPick())}>
            <span className="grid size-9 place-items-center rounded-full bg-muted"><ImageUp className="size-5" /></span> {current ? L.change : L.upload}
          </button>
          {current && (
            <button type="button" className={cn(item, "text-danger")} onClick={() => void remove()}>
              <span className="grid size-9 place-items-center rounded-full bg-danger-soft"><Trash2 className="size-5" /></span> {L.remove}
            </button>
          )}
        </div>
      </Overlay>
      {viewing && current && (
        <div role="dialog" aria-modal className="fixed inset-0 z-[96] grid place-items-center bg-black/90 p-4" onClick={() => setViewing(false)}>
          <button type="button" aria-label={L.close} onClick={() => setViewing(false)} className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
            <X className="size-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={current} alt="" className={cn("max-h-[85vh] max-w-full object-contain", kind === "avatar" && "rounded-2xl")} />
        </div>
      )}
      {dialog}
      {error && <p className="sr-only" role="alert">{error}</p>}
    </>
  );
  return { open: () => setOpen(true), sheet, current, setCurrent, pending, start, setError, router };
}

/** Your own profile photo: tap it for view / change / remove (remove asks first). */
export function AvatarMenu({ children, url, locale, L, editor, className, onSet, round = true }: { children: ReactNode; url: string | null; locale: Locale; L: PhotoMenuLabels; editor: Dict["imageEditor"]; className?: string; onSet?: Setter; round?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const s = useSheet({ kind: "avatar", url, locale, L, onPick: () => input.current?.click(), onSet });
  const close = useCallback(() => setPicked(null), []);
  const save = async (file: File) => {
    setPicked(null);
    s.start(async () => {
      try {
        const up = await uploadFile(file, "avatars", { maxSide: 512 });
        const r = await (onSet ? onSet(up.id) : setAvatar(up.id));
        if (r?.error) throw new Error(r.error);
        s.setCurrent(up.url);
        s.router.refresh();
      } catch {
        s.setError(L.failed);
      }
    });
  };
  return (
    <>
      <button type="button" onClick={s.open} aria-label={s.current ? L.change : L.upload} className={cn("relative block", round ? "rounded-full" : "rounded-2xl", className)}>
        {children}
        <span className="absolute bottom-1 right-1 grid size-9 place-items-center rounded-full bg-muted ring-2 ring-card">
          {s.pending ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
        </span>
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) setPicked(f);
      }} />
      <ImageEditor file={picked} onCancel={close} onSave={save} labels={editor} round={round} />
      {s.sheet}
    </>
  );
}

/** Your own cover: the camera button on it opens the same options. */
export function CoverMenu({ url, locale, L, editor, className, onSet }: { url: string | null; locale: Locale; L: PhotoMenuLabels; editor: Dict["imageEditor"]; className?: string; onSet?: Setter }) {
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const closeEditor = useCallback(() => setPicked(null), []);
  const s = useSheet({ kind: "cover", url, locale, L, onPick: () => input.current?.click(), onSet });
  const pick = (file: File | undefined) =>
    file &&
    s.start(async () => {
      try {
        const up = await uploadFile(file, "covers", { maxSide: 1800 });
        const r = await (onSet ? onSet(up.id) : setCover(up.id));
        if (r?.error) throw new Error(r.error);
        s.setCurrent(up.url);
        s.router.refresh();
      } catch {
        s.setError(L.failed);
      }
    });
  return (
    <>
      <button type="button" onClick={s.open} aria-label={s.current ? L.change : L.upload} title={s.current ? L.change : L.upload} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-card/95 px-3 text-sm font-semibold shadow-soft hover:bg-card", className)}>
        {s.pending ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />} <span className="hidden sm:inline">{s.pending ? L.busy : s.current ? L.change : L.upload}</span>
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        // The same editor as the profile photo, cropped wide (3:1) for the cover.
        if (f) setPicked(f);
      }} />
      <ImageEditor file={picked} onCancel={closeEditor} onSave={(f) => (setPicked(null), pick(f))} labels={editor} round={false} aspect={3} size={1800} />
      {s.sheet}
    </>
  );
}
