import "server-only";

import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import type { KitContent } from "./content";
import type { Gate } from "./api";
import { MAX_SETS, unpackOwn } from "./own-exam";
import { cancelPaper, handInOne, listPapers, readPaper, savePaper, startCheck, startModel, startOwn, startSame, startWrong, submitPaper } from "./papers";
import { PARTS_ASKED, type PartsAsked } from "./parts-set";
import { checkRounds, modelSets } from "./sets";
import { stateAfter } from "./progress-api";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

const own = (res: Response) => {
  res.headers.set("cache-control", "private, no-store");
  return res;
};

/*
 * The exam hall's two addresses, the same for every course: /api/course/<kit>/papers and HSC ICT's own /api/ict/papers.
 */
/** The learner's last papers in the course, open ones too. */
export async function papersGet(req: Request, c: KitContent | null) {
  if (!c?.sets) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return own(json({ papers: [] }));
  return own(json({ papers: await listPapers(c, user.id, new URL(req.url).searchParams.get("ref")?.slice(0, 80)) }));
}

const show = z.enum(["end", "each"]);
const title = z.string().trim().max(60).optional();
const Body = z.union([
  /** A unit's check. */
  z.object({ check: z.number().int().min(0).max(60), timed: z.boolean(), pace: z.number().min(1).max(3).optional(), show: show.optional(), many: z.number().int().min(1).max(5).optional(), round: z.number().int().min(0).max(40).optional(), mcq: z.boolean().optional() }),
  /** A model test. */
  z.object({ model: z.string().regex(/^[a-z]{2,20}$/), n: z.number().int().min(1).max(60) }),
  /** What was got wrong in a paper of theirs. */
  z.object({ wrong: z.uuid() }),
  /** Their own choice (lib/course-kit/own-exam.ts packOwn). */
  z.object({ own: z.string().max(600), title }),
  /** The same questions as a friend's. */
  z.object({ same: z.array(z.string().regex(/^[a-z0-9]{2,20}-\d{2,3}$/)).min(1).max(MAX_SETS), minutes: z.number().int().min(1).max(600).nullable(), show, title, asked: z.enum(PARTS_ASKED as [string, ...string[]]).optional() }),
]);

/** Starts a paper in the exam hall. */
export async function papersPost(req: Request, course: Promise<KitContent | null>, gate: Gate) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const c = await course;
  if (!c?.sets) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("strict", `papers:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const b = p.data;
  if ("check" in b) {
    if (!checkRounds(c, b.check)) return json({ error: "not_found" }, 404);
    const closed = await gate.ask(c, user.id, { check: b.check });
    if (closed) return closed;
    const id = await startCheck(c, user.id, b.check, b);
    return id ? own(json({ id })) : json({ error: "not_found" }, 404);
  }
  if ("model" in b) {
    if (!modelSets(c, b.model, b.n)) return json({ error: "not_found" }, 404);
    // The first few models are open like the first few sets of an item.
    const closed = await gate.ask(c, user.id, { set: b.n });
    return closed ?? own(json({ id: await startModel(c, user.id, b.model, b.n) }));
  }
  if ("wrong" in b) {
    // They sat that paper already: whoever is still in the course may go over it.
    const closed = await gate.ask(c, user.id, { set: 1 });
    if (closed) return closed;
    const id = await startWrong(c, user.id, b.wrong);
    return id ? own(json({ id })) : json({ error: "none" }, 404);
  }
  // All sets, or the first few of each item when the rest is Pro: an own exam opens nothing that is shut.
  let most = Infinity;
  const rest = await gate.ask(c, user.id, { set: 999 });
  // Whether the rest is theirs could not be read: nothing of it opens, and that is what they are told.
  const unsure = rest?.status === 503 ? json({ error: "unavailable" }, 503) : null;
  if (rest) {
    const facts = await gate.facts(c);
    if (!facts) return json({ error: "unavailable" }, 503);
    most = facts.freeSets;
    const closed = await gate.ask(c, user.id, { set: Math.max(1, most) });
    if (closed) return closed;
  }
  if ("same" in b) {
    const id = await startSame(c, user.id, b.same, most, { minutes: b.minutes, show: b.show, title: b.title, asked: b.asked as PartsAsked | undefined });
    return id ? own(json({ id })) : (unsure ?? json({ error: most === Infinity ? "not_found" : "pro" }, most === Infinity ? 404 : 402));
  }
  const mine = unpackOwn(b.own);
  if (!mine) return json({ error: "invalid" }, 400);
  const id = await startOwn(c, user.id, mine, most, b.title);
  return id ? own(json({ id })) : (unsure ?? json({ error: "none" }, 404));
}

/*
 * One paper of the learner's own. Every query names its owner, and nobody gets one without having been let in when it began, so there is
 * no gate here: whoever is in the middle of a paper may finish it.
 */
export type OnePaper = { c: Promise<KitContent | null>; id: string };
const uuid = z.uuid();
const slug = z.string().regex(/^[a-z0-9]{2,20}-\d{2,3}$/);
const Given = z.record(slug, z.array(z.string().max(600)).max(20)).refine((g) => Object.keys(g).length <= 40);

async function who(req: Request, at: OnePaper, write: boolean) {
  if (write && !sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const { id } = at;
  const c = await at.c;
  if (!c?.sets || !uuid.safeParse(id).success) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("normal", `paper:${user.id}`)) return tooMany();
  return { c, user, id };
}

export async function paperGet(req: Request, at: OnePaper) {
  const w = await who(req, at, false);
  if (w instanceof Response) return w;
  const paper = await readPaper(w.c, w.user.id, w.id);
  return paper ? own(json({ paper })) : json({ error: "not_found" }, 404);
}

const Save = z.object({ given: Given.optional(), flags: z.array(slug).max(40).optional(), self: z.record(slug, z.number().min(0).max(20)).optional(), /** The points ticked in a question in parts: "1.0". */ ticks: z.record(slug, z.array(z.string().regex(/^\d{1,2}\.\d$/)).max(40)).optional() });
/** What was written so far; after handing in, the learner's own marks for their writing. */
export async function paperPatch(req: Request, at: OnePaper) {
  const w = await who(req, at, true);
  if (w instanceof Response) return w;
  const p = Save.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  return (await savePaper(w.c, w.user.id, w.id, p.data)) ? own(json({ ok: true })) : json({ error: "over" }, 409);
}

/** Calls it off: started by mistake, or not ready yet. What was handed in stays. */
export async function paperDelete(req: Request, at: OnePaper) {
  const w = await who(req, at, true);
  if (w instanceof Response) return w;
  if (await cancelPaper(w.c, w.user.id, w.id)) return own(json({ ok: true }));
  const there = await readPaper(w.c, w.user.id, w.id);
  return json({ error: there ? "over" : "not_found" }, there ? 409 : 404);
}

const Hand = z.object({ given: Given.optional(), one: slug.optional() });
/** Hands the paper in, or one question of it when results come after each. */
export async function paperPost(req: Request, at: OnePaper) {
  const w = await who(req, at, true);
  if (w instanceof Response) return w;
  const p = Hand.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const { one, given } = p.data;
  if (one) {
    const m = await handInOne(w.c, w.user.id, w.id, one, given?.[one] ?? []);
    return m ? own(json(m)) : json({ error: "over" }, 409);
  }
  if (!(await submitPaper(w.c, w.user.id, w.id, given))) return json({ error: "not_found" }, 404);
  return own(json({ paper: await readPaper(w.c, w.user.id, w.id), me: await stateAfter(w.c, w.user) }));
}
