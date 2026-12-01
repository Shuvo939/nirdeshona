/** Public CDN URL for an object in the public R2 bucket (safe to import anywhere). */
export function publicUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  if (/^https?:\/\//.test(key)) return key;
  const base = process.env.R2_PUBLIC_URL || "https://cdn.nirdeshona.com";
  return `${base.replace(/\/$/, "")}/${key}`;
}
