/**
 * Public URL for an object in the public R2 bucket (safe to import anywhere).
 * With R2_PUBLIC_URL set (cdn.nirdeshona.com) files come straight from R2;
 * otherwise the Worker serves them at /api/media/<key>.
 */
export function publicUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  // blob: is a picture still on the device (lib/upload-pending.ts), shown until the form is sent.
  if (/^(https?:\/\/|blob:)/.test(key) || key.startsWith("/")) return key;
  const base = process.env.R2_PUBLIC_URL || process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "/api/media";
  return `${base.replace(/\/$/, "")}/${key}`;
}
