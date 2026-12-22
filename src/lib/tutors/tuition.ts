import "server-only";

import { and, count, desc, eq, gt, gte, inArray, sql, type SQL } from "drizzle-orm";

import { notify } from "@/lib/community/notify";
import { setting } from "@/lib/settings";
import { db } from "@/lib/db";
import { profiles, tuitionApplications, tuitionPosts, tutorProfiles, users } from "@/lib/db/schema";

import { DISTRICTS, districtName } from "./places";
import {
  applyProblem,
  canSetApplication,
  POST_DAYS,
  seesPosterPhone,
  type AppStatus,
  type PostStatus,
  type TuitionInputT,
} from "./tuition-rules";

/*
 * Tuition posts ("Hire a Teacher"). Lists never carry a phone number or the poster's name; the
 * detail read decides, per viewer, what they may see (lib/tutors/tuition-rules.ts).
 */

const publicCols = {
  id: tuitionPosts.id,
  status: tuitionPosts.status,
  levelSlug: tuitionPosts.levelSlug,
  subjects: tuitionPosts.subjects,
  medium: tuitionPosts.medium,
  mode: tuitionPosts.mode,
  district: tuitionPosts.district,
  area: tuitionPosts.area,
  students: tuitionPosts.students,
  studentGender: tuitionPosts.studentGender,
  tutorGender: tuitionPosts.tutorGender,
  salary: tuitionPosts.salary,
  daysPerWeek: tuitionPosts.daysPerWeek,
  time: tuitionPosts.time,
  requirements: tuitionPosts.requirements,
  applications: tuitionPosts.applications,
  expiresAt: tuitionPosts.expiresAt,
  createdAt: tuitionPosts.createdAt,
};
export type TuitionCard = Omit<Awaited<ReturnType<typeof listTuition>>["rows"][number], "fit"> & { fit?: number };

const listed = () => and(eq(tuitionPosts.status, "open"), gt(tuitionPosts.expiresAt, new Date()));

export type TuitionFilters = {
  level?: string | null;
  district?: string | null;
  subject?: string | null;
  mode?: string | null;
  tutorGender?: string | null;
  minSalary?: number | null;
  sort?: "new" | "salary" | "forYou";
  /** For "forYou": what the viewer is looking for (their tutor profile, or their own district and class). */
  fit?: TuitionFit | null;
  limit?: number;
  offset?: number;
};

/** What makes a post fit someone: their districts, whether they teach online, classes and subjects. */
export type TuitionFit = { district: string | null; online: boolean; levels: string[]; subjects: string[]; gender: string | null; exceptAuthor?: string | null };

/** How well a post fits (0 = not at all): place 4 (online 3), class 3, a shared subject 2, tutor gender 1. */
function fitScore(fit: TuitionFit) {
  const place = fit.district
    ? fit.online
      ? sql`case when ${tuitionPosts.district} = ${fit.district} then 4 when ${tuitionPosts.mode} = 'online' then 3 else 0 end`
      : sql`case when ${tuitionPosts.district} = ${fit.district} then 4 else 0 end`
    : fit.online
      ? sql`case when ${tuitionPosts.mode} = 'online' then 3 else 0 end`
      : sql`0`;
  const level = fit.levels.length ? sql`case when ${tuitionPosts.levelSlug} in (${sql.join(fit.levels.map((l) => sql`${l}`), sql`, `)}) then 3 else 0 end` : sql`0`;
  const subj = fit.subjects.length
    ? sql`case when exists (select 1 from unnest(${tuitionPosts.subjects}) s, unnest(${sql`array[${sql.join(fit.subjects.slice(0, 20).map((x) => sql`${x.toLowerCase()}`), sql`, `)}]::text[]`}) m where lower(s) like '%' || m || '%') then 2 else 0 end`
    : sql`0`;
  const gender = fit.gender ? sql`case when ${tuitionPosts.tutorGender} in ('any', ${fit.gender}) then 1 else -3 end` : sql`0`;
  return sql<number>`(${place} + ${level} + ${subj} + ${gender})`;
}

