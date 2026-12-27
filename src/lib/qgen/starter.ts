import "server-only";

import { and, count, eq, gt, inArray, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { aiCalls, chapters, levels, qgenJobs, questions, subjects } from "@/lib/db/schema";
import { setting } from "@/lib/settings";

import { pilotReport, qgenConfigured, requestGeneration } from "./index";
import { callsFor, gapOf, languageFor, PILOT_MIN_DECIDED, planBatch, STARTER_ORDER, type PlannedJob, type StarterUnit } from "./starter-plan";

export type UnitRow = StarterUnit & { level: string; sublevel: string | null; subject: string; subjectSlug: string; chapter: string | null; gap: number };
const WAITING = ["ai_checked", "review"] as const;

/** Every starter unit (chapter, or subject without chapters) under the priority levels, with its coverage. */
export async function starterUnits(): Promise<UnitRow[]> {
  const [perSubject, perChapter] = await Promise.all([setting("starter.perSubject"), setting("starter.perChapter")]);
  const lv = await db.select({ id: levels.id, parentId: levels.parentId, slug: levels.slug, name: levels.nameEn, hidden: levels.hidden }).from(levels);
  const byId = new Map(lv.map((l) => [l.id, l]));
  const rankOf = (levelId: string) => {
    const l = byId.get(levelId);
    if (!l || l.hidden) return -1;
    const root = l.parentId ? byId.get(l.parentId) : l;
    if (!root || root.hidden) return -1;
    return (STARTER_ORDER as readonly string[]).indexOf(root.slug);
  };
  const subs = (await db.select({ id: subjects.id, levelId: subjects.levelId, slug: subjects.slug, name: subjects.nameEn, sort: subjects.sort }).from(subjects).where(eq(subjects.hidden, false)))
    .map((s) => ({ ...s, rank: rankOf(s.levelId) }))
    .filter((s) => s.rank >= 0);
  if (!subs.length) return [];
  const ids = subs.map((s) => s.id);

  const [nodes, counts, jobs] = await Promise.all([
    db.select({ id: chapters.id, subjectId: chapters.subjectId, path: chapters.path, kind: chapters.kind, hidden: chapters.hidden, name: chapters.nameBn, nameEn: chapters.nameEn, sort: chapters.sort }).from(chapters).where(inArray(chapters.subjectId, ids)),
    db
      .select({
        subjectId: questions.subjectId,
        chapterId: questions.chapterId,
        active: sql<number>`count(*) filter (where ${questions.status} = 'active')::int`,
        waiting: sql<number>`count(*) filter (where ${questions.status} in ('ai_checked', 'review'))::int`,
      })
      .from(questions)
      .where(and(inArray(questions.subjectId, ids), isNull(questions.parentId), inArray(questions.status, ["active", ...WAITING])))
      .groupBy(questions.subjectId, questions.chapterId),
    db
      .select({ subjectId: qgenJobs.subjectId, chapterId: qgenJobs.chapterId, pending: sql<number>`coalesce(sum(greatest(${qgenJobs.count} - ${qgenJobs.made}, 0)), 0)::int` })
      .from(qgenJobs)
      .where(and(inArray(qgenJobs.subjectId, ids), inArray(qgenJobs.status, ["queued", "running"])))
      .groupBy(qgenJobs.subjectId, qgenJobs.chapterId),
  ]);
  const pathOf = new Map(nodes.map((n) => [n.id, n.path]));
  const out: UnitRow[] = [];
  for (const s of subs.sort((a, b) => a.rank - b.rank || a.sort - b.sort)) {
    const own = byId.get(s.levelId)!;
    const level = own.name;
    const sublevel = own.parentId ? own.name : null;
    const units = nodes.filter((n) => n.subjectId === s.id && n.kind === "chapter" && !n.hidden).sort((a, b) => a.path.length - b.path.length || a.sort - b.sort);
    // A chapter inside another chapter counts towards the outer one.
    const top = units.filter((u) => !units.some((o) => o.id !== u.id && u.path.startsWith(o.path)));
    const unitFor = (chapterId: string | null) => {
      if (!top.length) return s.id;
      const p = chapterId ? pathOf.get(chapterId) : undefined;
      return p ? (top.find((u) => p.startsWith(u.path))?.id ?? null) : null;
    };
    const rows = new Map<string, UnitRow>(
      (top.length ? top.map((u) => ({ key: u.id, chapterId: u.id as string | null, chapter: u.nameEn || u.name, target: perChapter })) : [{ key: s.id, chapterId: null, chapter: null, target: perSubject }])
        .filter((u) => u.target > 0)
        .map((u) => [u.key, { rank: s.rank, level, sublevel, subject: s.name, subjectSlug: s.slug, subjectId: s.id, chapterId: u.chapterId, chapter: u.chapter, target: u.target, active: 0, waiting: 0, pending: 0, gap: 0 }]),
    );
    for (const c of counts.filter((c) => c.subjectId === s.id)) {
      const r = rows.get(unitFor(c.chapterId) ?? "");
      if (r) {
        r.active += c.active;
        r.waiting += c.waiting;
      }
    }
    for (const j of jobs.filter((j) => j.subjectId === s.id)) {
      const r = rows.get(unitFor(j.chapterId) ?? "");
      if (r) r.pending += j.pending;
    }
    for (const r of rows.values()) out.push({ ...r, gap: gapOf(r) });
  }
  return out;
}

async function callsLeftToday(): Promise<number> {
  const cap = await setting("ai.qgen");
  if (cap <= 0) return Infinity;
  const [{ n }] = await db
    .select({ n: count() })
    .from(aiCalls)
    .where(and(eq(aiCalls.feature, "qgen"), eq(aiCalls.payer, "platform"), gt(aiCalls.createdAt, new Date(Date.now() - 86_400_000))));
  return Math.max(0, cap - n);
}

/** Everything the starter-bank page shows, plus the next batch it would queue. */
export async function starterOverview() {
  const [units, report, reviewCap, batch, callsLeft, waitingAll] = await Promise.all([
    starterUnits(),
    pilotReport(),
    setting("starter.reviewCap"),
    setting("starter.batch"),
    callsLeftToday(),
    db.select({ n: count() }).from(questions).where(and(isNull(questions.parentId), inArray(questions.status, [...WAITING]))),
  ]);
  const pendingAll = units.reduce((s, u) => s + u.pending, 0);
  const waiting = waitingAll[0].n;
  const room = Math.max(0, reviewCap - waiting - pendingAll);
  const decided = report.accepted + report.rejected;
  const pilotDone = decided >= PILOT_MIN_DECIDED;
  const next = planBatch(units, { batch, room, calls: callsLeft, maxJobs: 10 });
  const gap = units.reduce((s, u) => s + u.gap, 0);
  // Saved questions needed per published one, from the pilot (some are rejected in review).
  const keepRate = decided ? report.accepted / decided : null;
  return {
    units,
    report,
    pilotDone,
    decided,
    waiting,
    pending: pendingAll,
    reviewCap,
    room,
    callsLeft,
    batch,
    next,
    nextCalls: next.reduce((s, j) => s + callsFor(j.count), 0),
    gap,
    estimate: report.costPerAccepted !== null ? gap * report.costPerAccepted : null,
    keepRate,
    configured: qgenConfigured(),
  };
}

export type StarterResult = { queued: PlannedJob[]; jobIds: string[] } | { error: "pilot" | "not_configured" | "nothing" };

/** Queue the next batch (editor+, by hand: it spends the AI budget). */
export async function queueStarterBatch(userId: string): Promise<StarterResult> {
  const o = await starterOverview();
  if (!o.configured) return { error: "not_configured" };
  if (!o.pilotDone) return { error: "pilot" };
  if (!o.next.length) return { error: "nothing" };
  const slug = new Map(o.units.map((u) => [u.subjectId, u.subjectSlug]));
  const jobIds: string[] = [];
  const queued: PlannedJob[] = [];
  for (const j of o.next) {
    const r = await requestGeneration(
      { subjectId: j.subjectId, chapterId: j.chapterId, types: ["mcq_single"], count: j.count, mix: { easy: 30, medium: 50, hard: 20 }, language: languageFor(slug.get(j.subjectId) ?? ""), instructions: null },
      userId,
    );
    if ("jobId" in r) {
      jobIds.push(r.jobId);
      queued.push(j);
    }
  }
  return { queued, jobIds };
}
