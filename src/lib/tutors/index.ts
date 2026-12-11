import "server-only";

import { and, arrayOverlaps, count, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";

import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import { levels, tutorProfiles, tutorReviews, users } from "@/lib/db/schema";

import { newTutorCode, PRIOR_COUNT, PRIOR_MEAN, statusAfterEdit, type TutorInputT, type TutorStatus } from "./rules";

/*
 * Ni Tutor: registration, the verified directory, tutor pages, reviews and the staff queue.
 * Only verified tutors are listed or shown to others; the tutor always sees their own page.
 */

const card = {
  userId: tutorProfiles.userId,
  code: tutorProfiles.code,
  status: tutorProfiles.status,
  headline: tutorProfiles.headline,
  subjects: tutorProfiles.subjects,
  levels: tutorProfiles.levels,
  mediums: tutorProfiles.mediums,
  modes: tutorProfiles.modes,
  district: tutorProfiles.district,
  areas: tutorProfiles.areas,
  gender: tutorProfiles.gender,
  education: tutorProfiles.education,
  experienceYears: tutorProfiles.experienceYears,
  feeMin: tutorProfiles.feeMin,
  feeMax: tutorProfiles.feeMax,
  ratingSum: tutorProfiles.ratingSum,
  ratingCount: tutorProfiles.ratingCount,
  verifiedAt: tutorProfiles.verifiedAt,
  name: users.name,
  image: users.image,
  username: users.username,
};
export type TutorCard = Awaited<ReturnType<typeof listTutors>>["rows"][number];

const rank = sql`(${PRIOR_MEAN * PRIOR_COUNT} + ${tutorProfiles.ratingSum})::float / (${PRIOR_COUNT} + ${tutorProfiles.ratingCount})`;

export type TutorFilters = {
  q?: string | null;
  subject?: string | null;
  level?: string | null;
  district?: string | null;
  mode?: string | null;
  medium?: string | null;
  gender?: string | null;
  sort?: "rank" | "new" | "fee";
  limit?: number;
  offset?: number;
};

/** The public directory: verified, not blocked accounts, best first. */
export async function listTutors(f: TutorFilters = {}) {
  const where: SQL[] = [eq(tutorProfiles.status, "verified"), eq(users.banned, false)];
  if (f.level) where.push(arrayOverlaps(tutorProfiles.levels, [f.level]));
  if (f.district) where.push(eq(tutorProfiles.district, f.district));
  if (f.mode) where.push(arrayOverlaps(tutorProfiles.modes, [f.mode]));
  if (f.medium) where.push(arrayOverlaps(tutorProfiles.mediums, [f.medium]));
  if (f.gender) where.push(eq(tutorProfiles.gender, f.gender));
  if (f.subject) where.push(sql`exists (select 1 from unnest(${tutorProfiles.subjects}) s where s ilike ${"%" + f.subject + "%"})`);
  if (f.q) {
    const like = `%${f.q.trim().slice(0, 60)}%`;
    where.push(
      or(
        ilike(users.name, like),
        ilike(tutorProfiles.headline, like),
        ilike(tutorProfiles.areas, like),
        ilike(tutorProfiles.education, like),
        sql`exists (select 1 from unnest(${tutorProfiles.subjects}) s where s ilike ${like})`,
      )!,
    );
  }
  const order =
    f.sort === "new" ? [desc(tutorProfiles.verifiedAt)] : f.sort === "fee" ? [sql`${tutorProfiles.feeMin} asc nulls last`, desc(rank)] : [desc(rank), desc(tutorProfiles.ratingCount), desc(tutorProfiles.updatedAt)];
  const cond = and(...where);
  const [rows, [{ n }]] = await Promise.all([
    db
      .select(card)
      .from(tutorProfiles)
      .innerJoin(users, eq(users.id, tutorProfiles.userId))
      .where(cond)
      .orderBy(...order)
      .limit(f.limit ?? 24)
      .offset(f.offset ?? 0),
    db.select({ n: count() }).from(tutorProfiles).innerJoin(users, eq(users.id, tutorProfiles.userId)).where(cond),
  ]);
  return { rows, total: n };
}

export async function tutorCounts() {
  const [row] = await db
    .select({ tutors: count(), districts: sql<number>`count(distinct ${tutorProfiles.district})::int` })
    .from(tutorProfiles)
    .where(eq(tutorProfiles.status, "verified"));
  return row ?? { tutors: 0, districts: 0 };
}

/** Full tutor page. Others only see verified tutors; the tutor and staff see any status. */
export async function getTutor(code: string, viewer: { id: string; staff: boolean } | null) {
  const [row] = await db
    .select({ ...card, about: tutorProfiles.about, availability: tutorProfiles.availability, rejectReason: tutorProfiles.rejectReason, views: tutorProfiles.views, banned: users.banned })
    .from(tutorProfiles)
    .innerJoin(users, eq(users.id, tutorProfiles.userId))
    .where(eq(tutorProfiles.code, code))
    .limit(1);
  if (!row) return null;
  const own = viewer?.id === row.userId;
  if (!own && !viewer?.staff && (row.status !== "verified" || row.banned)) return null;
  return { ...row, own };
}

export async function addTutorView(userId: string) {
  await db.update(tutorProfiles).set({ views: sql`${tutorProfiles.views} + 1` }).where(eq(tutorProfiles.userId, userId));
}

export async function getMyTutor(userId: string) {
  const [row] = await db.select().from(tutorProfiles).where(eq(tutorProfiles.userId, userId));
  return row ?? null;
}

/** The tutor's own verified status, for badges on profiles and posts. */
export async function tutorBadge(userId: string): Promise<{ code: string } | null> {
  const [row] = await db
    .select({ code: tutorProfiles.code })
    .from(tutorProfiles)
    .where(and(eq(tutorProfiles.userId, userId), eq(tutorProfiles.status, "verified")));
  return row ?? null;
}

/** Register or edit. A new code is picked until one is free; editing the document re-opens review. */
export async function saveTutor(userId: string, input: TutorInputT): Promise<{ code: string; status: TutorStatus; created: boolean }> {
  const current = await getMyTutor(userId);
  const values = { ...input, updatedAt: new Date() };
  if (current) {
    const status = statusAfterEdit(current.status as TutorStatus, (input.docKey ?? null) !== (current.docKey ?? null));
    await db
      .update(tutorProfiles)
      .set({ ...values, status, ...(status === "pending" && current.status !== "pending" ? { rejectReason: null } : {}) })
      .where(eq(tutorProfiles.userId, userId));
    return { code: current.code, status, created: false };
  }
  for (let i = 0; i < 6; i++) {
    const code = newTutorCode();
    const [row] = await db
      .insert(tutorProfiles)
      .values({ userId, code, status: "pending", ...values })
      .onConflictDoNothing()
      .returning({ code: tutorProfiles.code });
    if (row) return { code: row.code, status: "pending", created: true };
    if (await getMyTutor(userId)) break; // a double submit created it already
  }
  const again = await getMyTutor(userId);
  if (!again) throw new Error("tutor code collision");
  return { code: again.code, status: again.status as TutorStatus, created: false };
}

// ── Reviews ──────────────────────────────────────────────────────────────────

export async function listReviews(tutorId: string, viewerId: string | null, limit = 20) {
  const rows = await db
    .select({
      id: tutorReviews.id,
      rating: tutorReviews.rating,
      body: tutorReviews.body,
      createdAt: tutorReviews.createdAt,
      userId: users.id,
      name: users.name,
      image: users.image,
      username: users.username,
    })
    .from(tutorReviews)
    .innerJoin(users, eq(users.id, tutorReviews.userId))
    .where(and(eq(tutorReviews.tutorId, tutorId), eq(tutorReviews.status, "visible"), eq(users.banned, false)))
    .orderBy(desc(tutorReviews.createdAt))
    .limit(limit);
  const mine = viewerId ? (await db.select().from(tutorReviews).where(and(eq(tutorReviews.tutorId, tutorId), eq(tutorReviews.userId, viewerId))))[0] ?? null : null;
  return { rows, mine };
}

/** Rating totals from the visible reviews (kept on the profile for sorting). */
async function syncRating(tutorId: string) {
  await db.execute(sql`
    update tutor_profiles p set rating_sum = coalesce(r.s, 0), rating_count = coalesce(r.n, 0)
    from (select sum(rating)::int s, count(*)::int n from tutor_reviews where tutor_id = ${tutorId} and status = 'visible') r
    where p.user_id = ${tutorId}`);
}

export type ReviewError = "not_found" | "self" | "new_account";
const MIN_ACCOUNT_AGE_MS = 3 * 24 * 3600_000;

export async function upsertReview(
  user: { id: string },
  code: string,
  input: { rating: number; body: string },
  locale: "bn" | "en",
): Promise<{ ok: true } | { ok: false; error: ReviewError }> {
  const [t] = await db.select({ userId: tutorProfiles.userId, status: tutorProfiles.status }).from(tutorProfiles).where(eq(tutorProfiles.code, code));
  if (!t || t.status !== "verified") return { ok: false, error: "not_found" };
  if (t.userId === user.id) return { ok: false, error: "self" };
  // Brand-new accounts can't review, which keeps throwaway accounts from flooding ratings.
  const [acct] = await db.select({ createdAt: users.createdAt }).from(users).where(eq(users.id, user.id));
  if (!acct || Date.now() - acct.createdAt.getTime() < MIN_ACCOUNT_AGE_MS) return { ok: false, error: "new_account" };
  const [prev] = await db.select({ id: tutorReviews.id }).from(tutorReviews).where(and(eq(tutorReviews.tutorId, t.userId), eq(tutorReviews.userId, user.id)));
  await db
    .insert(tutorReviews)
    .values({ tutorId: t.userId, userId: user.id, rating: input.rating, body: input.body })
    .onConflictDoUpdate({ target: [tutorReviews.tutorId, tutorReviews.userId], set: { rating: input.rating, body: input.body, updatedAt: new Date() } });
  await syncRating(t.userId);
  if (!prev)
    await notify(t.userId, {
      kind: "system",
      title: locale === "bn" ? `আপনার টিউটর প্রোফাইলে নতুন রিভিউ: ${"★".repeat(input.rating)}` : `New review on your tutor profile: ${"★".repeat(input.rating)}`,
      body: input.body.slice(0, 140) || null,
      email: { title: `New ${input.rating}-star review on your tutor profile`, body: input.body.slice(0, 280) || null },
      href: `/tutors/${code}`,
    });
  return { ok: true };
}

export async function deleteMyReview(userId: string, code: string) {
  const [t] = await db.select({ userId: tutorProfiles.userId }).from(tutorProfiles).where(eq(tutorProfiles.code, code));
  if (!t) return;
  await db.delete(tutorReviews).where(and(eq(tutorReviews.tutorId, t.userId), eq(tutorReviews.userId, userId)));
  await syncRating(t.userId);
}

export async function setReviewStatus(id: string, status: "visible" | "hidden") {
  const [r] = await db.update(tutorReviews).set({ status }).where(eq(tutorReviews.id, id)).returning({ tutorId: tutorReviews.tutorId });
  if (r) await syncRating(r.tutorId);
  return r ?? null;
}

// ── Staff ────────────────────────────────────────────────────────────────────

export async function listTutorsAdmin(status: TutorStatus | "all", q?: string | null) {
  const where: SQL[] = [];
  if (status !== "all") where.push(eq(tutorProfiles.status, status));
  if (q) where.push(or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`), eq(tutorProfiles.code, q.toUpperCase()))!);
  const [rows, counts] = await Promise.all([
    db
      .select({ ...card, email: users.email, createdAt: tutorProfiles.createdAt, updatedAt: tutorProfiles.updatedAt, hasDoc: sql<boolean>`${tutorProfiles.docKey} is not null` })
      .from(tutorProfiles)
      .innerJoin(users, eq(users.id, tutorProfiles.userId))
      .where(where.length ? and(...where) : undefined)
      .orderBy(status === "pending" ? tutorProfiles.updatedAt : desc(tutorProfiles.updatedAt))
      .limit(200),
    db.select({ status: tutorProfiles.status, n: count() }).from(tutorProfiles).groupBy(tutorProfiles.status),
  ]);
  return { rows, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<TutorStatus, number>> };
}

export async function getTutorAdmin(userId: string) {
  const [row] = await db
    .select({
      tutor: tutorProfiles,
      name: users.name,
      email: users.email,
      image: users.image,
      username: users.username,
      banned: users.banned,
      joined: users.createdAt,
      verifier: sql<string | null>`(select name from users v where v.id = ${tutorProfiles.verifiedBy})`,
    })
    .from(tutorProfiles)
    .innerJoin(users, eq(users.id, tutorProfiles.userId))
    .where(eq(tutorProfiles.userId, userId));
  if (!row) return null;
  const reviews = await db
    .select({ id: tutorReviews.id, rating: tutorReviews.rating, body: tutorReviews.body, status: tutorReviews.status, createdAt: tutorReviews.createdAt, name: users.name })
    .from(tutorReviews)
    .innerJoin(users, eq(users.id, tutorReviews.userId))
    .where(eq(tutorReviews.tutorId, userId))
    .orderBy(desc(tutorReviews.createdAt))
    .limit(100);
  return { ...row, reviews };
}

export async function setTutorStatus(userId: string, staffId: string, to: TutorStatus, reason: string | null, locale: "bn" | "en") {
  const [row] = await db
    .update(tutorProfiles)
    .set({
      status: to,
      rejectReason: to === "rejected" || to === "suspended" ? reason : null,
      ...(to === "verified" ? { verifiedAt: new Date(), verifiedBy: staffId } : {}),
      updatedAt: new Date(),
    })
    .where(eq(tutorProfiles.userId, userId))
    .returning({ code: tutorProfiles.code });
  if (!row) return null;
  const bn = locale === "bn";
  const title =
    to === "verified"
      ? bn ? "অভিনন্দন! আপনার টিউটর প্রোফাইল যাচাই হয়েছে।" : "Congratulations! Your tutor profile is verified."
      : to === "rejected"
        ? bn ? "আপনার টিউটর আবেদন অনুমোদন হয়নি।" : "Your tutor application wasn't approved."
        : to === "suspended"
          ? bn ? "আপনার টিউটর প্রোফাইল সাময়িকভাবে বন্ধ করা হয়েছে।" : "Your tutor profile has been suspended."
          : bn ? "আপনার টিউটর প্রোফাইল আবার যাচাইয়ের অপেক্ষায়।" : "Your tutor profile is waiting for review again.";
  const titleEn =
    to === "verified"
      ? "Congratulations! Your tutor profile is verified."
      : to === "rejected"
        ? "Your tutor application wasn't approved."
        : to === "suspended"
          ? "Your tutor profile has been suspended."
          : "Your tutor profile is waiting for review again.";
  await notify(userId, { kind: "system", title, body: reason, href: `/tutors/${row.code}`, email: { title: titleEn, body: reason } });
  return row;
}

/** Level names for chips (slug → name). */
export async function levelNames(locale: "bn" | "en"): Promise<Record<string, string>> {
  const rows = await db.select({ slug: levels.slug, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).orderBy(levels.sort);
  return Object.fromEntries(rows.map((r) => [r.slug, locale === "bn" ? r.nameBn : r.nameEn]));
}

export async function levelOptions(locale: "bn" | "en") {
  const rows = await db.select({ slug: levels.slug, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).where(and(isNull(levels.parentId), eq(levels.hidden, false))).orderBy(levels.sort);
  return rows.map((r) => ({ value: r.slug, label: locale === "bn" ? r.nameBn : r.nameEn }));
}
