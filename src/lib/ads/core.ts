import type { AdCreative, AdSettings, AdTargeting } from "@/lib/db/schema/ads";

/*
 * Ads, the pure part: the places an ad may appear, the site-wide switches, and how one campaign
 * is picked for a slot and a viewer. No I/O here (tested in core.test.ts).
 */

/** Every place in the site that can hold an ad. Adding one = add it here and put <AdSlot> there. */
export const AD_SLOTS = {
  "home-top": { label: "Home page, under the top section", hint: "Wide banner. Guests' home and members' home." },
  "list-inline": { label: "Exam list, between exams", hint: "After the first six exams (or the last, if fewer)." },
  "article-end": { label: "End of a blog post", hint: "After the text, before comments." },
  "article-side": { label: "Blog post sidebar (laptops)", hint: "Square or tall ad beside the text; not shown on phones." },
  "feed-inline": { label: "Community feed", hint: "In the feed, after the questions box." },
  dashboard: { label: "Dashboard", hint: "At the end of the dashboard overview." },
  result: { label: "Exam result page", hint: "Only after the exam is submitted, never while answering." },
  footer: { label: "Above the footer", hint: "On content pages, a slim banner before the footer." },
  "course-page": { label: "Course page (before enrolling)", hint: "Under the curriculum on a course's page. Never for Pro learners of that course." },
  "course-home": { label: "Course home (HSC ICT)", hint: "Between the chapters and the tools on the course home. Never for Pro learners." },
  "lesson-end": { label: "End of a lesson", hint: "After the lesson and its questions, before previous/next. Never inside the text, labs, code or tests; never for Pro learners." },
  "lesson-side": { label: "Lesson sidebar (laptops)", hint: "Under the contents beside a lesson on wide screens; not on phones. Never for Pro learners." },
} as const;
export type AdSlotKey = keyof typeof AD_SLOTS;
export const AD_SLOT_KEYS = Object.keys(AD_SLOTS) as AdSlotKey[];
export const isAdSlot = (s: string): s is AdSlotKey => s in AD_SLOTS;

/**
 * Pages that never show an ad, whatever a campaign says: answering an exam, signing in, paying,
 * the admin, embeds, account security. Paths without the language prefix.
 */
