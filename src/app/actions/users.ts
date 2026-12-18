"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { getAuth } from "@/lib/auth/server";
import { ROLES, roleAtLeast, type Role } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { GRANTABLE_ROLES } from "@/lib/auth/member-roles";
import { accountDeletions, accounts, sessions, userRoles, users } from "@/lib/db/schema";

/*
 * Role rules: nobody changes their own account here; admins manage student/teacher/editor;
 * only a super_admin can change admin accounts. Super admin accounts are never created, changed,
 * blocked or deleted from the site: that role is granted and removed in the database only.
 */
const SUPER_ONLY_DB = "Super admin accounts are managed in the database only.";
/** Roles the site may hand out. */
const ASSIGNABLE = ROLES.filter((r) => r !== "super_admin") as Exclude<Role, "super_admin">[];
async function guard(targetId: string, nextRole?: Role) {
  const me = await actionUser("admin");
  if (!z.string().min(1).max(80).safeParse(targetId).success) return { error: "invalid" } as const;
  if (targetId === me.id) return { error: "You can't change your own account here." } as const;
  const [target] = await db.select({ role: users.role, email: users.email, locale: users.locale }).from(users).where(eq(users.id, targetId));
  if (!target) return { error: "User not found" } as const;
  if (target.role === "super_admin" || nextRole === "super_admin") return { error: SUPER_ONLY_DB } as const;
  const touchesAdmin = roleAtLeast(target.role, "admin") || (nextRole && roleAtLeast(nextRole, "admin"));
  if (touchesAdmin && me.role !== "super_admin") return { error: "Only a super admin can change admin accounts." } as const;
  return { me, target } as const;
}

const refresh = (id?: string) => {
  revalidatePath("/[lang]/admin/users", "page");
  if (id) revalidatePath("/[lang]/admin/users/[id]", "page");
};

export async function setRole(userId: string, role: string): Promise<ActionState> {
  if (role === "super_admin") return { error: SUPER_ONLY_DB };
  if (!(ASSIGNABLE as string[]).includes(role)) return { error: "invalid role" };
  const g = await guard(userId, role as Role);
  if ("error" in g) return { error: g.error };
  if (g.target.role === role) return { ok: true };
  await db
    .update(users)
    .set({ role: role as Role, updatedAt: new Date() })
    .where(eq(users.id, userId));
  await logActivity(g.me.id, "user.role", { type: "user", id: userId }, { from: g.target.role, to: role });
  refresh(userId);
  return { ok: true };
}

/**
 * Grant or remove a member role (teacher, writer). Several may be held at once, beside any staff
 * level. Writer also keeps users.writer_since in step, which the blog's own rules read.
 */
export async function setMemberRole(userId: string, role: string, on: boolean): Promise<ActionState> {
  if (!(GRANTABLE_ROLES as readonly string[]).includes(role)) return { error: "invalid role" };
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  const r = role as (typeof GRANTABLE_ROLES)[number];
  if (on) {
    await db.insert(userRoles).values({ userId, role: r, grantedBy: g.me.id }).onConflictDoNothing();
    if (r === "writer") await db.update(users).set({ writerSince: new Date(), updatedAt: new Date() }).where(and(eq(users.id, userId), isNull(users.writerSince)));
  } else {
    await db.delete(userRoles).where(and(eq(userRoles.userId, userId), eq(userRoles.role, r)));
    if (r === "writer") await db.update(users).set({ writerSince: null, updatedAt: new Date() }).where(eq(users.id, userId));
  }
  await logActivity(g.me.id, on ? "user.role.grant" : "user.role.revoke", { type: "user", id: userId }, { role: r });
  refresh(userId);
  return { ok: true };
}

