"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { z } from "zod";

import { findUserByEmail } from "@/lib/admin/queries";
import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { env } from "@/lib/env";
import { changeSite, setAdminHostOnly, setSiteAccess } from "@/lib/site";
import { makePass, PASS_DAYS } from "@/lib/site/pass";
import { ALLOWABLE_ROLES, MAX_ALLOWED_USERS, OPEN_HOURS, SITE_PASS_COOKIE } from "@/lib/site/state";

/*
 * Site switch on /admin/site (super admin only), each change logged. Every call also gives this
 * browser a signed pass, so a super admin is never locked out of a closed site.
 */

async function givePass(user: { id: string; role: "super_admin" }) {
  const secret = env("AUTH_SECRET");
  if (!secret) return;
  (await cookies()).set(SITE_PASS_COOKIE, await makePass(secret, user), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: PASS_DAYS * 86_400 });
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
    await givePass({ id: me.id, role: "super_admin" });
    await changeSite(parsed.data, me.id);
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
  revalidatePath("/[lang]/admin/site", "page");
  return { ok: true };
}

const Access = z.object({
  roles: z.array(z.enum(ALLOWABLE_ROLES)).max(ALLOWABLE_ROLES.length),
  users: z.array(z.object({ id: z.string().min(1).max(100), email: z.string().max(320), name: z.string().max(200) })).max(MAX_ALLOWED_USERS),
  bots: z.enum(["same", "allow", "block"]),
});

/** Who still gets in while the site is closed, and what crawlers get. */
export async function saveSiteAccess(input: z.input<typeof Access>): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const parsed = Access.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "invalid" };
  const { roles, users, bots } = parsed.data;
  try {
    await logActivity(me.id, "site.access", undefined, { roles, users: users.map((u) => u.email), bots });
    await setSiteAccess({ roles: [...new Set(roles)], users }, bots, me.id);
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
  revalidatePath("/[lang]/admin/site", "page");
  return { ok: true };
}

/** Looks an account up by e-mail for the allow list. */
export async function findSiteUser(email: string): Promise<{ user?: { id: string; email: string; name: string; role: string }; error?: string }> {
  await actionUser("super_admin");
  const e = z.string().email().safeParse(email.trim());
  if (!e.success) return { error: "Enter a full e-mail address." };
  const u = await findUserByEmail(e.data);
  return u ? { user: { id: u.id, email: u.email, name: u.name, role: u.role } } : { error: "No account with that e-mail." };
}

/** Gives a super admin's browser the pass (called once per tab from the admin shell). */
export async function claimSitePass(): Promise<ActionState> {
  const me = await actionUser("super_admin");
  await givePass({ id: me.id, role: "super_admin" }).catch(() => {});
  return { ok: true };
}

/**
 * "Admin only on its own address": main-site /admin then moves to ADMIN_HOST. Switching it on is
 * only accepted from the admin address itself, which proves that address works before the main
 * site's admin is sent there (no lock-out).
 */
export async function setAdminHost(on: boolean): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const host = env("ADMIN_HOST");
  if (!host) return { error: "No ADMIN_HOST is set for this deployment." };
  const here = (await headers()).get("host");
  if (on && here !== host) return { error: `Open https://${host} and switch it on from there.` };
  await setAdminHostOnly(on);
  await logActivity(me.id, "site.admin-host", undefined, { on, host });
  revalidatePath("/[lang]/admin/site", "page");
  return { ok: true };
}
