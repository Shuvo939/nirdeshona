import "server-only";

import { and, desc, eq, inArray, isNotNull, isNull, like, notInArray, sql } from "drizzle-orm";

import { batchReady, collectBatch, openBatches, sendBatch, type BatchAsk } from "@/lib/ai/batch";
import { db } from "@/lib/db";
import { articles, contentIndex, dishaFills, sathiAnswers, sections, type FillStep } from "@/lib/db/schema";
import { nudgeDisha } from "@/lib/registry/nudge";
import { setting } from "@/lib/settings";

import type { Lang } from "./agent-core";
import { nextItems, PER_ASK, PER_BATCH, TOPICS, topicOf } from "./fill-plan";
import { FILL_SHAPE, goodAsks, readVerdicts, readWritten, verdictsAsk, VERDICTS_SHAPE, writeAsk, type FillSource, type Judged } from "./fill-rules";
import { fit, forgetLearned } from "./learned";
import { keepable, keysOf, normOf } from "./same";

/*
 * Disha's store, filled before anybody asks (docs/DISHA.md, part 4b). A batch of 200 goes: written (Gemini Batch) →
 * checked in code → checked by a stronger model → 20 of them checked once more by a third → live. One wrong among
 * the 20, and the whole batch is checked again that way. What is wrong or doubtful goes to an editor ("Waiting").
 * Nothing is given to a reader before the end. Moved on by the 3-hourly cron; how far it goes is a setting.
 */
const TASK = { write: "disha-fill", check: "disha-fill-check", sample: "disha-fill-sample", again: "disha-fill-sample" } as const;
type Working = keyof typeof TASK;
type Fill = typeof dishaFills.$inferSelect;
type Row = typeof sathiAnswers.$inferSelect;
const SAMPLE = 20;
const TRIES = 3;
/** Batches on their way at the same time. */
const AT_ONCE = 2;

const kindOf = (f: Pick<Fill, "id">, step: Working) => `disha-fill:${f.id}:${step}`;
const isContent = (key: string) => key.startsWith("content:");
const bare = (key: string) => key.split("@")[0]!;

/** Our own public texts to write from, newest first: "content:article:<id>@<mark>". Posts that an expert must read are left out. */
async function contentKeys(): Promise<string[]> {
  const rows = await db
    .select({ kind: contentIndex.kind, ref: contentIndex.ref, hash: contentIndex.hash })
    .from(contentIndex)
    .where(
      and(
        inArray(contentIndex.kind, ["article", "lesson"]), eq(contentIndex.access, "all"), sql`length(${contentIndex.body}) >= 600`,
        sql`not exists (select 1 from ${articles} a join ${sections} s on s.id = a.section_id where ${contentIndex.kind} = 'article' and a.id::text = ${contentIndex.ref} and s.requires_expert_review)`,
      ),
    )
    .orderBy(contentIndex.kind, contentIndex.ref);
  return [...new Set(rows.map((r) => `content:${r.kind}:${r.ref}@${r.hash.slice(0, 8)}`))];
}

/** The texts behind content keys, as they are now; a text that changed or went is missing. */
export async function sourcesOf(keys: string[]): Promise<Map<string, FillSource>> {
  const wanted = keys.filter(isContent);
  if (!wanted.length) return new Map();
  const rows = await db.select().from(contentIndex).where(and(inArray(contentIndex.ref, wanted.map((k) => bare(k).split(":")[2]!)), eq(contentIndex.access, "all")));
  return new Map(rows.map((r) => [`content:${r.kind}:${r.ref}@${r.hash.slice(0, 8)}`, { title: r.title, body: r.body, path: r.path, locale: r.locale as Lang, level: r.level }]));
}

