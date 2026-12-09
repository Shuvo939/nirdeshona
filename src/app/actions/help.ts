"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { deleteHelp, HELP_TOPICS, saveHelp } from "@/lib/help";

const Input = z.object({
  id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  locale: z.enum(["bn", "en"]),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase letters, digits and hyphens")
    .max(80),
  topic: z.enum(HELP_TOPICS),
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().max(300).transform((s) => s || null),
  body: z.string().trim().min(10).max(20000),
  keywords: z.string().max(1000).transform((s) => [...new Set(s.split(/[,\n،]/).map((k) => k.trim()).filter(Boolean))].slice(0, 40)),
  status: z.enum(["draft", "published"]),
  sort: z.coerce.number().int().min(0).max(999),
});

/** Create or edit a help article; an edit keeps the previous text as a version. */
export async function saveHelpArticle(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const parsed = Input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id, ...data } = parsed.data;
  try {
    const saved = await saveHelp(id ?? null, data, me.id);
    await logActivity(me.id, id ? "help.update" : "help.create", { type: "help_article", id: saved }, { slug: data.slug, locale: data.locale });
    revalidatePath(`/${data.locale}/help`);
    revalidatePath(`/${data.locale}/help/${data.slug}`);
    return { ok: true, id: saved };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    return { error: /unique|duplicate/i.test(msg) ? "That slug is already used in this language." : msg };
  }
}

export async function deleteHelpArticle(id: string): Promise<ActionState> {
  const me = await actionUser("admin");
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  await deleteHelp(id);
  await logActivity(me.id, "help.delete", { type: "help_article", id });
  return { ok: true };
}
