import { isBotAgent } from "@/lib/bots";
import { adSnapshot } from "@/lib/ads";
import { adFreePath, choose, isAdSlot, toPublic, type PublicAd, type Viewer } from "@/lib/ads/core";
import { publicUrl } from "@/lib/storage/url";

const list = (v: string | null, max: number) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, max);
const word = (v: string | null) => (v && /^[a-z0-9-]{1,40}$/.test(v) ? v : null);

/**
 * GET /api/ads?slots=home-top,footer&path=/bn/blog/x&l=bn&m=1&k=student&lv=hsc&g=humanities&d=mobile&skip=…
 * One ad (or none) for each slot. The page is cached for everyone, so the browser says who is looking
 * (only for targeting; nothing is stored) and which campaigns it has already shown enough today.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const none = (extra?: object) => Response.json({ ads: {}, ...extra }, { headers: { "cache-control": "private, no-store" } });
  if (isBotAgent(req.headers.get("user-agent"))) return none();
  const path = (u.searchParams.get("path") ?? "/").slice(0, 300);
  let snap;
  try {
    snap = await adSnapshot();
  } catch {
    return none();
  }
  const s = snap.settings;
  const member = u.searchParams.get("m") === "1";
  const locale = u.searchParams.get("l") === "en" ? "en" : "bn";
  const label = locale === "en" ? s.labelEn : s.labelBn;
  if (!s.enabled || (member && !s.members)) return none({ off: true });
  const viewer: Viewer = {
    member,
    locale,
    kind: member ? word(u.searchParams.get("k")) : null,
    level: member ? word(u.searchParams.get("lv")) : null,
    group: member ? word(u.searchParams.get("g")) : null,
    device: u.searchParams.get("d") === "desktop" ? "desktop" : "mobile",
    path,
  };
  const skip = new Set(list(u.searchParams.get("skip"), 50));
  const slots = list(u.searchParams.get("slots"), 10).filter((x) => isAdSlot(x) && !s.offSlots.includes(x) && !adFreePath(path, x));
  const ads: Record<string, PublicAd> = {};
  const now = Date.now();
  for (const slot of slots.slice(0, s.perPage)) {
    const c = choose(snap.inventory, slot, viewer, now, skip, Math.random());
    const pub = c && toPublic(c, slot, s, (k) => publicUrl(k));
    if (pub) {
      ads[slot] = pub;
      // The same campaign once per page.
      skip.add(pub.id);
    }
  }
  return Response.json(
    { ads, label, perPage: s.perPage, autoAds: s.autoAds && !!s.adsenseClient ? s.adsenseClient : null },
    { headers: { "cache-control": "private, no-store" } },
  );
}