async function sendWriting(f: Fill): Promise<void> {
  const keys = [...new Set(f.items.map((i) => i.key))];
  const [sources, there] = await Promise.all([sourcesOf(keys), db.select({ fill: sathiAnswers.fill, q: sathiAnswers.question }).from(sathiAnswers).where(inArray(sathiAnswers.fill, keys))]);
  const asks = f.items.flatMap((i): BatchAsk[] => {
    const source = sources.get(i.key) ?? null;
    if (isContent(i.key) ? !source : !topicOf(i.key)) return [];
    const a = writeAsk(i.key, i.round, there.filter((t) => t.fill === i.key).map((t) => t.q), source);
    return [{ item: `${i.key}#${i.round}`, system: a.system, user: a.user, maxOutputTokens: 12_000, temperature: 0.3, schema: FILL_SHAPE }];
  });
  await sendBatch(kindOf(f, "write"), TASK.write, asks);
}

const inBatch = (f: Fill) => and(eq(sathiAnswers.status, "filling"), isNull(sathiAnswers.trashedAt), inArray(sathiAnswers.fill, f.items.map((i) => i.key)));

async function sendChecking(f: Fill, step: Exclude<Working, "write">): Promise<void> {
  const rows = await db.select().from(sathiAnswers).where(inBatch(f)).orderBy(sathiAnswers.fill, sathiAnswers.id);
  // Twenty of all that passed, spread over the batch; or everything.
  const picked = step === "sample" ? rows.map((r) => ({ r, x: Math.random() })).sort((a, b) => a.x - b.x).slice(0, SAMPLE).map((x) => x.r) : rows;
  const by = new Map<string, Row[]>();
  for (const r of picked) by.set(r.fill!, [...(by.get(r.fill!) ?? []), r]);
  const sources = await sourcesOf([...by.keys()]);
  const asks: BatchAsk[] = [];
  for (const [key, all] of by) {
    for (let i = 0; i < all.length; i += PER_ASK) {
      const some = all.slice(i, i + PER_ASK);
      asks.push({ item: some.map((r) => r.id).join(","), ...verdictsAsk(some, sources.get(key) ?? null), maxOutputTokens: 12_000, temperature: 0, schema: VERDICTS_SHAPE });
    }
  }
  await sendBatch(kindOf(f, step), TASK[step], asks);
}

/** What came back is kept, not shown: status "filling". */
async function keepWritten(f: Fill, item: string, text: string | null, sources: Map<string, FillSource>, model: string): Promise<number> {
  const key = item.slice(0, item.lastIndexOf("#"));
  const topic = topicOf(key);
  const source = sources.get(key) ?? null;
  if (!topic && !source) return 0;
  const lang: Lang = source?.locale ?? "bn";
  let n = 0;
  for (const w of readWritten(text)) {
    const answers = [w.answer, w.short, w.simple, w.detail];
    if (fit({ lang, question: w.q, answers, kind: "study", from: source ? `${source.title}\n${source.body}` : undefined })) continue;
    const aliases = goodAsks(w, lang).filter((a) => keepable(a, w.answer));
    const [row] = await db
      .insert(sathiAnswers)
      .values({
        locale: lang, question: w.q, norm: normOf(w.q, lang), aliases, answers: [w.answer], forms: { short: w.short, simple: w.simple, detail: w.detail }, kind: "study", source: "ai", status: "filling",
        keys: [...new Set([...keysOf(w.q, lang), ...aliases.flatMap((a) => keysOf(a, lang).slice(1))])].slice(0, 80), provider: "gemini", model, fill: key,
        basis: source ? [key] : [], sources: source ? [{ title: source.title, path: source.path }] : [], level: topic?.level ?? source?.level ?? null, subject: topic?.subject ?? null,
      })
      // One that a check found wrong and hid is replaced; anything else on the same question stands.
      .onConflictDoUpdate({
        target: [sathiAnswers.locale, sathiAnswers.norm],
        set: { question: sql`excluded.question`, aliases: sql`excluded.aliases`, answers: sql`excluded.answers`, forms: sql`excluded.forms`, status: "filling", checked: 0, checking: null, note: null, keys: sql`excluded.keys`, model, fill: key, basis: sql`excluded.basis`, sources: sql`excluded.sources`, updatedAt: new Date() },
        setWhere: and(isNotNull(sathiAnswers.fill), eq(sathiAnswers.source, "ai"), eq(sathiAnswers.status, "hidden"), eq(sathiAnswers.checking, "failed"), isNull(sathiAnswers.trashedAt)),
      })
      .returning({ id: sathiAnswers.id });
    if (row) n++;
  }
  return n;
}

