"use client";

import { Check, Copy, Crop, ExternalLink, FileText, FileType2, Image as ImageIcon, Loader2, Lock, Pencil, Replace, Trash2, Upload, X } from "lucide-react";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { bulkDeleteMedia, deleteMedia, replaceMedia, saveMediaAlt, whereMediaUsed } from "@/app/actions/media";
import type { MediaUse } from "@/lib/admin/media";
import { CROPPABLE, folderOf } from "@/lib/admin/media-core";
import { uploadFile } from "@/lib/upload-client";
import { cn } from "@/lib/utils";

import { BulkList } from "./bulk-select";
import { ConfirmButton } from "./confirm-button";
import { ImageCropper } from "./image-cropper";
import { btnGhost, btnPrimary, input } from "./ui";

export type MediaItem = {
  id: string;
  bucket: string;
  key: string;
  mime: string;
  size: number;
  sizeLabel: string;
  width: number | null;
  height: number | null;
  alt: string | null;
  createdAt: string;
  uploaderId: string | null;
  uploaderName: string | null;
  usedIn: string[];
  url: string | null;
};

/** Upload one or more files to the "misc" folder from the media page. */
export function MediaUpload() {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" className={btnPrimary} disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload files
      </button>
      <input
        ref={ref}
        type="file"
        multiple
        hidden
        accept="image/*,application/pdf"
        onChange={async (e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (!files.length) return;
          setBusy(true);
          setMsg(null);
          let ok = 0;
          const errors: string[] = [];
          for (const f of files) {
            try {
              await uploadFile(f, "misc");
              ok++;
            } catch (err) {
              errors.push(`${f.name}: ${err instanceof Error ? err.message : "failed"}`);
            }
          }
          setBusy(false);
          setMsg(errors.length ? `${ok} uploaded · ${errors.join("; ")}` : `${ok} uploaded`);
          router.refresh();
        }}
      />
      {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
    </div>
  );
}

