import "server-only";

import { and, asc, count, desc, eq } from "drizzle-orm";
import { cache } from "react";

import { addDays, dhakaToday } from "@/lib/circulars/rules";
import { db } from "@/lib/db";
import { notices, specialDays } from "@/lib/db/schema";
import { setting } from "@/lib/settings";

import { bannerShows, specialDayOn } from "./rules";

const PUBLISHED = eq(notices.status, "published");

/* ------------------------------------------------------------------ the top strip */

export type StripNotice = { id: string; slug: string; kind: string; titleBn: string; titleEn: string | null; updatedAt: string };
export type StripDay = { id: string; date: string; titleBn: string; titleEn: string; quoteBn: string; quoteEn: string; quoteBy: string; quoteByEn: string; linkUrl: string | null };
export type Strip = { today: string; banner: StripNotice | null; days: StripDay[]; /** Tell readers the site is still being built (setting "site.building"). */ building: boolean };

/** Days sent to the page around today, so a page cached yesterday (or a reader in another clock) still finds the right day. */
const WINDOW = { before: 1, after: 3 };
const TTL = 60_000;
let memo: { at: number; today: string; strip: Strip } | null = null;

/**
 * What the strip at the top of every page needs: the notice running as a banner and the special days
 * near today. Read at most once a minute per Worker isolate; an outage shows no strip, never an error.
 */
export const siteStrip = cache(async (): Promise<Strip> => {
  const today = dhakaToday();
  if (memo && memo.today === today && Date.now() - memo.at < TTL) return memo.strip;
  try {
    const [bannerRows, dayRows, building] = await Promise.all([
      db
        .select({ id: notices.id, slug: notices.slug, kind: notices.kind, titleBn: notices.titleBn, titleEn: notices.titleEn, status: notices.status, banner: notices.banner, bannerUntil: notices.bannerUntil, updatedAt: notices.updatedAt })
        .from(notices)
        .where(and(PUBLISHED, eq(notices.banner, true)))
        .orderBy(desc(notices.publishedAt))
        .limit(5),
      db.select().from(specialDays).where(eq(specialDays.hidden, false)),
      setting("site.building"),
    ]);
    const b = bannerRows.find((n) => bannerShows(n, today));
    const days: StripDay[] = [];
    for (let i = -WINDOW.before; i <= WINDOW.after; i++) {
      const date = addDays(today, i);
      const hit = specialDayOn(dayRows, date);
      if (hit) days.push({ id: hit.id, date, titleBn: hit.titleBn, titleEn: hit.titleEn, quoteBn: hit.quoteBn, quoteEn: hit.quoteEn, quoteBy: hit.quoteBy, quoteByEn: hit.quoteByEn, linkUrl: hit.linkUrl });
    }
    const strip: Strip = {
      today,
      banner: b ? { id: b.id, slug: b.slug, kind: b.kind, titleBn: b.titleBn, titleEn: b.titleEn, updatedAt: b.updatedAt.toISOString() } : null,
      days,
      building: building === 1,
    };
    memo = { at: Date.now(), today, strip };
    return strip;
  } catch (e) {
    console.warn("[strip] read failed", e instanceof Error ? e.message : e);
    return memo?.strip ?? { today, banner: null, days: [], building: false };
  }
});

/** After a save: this isolate shows the change at once, others within a minute. */
export function forgetStrip() {
  memo = null;
}

/* ------------------------------------------------------------------ public notices */

export async function listNotices(f: { limit: number; offset: number }) {
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ id: notices.id, slug: notices.slug, kind: notices.kind, titleBn: notices.titleBn, titleEn: notices.titleEn, pinned: notices.pinned, publishedAt: notices.publishedAt, fileKey: notices.fileKey })
      .from(notices)
      .where(PUBLISHED)
      .orderBy(desc(notices.pinned), desc(notices.publishedAt))
      .limit(f.limit)
      .offset(f.offset),
    db.select({ total: count() }).from(notices).where(PUBLISHED),
  ]);
  return { rows, total };
}

/** A notice by its address; drafts and archived notices only for staff (preview). */
export async function getNotice(slug: string, staff: boolean) {
  const [n] = await db.select().from(notices).where(eq(notices.slug, slug)).limit(1);
  if (!n || (n.status !== "published" && !staff)) return null;
  return n;
}

export async function noticeSitemap() {
  return db.select({ slug: notices.slug, updatedAt: notices.updatedAt }).from(notices).where(PUBLISHED).orderBy(desc(notices.publishedAt)).limit(500);
}

/* ------------------------------------------------------------------ admin */

export async function listNoticesAdmin(status: string | null) {
  return db
    .select()
    .from(notices)
    .where(status ? eq(notices.status, status) : undefined)
    .orderBy(desc(notices.pinned), desc(notices.updatedAt))
    .limit(300);
}

export async function getNoticeAdmin(id: string) {
  const [n] = await db.select().from(notices).where(eq(notices.id, id)).limit(1);
  return n ?? null;
}

export async function listSpecialDays() {
  return db.select().from(specialDays).orderBy(asc(specialDays.month), asc(specialDays.day), asc(specialDays.year));
}
