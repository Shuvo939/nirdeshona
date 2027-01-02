import "server-only";

import { sql } from "drizzle-orm";

import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

import { publishShards } from "@/lib/help/shards";

import { syncMeaning } from "@/lib/meaning";
import { syncQuestions } from "@/lib/meaning/questions";

import { matchAll, syncAll } from "./index";

/** Every three hours what a lost message left behind; at the 03:07 Dhaka run everything is compared, and the owner hears of what couldn't be put right. */
export async function registryUpkeep(now = new Date()) {
  const synced = await syncAll();
  if (new Date(now.getTime() + 6 * 3_600_000).getUTCHours() !== 3) return { synced };
  const all = await matchAll();
  await publishShards();
  await syncMeaning(3000).catch((e: unknown) => console.error("[meaning]", e));
  await syncQuestions(3000).catch((e: unknown) => console.error("[meaning]", e));
  const bad = all.filter((r) => r.problem);
  if (bad.length) {
    const owners = await db.select({ id: users.id }).from(users).where(sql`${users.role} = 'super_admin'`);
    for (const o of owners) await notify(o.id, { kind: "system", title: "Disha could not be matched with the site", body: `${bad.map((b) => b.kind).join(", ")}. Admin → Disha → Knowledge → What Disha knows shows why.`, href: null }, { email: false });
  }
  return { synced, fixed: all.reduce((n, r) => n + r.fixed, 0), problems: bad.map((b) => b.kind) };
}
