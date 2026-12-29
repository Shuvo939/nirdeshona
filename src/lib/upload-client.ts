"use client";

export type Uploaded = { id: string; key: string; url: string | null; name: string; size: number; mime: string };

/**
 * Every still image is stored as WebP: downscaled in the browser and re-encoded before upload.
 * GIF (may be animated), SVG and AVIF are left as they are. If the browser cannot encode WebP
 * (some older Safari versions return PNG instead), the original is uploaded unchanged.
 */
export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<{ file: File; width: number; height: number }> {
  if (!file.type.startsWith("image/") || ["image/avif", "image/gif", "image/svg+xml"].includes(file.type)) return { file, width: 0, height: 0 };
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
  const original = { file, width: bitmap.width, height: bitmap.height };
  bitmap.close();
  // Keep the original only when WebP encoding failed, or it is already a WebP the re-encode didn't improve.
  if (!blob || blob.type !== "image/webp") return original;
  if (file.type === "image/webp" && scale === 1 && blob.size >= file.size) return original;
  return { file: new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" }), width, height };
}

export async function uploadFile(file: File, folder: string, opts: { maxSide?: number; bucket?: "public" | "private" } = {}): Promise<Uploaded> {
  // Browsers don't name the type of a font file.
  const font = /\.(woff2|ttf|otf)$/i.exec(file.name)?.[1].toLowerCase();
  const { file: f, width, height } = await compressImage(font ? new File([file], file.name, { type: font === "woff2" ? "font/woff2" : "font/ttf" }) : file, opts.maxSide);
  const form = new FormData();
  form.set("file", f);
  form.set("folder", folder);
  form.set("bucket", opts.bucket ?? "public");
  if (width) form.set("width", String(width));
  if (height) form.set("height", String(height));
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? data.error ?? `upload_failed_${res.status}`);
  return data as Uploaded;
}
