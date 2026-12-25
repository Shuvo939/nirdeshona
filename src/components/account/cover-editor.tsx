"use client";

import { Camera, Loader2, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { setCover } from "@/app/actions/account";
import { uploadFile } from "@/lib/upload-client";
import type { Dict } from "@/lib/i18n/dict";

/** Account settings: the profile's cover picture (upload, change, remove). */
export function CoverEditor({ cover, L }: { cover: string | null; L: Dict["profile"]["cover"] }) {
  const router = useRouter();
  const [url, setUrl] = useState(cover);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const pick = (file: File | undefined) =>
    file &&
    start(async () => {
      setError(null);
      try {
        const up = await uploadFile(file, "covers", { maxSide: 1600 });
        const r = await setCover(up.id);
        if (r?.error) throw new Error(r.error);
        setUrl(up.url);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error && e.message.length > 12 ? e.message : L.failed);
      }
    });

  return (
    <section id="cover" className="scroll-mt-24 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <h2 className="text-xl font-bold">{L.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{L.lead}</p>
      <div className="relative mt-4 aspect-[4/1] overflow-hidden rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_12%,var(--card))]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img src={url} alt="" className="size-full object-cover" />}
        {pending && (
          <span className="absolute inset-0 grid place-items-center bg-black/30 text-white">
            <Loader2 className="size-6 animate-spin" />
          </span>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => input.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-full border border-foreground/70 px-4 text-sm font-semibold hover:bg-muted disabled:opacity-60">
          <Camera className="size-4" /> {pending ? L.busy : url ? L.change : L.add}
        </button>
        {url && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await setCover(null);
                setUrl(null);
                router.refresh();
              })
            }
            className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-danger hover:bg-danger-soft disabled:opacity-60"
          >
            <Trash2 className="size-4" /> {L.remove}
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}
