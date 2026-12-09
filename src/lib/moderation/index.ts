import "server-only";

import { and, count, eq, gt, inArray, lt } from "drizzle-orm";
import { cookies } from "next/headers";

import { aiImageSafety, aiTextSafety } from "@/lib/ai";
import { roleAtLeast, type Role } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { moderationEvents, moderationTerms, reports } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

import { analyze, normalize, redactPersonal, type Analysis } from "./analyze";
import { explain } from "./explain";
import type { Category, Kind, Term } from "./lexicon";
import { decide, SURFACES, type Surface } from "./policy";

/*
 * The content filter for everything members write (see docs/ARCHITECTURE.md, "Content filter").
 *
 *   1. Rules (lib/moderation/analyze.ts + admin terms): free, instant, Bangla/Banglish/English.
 *   2. Policy by surface (policy.ts): block extreme content, warn on harmful, help on self-harm.
 *   3. Workers AI second opinion, only for borderline public writing (never private messages).
 *      The AI can only warn, never block, and its warnings are flagged for staff review.
 *   4. A warned writer who sends the same text again within 30 minutes has confirmed it.
 *   5. Five blocks within an hour pause the writer's posting for 30 minutes.
 *
 * Staff (teacher and up) are never warned, only blocked for extreme content.
 */

export type ScreenResult = { ok: true; flag: boolean; care: boolean } | { ok: false; error: string; action: "block" | "warn" | "cooldown" };

const ACK_MS = 30 * 60_000;
const COOLDOWN_BLOCKS = 5;

/* ---------------------------------------------------------------- admin terms (cached per isolate) */

let cache: { at: number; terms: Term[]; allow: string[] } | null = null;
const TERMS_TTL = 5 * 60_000;

export async function customTerms(): Promise<{ terms: Term[]; allow: string[] }> {
  if (cache && Date.now() - cache.at < TERMS_TTL) return cache;
  try {
    const rows = await db.select().from(moderationTerms);
    const terms: Term[] = [];
    const allow: string[] = [];
    for (const r of rows) {
      const t = normalize(r.term.trim());
      if (!t) continue;
      if (r.kind === "allow") allow.push(t);
      else terms.push({ t, k: r.kind as Kind, c: r.category as Category, s: Math.max(1, Math.min(3, r.severity)) as 1 | 2 | 3 });
    }
    cache = { at: Date.now(), terms, allow };
  } catch (err) {
    console.warn("[moderation] terms:", err instanceof Error ? err.message : err);
    cache = { at: Date.now(), terms: [], allow: [] };
  }
  return cache;
}

export function forgetTerms() {
  cache = null;
}

export async function analyzeText(text: string): Promise<Analysis> {
  const { terms, allow } = await customTerms();
  return analyze(text, terms, allow);
}

/* ---------------------------------------------------------------- helpers */

async function sha(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)]
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

type EventRow = typeof moderationEvents.$inferInsert;
async function log(row: EventRow) {
  await db
    .insert(moderationEvents)
    .values(row)
    .catch((e) => console.warn("[moderation] log:", e instanceof Error ? e.message : e));
}

/** Borderline public writing worth a second opinion (cheap: most text never gets here). */
function wantsAi(a: Analysis, surface: Surface, text: string): boolean {
  if (!SURFACES[surface].public || surface === "name" || surface === "profile" || surface === "tuition") return false;
  if (surface === "post") return text.length >= 60;
  return a.obfuscated || a.severity === 1;
}

/* ---------------------------------------------------------------- the check */

