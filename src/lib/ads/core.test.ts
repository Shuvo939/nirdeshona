import { describe, expect, it } from "vitest";

import { adFreePath, adsTxt, choose, eligible, normalizeAdSettings, parseSizes, safeAdUrl, toPublic, type Inventory, type Viewer } from "./core";

const now = Date.parse("2026-12-17T10:00:00Z");
const c = (over: Partial<Inventory> = {}): Inventory => ({
  id: "00000000-0000-4000-8000-000000000001",
  kind: "image",
  slots: ["home-top"],
  priority: 0,
  weight: 1,
  startsAt: null,
  endsAt: null,
  targeting: {},
  creative: { imageKey: "ads/a.png", url: "https://example.com" },
  capPerDay: 0,
  dailyLimit: 0,
  totalLimit: 0,
  impressions: 0,
  today: 0,
  ...over,
});
const guest: Viewer = { member: false, locale: "bn", device: "mobile", path: "/bn" };
const hscHum: Viewer = { member: true, locale: "bn", kind: "student", level: "hsc", group: "humanities", device: "mobile", path: "/bn/blog/x" };

describe("ad pages", () => {
  it("never shows ads while answering, signing in, in the admin or embeds", () => {
    for (const p of ["/bn/exams/attempt/abc", "/en/login", "/bn/admin/ads", "/bn/embed/q/1", "/bn/account", "/bn/welcome"]) expect(adFreePath(p)).toBe(true);
    for (const p of ["/bn", "/bn/blog/post", "/en/exams", "/bn/community"]) expect(adFreePath(p)).toBe(false);
  });
  it("allows only the result slot on the attempt address", () => {
    expect(adFreePath("/bn/exams/attempt/abc", "result")).toBe(false);
    expect(adFreePath("/bn/exams/attempt/abc", "footer")).toBe(true);
  });
});

describe("eligible", () => {
  it("checks slot, dates and caps", () => {
    expect(eligible(c(), "home-top", guest, now)).toBe(true);
    expect(eligible(c(), "footer", guest, now)).toBe(false);
    expect(eligible(c({ startsAt: now + 1 }), "home-top", guest, now)).toBe(false);
    expect(eligible(c({ endsAt: now }), "home-top", guest, now)).toBe(false);
    expect(eligible(c({ totalLimit: 10, impressions: 10 }), "home-top", guest, now)).toBe(false);
    expect(eligible(c({ dailyLimit: 5, today: 5 }), "home-top", guest, now)).toBe(false);
  });
  it("targets audience, member details and pages", () => {
    expect(eligible(c({ targeting: { audience: "members" } }), "home-top", guest, now)).toBe(false);
    expect(eligible(c({ targeting: { audience: "guests" } }), "home-top", hscHum, now)).toBe(false);
    expect(eligible(c({ targeting: { groups: ["humanities"], levels: ["hsc"] } }), "home-top", hscHum, now)).toBe(true);
    expect(eligible(c({ targeting: { groups: ["science"] } }), "home-top", hscHum, now)).toBe(false);
    // A guest has no group: a group-targeted campaign doesn't reach them.
    expect(eligible(c({ targeting: { groups: ["humanities"] } }), "home-top", guest, now)).toBe(false);
    expect(eligible(c({ targeting: { include: ["/blog"] } }), "home-top", hscHum, now)).toBe(true);
    expect(eligible(c({ targeting: { include: ["/blo"] } }), "home-top", hscHum, now)).toBe(false);
    expect(eligible(c({ targeting: { exclude: ["/blog"] } }), "home-top", hscHum, now)).toBe(false);
    expect(eligible(c({ targeting: { devices: ["desktop"] } }), "home-top", guest, now)).toBe(false);
    expect(eligible(c({ targeting: { locales: ["en"] } }), "home-top", guest, now)).toBe(false);
  });
});

describe("choose", () => {
  it("prefers priority, then shares by weight, and skips capped campaigns", () => {
    const a = c({ id: "a", priority: 1 });
    const b = c({ id: "b", priority: 0 });
    expect(choose([a, b], "home-top", guest, now, new Set(), 0.99)?.id).toBe("a");
    expect(choose([a, b], "home-top", guest, now, new Set(["a"]), 0.5)?.id).toBe("b");
    const x = c({ id: "x", weight: 3 });
    const y = c({ id: "y", weight: 1 });
    expect(choose([x, y], "home-top", guest, now, new Set(), 0.7)?.id).toBe("x");
    expect(choose([x, y], "home-top", guest, now, new Set(), 0.8)?.id).toBe("y");
    expect(choose([], "home-top", guest, now, new Set(), 0.5)).toBeNull();
  });
});

