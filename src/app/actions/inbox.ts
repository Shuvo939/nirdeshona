"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema";

const Id = z.uuid();
const Status = z.enum(["new", "read", "archived"]);

export async function setMessageStatus(id: string, status: string): Promise<ActionState> {
  const me = await actionUser("editor");
  if (!Id.safeParse(id).success || !Status.safeParse(status).success) return { error: "invalid" };
  await db.update(contactMessages).set({ status }).where(eq(contactMessages.id, id));
  await logActivity(me.id, `message.${status}`, { type: "contact_message", id });
  revalidatePath("/[lang]/admin/inbox", "page");
  return { ok: true };
}

export async function deleteMessage(id: string): Promise<ActionState> {
  const me = await actionUser("admin");
  if (!Id.safeParse(id).success) return { error: "invalid" };
  await db.delete(contactMessages).where(eq(contactMessages.id, id));
  await logActivity(me.id, "message.delete", { type: "contact_message", id });
  revalidatePath("/[lang]/admin/inbox", "page");
  return { ok: true };
}
