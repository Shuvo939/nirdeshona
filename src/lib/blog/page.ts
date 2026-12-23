import "server-only";

import { notFound, redirect } from "next/navigation";

import { requireUser, roleAtLeast } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n/config";
import { pick } from "@/lib/i18n/config";

import { blogSection, getWriter } from "./queries";
import { canWrite, publishesDirectly } from "./rules";

/** Shared start of /write/new and /write/<id>: a signed-in writer and the blog's categories. */
export async function writerPage(lang: Locale, path: string) {
  const user = await requireUser(lang, path);
  if (user.needsCode && roleAtLeast(user.actualRole, "editor")) redirect(`/${lang}/verify-login?next=${encodeURIComponent(path)}`);
  const writer = { id: user.id, role: user.role, writerSince: (await getWriter(user.id))?.writerSince ?? null };
  if (!canWrite(writer)) redirect(`/${lang}/dashboard/studio/writing`);
  const blog = await blogSection();
  if (!blog) notFound();
  // Sub-categories are shown under their parent ("Career › Interviews").
  const byId = new Map(blog.categories.map((c) => [c.id, c]));
  const categories = blog.categories.map((c) => {
    const parent = c.parentId ? byId.get(c.parentId) : null;
    return { id: c.id, name: parent ? `${pick(parent, "name", lang)} › ${pick(c, "name", lang)}` : pick(c, "name", lang) };
  });
  return { user, writer, categories, canPublish: publishesDirectly(writer) };
}
