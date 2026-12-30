"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { toast } from "@/components/community/toast";
import { ArrowLeft, FileUp, X } from "@/components/icons";
import { clearDoing, putInPack, readDoing, useDoing } from "@/lib/browser/pack-files";
import { SAVED_EVENT } from "@/lib/browser/zip";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { PackText } from "@/lib/i18n/pack";
import { taskPath } from "@/lib/tools/studios";
import { href } from "@/lib/utils";

import { fill, iconBtn, softBtn } from "../base/parts";
import { sizeText } from "./size-text";

/**
 * Over a studio that was opened from the application pack: what is being made, and in which size. Whatever the
 * studio hands over to be saved goes into the pack too; a PDF made by the browser's print sheet has to be given by hand.
 */
export function PackBar({ locale, L }: { locale: Locale; L: PackText }) {
  const router = useRouter();
  const doing = useDoing();
  const pick = useRef<HTMLInputElement>(null);
  const keep = useRef<(f: File) => void>(() => {});
  useEffect(() => {
    keep.current = async (f) => {
      const now = readDoing();
      if (!now) return;
      const name = now.item.kind === "other" ? now.item.name : L.items[now.item.kind];
      if (!(await putInPack(now.pack.id, now.item, f))) return toast(fill(L.bar.wrong, { name }));
      clearDoing();
      toast(L.kept);
      router.push(href(locale, taskPath("letters/pack")));
    };
  });
  useEffect(() => {
    const on = (e: Event) => keep.current((e as CustomEvent<File>).detail);
    window.addEventListener(SAVED_EVENT, on);
    return () => window.removeEventListener(SAVED_EVENT, on);
  }, []);
  if (!doing) return null;
  const { item } = doing;
  const name = item.kind === "other" ? item.name : L.items[item.kind];
  const size = sizeText(item.want, L, (v) => formatNumber(v, locale));
  const printed = item.kind === "cv" || item.kind === "letter";
  return (
    <aside data-pack-bar aria-label={L.bar.label} className="tint-violet relative mb-3 flex flex-wrap items-center gap-2 rounded-2xl p-3 sm:pr-12 sm:mb-4 sm:flex-nowrap sm:pl-4">
      <div className="min-w-0 flex-1 basis-60 max-sm:pr-8">
        <p className="text-sm font-bold text-foreground">{name}{size && <span className="font-medium"> · {size}</span>}</p>
        <p className="text-sm leading-snug text-muted-foreground">{printed ? L.bar.print : L.bar.auto}</p>
      </div>
      {printed && (
        <>
          <button type="button" onClick={() => pick.current?.click()} className={`${softBtn} bg-card`}><FileUp className="size-4" /> {L.give}</button>
          <input ref={pick} type="file" hidden data-pack-give accept=".pdf,.docx,image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) keep.current(f); }} />
        </>
      )}
      <button type="button" onClick={() => (clearDoing(), router.push(href(locale, taskPath("letters/pack"))))} className={`${softBtn} bg-card`}><ArrowLeft className="size-4" /> {L.bar.back}</button>
      <button type="button" onClick={clearDoing} aria-label={L.bar.stop} title={L.bar.stop} className={`${iconBtn} absolute right-0.5 top-0.5`}><X className="size-4" /></button>
    </aside>
  );
}