export async function screen(input: { userId: string; staff?: boolean; surface: Surface; text: string; locale: Locale }): Promise<ScreenResult> {
  const text = input.text.trim();
  if (!text) return { ok: true, flag: false, care: false };
  const L = getDict(input.locale).moderation;
  const a = await analyzeText(text);
  let d = decide(a, input.surface);
  let source: "rules" | "ai" = "rules";

  if ((d.action === "allow" || d.action === "tip") && !input.staff && wantsAi(a, input.surface, text)) {
    const ai = await aiTextSafety(redactPersonal(text));
    if (ai && ai.severity >= 2) {
      d = { action: "warn", categories: (ai.categories.length ? ai.categories : ["abuse"]) as Category[], care: ai.categories.includes("selfharm") };
      source = "ai";
    }
  }

  const surface = input.surface;
  const excerpt = surface === "message" ? null : redactPersonal(text).slice(0, 280);
  const severity = a.severity;

  if (d.action === "allow" || d.action === "tip") return { ok: true, flag: false, care: false };
  if (d.action === "care") {
    await log({ userId: input.userId, surface, action: "care", categories: ["selfharm"], severity: 2, source, excerpt: null });
    return { ok: true, flag: false, care: true };
  }
  if (input.staff && d.action === "warn") return { ok: true, flag: false, care: d.care };

  // Repeated rule-breaking pauses posting for a while.
  const [{ n }] = await db
    .select({ n: count() })
    .from(moderationEvents)
    .where(and(eq(moderationEvents.userId, input.userId), eq(moderationEvents.action, "block"), gt(moderationEvents.createdAt, new Date(Date.now() - ACK_MS * 2))));
  if (n >= COOLDOWN_BLOCKS && !input.staff) {
    await log({ userId: input.userId, surface, action: "cooldown", categories: d.categories, severity, source, excerpt });
    return { ok: false, error: L.cooldown, action: "cooldown" };
  }

  if (d.action === "block") {
    await log({ userId: input.userId, surface, action: "block", categories: d.categories, severity, source, excerpt });
    return { ok: false, error: explain("block", d.categories, L), action: "block" };
  }

  // Warn: the same text sent again within 30 minutes means "I have read it and still want to post".
  const hash = await sha(`${surface}:${normalize(text)}`);
  const [seen] = await db
    .select({ id: moderationEvents.id })
    .from(moderationEvents)
    .where(and(eq(moderationEvents.userId, input.userId), eq(moderationEvents.hash, hash), eq(moderationEvents.action, "warn"), gt(moderationEvents.createdAt, new Date(Date.now() - ACK_MS))))
    .limit(1);
  if (seen) {
    await log({ userId: input.userId, surface, action: "warn_ack", categories: d.categories, severity, source, excerpt, hash });
    return { ok: true, flag: source === "ai" || d.categories.some((c) => c === "hate" || c === "sexual" || c === "threat"), care: d.care };
  }
  await log({ userId: input.userId, surface, action: "warn", categories: d.categories, severity, source, excerpt, hash });
  return { ok: false, error: explain("warn", d.categories, L), action: "warn" };
}

/** For actions: the signed-in user, where the text goes, and the reader language. */
export function screenFor(user: { id: string; role: string }, surface: Surface, text: string, locale: string): Promise<ScreenResult> {
  return screen({ userId: user.id, staff: roleAtLeast(user.role as Role, "teacher"), surface, text, locale: locale === "en" ? "en" : "bn" });
}

/** The reader language for actions that get no locale argument (last language used). */
export async function requestLocale(): Promise<Locale> {
  try {
    return (await cookies()).get("nd_locale")?.value === "en" ? "en" : "bn";
  } catch {
    return "bn";
  }
}

/** Several fields at once (title + body, profile fields): one check over the joined text. */
export function joinFields(...parts: (string | null | undefined)[]): string {
  return parts.filter(Boolean).join("\n");
}

/** After publishing something the writer confirmed despite a warning: put it in the staff report queue. */
export async function flagForReview(targetType: "comment" | "thread" | "answer" | "tuition" | "message" | "user", targetId: string, path?: string) {
  await db
    .insert(reports)
    .values({ targetType, targetId, reporterId: null, reason: "auto", note: "Content filter: posted after a warning", path: path ?? null })
    .onConflictDoNothing()
    .catch((e) => console.warn("[moderation] flag:", e instanceof Error ? e.message : e));
}

/* ---------------------------------------------------------------- images */

const IMAGE_LIMIT = 4 * 1024 * 1024;
const CHECKABLE = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Member uploads only (staff are trusted). "block" stops the upload; "review" keeps it but logs it
 * for staff; when the check can't run the upload goes through as "unchecked".
 */
export async function screenImage(userId: string, bytes: ArrayBuffer, mime: string): Promise<{ status: "ok" | "review" | "unchecked" } | { status: "block"; categories: string[] }> {
  if (!CHECKABLE.has(mime) || bytes.byteLength > IMAGE_LIMIT) return { status: "unchecked" };
  const r = await aiImageSafety(bytes, mime);
  if (!r) return { status: "unchecked" };
  if (r.verdict === "block") {
    await log({ userId, surface: "image", action: "image_block", categories: r.categories, severity: 3, source: "ai" });
    return { status: "block", categories: r.categories };
  }
  return { status: r.verdict };
}

export async function logImageReview(userId: string, mediaId: string, categories: string[] = []) {
  await log({ userId, surface: "image", action: "image_review", categories, severity: 2, source: "ai", ref: mediaId });
}

/** Staff marked events as seen. */
export async function markReviewed(ids: string[]) {
  if (ids.length) await db.update(moderationEvents).set({ reviewed: true }).where(inArray(moderationEvents.id, ids));
}

/** Cron: the log keeps 180 days. */
export async function purgeOldEvents(): Promise<number> {
  const gone = await db.delete(moderationEvents).where(lt(moderationEvents.createdAt, new Date(Date.now() - 180 * 86_400_000))).returning({ id: moderationEvents.id });
  return gone.length;
}