/** The viewer's needs for "for you": a tutor's own profile, else the district and class on their study profile. */
export async function tuitionFitFor(userId: string): Promise<TuitionFit | null> {
  const [t] = await db
    .select({ district: tutorProfiles.district, levels: tutorProfiles.levels, modes: tutorProfiles.modes, subjects: tutorProfiles.subjects, gender: tutorProfiles.gender })
    .from(tutorProfiles)
    .where(eq(tutorProfiles.userId, userId));
  if (t) return { district: t.district, online: t.modes.includes("online"), levels: t.levels, subjects: t.subjects, gender: t.gender, exceptAuthor: userId };
  const [p] = await db.select({ district: profiles.district, level: profiles.levelSlug }).from(profiles).where(eq(profiles.userId, userId));
  // The study profile's district is typed by hand ("ঢাকা", "Dhaka"): match it to a district slug.
  const raw = (p?.district ?? "").trim().toLowerCase();
  const district = raw ? (DISTRICTS.find(([slug, bn, en]) => slug === raw || bn === raw || en.toLowerCase() === raw)?.[0] ?? null) : null;
  if (!district && !p?.level) return null;
  return { district, online: false, levels: p.level ? [p.level] : [], subjects: [], gender: null, exceptAuthor: userId };
}

export async function listTuition(f: TuitionFilters = {}) {
  const where: SQL[] = [listed()!];
  if (f.level) where.push(eq(tuitionPosts.levelSlug, f.level));
  if (f.district) where.push(eq(tuitionPosts.district, f.district));
  if (f.mode) where.push(eq(tuitionPosts.mode, f.mode));
  if (f.tutorGender) where.push(inArray(tuitionPosts.tutorGender, ["any", f.tutorGender]));
  if (f.minSalary) where.push(gte(tuitionPosts.salary, f.minSalary));
  if (f.subject) where.push(sql`exists (select 1 from unnest(${tuitionPosts.subjects}) s where s ilike ${"%" + f.subject.slice(0, 40) + "%"})`);
  if (f.fit?.exceptAuthor && f.sort === "forYou") where.push(sql`${tuitionPosts.authorId} <> ${f.fit.exceptAuthor}`);
  const cond = and(...where);
  const score = f.sort === "forYou" && f.fit ? fitScore(f.fit) : sql<number>`0`;
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ ...publicCols, fit: score })
      .from(tuitionPosts)
      .where(cond)
      .orderBy(
        ...(f.sort === "salary"
          ? [desc(tuitionPosts.salary), desc(tuitionPosts.createdAt)]
          : f.sort === "forYou" && f.fit
            ? [desc(score), desc(tuitionPosts.createdAt)]
            : [desc(tuitionPosts.createdAt)]),
      )
      .limit(f.limit ?? 20)
      .offset(f.offset ?? 0),
    db.select({ n: count() }).from(tuitionPosts).where(cond),
  ]);
  return { rows, total: n };
}

/** Listed posts that fit a tutor (their districts/classes/subjects), newest first. */
export async function tuitionForTutor(userId: string, limit = 5) {
  const [t] = await db.select({ district: tutorProfiles.district, levels: tutorProfiles.levels, modes: tutorProfiles.modes }).from(tutorProfiles).where(eq(tutorProfiles.userId, userId));
  if (!t) return [];
  const place = t.modes.includes("online") ? sql`(${tuitionPosts.district} = ${t.district} or ${tuitionPosts.mode} = 'online')` : eq(tuitionPosts.district, t.district);
  return db
    .select(publicCols)
    .from(tuitionPosts)
    .where(and(listed(), place, t.levels.length ? inArray(tuitionPosts.levelSlug, t.levels) : undefined, sql`${tuitionPosts.authorId} <> ${userId}`))
    .orderBy(desc(tuitionPosts.createdAt))
    .limit(limit);
}

export async function openPostCount(userId: string): Promise<number> {
  const [{ n }] = await db.select({ n: count() }).from(tuitionPosts).where(and(eq(tuitionPosts.authorId, userId), eq(tuitionPosts.status, "open")));
  return n;
}

