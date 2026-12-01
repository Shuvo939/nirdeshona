"use client";

export type Uploaded = { id: string; key: string; url: string | null; name: string; size: number; mime: string };

/** Downscale an image in the browser (keeps uploads small on slow connections). */
export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<{ file: File; width: number; height: number }> {
  if (!file.type.startsWith("image/") || file.type === "image/avif") return { file, width: 0, height: 0 };
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return { file, width: 0, height: 0 };
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
  if (!blob || blob.size >= file.size) return { file, width: bitmap.width, height: bitmap.height };
  return { file: new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" }), width, height };
}

export async function uploadFile(file: File, folder: string, opts: { maxSide?: number; bucket?: "public" | "private" } = {}): Promise<Uploaded> {
  const { file: f, width, height } = await compressImage(file, opts.maxSide);
  const form = new FormData();
  form.set("file", f);
  form.set("folder", folder);
  form.set("bucket", opts.bucket ?? "public");
  if (width) form.set("width", String(width));
  if (height) form.set("height", String(height));
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `upload_failed_${res.status}`);
  return data as Uploaded;
}
