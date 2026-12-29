"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { rateLimited } from "@/lib/edge";
import { Behaviour, DishaSettings, PAGE_KINDS } from "@/lib/help/behaviour-rules";
import { draftFrom, dropDraft, publishDraft, saveDraft, saveSettings } from "@/lib/help/config";
import { fillRun } from "@/lib/help/fill";
import { isSource } from "@/lib/help/disha-admin";
import { finishRun, runOne, saveTest, startRun, trashTest, tryDisha, type Tried } from "@/lib/help/tests";
import { publishShards } from "@/lib/help/shards";
import { db } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { matchAll } from "@/lib/registry";
import { forgetSettings, SETTINGS, setting } from "@/lib/settings";

/* Admin → Disha: Test (editor), Behaviour and Settings (super admin). */

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const lines = (f: FormData, k: string) => [...new Set(text(f, k).split(/\n/).map((s) => s.trim()).filter(Boolean))];

/* ------------------------------------------------------------- behaviour */

export async function saveBehaviourDraft(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const starters: Record<string, { bn: string[]; en: string[] }> = {};
  for (const k of PAGE_KINDS) {
    const v = { bn: lines(form, `s_${k}_bn`), en: lines(form, `s_${k}_en`) };
    if (v.bn.length || v.en.length) starters[k] = v;
  }
  const p = Behaviour.safeParse({
    greeting: { bn: text(form, "greeting_bn"), en: text(form, "greeting_en") },
    starters,
    tone: text(form, "tone"),
    length: text(form, "length"),
    banned: lines(form, "banned"),
    bannedReply: { bn: text(form, "banned_bn"), en: text(form, "banned_en") },
    handoff: lines(form, "handoff"),
    extra: text(form, "extra"),
  });
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  await saveDraft(p.data, text(form, "note").slice(0, 200) || null, me.id);
  await logActivity(me.id, "disha.behaviour.draft", { type: "disha_config", id: "behaviour" });
  return { ok: true };
}

export async function publishBehaviour(): Promise<{ version?: number; error?: string }> {
  const me = await actionUser("super_admin");
  const version = await publishDraft(me.id);
  if (!version) return { error: "Run the saved questions against this draft first." };
  await logActivity(me.id, "disha.behaviour.publish", { type: "disha_config", id: "behaviour" }, { version });
  return { version };
}

export async function discardBehaviour(): Promise<void> {
  const me = await actionUser("super_admin");
  if (await dropDraft()) await logActivity(me.id, "disha.behaviour.discard", { type: "disha_config", id: "behaviour" });
}

export async function draftFromVersion(version: number): Promise<{ error?: string }> {
  const me = await actionUser("super_admin");
  if (!Number.isInteger(version) || !(await draftFrom(version, me.id))) return { error: "That version isn't there." };
  await logActivity(me.id, "disha.behaviour.restore", { type: "disha_config", id: "behaviour" }, { version });
  return {};
}

/* ------------------------------------------------------------- settings */

export async function saveDishaSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const p = DishaSettings.safeParse({
    on: form.get("on") === "on",
    offMessage: { bn: text(form, "off_bn"), en: text(form, "off_en") },
    guests: form.get("guests") === "on",
    hidden: PAGE_KINDS.filter((k) => form.get(`page_${k}`) !== "on"),
    learn: text(form, "learn"),
    keepDays: Number(text(form, "keepDays")),
    weekly: form.get("weekly") === "on",
    notice: { bn: text(form, "notice_bn"), en: text(form, "notice_en"), href: text(form, "notice_href"), until: text(form, "notice_until") },
  });
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  await saveSettings(p.data, me.id);
  await logActivity(me.id, "disha.settings", { type: "disha_config", id: "settings" }, { on: p.data.on, guests: p.data.guests, learn: p.data.learn, keepDays: p.data.keepDays, hidden: p.data.hidden });
  return { ok: true };
}

/* ------------------------------------------------------------- test */

const As = z.enum(["guest", "free", "pro"]);
const Path = z.string().trim().max(300).regex(/^\/(?!\/)[^\s]*$/, "Start with /, like /pricing.").transform((p) => p.replace(/^\/(bn|en)(?=\/|$)/, "") || "/");
const Try = z.object({ question: z.string().trim().min(1, "Write a question.").max(1000), locale: z.enum(["bn", "en"]), as: As, path: Path, draft: z.boolean(), withAi: z.boolean() });