export type TuitionError = "limit" | "not_found" | "forbidden" | "not_open" | "own" | "not_verified" | "gender" | "duplicate" | "rate" | "status";

export async function createTuition(userId: string, input: TuitionInputT): Promise<{ ok: true; id: string } | { ok: false; error: TuitionError }> {
  if ((await openPostCount(userId)) >= (await setting("tuition.openLimit"))) return { ok: false, error: "limit" };
  const [row] = await db
    .insert(tuitionPosts)
    .values({ authorId: userId, ...input, expiresAt: new Date(Date.now() + POST_DAYS * 86400_000) })
    .returning({ id: tuitionPosts.id });
  return { ok: true, id: row.id };
}

export async function updateTuition(userId: string, id: string, input: TuitionInputT): Promise<{ ok: true; id: string } | { ok: false; error: TuitionError }> {
  const [row] = await db
    .update(tuitionPosts)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(tuitionPosts.id, id), eq(tuitionPosts.authorId, userId), sql`${tuitionPosts.status} <> 'hidden'`))
    .returning({ id: tuitionPosts.id });
  return row ? { ok: true, id: row.id } : { ok: false, error: "not_found" };
}

/** The poster closes, marks filled, re-opens or renews (another POST_DAYS) their own post. */
export async function setTuitionStatus(userId: string, id: string, action: "close" | "filled" | "reopen" | "renew"): Promise<{ ok: true } | { ok: false; error: TuitionError }> {
  const [p] = await db.select({ authorId: tuitionPosts.authorId, status: tuitionPosts.status }).from(tuitionPosts).where(eq(tuitionPosts.id, id));
  if (!p || p.status === "hidden") return { ok: false, error: "not_found" };
  if (p.authorId !== userId) return { ok: false, error: "forbidden" };
  if ((action === "reopen" || action === "renew") && p.status !== "open" && (await openPostCount(userId)) >= (await setting("tuition.openLimit"))) return { ok: false, error: "limit" };
  const now = new Date();
  const set =
    action === "close"
      ? { status: "closed" }
      : action === "filled"
        ? { status: "filled", filledAt: now }
        : { status: "open", expiresAt: new Date(now.getTime() + POST_DAYS * 86400_000), filledAt: null };
  await db.update(tuitionPosts).set({ ...set, updatedAt: now }).where(eq(tuitionPosts.id, id));
  return { ok: true };
}

/** Everything the viewer may see about one post. */
export async function getTuition(id: string, viewer: { id: string; staff: boolean } | null) {
  const [p] = await db.select({ ...publicCols, authorId: tuitionPosts.authorId, phone: tuitionPosts.phone, views: tuitionPosts.views }).from(tuitionPosts).where(eq(tuitionPosts.id, id));
  if (!p) return null;
  const own = viewer?.id === p.authorId;
  if (p.status === "hidden" && !own && !viewer?.staff) return null;
  const [mine] = viewer && !own ? await db.select().from(tuitionApplications).where(and(eq(tuitionApplications.postId, id), eq(tuitionApplications.tutorId, viewer.id))) : [];
  const tutor = viewer && !own ? (await db.select({ userId: tutorProfiles.userId, status: tutorProfiles.status, gender: tutorProfiles.gender }).from(tutorProfiles).where(eq(tutorProfiles.userId, viewer.id)))[0] ?? null : null;
  const applicants = own
    ? await db
        .select({
          id: tuitionApplications.id,
          status: tuitionApplications.status,
          message: tuitionApplications.message,
          phone: tuitionApplications.phone,
          createdAt: tuitionApplications.createdAt,
          tutorId: users.id,
          name: users.name,
          image: users.image,
          code: tutorProfiles.code,
          headline: tutorProfiles.headline,
          ratingSum: tutorProfiles.ratingSum,
          ratingCount: tutorProfiles.ratingCount,
          experienceYears: tutorProfiles.experienceYears,
          education: tutorProfiles.education,
        })
        .from(tuitionApplications)
        .innerJoin(users, eq(users.id, tuitionApplications.tutorId))
        .leftJoin(tutorProfiles, eq(tutorProfiles.userId, tuitionApplications.tutorId))
        .where(and(eq(tuitionApplications.postId, id), sql`${tuitionApplications.status} <> 'withdrawn'`))
        .orderBy(sql`case ${tuitionApplications.status} when 'hired' then 0 when 'shortlisted' then 1 when 'sent' then 2 else 3 end`, desc(tuitionApplications.createdAt))
    : [];
  const showPhone = seesPosterPhone(viewer, p, mine ? { status: mine.status as AppStatus } : null);
  const { phone, authorId, ...rest } = p;
  return {
    post: { ...rest, phone: showPhone ? phone : null },
    authorId,
    own,
    mine: mine ? { id: mine.id, status: mine.status as AppStatus, message: mine.message, createdAt: mine.createdAt } : null,
    tutor,
    applicants,
  };
}

