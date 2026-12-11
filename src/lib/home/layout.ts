import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { pageLayouts } from "@/lib/db/schema";

import { defaultBlocks, normalize, type Block } from "./blocks";

/** The homepage blocks in order; the default list when nothing is saved or the read fails. */
export async function getHomeBlocks(): Promise<Block[]> {
  try {
    const [row] = await db.select({ blocks: pageLayouts.blocks }).from(pageLayouts).where(eq(pageLayouts.key, "home")).limit(1);
    return row ? normalize(row.blocks) : defaultBlocks();
  } catch (e) {
    console.warn("[home] layout read failed", e instanceof Error ? e.message : e);
    return defaultBlocks();
  }
}

export async function saveHomeBlocks(blocks: Block[], userId: string) {
  await db
    .insert(pageLayouts)
    .values({ key: "home", blocks, updatedBy: userId })
    .onConflictDoUpdate({ target: pageLayouts.key, set: { blocks, updatedBy: userId, updatedAt: new Date() } });
}

export async function resetHomeBlocks() {
  await db.delete(pageLayouts).where(eq(pageLayouts.key, "home"));
}