/** Put verdicts into effect; how many were wrong, and doubtful. */
async function settle(ids: string[], got: (Judged | null)[]): Promise<{ wrong: number; doubt: number }> {
  let wrong = 0;
  let doubt = 0;
  for (const [i, id] of ids.entries()) {
    const v = got[i] ?? { verdict: "unsure" as const, why: "The check gave no verdict." };
    // An editor's change meanwhile stands.
    const mine = and(eq(sathiAnswers.id, id), eq(sathiAnswers.status, "filling"));
    if (v.verdict === "right") {
      await db.update(sathiAnswers).set({ checked: 1 }).where(mine);
      continue;
    }
    if (v.verdict === "wrong") wrong++;
    doubt++;
    await db.update(sathiAnswers).set({ status: "pending", checked: 0, checking: v.verdict === "wrong" ? "failed" : "unsure", note: v.why, updatedAt: new Date() }).where(mine);
  }
  return { wrong, doubt };
}

async function goLive(f: Fill): Promise<number> {
  const live = await db.update(sathiAnswers).set({ status: "live", updatedAt: new Date() }).where(and(inBatch(f), eq(sathiAnswers.checked, 1))).returning({ id: sathiAnswers.id });
  return live.length;
}

const NEXT = { write: "check", check: "sample", sample: "done", again: "done" } as const satisfies Record<Working, FillStep>;

/** One batch, one step further if its reply is in. */
async function advance(f: Fill): Promise<void> {
  const step = f.step as Working;
  const save = (v: Partial<Fill>) => db.update(dishaFills).set({ ...v, updatedAt: new Date() }).where(eq(dishaFills.id, f.id));
  const send = async (to: Working) => (to === "write" ? sendWriting(f) : sendChecking(f, to));
  const [out] = await openBatches(kindOf(f, step));
  if (!out) {
    // Not sent yet, or sending failed last time.
    if (f.tries >= TRIES) return void (await save({ step: "failed", note: f.note ?? "Sent three times without a reply." }));
    await save({ tries: f.tries + 1 });
    return send(step);
  }
  const got = await collectBatch(out, TASK[step]);
  if (!got) return;
  const usd = f.usd + got.usd;
  if (!got.ok) return void (await save({ usd, note: "The provider gave no result; sent again." }));
  let { made, doubt, sampled, wrong } = f;
  let to: FillStep = NEXT[step];
  if (step === "write") {
    const sources = await sourcesOf(f.items.map((i) => i.key));
    for (const r of got.replies) made += await keepWritten(f, r.item, r.text, sources, out.model);
  } else {
    for (const r of got.replies) {
      const ids = r.item.split(",");
      const s = await settle(ids, readVerdicts(r.text, ids.length));
      doubt += s.doubt;
      if (step === "sample") {
        sampled += ids.length;
        wrong += s.wrong;
      }
    }
    if (step === "sample" && wrong > 0) to = "again";
  }
  if (step === "write" && !made) to = "failed";
  const kept = to === "done" ? await goLive(f) : 0;
  await save({ usd, made, doubt, sampled, wrong, kept, step: to, tries: 0, note: null, ...(to === "done" && { doneAt: new Date() }) });
  if (kept) {
    forgetLearned();
    nudgeDisha();
  }
  if (to !== "done" && to !== "failed") await send(to);
}

const working = notInArray(dishaFills.step, ["done", "failed"]);

