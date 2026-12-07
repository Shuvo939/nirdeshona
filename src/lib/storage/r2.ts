import "server-only";

import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { bindings, env, requireEnv } from "@/lib/env";

/*
 * The only module that talks to Cloudflare R2.
 * - Public bucket (MEDIA_BUCKET): images and downloadable documents, served from R2_PUBLIC_URL
 *   (cdn.nirdeshona.com) or, as a fallback, from /api/media/<key>.
 * - Private bucket (PRIVATE_BUCKET): files that need a short-lived signed link.
 * Reads and writes go through the Worker's R2 bindings (no credentials, no network hop).
 * The S3 API (R2_* keys) is used only to sign private download links.
 */

export type BucketKind = "public" | "private";

function bucket(kind: BucketKind) {
  const b = kind === "public" ? bindings().MEDIA_BUCKET : bindings().PRIVATE_BUCKET;
  if (!b) throw new Error(`R2 binding for the ${kind} bucket is missing (run with wrangler / next dev)`);
  return b;
}

export const ALLOWED_TYPES: Record<string, { maxBytes: number; ext: string; image: boolean }> = {
  "image/jpeg": { maxBytes: 5 * 1024 * 1024, ext: "jpg", image: true },
  "image/png": { maxBytes: 5 * 1024 * 1024, ext: "png", image: true },
  "image/webp": { maxBytes: 5 * 1024 * 1024, ext: "webp", image: true },
  "image/avif": { maxBytes: 5 * 1024 * 1024, ext: "avif", image: true },
  "application/pdf": { maxBytes: 25 * 1024 * 1024, ext: "pdf", image: false },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { maxBytes: 25 * 1024 * 1024, ext: "docx", image: false },
  "application/msword": { maxBytes: 25 * 1024 * 1024, ext: "doc", image: false },
};

/** e.g. articles/2026/12/3f2c….webp */
export function makeKey(folder: string, mime: string): string {
  const ext = ALLOWED_TYPES[mime]?.ext ?? "bin";
  const d = new Date();
  return `${folder}/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
}

/** Check type and size before anything is stored. Returns an error code or null. */
export function validateFile(mime: string, size: number, imagesOnly = false): string | null {
  const rule = ALLOWED_TYPES[mime];
  if (!rule || (imagesOnly && !rule.image)) return "type_not_allowed";
  if (size <= 0 || size > rule.maxBytes) return "too_large";
  return null;
}

/** First bytes must match the claimed type (stops renamed executables etc.). */
export function sniffMatches(mime: string, head: Uint8Array): boolean {
  const starts = (...sig: number[]) => sig.every((b, i) => head[i] === b);
  switch (mime) {
    case "image/jpeg":
      return starts(0xff, 0xd8, 0xff);
    case "image/png":
      return starts(0x89, 0x50, 0x4e, 0x47);
    case "image/webp":
      return starts(0x52, 0x49, 0x46, 0x46) && head[8] === 0x57 && head[9] === 0x45;
    case "image/avif":
      return head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70;
    case "application/pdf":
      return starts(0x25, 0x50, 0x44, 0x46);
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return starts(0x50, 0x4b, 0x03, 0x04);
    case "application/msword":
      return starts(0xd0, 0xcf, 0x11, 0xe0);
    default:
      return false;
  }
}

export async function putObject(kind: BucketKind, key: string, body: ArrayBuffer, mime: string): Promise<void> {
  await bucket(kind).put(key, body, { httpMetadata: { contentType: mime } });
}

export async function getObject(kind: BucketKind, key: string) {
  return bucket(kind).get(key);
}

/** A small text file (JSON archives) with metadata such as its checksum. */
export async function putText(kind: BucketKind, key: string, text: string, mime: string, meta: Record<string, string> = {}): Promise<void> {
  await bucket(kind).put(key, text, { httpMetadata: { contentType: mime }, customMetadata: meta });
}

/** The file's text, or null when it doesn't exist. */
export async function getText(kind: BucketKind, key: string): Promise<string | null> {
  const obj = await bucket(kind).get(key);
  return obj ? obj.text() : null;
}

export async function deleteObject(kind: BucketKind, key: string): Promise<void> {
  await bucket(kind).delete(key);
}

let client: S3Client | undefined;
function s3(): S3Client {
  return (client ??= new S3Client({
    region: "auto",
    endpoint: `https://${requireEnv("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: requireEnv("R2_ACCESS_KEY_ID"), secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY") },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  }));
}

/** Short-lived download link for a private file (needs the R2_* API keys). */
export async function signedDownload(key: string, seconds = 300, fileName?: string): Promise<string> {
  return getSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: env("R2_PRIVATE_BUCKET_NAME") ?? "nirdeshona-private",
      Key: key,
      ResponseContentDisposition: fileName ? `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}` : undefined,
    }),
    { expiresIn: seconds },
  );
}

export { publicUrl } from "./url";
