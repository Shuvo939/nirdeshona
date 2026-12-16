"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { forgetInventory, saveAdSettings } from "@/lib/ads";
import { AD_SLOT_KEYS, normalizeAdSettings, safeAdUrl } from "@/lib/ads/core";
import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { adCampaigns } from "@/lib/db/schema";
import type { AdCreative, AdTargeting } from "@/lib/db/schema/ads";

/*
 * Ads admin (owners only: ads put other people's code and links on the site).
 * Every change is logged and reaches visitors within a minute (the inventory cache).
 */

const list = (v: FormDataEntryValue | null, re = /^[a-z0-9-]{1,40}$/) =>
  String(v ?? "")
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter((x) => re.test(x))
    .slice(0, 50);
const paths = (v: FormDataEntryValue | null) => list(v, /^\/[A-Za-z0-9/_-]{0,120}$/);
const dt = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  // <input type="datetime-local"> is local time: read it as Bangladesh time.
  const d = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : `${s}:00+06:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

const Campaign = z.object({
  id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  name: z.string().trim().min(2).max(100),
  advertiser: z.string().trim().max(100).optional(),
  status: z.enum(["draft", "active", "paused", "ended"]),
  kind: z.enum(["image", "text", "html", "adsense", "gam", "video", "rich"]),
  priority: z.coerce.number().int().min(0).max(100),
  weight: z.coerce.number().int().min(1).max(100),
  capPerDay: z.coerce.number().int().min(0).max(100),
  dailyLimit: z.coerce.number().int().min(0).max(100_000_000),
  totalLimit: z.coerce.number().int().min(0).max(1_000_000_000),
  audience: z.enum(["all", "guests", "members"]),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().max(300).optional(),
  cta: z.string().trim().max(30).optional(),
  url: z.string().trim().max(800).optional(),
  imageKey: z.string().trim().max(300).optional(),
  imageWideKey: z.string().trim().max(300).optional(),
  videoKey: z.string().trim().max(300).optional(),
  videoUrl: z.string().trim().max(800).optional(),
  posterKey: z.string().trim().max(300).optional(),
  logoKey: z.string().trim().max(300).optional(),
  media: z.enum(["image", "video"]).optional(),
  bg: z.string().trim().regex(/^(#[0-9a-fA-F]{6})?$/).optional(),
  loop: z.string().optional(),
  html: z.string().max(20_000).optional(),
  htmlHeight: z.coerce.number().int().min(50).max(800).optional(),
  adsenseSlot: z.string().trim().regex(/^\d{0,20}$/).optional(),
  adsenseFormat: z.enum(["auto", "fluid", "rectangle", "horizontal", "vertical"]).optional(),
  gamPath: z.string().trim().regex(/^(\/[\w.-]+){0,6}$/).optional(),
  gamSizes: z.string().trim().max(200).optional(),
});

export async function saveAdCampaign(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const parsed = Campaign.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  const slots = form.getAll("slots").map(String).filter((s) => (AD_SLOT_KEYS as string[]).includes(s));
  if (!slots.length) return { fieldErrors: { slots: "Pick at least one place" } };
  const url = d.url ? safeAdUrl(d.url) : null;
  if (d.url && !url) return { fieldErrors: { url: "Use a full https:// address" } };
  const videoUrl = d.videoUrl ? safeAdUrl(d.videoUrl) : null;
  if (d.videoUrl && !videoUrl?.startsWith("https:")) return { fieldErrors: { videoUrl: "Use a full https:// address of an .mp4 or .webm file" } };
  const video = d.kind === "video" || (d.kind === "rich" && d.media === "video");
  const creative: AdCreative = {
    title: d.title || undefined,
    body: d.body || undefined,
    cta: d.cta || undefined,
    url: url ?? undefined,
    imageKey: d.imageKey || undefined,
    imageWideKey: d.imageWideKey || undefined,
    videoKey: video ? d.videoKey || undefined : undefined,
    videoUrl: video ? videoUrl ?? undefined : undefined,
    posterKey: video ? d.posterKey || undefined : undefined,
    loop: video ? d.loop === "on" : undefined,
    logoKey: d.kind === "rich" ? d.logoKey || undefined : undefined,
    media: d.kind === "rich" ? (d.media ?? "image") : undefined,
    bg: d.kind === "rich" ? d.bg || undefined : undefined,
    html: d.kind === "html" ? d.html || undefined : undefined,
    htmlHeight: d.kind === "html" ? d.htmlHeight : undefined,
    adsenseSlot: d.kind === "adsense" ? d.adsenseSlot || undefined : undefined,
    adsenseFormat: d.kind === "adsense" ? d.adsenseFormat : undefined,
    gamPath: d.kind === "gam" ? d.gamPath || undefined : undefined,
    gamSizes: d.kind === "gam" ? d.gamSizes || undefined : undefined,
  };
  // What each kind needs before it can go live.
  const need: Record<typeof d.kind, [boolean, string, string]> = {
    image: [!!creative.imageKey, "imageKey", "Upload the ad image"],
    text: [!!creative.title, "title", "A headline is needed"],
    html: [!!creative.html, "html", "Paste the partner's code"],
    adsense: [!!creative.adsenseSlot, "adsenseSlot", "The AdSense ad unit id (data-ad-slot) is needed"],
    gam: [!!creative.gamPath && !!creative.gamSizes, "gamPath", "The Ad Manager unit path and sizes are needed"],
    video: [!!(creative.videoKey || creative.videoUrl), "videoKey", "Upload the video or give its address"],
    rich: [!!creative.title && (creative.media !== "video" || !!(creative.videoKey || creative.videoUrl)), "title", "A headline (and the video, if the ad has one) is needed"],
  };
  const [ok, field, msg] = need[d.kind];
  if (!ok && d.status === "active") return { fieldErrors: { [field]: msg } };
  const targeting: AdTargeting = {
    audience: d.audience,
    locales: form.getAll("locales").map(String).filter((x) => x === "bn" || x === "en"),
    devices: form.getAll("devices").map(String).filter((x): x is "mobile" | "desktop" => x === "mobile" || x === "desktop"),
    kinds: form.getAll("kinds").map(String).filter((x) => ["student", "teacher", "general"].includes(x)),
    groups: form.getAll("groups").map(String).filter((x) => ["science", "commerce", "humanities"].includes(x)),
    levels: list(form.get("levels")),
    include: paths(form.get("include")),
    exclude: paths(form.get("exclude")),
  };
  const startsAt = dt(form.get("startsAt"));
  const endsAt = dt(form.get("endsAt"));
  if (startsAt && endsAt && endsAt <= startsAt) return { fieldErrors: { endsAt: "Must be after the start" } };
  const values = {
    name: d.name,
    advertiser: d.advertiser || null,
    status: d.status,
    kind: d.kind,
    slots,
    priority: d.priority,
    weight: d.weight,
    capPerDay: d.capPerDay,
    dailyLimit: d.dailyLimit,
    totalLimit: d.totalLimit,
    startsAt,
    endsAt,
    targeting,
    creative,
    updatedAt: new Date(),
  };
  let id = d.id;
  if (id) await db.update(adCampaigns).set(values).where(eq(adCampaigns.id, id));
  else [{ id }] = await db.insert(adCampaigns).values({ ...values, createdBy: me.id }).returning({ id: adCampaigns.id });
  await logActivity(me.id, d.id ? "ads.campaign.update" : "ads.campaign.create", { type: "ad_campaign", id: id! }, { name: d.name, status: d.status, kind: d.kind });
  forgetInventory();
  revalidatePath("/[lang]/admin/ads", "page");
  return { ok: true, id };
}

export async function setAdStatus(id: string, status: "active" | "paused" | "ended"): Promise<ActionState> {
  const me = await actionUser("super_admin");
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  await db.update(adCampaigns).set({ status, updatedAt: new Date() }).where(eq(adCampaigns.id, id));
  await logActivity(me.id, "ads.campaign.status", { type: "ad_campaign", id }, { status });
  forgetInventory();
  revalidatePath("/[lang]/admin/ads", "page");
  return { ok: true };
}

/** Delete a campaign that was never shown; one with impressions is ended instead (its numbers stay). */
export async function deleteAdCampaign(id: string): Promise<ActionState> {
  const me = await actionUser("super_admin");
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  const [c] = await db.select({ impressions: adCampaigns.impressions, name: adCampaigns.name }).from(adCampaigns).where(eq(adCampaigns.id, id));
  if (!c) return { ok: true };
  if (c.impressions > 0) await db.update(adCampaigns).set({ status: "ended", updatedAt: new Date() }).where(eq(adCampaigns.id, id));
  else await db.delete(adCampaigns).where(eq(adCampaigns.id, id));
  await logActivity(me.id, c.impressions > 0 ? "ads.campaign.end" : "ads.campaign.delete", { type: "ad_campaign", id }, { name: c.name });
  forgetInventory();
  revalidatePath("/[lang]/admin/ads", "page");
  return { ok: true };
}

export async function saveAdSettingsAction(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const client = String(form.get("adsenseClient") ?? "").trim();
  if (client && !/^ca-pub-\d{10,20}$/.test(client)) return { fieldErrors: { adsenseClient: "Looks like ca-pub-1234567890123456" } };
  const network = String(form.get("gamNetwork") ?? "").trim();
  if (network && !/^\d{3,12}$/.test(network)) return { fieldErrors: { gamNetwork: "Digits only" } };
  const on = form.getAll("slotsOn").map(String);
  const value = normalizeAdSettings({
    enabled: form.get("enabled") === "on",
    members: form.get("members") === "on",
    perPage: Number(form.get("perPage") ?? 3),
    offSlots: AD_SLOT_KEYS.filter((s) => !on.includes(s)),
    adsenseClient: client,
    autoAds: form.get("autoAds") === "on",
    gamNetwork: network,
    adsTxt: String(form.get("adsTxt") ?? ""),
    labelBn: String(form.get("labelBn") ?? ""),
    labelEn: String(form.get("labelEn") ?? ""),
  });
  await saveAdSettings(value, me.id);
  await logActivity(me.id, "ads.settings", undefined, { enabled: value.enabled, members: value.members, perPage: value.perPage, offSlots: value.offSlots, adsense: !!value.adsenseClient, autoAds: value.autoAds });
  revalidatePath("/[lang]/admin/ads", "page");
  return { ok: true };
}

/** Make (or replace) the advertiser's private report link; `off` removes it. */
export async function setAdReportLink(id: string, off = false): Promise<ActionState & { token?: string | null }> {
  const me = await actionUser("super_admin");
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const token = off ? null : btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  await db.update(adCampaigns).set({ reportToken: token, updatedAt: new Date() }).where(eq(adCampaigns.id, id));
  await logActivity(me.id, off ? "ads.report.off" : "ads.report.link", { type: "ad_campaign", id });
  revalidatePath("/[lang]/admin/ads", "layout");
  return { ok: true, token };
}
