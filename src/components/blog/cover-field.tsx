"use client";

import { Check, ImagePlus, Images, Loader2, X } from "lucide-react";
import { useRef, useState } from "react";

import { publicUrl } from "@/lib/storage/url";
import { uploadFile } from "@/lib/upload-client";
import { cn } from "@/lib/utils";

type Item = { key: string; url: string | null; alt: string | null };
type Labels = { cover: string; coverHint: string; chooseUpload: string; noUploads: string; upload: string; replace: string; remove: string; failed: string };

/**
 * Cover image for a blog post: upload a new one (R2 "blog" folder) or pick one of your own earlier
 * uploads (staff see the whole image library). Keeps the key in a hidden input `name`.
 */
export function CoverField({ name, defaultKey, labels, onChange }: { name: string; defaultKey?: string | null; labels: Labels; onChange?: () => void }) {
  const [key, setKey] = useState(defaultKey ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [open, setOpen] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const set = (k: string) => {
    setKey(k);
    onChange?.();
  };

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    setError(null);
    try {
      set((await uploadFile(f, "blog")).key);
      setItems(null); // refetch the list next time
    } catch {
      setError(labels.failed);
    }
    setBusy(false);
  }

  async function toggleLibrary() {
    const next = !open;
    setOpen(next);
    if (next && items === null) {
      const res = await fetch("/api/write/media", { cache: "no-store" }).catch(() => null);
      setItems(res?.ok ? ((await res.json()) as { items: Item[] }).items : []);
    }
  }

  const preview = key ? publicUrl(key) : null;
  const btn = "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold hover:border-primary disabled:opacity-60";
  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={key} />
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="aspect-[16/9] w-full rounded-2xl border border-border object-cover" />
      ) : (
        <div className="grid aspect-[16/9] w-full place-items-center rounded-2xl border border-dashed border-border bg-muted/40 text-muted-foreground">
          <ImagePlus className="size-8" aria-hidden />
        </div>
      )}
      <p className="text-xs text-muted-foreground">{labels.coverHint}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={busy} onClick={() => file.current?.click()}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {key ? labels.replace : labels.upload}
        </button>
        <button type="button" className={btn} aria-expanded={open} onClick={toggleLibrary}>
          <Images className="size-4" /> {labels.chooseUpload}
        </button>
        {key && (
          <button type="button" className={btn} onClick={() => set("")}>
            <X className="size-4" /> {labels.remove}
          </button>
        )}
      </div>
      <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif" onChange={pick} />
      {error && <p className="text-xs text-danger">{error}</p>}
      {open && (
        <div className="rounded-2xl border border-border bg-card p-2">
          {items === null ? (
            <p className="p-2 text-sm text-muted-foreground">
              <Loader2 className="inline size-4 animate-spin" />
            </p>
          ) : items.length === 0 ? (
            <p className="p-2 text-sm text-muted-foreground">{labels.noUploads}</p>
          ) : (
            <ul className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto">
              {items.map((it) => (
                <li key={it.key}>
                  <button
                    type="button"
                    onClick={() => {
                      set(it.key);
                      setOpen(false);
                    }}
                    className={cn("relative block w-full overflow-hidden rounded-xl border-2", it.key === key ? "border-primary" : "border-transparent hover:border-border")}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.url ?? ""} alt={it.alt ?? ""} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                    {it.key === key && (
                      <span className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3.5" />
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
