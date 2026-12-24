"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";

const Input = z.object({
  id: z.uuid(),
  seoTitle: z.string().trim().max(200).transform((v) => v || null),
  seoDescription: z.string().trim().max(300).transform((v) => v || null),
});

/** Set a post's search title and description (empty = use the title / excerpt). Editor+. */
export async function saveSeo(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const parsed = Input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id, seoTitle, seoDescription } = parsed.data;
  const [row] = await db.update(articles).set({ seoTitle, seoDescription, updatedAt: new Date() }).where(eq(articles.id, id)).returning({ id: articles.id, title: articles.title });
  if (!row) return { error: "Post not found." };
  await logActivity(me.id, "article.seo", { type: "article", id }, { title: row.title });
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
  return { ok: true };
}
