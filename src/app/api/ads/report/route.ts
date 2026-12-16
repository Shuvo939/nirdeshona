import { campaignByToken, campaignReport, getAdCampaign } from "@/lib/ads";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { rangeOf } from "@/lib/ads/core";

/** CSV of a campaign's days: ?c=<id> (owners) or ?t=<report token> (the advertiser's link). */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const days = rangeOf(u.searchParams.get("days"));
  const token = u.searchParams.get("t");
  let campaign = token ? await campaignByToken(token) : null;
  if (!token) {
    const user = await getSessionUser();
    const id = u.searchParams.get("c") ?? "";
    if (!user || !roleAtLeast(user.role, "super_admin") || !/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
    campaign = await getAdCampaign(id);
  }
  if (!campaign) return new Response("Not found", { status: 404 });
  const r = await campaignReport(campaign.id, days);
  const head = "day,impressions,clicks,click_rate,phones,desktops,members,guests,video_starts,video_completes";
  const lines = r.byDay.map((d) => [d.day, d.i, d.c, d.i ? (d.c / d.i).toFixed(4) : "", d.mobile, d.desktop, d.members, d.guests, d.vs, d.vc].join(","));
  const name = campaign.name.replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 40) || "campaign";
  return new Response(`${head}\n${lines.join("\n")}\n`, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}-${days || "all"}d.csv"`, "cache-control": "private, no-store" },
  });
}
