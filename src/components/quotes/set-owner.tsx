"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { changeCollection, removeCollection } from "@/app/actions/quotes";
import { toast } from "@/components/community/toast";
import { Globe, Lock, PencilLine, Share2, Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import type { Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

import type { QuoteLabels } from "./quote-item";
import { setsChanged } from "./sets-data";

const btn = "inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground/[0.05] px-4 text-sm font-semibold transition hover:bg-foreground/10";

async function shareHere(name: string, copied: string) {
  const url = window.location.href.split("?")[0];
  try {
    if (navigator.share) await navigator.share({ title: name, url });
    else {
      await navigator.clipboard.writeText(url);
      toast(copied);
    }
  } catch {
    /* closed */
  }
}

/** The head of a collection: its name and, for the owner, rename, private or public, share and delete. */
export function SetHead({ id, name: first, isPublic, own, note, locale, labels: L }: { id: string; name: string; isPublic: boolean; own: boolean; note: string; locale: Locale; labels: QuoteLabels }) {
  const router = useRouter();
  const [name, setName] = useState(first);
  const [open, setOpen] = useState(isPublic);
  const [draft, setDraft] = useState<string | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const failed = (r: { error?: string; message?: string }) => toast(r.message ?? L.sets.failed);

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    const v = draft?.trim();
    if (!v || v === name) return setDraft(null);
    const r = await changeCollection(id, { name: v }, locale).catch(() => ({ error: "network" }));
    if ("error" in r) return failed(r);
    setName(v);
    setDraft(null);
    setsChanged();
  }
  async function flip() {
    const to = !open;
    setOpen(to);
    const r = await changeCollection(id, { isPublic: to }, locale).catch(() => ({ error: "network" }));
    if ("error" in r) {
      setOpen(!to);
      return failed(r);
    }
    toast(to ? L.sets.nowPublic : L.sets.nowPrivate);
    setsChanged();
  }
  async function remove() {
    if (!(await confirm({ title: L.sets.deleteTitle.replace("{name}", name) }))) return;
    const r = await removeCollection(id).catch(() => ({ error: "network" }));
    if ("error" in r) return failed(r);
    setsChanged();
    router.push(href(locale, "/quotes/collections"));
  }

  return (
    <header className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5" data-set-head>
      {draft === null ? (
        <h1 className="break-words text-xl font-bold sm:text-2xl">{name}</h1>
      ) : (
        <form onSubmit={rename} className="flex gap-2">
          <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setDraft(null)} maxLength={60} aria-label={L.sets.newName} className="h-11 min-w-0 flex-1 rounded-full bg-muted px-4 outline-none focus:ring-2 focus:ring-foreground/15" />
          <button type="submit" className="h-11 rounded-full bg-foreground px-5 text-sm font-semibold text-background">
            {L.sets.keep}
          </button>
        </form>
      )}
      <p className="mt-1 text-sm text-muted-foreground">{note}</p>
      {(own || open) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {own && (
            <>
              <button type="button" role="switch" aria-checked={open} onClick={() => void flip()} title={open ? L.sets.publicText : L.sets.privateText} className={btn}>
                {open ? <Globe className="size-4" /> : <Lock className="size-4" />} {open ? L.sets.public : L.sets.private}
              </button>
              <button type="button" onClick={() => setDraft(name)} className={btn}>
                <PencilLine className="size-4" /> {L.sets.rename}
              </button>
            </>
          )}
          {open && (
            <button type="button" onClick={() => void shareHere(name, L.linkCopied)} className={btn}>
              <Share2 className="size-4" /> {L.share}
            </button>
          )}
          {own && (
            <button type="button" onClick={() => void remove()} className={cn(btn, "text-danger")}>
              <Trash2 className="size-4" /> {L.sets.delete}
            </button>
          )}
        </div>
      )}
      {own && <p className="mt-2 text-xs text-muted-foreground">{open ? L.sets.publicText : L.sets.privateText}</p>}
      {dialog}
    </header>
  );
}