describe("public shape and settings", () => {
  const s = normalizeAdSettings({ adsenseClient: "ca-pub-1234567890123456" });
  it("never sends the click-through address", () => {
    const pub = toPublic(c(), "home-top", s, (k) => (k ? `/m/${k}` : null));
    expect(pub?.image).toBe("/m/ads/a.png");
    expect(pub?.link).toBe(true);
    expect(JSON.stringify(pub)).not.toContain("example.com");
  });
  it("drops network units that aren't set up", () => {
    expect(toPublic(c({ kind: "adsense", creative: {} }), "home-top", s, () => null)).toBeNull();
    expect(toPublic(c({ kind: "adsense", creative: { adsenseSlot: "123" } }), "home-top", s, () => null)?.adsense?.client).toBe("ca-pub-1234567890123456");
    expect(toPublic(c({ kind: "gam", creative: { gamPath: "/1/x", gamSizes: "300x250, bad, 728x90" } }), "home-top", s, () => null)?.gam?.sizes).toEqual([
      [300, 250],
      [728, 90],
    ]);
  });
  it("normalises settings and writes ads.txt", () => {
    const n = normalizeAdSettings({ adsenseClient: "pub-x", perPage: 99, offSlots: ["footer", "nope"] });
    expect(n.adsenseClient).toBe("");
    expect(n.perPage).toBe(10);
    expect(n.offSlots).toEqual(["footer"]);
    expect(n.enabled).toBe(false);
    expect(adsTxt({ ...s, adsTxt: "example.com, 1, DIRECT" })).toBe("google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\nexample.com, 1, DIRECT\n");
  });
  it("accepts only http(s) links and sizes", () => {
    expect(safeAdUrl("javascript:alert(1)")).toBeNull();
    expect(safeAdUrl("https://a.com/x")).toBe("https://a.com/x");
    expect(parseSizes("320x50 1x1")).toEqual([[320, 50]]);
  });
});

describe("sumAdRows", () => {
  it("adds counts per campaign, place and day, with the screen and audience split", async () => {
    const { sumAdRows } = await import("./core");
    const id = "00000000-0000-4000-8000-000000000001";
    const rows = sumAdRows([
      { type: "ad-i", id: `${id}|home-top|2026-12-17|mg`, n: 3 },
      { type: "ad-i", id: `${id}|home-top|2026-12-17|dm`, n: 2 },
      { type: "ad-c", id: `${id}|home-top|2026-12-17|mm`, n: 1 },
      { type: "ad-vs", id: `${id}|home-top|2026-12-17|mg`, n: 4 },
      { type: "ad-vc", id: `${id}|home-top|2026-12-17|mg`, n: 1 },
      { type: "ad-i", id: `bad|home-top|2026-12-17|mg`, n: 9 },
      { type: "article", id: "x", n: 1 },
    ]);
    expect(rows).toEqual([{ campaignId: id, slot: "home-top", day: "2026-12-17", i: 5, c: 1, vs: 4, vc: 1, mobile: 3, desktop: 2, members: 2, guests: 3 }]);
  });
});

describe("own video and combined ads", () => {
  const s = normalizeAdSettings({});
  const url = (k: string | undefined) => (k ? `/m/${k}` : null);
  it("shows an uploaded video or an https video address, never other schemes", () => {
    expect(toPublic(c({ kind: "video", creative: { videoKey: "ads/v.mp4", posterKey: "ads/p.jpg" } }), "home-top", s, url)?.video).toEqual({ src: "/m/ads/v.mp4", poster: "/m/ads/p.jpg", loop: true });
    expect(toPublic(c({ kind: "video", creative: { videoUrl: "http://x.com/v.mp4" } }), "home-top", s, url)).toBeNull();
    expect(toPublic(c({ kind: "video", creative: { videoUrl: "https://x.com/v.mp4", loop: false } }), "home-top", s, url)?.video?.loop).toBe(false);
  });
  it("needs a headline for combined ads and keeps only a valid colour", () => {
    expect(toPublic(c({ kind: "rich", creative: { body: "x" } }), "home-top", s, url)).toBeNull();
    const r = toPublic(c({ kind: "rich", creative: { title: "Hi", bg: "red", logoKey: "ads/l.png", imageKey: "ads/a.png" } }), "home-top", s, url);
    expect(r?.bg).toBeUndefined();
    expect(r?.logo).toBe("/m/ads/l.png");
    expect(r?.image).toBe("/m/ads/a.png");
  });
});
