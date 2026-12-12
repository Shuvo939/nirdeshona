import "server-only";

import { and, asc, count, desc, eq, gt, gte, isNull, or, sql } from "drizzle-orm";

import { dhakaToday } from "@/lib/circulars/rules";
import { db } from "@/lib/db";
import { jobApplications, openings } from "@/lib/db/schema";
import { queueEmail } from "@/lib/email";
import { env } from "@/lib/env";

import { acceptsApplications, APPLY_PER_DAY, type ApplyInput } from "./rules";

const DAY = 24 * 60 * 60 * 1000;

/* ------------------------------------------------------------------ public */

/** Openings taking applications today, in the admins' order. */
export async function listOpenOpenings(today = dhakaToday()) {
  return db
    .select({ id: openings.id, slug: openings.slug, titleBn: openings.titleBn, titleEn: openings.titleEn, area: openings.area, kind: openings.kind, location: openings.location, applyUntil: openings.applyUntil })
    .from(openings)
    .where(and(eq(openings.status, "open"), or(isNull(openings.applyUntil), gte(openings.applyUntil, today))))
    .orderBy(asc(openings.sort), desc(openings.createdAt));
}

/** An opening by address: open or closed ones for everyone (a shared link still explains it), drafts only for staff. */
export async function getOpening(slug: string, staff: boolean) {
  const [o] = await db.select().from(openings).where(eq(openings.slug, slug)).limit(1);
  if (!o || (o.status === "draft" && !staff)) return null;
  return o;
}

export type ApplyResult = "ok" | "rate_limited" | "duplicate" | "closed";

/** Saves an application unless the opening is closed or this sender already applied too often today. */
export async function submitApplication(input: ApplyInput, meta: { userId: string | null; ipHash: string | null }): Promise<ApplyResult> {
  let area: string = input.area;
  let openingTitle: string | null = null;
  if (input.openingId) {
    const [o] = await db.select({ status: openings.status, applyUntil: openings.applyUntil, area: openings.area, titleEn: openings.titleEn, titleBn: openings.titleBn }).from(openings).where(eq(openings.id, input.openingId));
    if (!o || !acceptsApplications(o, dhakaToday())) return "closed";
    area = o.area;
    openingTitle = o.titleEn || o.titleBn;
  }
  const since = new Date(Date.now() - DAY);
  const who = meta.ipHash ? or(eq(jobApplications.email, input.email), eq(jobApplications.ipHash, meta.ipHash)) : eq(jobApplications.email, input.email);
  const [{ n }] = await db.select({ n: count() }).from(jobApplications).where(and(who, gt(jobApplications.createdAt, since)));
  if (n >= APPLY_PER_DAY) return "rate_limited";
  const [dupe] = await db
    .select({ id: jobApplications.id })
    .from(jobApplications)
    .where(and(eq(jobApplications.email, input.email), input.openingId ? eq(jobApplications.openingId, input.openingId) : isNull(jobApplications.openingId), gt(jobApplications.createdAt, since)))
    .limit(1);
  if (dupe) return "duplicate";

  const [row] = await db
    .insert(jobApplications)
    .values({ openingId: input.openingId, area, name: input.name, email: input.email, phone: input.phone, city: input.city, message: input.message, link: input.link, userId: meta.userId, ipHash: meta.ipHash })
    .returning({ id: jobApplications.id });

  // A heads-up to the team (no applicant details beyond the name); the admin page is the source of truth.
  const to = env("ADMIN_EMAIL");
  if (to) {
    const site = env("NEXT_PUBLIC_SITE_URL") ?? "https://nirdeshona.com";
    await queueEmail({
      to,
      subject: `New application${openingTitle ? `: ${openingTitle}` : ""}`,
      eyebrow: "Work with us",
      heading: "A new application arrived",
      body: `${input.name} applied${openingTitle ? ` for “${openingTitle}”` : " (general application)"}. Open the admin page to read it.`,
      cta: { label: "Open applications", url: `${site}/en/admin/applications/${row.id}` },
      template: "work-application",
      priority: "low",
      idempotencyKey: `work-${row.id}`,
    }).catch((e) => console.warn("[work] notify failed", e instanceof Error ? e.message : e));
  }
  return "ok";
}

/* ------------------------------------------------------------------ admin */

export async function listOpeningsAdmin() {
  return db
    .select({ o: openings, applications: sql<number>`(select count(*)::int from ${jobApplications} a where a.opening_id = ${openings.id})` })
    .from(openings)
    .orderBy(asc(openings.sort), desc(openings.createdAt));
}

export async function getOpeningAdmin(id: string) {
  const [o] = await db.select().from(openings).where(eq(openings.id, id)).limit(1);
  return o ?? null;
}

export async function listApplications(f: { status: string | null; openingId: string | null; limit: number; offset: number }) {
  const where = and(f.status ? eq(jobApplications.status, f.status) : undefined, f.openingId ? eq(jobApplications.openingId, f.openingId) : undefined);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ a: jobApplications, openingTitle: openings.titleEn, openingTitleBn: openings.titleBn })
      .from(jobApplications)
      .leftJoin(openings, eq(openings.id, jobApplications.openingId))
      .where(where)
      .orderBy(desc(jobApplications.createdAt))
      .limit(f.limit)
      .offset(f.offset),
    db.select({ total: count() }).from(jobApplications).where(where),
  ]);
  return { rows, total };
}

export async function getApplication(id: string) {
  const [r] = await db
    .select({ a: jobApplications, openingTitle: openings.titleEn, openingTitleBn: openings.titleBn, openingSlug: openings.slug })
    .from(jobApplications)
    .leftJoin(openings, eq(openings.id, jobApplications.openingId))
    .where(eq(jobApplications.id, id))
    .limit(1);
  return r ?? null;
}
