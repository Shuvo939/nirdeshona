"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { ROLES, roleAtLeast, type Role } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";

/*
 * Role rules: nobody changes their own role; admins manage student/teacher/editor;
 * only a super_admin can make or unmake admins and super_admins.
 */
async function guard(targetId: string, nextRole?: Role) {
  const me = await actionUser("admin");
  if (!z.string().min(1).safeParse(targetId).success) return { error: "invalid" } as const;
  if (targetId === me.id) return { error: "You can't change your own account here." } as const;
  const [target] = await db.select({ role: users.role }).from(users).where(eq(users.id, targetId));
  if (!target) return { error: "User not found" } as const;
  const touchesAdmin = roleAtLeast(target.role, "admin") || (nextRole && roleAtLeast(nextRole, "admin"));
  if (touchesAdmin && me.role !== "super_admin") return { error: "Only a super admin can change admin accounts." } as const;
  return { me, target } as const;
}

export async function setRole(userId: string, role: string): Promise<ActionState> {
  if (!(ROLES as readonly string[]).includes(role)) return { error: "invalid role" };
  const g = await guard(userId, role as Role);
  if ("error" in g) return { error: g.error };
  await db.update(users).set({ role: role as Role, updatedAt: new Date() }).where(eq(users.id, userId));
  await logActivity(g.me.id, "user.role", { type: "user", id: userId }, { from: g.target.role, to: role });
  return { ok: true };
}

export async function setBanned(userId: string, banned: boolean): Promise<ActionState> {
  const g = await guard(userId);
  if ("error" in g) return { error: g.error };
  await db.update(users).set({ banned, updatedAt: new Date() }).where(eq(users.id, userId));
  if (banned) await db.delete(sessions).where(eq(sessions.userId, userId)); // sign them out everywhere
  await logActivity(g.me.id, banned ? "user.ban" : "user.unban", { type: "user", id: userId });
  return { ok: true };
}