export async function addTuitionView(id: string) {
  await db.update(tuitionPosts).set({ views: sql`${tuitionPosts.views} + 1` }).where(eq(tuitionPosts.id, id));
}

async function syncApplications(postId: string) {
  await db
    .update(tuitionPosts)
    .set({ applications: sql`(select count(*)::int from tuition_applications a where a.post_id = ${postId} and a.status <> 'withdrawn')` })
    .where(eq(tuitionPosts.id, postId));
}

function postTitle(p: { subjects: string[]; district: string; area: string }, locale: "bn" | "en") {
  return `${p.subjects.slice(0, 3).join(", ")} — ${[p.area, districtName(p.district, locale)].filter(Boolean).join(", ")}`;
}

export async function applyTuition(
  user: { id: string; name: string },
  postId: string,
  input: { message: string; phone: string },
  locale: "bn" | "en",
): Promise<{ ok: true } | { ok: false; error: TuitionError }> {
  const [p] = await db.select().from(tuitionPosts).where(eq(tuitionPosts.id, postId));
  if (!p) return { ok: false, error: "not_found" };
  const [t] = await db.select({ userId: tutorProfiles.userId, status: tutorProfiles.status, gender: tutorProfiles.gender }).from(tutorProfiles).where(eq(tutorProfiles.userId, user.id));
  const problem = applyProblem(p, t ?? { userId: user.id, status: "none", gender: null });
  if (problem) return { ok: false, error: problem };
  const [{ n }] = await db
    .select({ n: count() })
    .from(tuitionApplications)
    .where(and(eq(tuitionApplications.tutorId, user.id), gt(tuitionApplications.createdAt, new Date(Date.now() - 86400_000))));
  if (n >= (await setting("tuition.applyPerDay"))) return { ok: false, error: "rate" };
  const [prev] = await db.select({ id: tuitionApplications.id, status: tuitionApplications.status }).from(tuitionApplications).where(and(eq(tuitionApplications.postId, postId), eq(tuitionApplications.tutorId, user.id)));
  if (prev && prev.status !== "withdrawn") return { ok: false, error: "duplicate" };
  if (prev) await db.update(tuitionApplications).set({ status: "sent", message: input.message, phone: input.phone, updatedAt: new Date() }).where(eq(tuitionApplications.id, prev.id));
  else await db.insert(tuitionApplications).values({ postId, tutorId: user.id, message: input.message, phone: input.phone });
  await syncApplications(postId);
  await notify(p.authorId, {
    kind: "message",
    title: locale === "bn" ? `আপনার টিউশন পোস্টে নতুন আবেদন: ${user.name}` : `New application on your tuition post: ${user.name}`,
    body: postTitle(p, locale),
    href: `/tuition/${postId}#applicants`,
  });
  return { ok: true };
}

export async function withdrawApplication(userId: string, postId: string) {
  await db
    .update(tuitionApplications)
    .set({ status: "withdrawn", updatedAt: new Date() })
    .where(and(eq(tuitionApplications.postId, postId), eq(tuitionApplications.tutorId, userId), inArray(tuitionApplications.status, ["sent", "shortlisted"])));
  await syncApplications(postId);
}