export async function tryDishaAction(input: z.input<typeof Try>): Promise<{ answer?: Tried; error?: string }> {
  const me = await actionUser("editor");
  const p = Try.safeParse(input);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "invalid" };
  // A draft behaviour is the owner's until it is live.
  if (p.data.draft) await actionUser("super_admin");
  if (await rateLimited("normal", `disha-try:${me.id}`)) return { error: "Too many at once. Try again in a minute." };
  try {
    const answer = await tryDisha(p.data);
    // What it cost is the owner's to see.
    return { answer: me.role === "super_admin" ? answer : { ...answer, usd: 0 } };
  } catch (e) {
    console.error("[disha try]", e);
    return { error: "Disha couldn't answer. Try again." };
  }
}

export async function saveTestAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = z.object({ question: z.string().trim().min(3, "Write the question.").max(300), locale: z.enum(["bn", "en"]), as: As, path: Path, expect: z.string().max(20), includes: z.string().max(500) }).safeParse({ question: text(form, "question"), locale: text(form, "locale"), as: text(form, "as"), path: text(form, "path") || "/", expect: text(form, "expect"), includes: text(form, "includes") });
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  const { expect, includes, ...v } = p.data;
  await saveTest({ ...v, expectSource: isSource(expect) ? expect : null, includes: [...new Set(includes.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))].slice(0, 10) }, me.id);
  await logActivity(me.id, "disha.test.save", { type: "disha_test", id: v.locale });
  return { ok: true };
}

export async function trashTestAction(id: string): Promise<{ error?: string }> {
  const me = await actionUser("editor");
  if (!z.uuid().safeParse(id).success || !(await trashTest(id, me.id))) return { error: "Already gone." };
  await logActivity(me.id, "disha.test.trash", { type: "disha_test", id });
  return {};
}

export async function startRunAction(o: { draft: boolean; withAi: boolean }): Promise<{ run?: string; tests?: { id: string; question: string }[]; error?: string }> {
  const me = await actionUser(o.draft === true ? "super_admin" : "editor");
  const r = await startRun({ draft: o.draft === true, withAi: o.withAi === true }, me.id);
  if (!r) return { error: o.draft ? "There is no draft, or no saved question yet." : "Save a question first." };
  await logActivity(me.id, "disha.test.run", { type: "disha_run", id: r.run }, { draft: o.draft, withAi: o.withAi, tests: r.tests.length });
  return r;
}
export async function runOneAction(run: string, test: string): Promise<{ ok: boolean | null }> {
  await actionUser("editor");
  if (!z.uuid().safeParse(run).success || !z.uuid().safeParse(test).success) return { ok: null };
  return { ok: (await runOne(run, test))?.ok ?? null };
}
/** Compare one kind of content (or all) with what Disha knows, now. */
export async function matchAgainAction(kind?: string): Promise<{ fixed: number; problems: string[] }> {
  const me = await actionUser("editor");
  const rows = await matchAll(kind ? z.string().max(40).parse(kind) : undefined);
  await publishShards();
  await logActivity(me.id, "disha.match", { type: "registry", id: kind ?? "all" });
  revalidatePath("/[lang]/admin/disha/knowledge/site", "page");
  return { fixed: rows.reduce((n, r) => n + r.fixed, 0), problems: rows.filter((r) => r.problem).map((r) => r.kind) };
}
/** How many answers may be made beforehand (lib/help/fill): it costs money, so only the owner. */
export async function fillToAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const { min, max } = SETTINGS["disha.fillTo"];
  const p = z.coerce.number().int().min(min).max(max).safeParse(text(form, "to"));
  if (!p.success) return { fieldErrors: { to: `a whole number from ${min} to ${max}` } };
  const from = await setting("disha.fillTo");
  await db.insert(siteSettings).values({ key: "disha.fillTo", value: p.data, updatedBy: me.id }).onConflictDoUpdate({ target: siteSettings.key, set: { value: p.data, updatedBy: me.id, updatedAt: new Date() } });
  forgetSettings();
  await logActivity(me.id, "disha.fill", { type: "settings", id: "disha.fillTo" }, { from, to: p.data });
  revalidatePath("/[lang]/admin/disha/knowledge/filled", "page");
  return { ok: true };
}
/** Collect what is ready and send what is next, without waiting for the 3-hourly run. */
export async function fillNowAction(): Promise<ActionState> {
  await actionUser("super_admin");
  await fillRun();
  revalidatePath("/[lang]/admin/disha/knowledge/filled", "page");
  return { ok: true };
}
export async function finishRunAction(run: string): Promise<{ ok: boolean }> {
  await actionUser("editor");
  return { ok: z.uuid().safeParse(run).success && (await finishRun(run)) };
}