export function MediaLibrary({ rows, lang }: { rows: MediaItem[]; lang: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<MediaItem | null>(null);
  const [note, setNote] = useState<string | null>(null);
  return (
    <>
      {note && <p className="mb-3 rounded-2xl bg-muted px-3 py-2 text-sm">{note}</p>}
      <BulkList
        ids={rows.map((r) => r.id)}
        actions={[
          {
            label: "Delete unused",
            danger: true,
            run: async (ids) => {
              const r = await bulkDeleteMedia(ids);
              setNote(`Deleted ${r.deleted ?? 0}${r.skipped ? ` · ${r.skipped} skipped (still in use)` : ""}.`);
              router.refresh();
            },
          },
        ]}
      >
        {({ selected, toggle }) => (
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {rows.map((m) => (
              <li key={m.id} className={cn("group relative overflow-hidden rounded-2xl border bg-card shadow-soft transition", selected.has(m.id) ? "border-foreground ring-2 ring-foreground/20" : "border-border")}>
                <label className="absolute left-2 top-2 z-10 grid size-7 place-items-center rounded-lg bg-background/90 shadow-sm">
                  <input type="checkbox" aria-label={`select ${m.key}`} className="size-4 accent-[var(--primary)]" checked={selected.has(m.id)} onChange={() => toggle(m.id)} />
                </label>
                <button type="button" onClick={() => setOpen(m)} className="block w-full text-left">
                  <Thumb m={m} className="aspect-square w-full" />
                  <span className="block px-2.5 pb-2.5 pt-2">
                    <span className="block truncate text-xs font-medium">{m.key.split("/").pop()}</span>
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      {m.sizeLabel}
                      {m.width && m.height ? ` · ${m.width}×${m.height}` : ""}
                    </span>
                  </span>
                </button>
                <span
                  className={cn(
                    "absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                    m.usedIn.length ? "bg-success/90 text-white" : "bg-background/90 text-muted-foreground",
                  )}
                >
                  {m.usedIn.length ? "in use" : "unused"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </BulkList>
      {open && <Details m={open} lang={lang} onClose={() => setOpen(null)} />}
    </>
  );
}

function Thumb({ m, className }: { m: MediaItem; className?: string }) {
  if (m.url && m.mime.startsWith("image/")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={m.url} alt={m.alt ?? ""} loading="lazy" className={cn("bg-muted object-cover", className)} />;
  }
  const Icon = m.bucket === "private" ? Lock : m.mime === "application/pdf" ? FileText : m.mime.startsWith("image/") ? ImageIcon : FileType2;
  return (
    <span className={cn("grid place-items-center bg-muted text-muted-foreground", className)}>
      <Icon className="size-8" />
    </span>
  );
}

function Details({ m, lang, onClose }: { m: MediaItem; lang: string; onClose: () => void }) {
  const router = useRouter();
  const [alt, setAlt] = useState(m.alt ?? "");
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [uses, setUses] = useState<MediaUse[] | null>(null);
  const [cropping, setCropping] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const canSwap = m.bucket === "public";
  useEffect(() => {
    let live = true;
    whereMediaUsed(m.id).then((u) => live && setUses(u), () => live && setUses([]));
    return () => {
      live = false;
    };
  }, [m.id]);

  /** Upload the new file to the same folder, then swap every reference over to it. */
  const swapIn = async (file: File) => {
    setErr(null);
    setSwapping(true);
    try {
      const up = await uploadFile(file, folderOf(m.key), { maxSide: folderOf(m.key) === "avatars" ? 512 : undefined });
      const r = await replaceMedia(m.id, up.id);
      if (r?.error) {
        await deleteMedia(up.id, true);
        throw new Error(r.error);
      }
      setCropping(false);
      onClose();
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Replace failed");
      throw e;
    } finally {
      setSwapping(false);
    }
  };
  const copy = (label: string, text: string) =>
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    });
  const abs = m.url ? (m.url.startsWith("http") ? m.url : window.location.origin + m.url) : null;
  const md = abs ? (m.mime.startsWith("image/") ? `![${alt}](${abs})` : `[${m.key.split("/").pop()}](${abs})`) : null;

  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-border bg-card shadow-float sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur">
          <p className="min-w-0 truncate font-semibold">{m.key.split("/").pop()}</p>
          <button type="button" aria-label="Close" onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-muted">
            <X className="size-5" />
          </button>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
          <Thumb m={m} className="h-48 max-h-80 w-full rounded-2xl object-contain sm:h-auto sm:min-h-48" />
          <dl className="grid content-start gap-2 text-sm">
            <Row k="Type" v={m.mime} />
            <Row k="Size" v={`${m.sizeLabel}${m.width && m.height ? ` · ${m.width}×${m.height}px` : ""}`} />
            <Row k="Bucket" v={m.bucket} />
            <Row k="Uploaded" v={new Date(m.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} />
            <Row
              k="By"
              v={
                m.uploaderId ? (
                  <Link href={`/${lang}/admin/users/${m.uploaderId}`} className="underline underline-offset-2">
                    {m.uploaderName}
                  </Link>
                ) : (
                  "—"
                )
              }
            />
            <Row k="Used in" v={m.usedIn.length ? m.usedIn.join(", ") : "Not used anywhere"} />
          </dl>
        </div>
        {m.usedIn.length > 0 && (
          <div className="border-t border-border px-4 py-3">
            <p className="mb-1.5 text-sm font-medium">Where it is used</p>
            {uses === null ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Looking…
              </p>
            ) : uses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No page found.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {uses.map((u) => (
                  <li key={u.href + u.label}>
                    <Link href={`/${lang}${u.href}`} className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-muted">
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">{u.label}</span>
                      <span className="min-w-0 truncate">{u.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="flex flex-col gap-3 border-t border-border p-4">
          <p className="break-all rounded-xl bg-muted px-3 py-2 font-mono text-xs">{m.key}</p>
          <div className="flex flex-wrap gap-2">
            {abs && (
              <>
                <button type="button" className={btnGhost} onClick={() => copy("url", abs)}>
                  {copied === "url" ? <Check className="size-4" /> : <Copy className="size-4" />} Copy URL
                </button>
                <button type="button" className={btnGhost} onClick={() => copy("md", md!)}>
                  {copied === "md" ? <Check className="size-4" /> : <Copy className="size-4" />} Copy Markdown
                </button>
                <a href={abs} target="_blank" rel="noreferrer" className={btnGhost}>
                  <ExternalLink className="size-4" /> Open
                </a>
              </>
            )}
            <button type="button" className={btnGhost} onClick={() => copy("key", m.key)}>
              {copied === "key" ? <Check className="size-4" /> : <Copy className="size-4" />} Copy key
            </button>
          </div>
          {canSwap && (
            <div className="flex flex-wrap gap-2">
              {CROPPABLE.has(m.mime) && (
                <button type="button" className={btnGhost} disabled={swapping} onClick={() => setCropping(true)}>
                  <Crop className="size-4" /> Crop
                </button>
              )}
              <button type="button" className={btnGhost} disabled={swapping} onClick={() => fileRef.current?.click()}>
                {swapping && !cropping ? <Loader2 className="size-4 animate-spin" /> : <Replace className="size-4" />} Replace file
              </button>
              <input
                ref={fileRef}
                type="file"
                hidden
                aria-label="New file"
                accept={m.mime.startsWith("image/") ? "image/*" : "application/pdf,.doc,.docx"}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) swapIn(f).catch(() => {});
                }}
              />
              <p className="w-full text-xs text-muted-foreground">Replacing keeps every post, course and page that uses this file pointing at the new one.</p>
            </div>
          )}

          <div>
            <p className="mb-1 text-sm font-medium">Alt text {m.mime.startsWith("image/") && <span className="font-normal text-muted-foreground">(describes the image for screen readers and search)</span>}</p>
            {editing ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} className={cn(input, "h-10")} autoFocus />
                <button
                  type="button"
                  className={btnPrimary}
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      await saveMediaAlt(m.id, alt);
                      setEditing(false);
                      router.refresh();
                    })
                  }
                >
                  Save
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                {alt || "No alt text"} <Pencil className="size-3.5" />
              </button>
            )}
          </div>

          {err && <p className="text-sm text-danger">{err}</p>}
          <div className="flex justify-end">
            <ConfirmButton
              confirmLabel={m.usedIn.length ? "Delete anyway — it's in use" : "Yes, delete"}
              onConfirm={async () => {
                const r = await deleteMedia(m.id, true);
                if (r?.error) return setErr(r.error);
                onClose();
                router.refresh();
              }}
            >
              <Trash2 className="size-4" /> Delete file
            </ConfirmButton>
          </div>
        </div>
      </div>
      {cropping && <ImageCropper src={`/api/media/${m.key}`} name={m.key.split("/").pop() ?? "image"} onCrop={swapIn} onClose={() => setCropping(false)} />}
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-border pb-1.5 last:border-0">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
    </div>
  );
}