/** The poster shortlists, declines or hires an applicant. Hiring marks the post filled. */
export async function decideApplication(userId: string, appId: string, to: AppStatus, locale: "bn" | "en"): Promise<{ ok: true } | { ok: false; error: TuitionError }> {
  const [a] = await db
    .select({ status: tuitionApplications.status, tutorId: tuitionApplications.tutorId, postId: tuitionApplications.postId, authorId: tuitionPosts.authorId, subjects: tuitionPosts.subjects, district: tuitionPosts.district, area: tuitionPosts.area })
    .from(tuitionApplications)
    .innerJoin(tuitionPosts, eq(tuitionPosts.id, tuitionApplications.postId))
    .where(eq(tuitionApplications.id, appId));
  if (!a) return { ok: false, error: "not_found" };
  if (a.authorId !== userId) return { ok: false, error: "forbidden" };
  if (!canSetApplication(a.status as AppStatus, to)) return { ok: false, error: "status" };
  await db.update(tuitionApplications).set({ status: to, updatedAt: new Date() }).where(eq(tuitionApplications.id, appId));
  if (to === "hired") await db.update(tuitionPosts).set({ status: "filled", filledAt: new Date(), updatedAt: new Date() }).where(eq(tuitionPosts.id, a.postId));
  const bn = locale === "bn";
  const title =
    to === "shortlisted"
      ? bn ? "আপনাকে টিউশনের জন্য বাছাই করা হয়েছে — অভিভাবকের নম্বর দেখুন" : "You've been shortlisted for a tuition — see the parent's number"
      : to === "hired"
        ? bn ? "অভিনন্দন! টিউশনটি আপনাকে দেওয়া হয়েছে" : "Congratulations! You got the tuition"
        : bn ? "এই টিউশনে অন্য কাউকে বেছে নেওয়া হয়েছে" : "The parent chose someone else for this tuition";
  await notify(a.tutorId, { kind: "message", title, body: postTitle(a, locale), href: `/tuition/${a.postId}` });
  return { ok: true };
}

/** The member's own posts, and (for tutors) their applications. */
export async function myTuition(userId: string) {
  const [posts, apps] = await Promise.all([
    db.select({ ...publicCols, views: tuitionPosts.views }).from(tuitionPosts).where(eq(tuitionPosts.authorId, userId)).orderBy(desc(tuitionPosts.createdAt)).limit(50),
    db
      .select({ ...publicCols, appStatus: tuitionApplications.status, appliedAt: tuitionApplications.createdAt })
      .from(tuitionApplications)
      .innerJoin(tuitionPosts, eq(tuitionPosts.id, tuitionApplications.postId))
      .where(and(eq(tuitionApplications.tutorId, userId), sql`${tuitionPosts.status} <> 'hidden'`))
      .orderBy(desc(tuitionApplications.createdAt))
      .limit(50),
  ]);
  return { posts, apps };
}

export async function getTuitionForEdit(userId: string, id: string) {
  const [p] = await db.select().from(tuitionPosts).where(and(eq(tuitionPosts.id, id), eq(tuitionPosts.authorId, userId)));
  return p && p.status !== "hidden" ? p : null;
}

// ── Staff ────────────────────────────────────────────────────────────────────

export async function listTuitionAdmin(status: PostStatus | "all") {
  return db
    .select({ ...publicCols, author: users.name, authorEmail: users.email, views: tuitionPosts.views })
    .from(tuitionPosts)
    .innerJoin(users, eq(users.id, tuitionPosts.authorId))
    .where(status === "all" ? undefined : eq(tuitionPosts.status, status))
    .orderBy(desc(tuitionPosts.createdAt))
    .limit(200);
}

export async function setTuitionHidden(id: string, hidden: boolean) {
  const [row] = await db
    .update(tuitionPosts)
    .set({ status: hidden ? "hidden" : "closed", updatedAt: new Date() })
    .where(eq(tuitionPosts.id, id))
    .returning({ authorId: tuitionPosts.authorId });
  return row ?? null;
}

