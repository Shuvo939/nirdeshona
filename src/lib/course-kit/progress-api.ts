import "server-only";

import { z } from "zod";

import { getSessionUser, type SessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { PARTS, type LessonPart } from "@/lib/ict/left";

import { askOf, kitCourse, kitTouchLesson } from "./access";
import type { Gate } from "./api";
import type { KitContent } from "./content";
import { learnerState } from "./learner";

/*
 * Saving progress, the same for every course (/api/ict/progress, /api/course/<kit>/progress). A finished lesson or a result comes
 * alone and at once, and its answer carries the learner's new state; small things come together (lib/browser/course-outbox.ts).
 */
const Key = z.string().regex(/^[a-z]{1,3}\d{1,2}\/[a-z0-9-]{2,60}$/);
const Small = z.union([z.object({ lesson: Key, part: z.enum(PARTS) }), z.object({ activity: z.enum(["lab", "run"]), n: z.number().int().min(1).max(200).optional() }), z.object({ seen: Key })]);
const Result = z.object({ lesson: Key, id: z.string().regex(/^[\w-]{8,24}$/).optional(), done: z.boolean().optional(), score: z.number().int().min(0).max(50).optional(), total: z.number().int().min(1).max(50).optional(), answers: z.array(z.unknown()).max(50).optional() });
const Body = z.union([z.object({ batch: z.array(Small).min(1).max(60) }), Small, Result]);

export type ResultInput = Omit<z.infer<typeof Result>, "lesson">;
/** Where a course keeps it. */
export type Keeper = {
  record(userId: string, key: string, input: ResultInput): Promise<{ course: { serial: string | null; courseDone: boolean } | null } | null>;
  parts(userId: string, key: string, parts: LessonPart[]): Promise<boolean>;
  bump(userId: string, kind: "lab" | "run", by: number): Promise<void>;
};

/** The learner's state after something was saved; null when it can't be read now (it is saved all the same, and the page asks later). */
export async function stateAfter(k: KitContent, user: Pick<SessionUser, "id" | "name">) {
  try {
    const course = await kitCourse(k);
    return course ? await learnerState(k, course, user) : null;
  } catch (err) {
    console.error(`[course ${k.kit.id}] state after saving:`, err instanceof Error ? err.message : err);
    return null;
  }
}

export async function saveProgress(req: Request, k: KitContent, gate: Gate, keep: Keeper): Promise<Response> {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `${k.kit.id}:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);

  if (!("batch" in p.data) && !("part" in p.data) && !("activity" in p.data) && !("seen" in p.data)) {
    const { lesson, ...input } = p.data;
    const closed = await gate.ask(k, user.id, askOf(lesson));
    if (closed) return closed;
    const r = await keep.record(user.id, lesson, input);
    return r ? json({ ok: true, course: r.course, me: await stateAfter(k, user) }) : json({ error: "not_found" }, 404);
  }

  const small = "batch" in p.data ? p.data.batch : [p.data];
  gate.none("counts and a place to come back to; the parts of lessons are asked for one by one below");
  const parts = new Map<string, Set<LessonPart>>();
  const counts = new Map<"lab" | "run", number>();
  let seen: string | null = null;
  for (const s of small) {
    if ("seen" in s) seen = s.seen;
    else if ("activity" in s) counts.set(s.activity, (counts.get(s.activity) ?? 0) + (s.n ?? 1));
    else parts.set(s.lesson, (parts.get(s.lesson) ?? new Set()).add(s.part));
  }
  let refused: Response | null = null;
  for (const [lesson, set] of parts) {
    const closed = await gate.ask(k, user.id, askOf(lesson));
    if (closed) refused = closed;
    else if (!(await keep.parts(user.id, lesson, [...set]))) refused = json({ error: "not_found" }, 404);
  }
  await Promise.all([...[...counts].map(([kind, n]) => keep.bump(user.id, kind, Math.min(n, 200))), seen ? kitTouchLesson(k, user.id, seen).catch(() => {}) : null]);
  // One thing alone says what became of it; in a batch the good ones are kept.
  return refused && !("batch" in p.data) ? refused : json({ ok: true });
}
