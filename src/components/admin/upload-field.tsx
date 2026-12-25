"use client";

import { FileUp, ImagePlus, X } from "@/components/icons";
import { useRef, useState } from "react";

import { publicUrl } from "@/lib/storage/url";
import { uploadFile, type Uploaded } from "@/lib/upload-client";

import { btnGhost } from "./ui";

/**
 * Uploads to R2 right away and keeps the object key in a hidden input `name`.
 * kind="image" shows a preview; kind="file" shows the file name (PDF/DOCX).
 */
export function UploadField({
  name,
  folder,
  kind = "image",
  defaultKey,
  defaultName,
  onUploaded,
  onClear,
  accept,
  maxSide,
  bn = false,
}: {
  name: string;
  folder: string;
  kind?: "image" | "file";
  defaultKey?: string | null;
  defaultName?: string | null;
  onUploaded?: (u: Uploaded) => void;
  onClear?: () => void;
  /** Override the file types offered (e.g. PDF and photos). */
  accept?: string;
  /** Longest side for photos (they are downscaled before upload). */
  maxSide?: number;
  /** Bengali button labels (Studio and other main-site pages). */
  bn?: boolean;
}) {
  const [key, setKey] = useState(defaultKey ?? "");
  const [label, setLabel] = useState(defaultName ?? defaultKey ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    setError(null);
    try {
      const up = await uploadFile(f, folder, { maxSide });
      setKey(up.key);
      setLabel(up.name);
      onUploaded?.(up);
    } catch (err) {
      setError(err instanceof Error ? err.message : "upload failed");
    }
    setBusy(false);
  }

  const preview = kind === "image" && key ? publicUrl(key) : null;
  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name={name} value={key} />
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="max-h-48 w-fit rounded-2xl border border-border object-cover" />
      )}
      {kind === "file" && key && <p className="truncate text-sm text-muted-foreground">{label}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} disabled={busy} onClick={() => ref.current?.click()}>
          {kind === "image" ? <ImagePlus className="size-4" /> : <FileUp className="size-4" />} {busy ? (bn ? "আপলোড হচ্ছে…" : "Uploading…") : key ? (bn ? "বদলান" : "Replace") : bn ? "আপলোড করুন" : "Upload"}
        </button>
        {key && (
          <button type="button" className={btnGhost} onClick={() => {
            setKey("");
            onClear?.();
          }}>
            <X className="size-4" /> {bn ? "সরান" : "Remove"}
          </button>
        )}
      </div>
      <input
        ref={ref}
        type="file"
        hidden
        accept={accept ?? (kind === "image" ? "image/jpeg,image/png,image/webp,image/avif" : "application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword")}
        onChange={pick}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
