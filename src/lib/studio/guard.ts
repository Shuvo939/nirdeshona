import "server-only";

import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n/config";

/** Studio's teaching pages: a teacher (member role or staff) who has entered the staff code. */
export async function requireTeacher(lang: Locale, here: string) {
  const user = await requireUser(lang, here);
  if (!user.roles.includes("teacher")) redirect(`/${lang}/dashboard/studio`);
  if (user.needsCode) redirect(`/${lang}/verify-login?next=${encodeURIComponent(here)}`);
  return user;
}