/** The cron's turn (and the owner's button): what is out moves on, then a new batch starts while fewer than the setting were asked for. */
export async function fillRun(): Promise<{ moved: number; started: number }> {
  if (!batchReady()) return { moved: 0, started: 0 };
  let moved = 0;
  for (const f of await db.select().from(dishaFills).where(working).orderBy(dishaFills.n)) {
    // Two runs at once: only one of them takes it.
    const [mine] = await db.update(dishaFills).set({ updatedAt: new Date() }).where(and(eq(dishaFills.id, f.id), sql`date_trunc('milliseconds', ${dishaFills.updatedAt}) = ${f.updatedAt.toISOString()}::timestamptz`)).returning({ id: dishaFills.id });
    if (!mine) continue;
    await advance(f).then(() => moved++, async (e: unknown) => {
      const note = (e instanceof Error ? e.message : String(e)).slice(0, 300);
      console.error("[disha fill]", f.n, note);
      await db.update(dishaFills).set({ note }).where(eq(dishaFills.id, f.id));
    });
  }
  const all = await db.select({ n: dishaFills.n, step: dishaFills.step, items: dishaFills.items, at: dishaFills.updatedAt }).from(dishaFills);
  const open = all.filter((f) => f.step !== "done" && f.step !== "failed").length;
  // A failed batch made nothing and doesn't count. After one, a day's rest: what the provider refused (no billing, say) it refuses again.
  const good = all.filter((f) => f.step !== "failed").length;
  if (open >= AT_ONCE || all.some((f) => f.step === "failed" && Date.now() - f.at.getTime() < 86_400_000) || good * PER_BATCH >= (await setting("disha.fillTo"))) return { moved, started: 0 };
  const items = nextItems(new Set(all.filter((f) => f.step !== "failed").flatMap((f) => f.items.map((i) => `${i.key}#${i.round}`))), await contentKeys());
  if (!items.length) return { moved, started: 0 };
  const [f] = await db.insert(dishaFills).values({ n: Math.max(0, ...all.map((x) => x.n)) + 1, items, tries: 1 }).onConflictDoNothing().returning();
  if (!f) return { moved, started: 0 };
  await sendWriting(f).catch((e: unknown) => console.error("[disha fill] start", e instanceof Error ? e.message : e));
  return { moved, started: 1 };
}

/* ------------------------------------------------------------------------------------ the admin's page */

export const fills = () => db.select().from(dishaFills).orderBy(desc(dishaFills.n)).limit(100);

/** How full each subject is: topics with a live answer of all its topics, and answers. */
export async function fillMap() {
  const rows = await db
    .select({ fill: sathiAnswers.fill, n: sql<number>`count(*)::int` })
    .from(sathiAnswers)
    .where(and(isNotNull(sathiAnswers.fill), eq(sathiAnswers.status, "live"), isNull(sathiAnswers.trashedAt)))
    .groupBy(sathiAnswers.fill);
  const n = new Map(rows.map((r) => [r.fill!, r.n]));
  const by = new Map<string, { level: string; subject: string; topics: { topic: string; n: number }[] }>();
  for (const t of TOPICS) {
    const k = `${t.level}/${t.subject}`;
    if (!by.has(k)) by.set(k, { level: t.level, subject: t.subject, topics: [] });
    by.get(k)!.topics.push({ topic: t.topic, n: n.get(t.key) ?? 0 });
  }
  // What Claude Code wrote and checked by hand (docs/DISHA_FILL.md), by level and subject: its chapters have names of their own.
  const hand = await db
    .select({ level: sathiAnswers.level, subject: sathiAnswers.subject, n: sql<number>`count(*)::int`, live: sql<number>`count(*) filter (where ${sathiAnswers.status} = 'live')::int` })
    .from(sathiAnswers)
    .where(and(like(sathiAnswers.fill, "claude/%"), isNull(sathiAnswers.trashedAt)))
    .groupBy(sathiAnswers.level, sathiAnswers.subject)
    .orderBy(sathiAnswers.level, sathiAnswers.subject);
  return { hand, subjects: [...by.values()], own: rows.filter((r) => isContent(r.fill!)).reduce((a, r) => a + r.n, 0) };
}
