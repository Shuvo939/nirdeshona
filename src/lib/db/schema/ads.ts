import { date, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "./auth";

/*
 * Advertising (lib/ads). Slots are places in the code (lib/ads/slots.ts); a campaign says what to
 * show in which slots, to whom, when and how often. A campaign is either our own creative (image,
 * text card or sandboxed HTML) or an ad network unit (Google AdSense, Google Ad Manager).
 * Counts are kept per campaign, slot and day; nothing about the viewer is stored.
 */

export const adStatus = pgEnum("ad_status", ["draft", "active", "paused", "ended"]);
export const adKind = pgEnum("ad_kind", ["image", "text", "html", "adsense", "gam", "video", "rich"]);

export type AdTargeting = {
  /** "all" | "guests" | "members" */
  audience?: "all" | "guests" | "members";
  locales?: string[];
  /** Member kinds: student, teacher, general. */
  kinds?: string[];
  /** Level slugs (hsc, ssc, admission…) and groups (science, commerce, humanities). */
  levels?: string[];
  groups?: string[];
  devices?: ("mobile" | "desktop")[];
  /** Path prefixes without the language, e.g. "/blog", "/exams". */
  include?: string[];
  exclude?: string[];
};

export type AdCreative = {
  title?: string;
  body?: string;
  cta?: string;
  /** Where a click goes (our own creatives). Kept on the server; clicks go through /api/ads/click. */
  url?: string;
  imageKey?: string;
  /** A second image for wide screens. */
  imageWideKey?: string;
  /** Our own video ads: an uploaded file (R2 key) or an https address of an .mp4/.webm, and a poster. */
  videoKey?: string;
  videoUrl?: string;
  posterKey?: string;
  /** Video plays again at the end. */
  loop?: boolean;
  /** "Rich" ads: picture or video on top, then logo, headline, text and button, on this colour. */
  logoKey?: string;
  media?: "image" | "video";
  bg?: string;
  /** Sandboxed HTML (an iframe without same-origin), for a partner's banner code. */
  html?: string;
  htmlHeight?: number;
  /** Network units. */
  adsenseSlot?: string;
  adsenseFormat?: string;
  gamPath?: string;
  gamSizes?: string;
};

export const adCampaigns = pgTable(
  "ad_campaigns",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    advertiser: text(),
    status: adStatus().notNull().default("draft"),
    kind: adKind().notNull().default("image"),
    slots: text().array().notNull().default([]),
    /** Higher priority wins a slot; equal priority shares it by weight. */
    priority: integer().notNull().default(0),
    weight: integer().notNull().default(1),
    startsAt: timestamp({ withTimezone: true }),
    endsAt: timestamp({ withTimezone: true }),
    targeting: jsonb().$type<AdTargeting>().notNull().default({}),
    creative: jsonb().$type<AdCreative>().notNull().default({}),
    /** Per viewer (counted in their browser): times a day; 0 = no cap. */
    capPerDay: integer().notNull().default(0),
    /** Whole campaign: impressions a day and in total; 0 = no cap. */
    dailyLimit: integer().notNull().default(0),
    totalLimit: integer().notNull().default(0),
    /** Running totals, kept by the stats flush (cheap to read when choosing). */
    impressions: integer().notNull().default(0),
    clicks: integer().notNull().default(0),
    /** A secret link the advertiser can open to see this campaign's numbers (null = no link). */
    reportToken: text().unique(),
    createdBy: text().references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ad_campaigns_status_idx").on(t.status)],
);

export const adStats = pgTable(
  "ad_stats",
  {
    campaignId: uuid()
      .notNull()
      .references(() => adCampaigns.id, { onDelete: "cascade" }),
    slot: text().notNull(),
    day: date({ mode: "string" }).notNull(),
    impressions: integer().notNull().default(0),
    clicks: integer().notNull().default(0),
    /** Impressions split by screen and by who was looking (members or guests). */
    mobile: integer().notNull().default(0),
    desktop: integer().notNull().default(0),
    members: integer().notNull().default(0),
    guests: integer().notNull().default(0),
    /** Video ads: plays started and watched to the end. */
    videoStarts: integer().notNull().default(0),
    videoCompletes: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.campaignId, t.slot, t.day] }), index("ad_stats_day_idx").on(t.day)],
);

/** Site-wide switches (one row, id "ads"). */
export type AdSettings = {
  enabled: boolean;
  /** Members see ads too (guests always do when enabled). */
  members: boolean;
  /** Most ads on one page. */
  perPage: number;
  /** Slot keys that are switched off. */
  offSlots: string[];
  /** Google AdSense publisher id (ca-pub-…) and whether its Auto ads may place ads by themselves. */
  adsenseClient: string;
  autoAds: boolean;
  /** Google Ad Manager network code. */
  gamNetwork: string;
  /** Extra lines for /ads.txt (the AdSense line is added from the publisher id). */
  adsTxt: string;
  /** Label above every ad. */
  labelBn: string;
  labelEn: string;
};

export const adConfig = pgTable("ad_config", {
  id: text().primaryKey(),
  value: jsonb().$type<Partial<AdSettings>>().notNull().default({}),
  updatedBy: text().references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

