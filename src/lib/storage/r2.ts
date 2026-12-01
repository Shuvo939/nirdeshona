import "server-only";

import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { requireEnv } from "@/lib/env";

/*
 * The only module that talks to Cloudflare R2.
 * Public bucket: images and downloadable documents, served from R2_PUBLIC_URL (cdn.nirdeshona.com).
 * Private bucket: anything that needs a short-lived signed link.
 * Browsers upload straight to R2 with a presigned PUT; the server then HEAD-checks and records a `media` row.
 */

export type BucketKind = "public" | "private";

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

function bucket(kind: BucketKind): string {
  return kind === "public" ? requireEnv("R2_BUCKET_NAME") : requireEnv("R2_PRIVATE_BUCKET_NAME");
}

export const ALLOWED_TYPES: Record<string, { maxBytes: number; ext: string }> = {
  "image/jpeg": { maxBytes: 5 * 1024 * 1024, ext: "jpg" },
  "image/png": { maxBytes: 5 * 1024 * 1024, ext: "png" },
  "image/webp": { maxBytes: 5 * 1024 * 1024, ext: "webp" },
  "image/avif": { maxBytes: 5 * 1024 * 1024, ext: "avif" },
  "application/pdf": { maxBytes: 25 * 1024 * 1024, ext: "pdf" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { maxBytes: 25 * 1024 * 1024, ext: "docx" },
};

/** e.g. articles/2026/12/3f2c….webp */
export function makeKey(folder: string, mime: string): string {
  const ext = ALLOWED_TYPES[mime]?.ext ?? "bin";
  const d = new Date();
  return `${folder}/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
}

export async function presignUpload(kind: BucketKind, key: string, mime: string, size: number): Promise<string> {
  const rule = ALLOWED_TYPES[mime];
  if (!rule) throw new Error("File type not allowed");
  if (size <= 0 || size > rule.maxBytes) throw new Error("File too large");
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: bucket(kind), Key: key, ContentType: mime, ContentLength: size }), {
    expiresIn: 600,
  });
}

export async function headObject(kind: BucketKind, key: string): Promise<{ size: number; mime?: string } | null> {
  try {
    const r = await s3().send(new HeadObjectCommand({ Bucket: bucket(kind), Key: key }));
    return { size: Number(r.ContentLength ?? 0), mime: r.ContentType };
  } catch {
    return null;
  }
}

export async function putObject(kind: BucketKind, key: string, body: Uint8Array | string, mime: string): Promise<void> {
  await s3().send(new PutObjectCommand({ Bucket: bucket(kind), Key: key, Body: body, ContentType: mime }));
}

export async function deleteObject(kind: BucketKind, key: string): Promise<void> {
  await s3().send(new DeleteObjectCommand({ Bucket: bucket(kind), Key: key }));
}

export async function signedDownload(key: string, seconds = 300, fileName?: string): Promise<string> {
  return getSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: bucket("private"),
      Key: key,
      ResponseContentDisposition: fileName ? `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}` : undefined,
    }),
    { expiresIn: seconds },
  );
}

export { publicUrl } from "./url";