/** Block an account (signs it out everywhere); `days` = null blocks until lifted. */
export async function blockUser(userId: string, reason: string, days: number | null): Promise<ActionState> {
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  const why = reason.trim().slice(0, 300);
  if (why.length < 3) return { error: "Write a short reason (shown in the activity log)." };
  if (days !== null && !(Number.isInteger(days) && days > 0 && days <= 3650)) return { error: "invalid" };
  const until = days ? new Date(Date.now() + days * 86_400_000) : null;
  await db.update(users).set({ banned: true, banReason: why, bannedAt: new Date(), banExpires: until, updatedAt: new Date() }).where(eq(users.id, userId));
  await db.delete(sessions).where(eq(sessions.userId, userId));
  await logActivity(g.me.id, "user.ban", { type: "user", id: userId }, { reason: why, days });
  refresh(userId);
  return { ok: true };
}

export async function unblockUser(userId: string): Promise<ActionState> {
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  await db.update(users).set({ banned: false, banReason: null, bannedAt: null, banExpires: null, updatedAt: new Date() }).where(eq(users.id, userId));
  await logActivity(g.me.id, "user.unban", { type: "user", id: userId });
  refresh(userId);
  return { ok: true };
}

/** Kept for the old row control. */
export async function setBanned(userId: string, banned: boolean): Promise<ActionState> {
  return banned ? blockUser(userId, "Blocked by an admin", null) : unblockUser(userId);
}

export async function verifyEmail(userId: string): Promise<ActionState> {
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  await db.update(users).set({ emailVerified: true, updatedAt: new Date() }).where(eq(users.id, userId));
  await logActivity(g.me.id, "user.verify_email", { type: "user", id: userId });
  refresh(userId);
  return { ok: true };
}

/** E-mails the person a link to choose a new password (the admin never sees or sets it). */
export async function sendResetLink(userId: string): Promise<ActionState> {
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  const locale = g.target.locale === "en" ? "en" : "bn";
  try {
    await getAuth().api.requestPasswordReset({ body: { email: g.target.email, redirectTo: `/${locale}/reset-password` }, headers: await headers() });
  } catch {
    return { error: "Couldn't send the e-mail. Is Resend configured?" };
  }
  await logActivity(g.me.id, "user.send_reset", { type: "user", id: userId });
  return { ok: true };
}

export async function signOutUser(userId: string, sessionId?: string): Promise<ActionState> {
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  if (sessionId) {
    if (!z.string().min(1).max(200).safeParse(sessionId).success) return { error: "invalid" };
    await db.delete(sessions).where(and(eq(sessions.userId, userId), eq(sessions.id, sessionId)));
  } else await db.delete(sessions).where(eq(sessions.userId, userId));
  await logActivity(g.me.id, sessionId ? "user.sign_out_device" : "user.sign_out_all", { type: "user", id: userId });
  refresh(userId);
  return { ok: true };
}

export async function renameUser(userId: string, name: string): Promise<ActionState> {
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  const v = name.trim();
  if (v.length < 2 || v.length > 80) return { error: "Name must be 2–80 characters." };
  await db.update(users).set({ name: v, updatedAt: new Date() }).where(eq(users.id, userId));
  await logActivity(g.me.id, "user.rename", { type: "user", id: userId }, { name: v });
  refresh(userId);
  return { ok: true };
}

/** A private note only staff see. */
export async function saveStaffNote(userId: string, note: string): Promise<ActionState> {
  const me = await actionUser("admin");
  if (!z.string().min(1).max(80).safeParse(userId).success) return { error: "invalid" };
  await db
    .update(users)
    .set({ staffNote: note.trim().slice(0, 2000) || null })
    .where(eq(users.id, userId));
  await logActivity(me.id, "user.note", { type: "user", id: userId });
  refresh(userId);
  return { ok: true };
}

