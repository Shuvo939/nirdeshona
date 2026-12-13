"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { changeSite, sitePass } from "@/lib/site";
import { OPEN_HOURS, SITE_PASS_COOKIE } from "@/lib/site/state";

/*
 * Site switch on /admin/site (super admin only). Closing keeps the people out but not the owner:
 * every call gives this browser the pass cookie, so the admin can still open the site again.
 */

async function givePass() {
  const pass = await sitePass();
  if (!pass) return;
  (await cookies()).set(SITE_PASS_COOKIE, pass, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 400 * 86_400 });
}

const Change = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("open") }),
  z.object({ kind: z.literal("close") }),
  z.object({ kind: z.literal("open-for"), hours: z.number().refine((h) => (OPEN_HOURS as readonly number[]).includes(h)) }),
]);

export async function setSiteMode(input: z.input<typeof Change>): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const parsed = Change.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  try {
    // Logged first: once closed, nothing else here should need the database.
    await logActivity(me.id, "site.switch", undefined, parsed.data);
    await givePass();
    await changeSite(parsed.data, me.id);
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
  revalidatePath("/[lang]/admin/site", "page");
  return { ok: true };
}

/** Gives the owner's browser the pass cookie (called once per tab from the admin shell). */
export async function claimSitePass(): Promise<ActionState> {
  await actionUser("super_admin");
  await givePass().catch(() => {});
  return { ok: true };
}
