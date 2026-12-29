import "server-only";

import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { feedUses, quoteFonts } from "@/lib/db/schema";

import { BACKS, FONTS, TEMPLATES, type StudioFont } from "./catalog";
import { passes, type FontTest } from "./font-test";

export type QuoteFont = typeof quoteFonts.$inferSelect;

export const allQuoteFonts = () => db.select().from(quoteFonts).orderBy(asc(quoteFonts.createdAt));

/** As the studio wants them. The file comes from our own address: a font from another host needs its permission (CORS). */
export const asStudioFont = (f: QuoteFont): StudioFont => ({
  id: f.id, bn: f.nameBn, en: f.nameEn, kind: f.kind, family: `ND Q ${f.id}`, weight: 400, line: f.line / 100, scale: f.scale / 100, file: null, latin: true, url: `/api/media/${f.fileKey}`,
});
export const studioFonts = async () => (await db.select().from(quoteFonts).where(eq(quoteFonts.isOn, true)).orderBy(asc(quoteFonts.createdAt))).map(asStudioFont);

type New = Pick<QuoteFont, "id" | "nameBn" | "nameEn" | "kind" | "fileKey" | "maker" | "licence" | "proof" | "line" | "scale">;
/** Another file under the same name has to be tested again. */
export async function saveFont(f: New) {
  const same = sql`${quoteFonts.fileKey} = excluded.file_key`;
  await db.insert(quoteFonts).values(f).onConflictDoUpdate({ target: quoteFonts.id, set: { ...f, test: sql`case when ${same} then ${quoteFonts.test} end`, isOn: sql`${same} and ${quoteFonts.isOn}` } });
}
/** Only for the file that was tested; a failed test switches the font off. */
export async function keepFontTest(id: string, fileKey: string, test: FontTest): Promise<boolean> {
  const r = await db.update(quoteFonts).set({ test, ...(!passes(test) && { isOn: false }) }).where(and(eq(quoteFonts.id, id), eq(quoteFonts.fileKey, fileKey))).returning({ id: quoteFonts.id });
  return r.length > 0;
}
export async function switchFont(id: string, on: boolean): Promise<boolean> {
  const [f] = await db.select({ test: quoteFonts.test }).from(quoteFonts).where(eq(quoteFonts.id, id)).limit(1);
  if (!f || (on && !passes(f.test))) return false;
  await db.update(quoteFonts).set({ isOn: on }).where(eq(quoteFonts.id, id));
  return true;
}

export type LookCount = { id: string; name: string; n: number };
/** How many people made pictures with each look lately; the unused stand at the end with 0. */
export async function lookCounts(): Promise<{ templates: LookCount[]; fonts: LookCount[]; backs: LookCount[] }> {
  const rows = await db
    .select({ item: feedUses.itemId, n: sql<number>`count(distinct ${feedUses.who})::int` })
    .from(feedUses)
    .where(sql`${feedUses.itemId} like 'l:%'`)
    .groupBy(feedUses.itemId);
  const n = new Map(rows.map((r) => [r.item, r.n]));
  const list = (kind: string, all: { id: string; name: string }[]) => all.map((x) => ({ ...x, n: n.get(`l:${kind}:${x.id}`) ?? 0 })).sort((a, b) => b.n - a.n);
  const more = (await allQuoteFonts()).map((f) => ({ id: f.id, name: f.nameEn }));
  const named = (l: { id: string; en: string }[]) => l.map((x) => ({ id: x.id, name: x.en }));
  return { templates: list("t", named(TEMPLATES)), fonts: list("f", [...named(FONTS), ...more]), backs: list("b", named(BACKS)) };
}