const NEVER = [/^\/exams\/attempt\//, /^\/exams\/[^/]+\/(start|take|live)/, /^\/admin/, /^\/(login|signup|verify-login|forgot-password|reset-password|welcome)/, /^\/embed/, /^\/account/, /^\/pricing\/pay/, /^\/dashboard\/plan/, /^\/help\/ask/, /^\/sponsor\//, /^\/ict\/(code|lab|challenges|tests)(\/|$)/, /^\/courses\/[^/]+\/learn\/[^/]+\/quiz/];
export function adFreePath(path: string, slot?: string): boolean {
  const p = path.replace(/^\/(bn|en)(?=\/|$)/, "") || "/";
  // The result page shares the attempt address; its page renders the "result" slot only once submitted.
  if (slot === "result" && /^\/exams\/attempt\/[^/]+\/?$/.test(p)) return false;
  return NEVER.some((r) => r.test(p));
}

export const DEFAULT_AD_SETTINGS: AdSettings = {
  enabled: false,
  members: true,
  perPage: 3,
  offSlots: [],
  adsenseClient: "",
  autoAds: false,
  gamNetwork: "",
  adsTxt: "",
  labelBn: "বিজ্ঞাপন",
  labelEn: "Advertisement",
};

export function normalizeAdSettings(raw: Partial<AdSettings> | null | undefined): AdSettings {
  const r = raw ?? {};
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const client = str(r.adsenseClient, 40);
  return {
    enabled: r.enabled === true,
    members: r.members !== false,
    perPage: Number.isFinite(r.perPage) ? Math.min(10, Math.max(1, Math.round(Number(r.perPage)))) : DEFAULT_AD_SETTINGS.perPage,
    offSlots: Array.isArray(r.offSlots) ? r.offSlots.filter((s): s is string => typeof s === "string" && isAdSlot(s)) : [],
    adsenseClient: /^ca-pub-\d{10,20}$/.test(client) ? client : "",
    autoAds: r.autoAds === true,
    gamNetwork: /^\d{3,12}$/.test(str(r.gamNetwork, 12)) ? str(r.gamNetwork, 12) : "",
    adsTxt: str(r.adsTxt, 4000),
    labelBn: str(r.labelBn, 30) || DEFAULT_AD_SETTINGS.labelBn,
    labelEn: str(r.labelEn, 30) || DEFAULT_AD_SETTINGS.labelEn,
  };
}

/** The ads.txt file: the AdSense seller line from the publisher id, then the admin's own lines. */
export function adsTxt(s: AdSettings): string {
  const lines: string[] = [];
  if (s.adsenseClient) lines.push(`google.com, ${s.adsenseClient.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0`);
  for (const l of s.adsTxt.split(/\r?\n/)) if (l.trim() && !lines.includes(l.trim())) lines.push(l.trim());
  return lines.length ? `${lines.join("\n")}\n` : "# No advertising partners yet.\n";
}

/** A campaign as kept in memory for choosing (today's impressions included for the daily limit). */
export type Inventory = {
  id: string;
  kind: "image" | "text" | "html" | "adsense" | "gam" | "video" | "rich";
  slots: string[];
  priority: number;
  weight: number;
  startsAt: number | null;
  endsAt: number | null;
  targeting: AdTargeting;
  creative: AdCreative;
  capPerDay: number;
  dailyLimit: number;
  totalLimit: number;
  impressions: number;
  today: number;
};

export type Viewer = {
  member: boolean;
  locale: string;
  kind?: string | null;
  level?: string | null;
  group?: string | null;
  device: "mobile" | "desktop";
  path: string;
};

const has = (list: string[] | undefined, v: string | null | undefined) => !list?.length || (!!v && list.includes(v));

/** Does this campaign want this viewer on this page now? */
export function eligible(c: Inventory, slot: string, v: Viewer, now: number): boolean {
  if (!c.slots.includes(slot)) return false;
  if (c.startsAt && now < c.startsAt) return false;
  if (c.endsAt && now >= c.endsAt) return false;
  if (c.totalLimit > 0 && c.impressions >= c.totalLimit) return false;
  if (c.dailyLimit > 0 && c.today >= c.dailyLimit) return false;
  const t = c.targeting ?? {};
  if (t.audience === "guests" && v.member) return false;
  if (t.audience === "members" && !v.member) return false;
  if (!has(t.locales, v.locale)) return false;
  if (!has(t.devices, v.device)) return false;
  // Member-only details: a guest matches only campaigns that don't ask for them.
  if (!has(t.kinds, v.kind)) return false;
  if (!has(t.levels, v.level)) return false;
  if (!has(t.groups, v.group)) return false;
  const p = v.path.replace(/^\/(bn|en)(?=\/|$)/, "") || "/";
  const under = (prefix: string) => {
    const x = prefix.trim();
    return x === "/" ? p === "/" : p === x || p.startsWith(x.endsWith("/") ? x : `${x}/`);
  };
  if (t.include?.length && !t.include.some(under)) return false;
  if (t.exclude?.some(under)) return false;
  return true;
}

/**
 * One campaign for a slot: the highest priority among the eligible wins; within it, a weighted
 * random pick (rand in [0, 1)). `skip` holds campaigns this viewer has already seen enough today.
 */
export function choose(inv: Inventory[], slot: string, v: Viewer, now: number, skip: Set<string>, rand: number): Inventory | null {
  const ok = inv.filter((c) => !skip.has(c.id) && eligible(c, slot, v, now));
  if (!ok.length) return null;
  const top = Math.max(...ok.map((c) => c.priority));
  const pool = ok.filter((c) => c.priority === top);
  const total = pool.reduce((s, c) => s + Math.max(1, c.weight), 0);
  let x = rand * total;
  for (const c of pool) {
    x -= Math.max(1, c.weight);
    if (x < 0) return c;
  }
  return pool[pool.length - 1]!;
}

/** What the browser gets for a chosen campaign: never the click-through address (clicks go via /api/ads/click). */
export type PublicAd = {
  id: string;
  slot: string;
  kind: Inventory["kind"];
  cap: number;
  title?: string;
  body?: string;
  cta?: string;
  image?: string | null;
  imageWide?: string | null;
  html?: string;
  htmlHeight?: number;
  video?: { src: string; poster: string | null; loop: boolean };
  logo?: string | null;
  bg?: string;
  adsense?: { client: string; slot: string; format: string };
  gam?: { path: string; sizes: [number, number][] };
  link: boolean;
};

/** "300x250, 728x90" → [[300, 250], [728, 90]] (bad parts dropped). */
export function parseSizes(s: string | undefined): [number, number][] {
  return (s ?? "")
    .split(/[,\s]+/)
    .map((x) => /^(\d{2,4})x(\d{2,4})$/i.exec(x.trim()))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
}

export function toPublic(c: Inventory, slot: string, s: AdSettings, url: (key: string | undefined) => string | null): PublicAd | null {
  const k = c.creative ?? {};
  const base = { id: c.id, slot, kind: c.kind, cap: c.capPerDay, link: !!k.url };
  if (c.kind === "adsense") return s.adsenseClient && k.adsenseSlot ? { ...base, link: false, adsense: { client: s.adsenseClient, slot: k.adsenseSlot, format: k.adsenseFormat || "auto" } } : null;
  if (c.kind === "gam") {
    const sizes = parseSizes(k.gamSizes);
    return k.gamPath && sizes.length ? { ...base, link: false, gam: { path: k.gamPath, sizes } } : null;
  }
  if (c.kind === "html") return k.html ? { ...base, link: false, html: k.html, htmlHeight: Math.min(800, Math.max(50, k.htmlHeight ?? 250)) } : null;
  const videoSrc = () => url(k.videoKey) ?? (k.videoUrl && safeAdUrl(k.videoUrl)?.startsWith("https:") ? k.videoUrl : null);
  if (c.kind === "video") {
    const src = videoSrc();
    return src ? { ...base, video: { src, poster: url(k.posterKey), loop: k.loop !== false }, title: k.title, cta: k.cta } : null;
  }
  if (c.kind === "rich") {
    if (!k.title) return null;
    const src = k.media === "video" ? videoSrc() : null;
    const bg = k.bg && /^#[0-9a-f]{6}$/i.test(k.bg) ? k.bg : undefined;
    return { ...base, title: k.title, body: k.body, cta: k.cta, logo: url(k.logoKey), bg, image: src ? null : url(k.imageKey), video: src ? { src, poster: url(k.posterKey), loop: k.loop !== false } : undefined };
  }
  if (c.kind === "image") {
    const image = url(k.imageKey);
    return image ? { ...base, image, imageWide: url(k.imageWideKey), title: k.title } : null;
  }
  return k.title ? { ...base, title: k.title, body: k.body, cta: k.cta, image: url(k.imageKey) } : null;
}

/** Only http(s) click-through addresses. */
export function safeAdUrl(u: string | undefined): string | null {
  if (!u) return null;
  try {
    const x = new URL(u);
    return x.protocol === "https:" || x.protocol === "http:" ? x.toString() : null;
  } catch {
    return null;
  }
}

/** Report periods in days (0 = all time); anything else → 30. */
export const RANGES = [7, 30, 90, 0] as const;
export const rangeOf = (v: unknown): number => ((RANGES as readonly number[]).includes(Number(v)) && v !== null && v !== "" ? Number(v) : 30);

export type Sum = { campaignId: string; slot: string; day: string; i: number; c: number; vs: number; vc: number; mobile: number; desktop: number; members: number; guests: number };

/** Adds up "ad-*" rows (id = campaign|slot|day|dims) into one row per campaign, slot and day. Pure. */
export function sumAdRows(rows: { type: string; id: string; n: number }[]): Sum[] {
  const sum = new Map<string, Sum>();
  for (const r of rows) {
    const t = r.type.startsWith("ad-") ? r.type.slice(3) : "";
    if (!["i", "c", "vs", "vc"].includes(t)) continue;
    const [campaignId, slot, day, dims = "mg"] = r.id.split("|");
    if (!campaignId || !slot || !day || !/^[0-9a-f-]{36}$/.test(campaignId) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const k = `${campaignId}|${slot}|${day}`;
    const n = Number(r.n) || 0;
    const cur = sum.get(k) ?? { campaignId, slot, day, i: 0, c: 0, vs: 0, vc: 0, mobile: 0, desktop: 0, members: 0, guests: 0 };
    if (t === "i") {
      cur.i += n;
      if (dims[0] === "d") cur.desktop += n;
      else cur.mobile += n;
      if (dims[1] === "m") cur.members += n;
      else cur.guests += n;
    } else if (t === "c") cur.c += n;
    else if (t === "vs") cur.vs += n;
    else cur.vc += n;
    sum.set(k, cur);
  }
  return [...sum.values()].filter((x) => x.i || x.c || x.vs || x.vc);
}