/** Delete a member account (never staff). The admin types the e-mail to confirm. */
export async function deleteUser(userId: string, confirmEmail: string): Promise<ActionState> {
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  if (g.target.role !== "student") return { error: "Change the role to student first — staff accounts aren't deleted from here." };
  if (confirmEmail.trim().toLowerCase() !== g.target.email.toLowerCase()) return { error: "The e-mail doesn't match." };
  await db.insert(accountDeletions).values({ reason: "removed_by_admin", note: null });
  await db.delete(users).where(eq(users.id, userId));
  await logActivity(g.me.id, "user.delete", { type: "user", id: userId }, { email: g.target.email });
  refresh();
  return { ok: true };
}

/** Bulk actions from the list (block / unblock / verify), skipping the caller and admin accounts. */
export async function bulkUsers(ids: string[], action: "block" | "unblock" | "verify"): Promise<ActionState> {
  const me = await actionUser("admin");
  const list = ids.filter((i) => z.string().min(1).max(80).safeParse(i).success && i !== me.id).slice(0, 200);
  if (!list.length) return { error: "Nothing selected" };
  const targets = await db.select({ id: users.id, role: users.role }).from(users).where(inArray(users.id, list));
  const allowed = targets.filter((t) => t.role !== "super_admin" && (me.role === "super_admin" || !roleAtLeast(t.role, "admin"))).map((t) => t.id);
  if (!allowed.length) return { error: "Only a super admin can change admin accounts." };
  if (action === "verify") await db.update(users).set({ emailVerified: true }).where(inArray(users.id, allowed));
  else if (action === "unblock") await db.update(users).set({ banned: false, banReason: null, bannedAt: null, banExpires: null }).where(inArray(users.id, allowed));
  else {
    await db.update(users).set({ banned: true, banReason: "Blocked in bulk by an admin", bannedAt: new Date(), banExpires: null }).where(inArray(users.id, allowed));
    await db.delete(sessions).where(inArray(sessions.userId, allowed));
  }
  await logActivity(me.id, `user.bulk_${action}`, { type: "user", id: allowed[0] }, { count: allowed.length });
  refresh();
  return { ok: true };
}

const NewUser = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.email("Enter a valid e-mail").transform((e) => e.trim().toLowerCase()),
  role: z.enum(ASSIGNABLE),
  locale: z.enum(["bn", "en"]),
  verified: z.boolean(),
  password: z.union([z.literal(""), z.string().min(8, "At least 8 characters").max(128)]),
  sendLink: z.boolean(),
});

/**
 * Add an account by hand (an admin enrolling a teacher, a school's students…). Either set a
 * temporary password, or e-mail a "set your password" link — or both. Only a super admin
 * may create admin accounts.
 */
export async function createUser(input: z.input<typeof NewUser>): Promise<ActionState & { id?: string }> {
  const me = await actionUser("admin");
  const parsed = NewUser.safeParse(input);
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
    return { fieldErrors: fe };
  }
  const d = parsed.data;
  if (roleAtLeast(d.role, "admin") && me.role !== "super_admin") return { error: "Only a super admin can create admin accounts." };
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, d.email));
  if (exists) return { fieldErrors: { email: "An account with this e-mail already exists" } };

  const id = crypto.randomUUID();
  await db.insert(users).values({ id, name: d.name, email: d.email, role: d.role, locale: d.locale, emailVerified: d.verified });
  if (d.password) {
    const ctx = await getAuth().$context;
    const hash = await ctx.password.hash(d.password);
    await db.insert(accounts).values({ id: crypto.randomUUID(), userId: id, accountId: id, providerId: "credential", password: hash });
  }
  let mailed = false;
  if (d.sendLink) {
    mailed = await getAuth()
      .api.requestPasswordReset({ body: { email: d.email, redirectTo: `/${d.locale}/reset-password` }, headers: await headers() })
      .then(() => true)
      .catch(() => false);
  }
  await logActivity(me.id, "user.create", { type: "user", id }, { role: d.role, password: !!d.password, mailed });
  refresh(id);
  return { ok: true, id, error: d.sendLink && !mailed ? "Account created, but the e-mail couldn't be sent. Is Resend configured?" : undefined };
}
