import { adSnapshot } from "@/lib/ads";
import { adsTxt, DEFAULT_AD_SETTINGS } from "@/lib/ads/core";

/** /ads.txt for ad networks (Google AdSense checks it): built from the admin's ad settings. */
export async function GET() {
  const s = await adSnapshot()
    .then((x) => x.settings)
    .catch(() => DEFAULT_AD_SETTINGS);
  return new Response(adsTxt(s), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" } });
}
